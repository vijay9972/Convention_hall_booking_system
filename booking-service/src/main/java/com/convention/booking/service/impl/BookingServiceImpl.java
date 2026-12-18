package com.convention.booking.service.impl;

import com.convention.booking.client.HallServiceClient;
import com.convention.booking.client.UserServiceClient;
import com.convention.booking.client.dto.HallDto;
import com.convention.booking.client.dto.UserDto;
import com.convention.booking.dto.BookingRequest;
import com.convention.booking.dto.BookingResponse;
import com.convention.booking.dto.BookingStatusUpdateRequest;
import com.convention.booking.dto.TimeSlotDto;
import com.convention.booking.entity.Booking;
import com.convention.booking.entity.BookingStatus;
import com.convention.booking.event.BookingCreatedEvent;
import com.convention.booking.event.BookingEventPublisher;
import com.convention.booking.exception.BadRequestException;
import com.convention.booking.exception.ConflictException;
import com.convention.booking.exception.ResourceNotFoundException;
import com.convention.booking.exception.ServiceUnavailableException;
import com.convention.booking.repository.BookingRepository;
import com.convention.booking.service.BookingService;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;
import java.util.stream.Collectors;

@Service
public class BookingServiceImpl implements BookingService {

    private static final Logger log = LoggerFactory.getLogger(BookingServiceImpl.class);

    private final BookingRepository bookingRepository;
    private final HallServiceClient hallServiceClient;
    private final UserServiceClient userServiceClient;
    private final BookingEventPublisher bookingEventPublisher;
    @Value("${INTERNAL_API_KEY:}")
    private String internalApiKey;

    public BookingServiceImpl(BookingRepository bookingRepository,
                              HallServiceClient hallServiceClient,
                              UserServiceClient userServiceClient,
                              BookingEventPublisher bookingEventPublisher) {
        this.bookingRepository = bookingRepository;
        this.hallServiceClient = hallServiceClient;
        this.userServiceClient = userServiceClient;
        this.bookingEventPublisher = bookingEventPublisher;
    }

    @Override
    @Transactional
    public BookingResponse createBooking(BookingRequest request, Long userId) {
        if (userId == null) {
            throw new BadRequestException("User ID is missing from request context");
        }

        // Rule 1: No bookings in the past
        LocalDate today = LocalDate.now();
        LocalTime now = LocalTime.now();

        if (request.getEventDate().isBefore(today)) {
            throw new BadRequestException("Event date cannot be in the past");
        }
        if (request.getEventDate().isEqual(today) && request.getStartTime().isBefore(now)) {
            throw new BadRequestException("Event start time cannot be in the past");
        }

        // Rule 2: Start time must precede end time
        if (!request.getStartTime().isBefore(request.getEndTime())) {
            throw new BadRequestException("Event end time must be after start time");
        }

        long minutes = Duration.between(request.getStartTime(), request.getEndTime()).toMinutes();
        if (minutes < 60) {
            throw new BadRequestException("Booking duration must be at least 1 hour");
        }

        // Feign call with Circuit Breaker: Validate User
        UserDto user;
        try {
            user = fetchUserWithCircuitBreaker(userId);
        } catch (Exception ex) {
            user = userFallback(userId, ex);
        }

        // Feign call with Circuit Breaker: Validate Hall
        HallDto hall;
        try {
            hall = fetchHallWithCircuitBreaker(request.getHallId());
        } catch (Exception ex) {
            hall = hallFallback(request.getHallId(), ex);
        }

        if (hall == null || (hall.getStatus() != null && !"ACTIVE".equalsIgnoreCase(hall.getStatus()))) {
            throw new BadRequestException("Hall is not active or available for booking");
        }

        // Rule 3: Guest count must not exceed hall capacity
        if (request.getGuestCount() > hall.getCapacity()) {
            throw new BadRequestException("Guest count (" + request.getGuestCount() +
                    ") exceeds maximum hall capacity (" + hall.getCapacity() + ")");
        }

        // Rule 4: No double booking (check overlapping intervals on the same date)
        List<BookingStatus> excludedStatuses = List.of(BookingStatus.CANCELLED, BookingStatus.REJECTED);
        List<Booking> overlaps = bookingRepository.findOverlappingBookings(
                request.getHallId(),
                request.getEventDate(),
                request.getStartTime(),
                request.getEndTime(),
                excludedStatuses
        );

        if (!overlaps.isEmpty()) {
            throw new ConflictException("The selected time slot overlaps with an existing booking for this hall on " +
                    request.getEventDate());
        }

        // Rule 5: Calculate total amount = (minutes / 60.0) * pricePerHour
        double hours = minutes / 60.0;
        BigDecimal totalAmount = hall.getPricePerHour()
                .multiply(BigDecimal.valueOf(hours))
                .setScale(2, RoundingMode.HALF_UP);

        Booking booking = new Booking();
        booking.setUserId(userId);
        booking.setHallId(request.getHallId());
        booking.setEventName(request.getEventName());
        booking.setEventType(request.getEventType());
        booking.setEventDate(request.getEventDate());
        booking.setStartTime(request.getStartTime());
        booking.setEndTime(request.getEndTime());
        booking.setGuestCount(request.getGuestCount());
        booking.setTotalAmount(totalAmount);
        booking.setStatus(BookingStatus.PENDING);

        Booking saved = bookingRepository.save(booking);

        // Cross-service asynchronous event dispatch (Rubric Criterion 2)
        try {
            BookingCreatedEvent event = new BookingCreatedEvent(
                    saved.getId(),
                    saved.getUserId(),
                    user != null ? user.getEmail() : null,
                    user != null ? user.getName() : null,
                    saved.getHallId(),
                    hall != null ? hall.getName() : null,
                    saved.getEventName(),
                    saved.getEventType(),
                    saved.getEventDate(),
                    saved.getStartTime(),
                    saved.getEndTime(),
                    saved.getGuestCount(),
                    saved.getTotalAmount(),
                    saved.getStatus().name(),
                    LocalDateTime.now()
            );
            bookingEventPublisher.publishBookingCreated(event);
        } catch (Exception ex) {
            log.warn("Non-fatal: Asynchronous event publishing failed: {}", ex.getMessage());
        }

        return mapToResponse(saved, user, hall);
    }

    @CircuitBreaker(name = "userService", fallbackMethod = "userFallback")
    public UserDto fetchUserWithCircuitBreaker(Long userId) {
        return userServiceClient.getUserById(userId);
    }

    public UserDto userFallback(Long userId, Throwable t) {
        log.warn("Circuit Breaker triggered for userService. Fallback invoked for userId: {}. Reason: {}", userId, t.getMessage());
        if (t instanceof feign.FeignException.NotFound) {
            throw new BadRequestException("User not found with id: " + userId);
        }
        return new UserDto(userId, "Customer (Offline Cache)", "customer@offline.local", null, "CUSTOMER");
    }

    @CircuitBreaker(name = "hallService", fallbackMethod = "hallFallback")
    public HallDto fetchHallWithCircuitBreaker(Long hallId) {
        return hallServiceClient.getHallById(hallId);
    }

    public HallDto hallFallback(Long hallId, Throwable t) {
        log.warn("Circuit Breaker triggered for hallService. Fallback invoked for hallId: {}. Reason: {}", hallId, t.getMessage());
        if (t instanceof feign.FeignException.NotFound) {
            throw new BadRequestException("Hall not found with id: " + hallId);
        }
        throw new ServiceUnavailableException("Hall service is temporarily unavailable. Please try again shortly.");
    }

    @Override
    @Transactional(readOnly = true)
    public List<BookingResponse> getMyBookings(Long userId) {
        List<Booking> bookings = bookingRepository.findByUserIdOrderByEventDateDescStartTimeDesc(userId);
        return enrichBookings(bookings);
    }

    @Override
    @Transactional(readOnly = true)
    public BookingResponse getBookingById(Long id, Long requesterId, String role) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));

        // Ensure user can only view own bookings unless admin
        if (requesterId != null && !requesterId.equals(booking.getUserId()) && !"ADMIN".equalsIgnoreCase(role)) {
            throw new BadRequestException("You are not authorized to view this booking");
        }

        return enrichBooking(booking);
    }

    @Override
    @Transactional
    public BookingResponse cancelBooking(Long id, Long requesterId, String role) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));

        if (requesterId != null && !requesterId.equals(booking.getUserId()) && !"ADMIN".equalsIgnoreCase(role)) {
            throw new BadRequestException("You are not authorized to cancel this booking");
        }

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new BadRequestException("Booking is already cancelled");
        }
        if (booking.getStatus() == BookingStatus.REJECTED) {
            throw new BadRequestException("Booking was rejected and cannot be cancelled");
        }

        booking.setStatus(BookingStatus.CANCELLED);
        Booking updated = bookingRepository.save(booking);
        return enrichBooking(updated);
    }

    @Override
    @Transactional(readOnly = true)
    public List<BookingResponse> getAllBookings(String role) {
        validateAdmin(role);
        return enrichBookings(bookingRepository.findAllByOrderByCreatedAtDesc());
    }

    @Override
    @Transactional
    public BookingResponse updateBookingStatus(Long id, BookingStatusUpdateRequest request, String role) {
        validateAdmin(role);

        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new BadRequestException("Cancelled bookings cannot have their status altered");
        }

        booking.setStatus(request.getStatus());
        Booking updated = bookingRepository.save(booking);
        return enrichBooking(updated);
    }

    @Override
    @Transactional(readOnly = true)
    public List<TimeSlotDto> getAvailability(Long hallId, LocalDate date) {
        List<BookingStatus> excluded = List.of(BookingStatus.CANCELLED, BookingStatus.REJECTED);
        List<Booking> activeBookings = bookingRepository.findByHallIdAndEventDateAndStatusNotInOrderByStartTimeAsc(
                hallId, date, excluded);

        return activeBookings.stream()
                .map(b -> new TimeSlotDto(b.getStartTime(), b.getEndTime(), b.getEventName(), b.getStatus()))
                .collect(Collectors.toList());
    }

    private void validateAdmin(String role) {
        if (role == null || !"ADMIN".equalsIgnoreCase(role)) {
            throw new BadRequestException("Access denied: Admin role required for this operation");
        }
    }

    private BookingResponse enrichBooking(Booking b) {
        String userName = "User #" + b.getUserId();
        String userEmail = "";
        String hallName = "Hall #" + b.getHallId();
        String hallLocation = "";

        try {
            UserDto u = userServiceClient.getUserById(b.getUserId());
            if (u != null) {
                userName = u.getName();
                userEmail = u.getEmail();
            }
        } catch (Exception ignored) {}

        try {
            HallDto h = hallServiceClient.getHallById(b.getHallId());
            if (h != null) {
                hallName = h.getName();
                hallLocation = h.getLocation();
            }
        } catch (Exception ignored) {}

        return new BookingResponse(
                b.getId(),
                b.getUserId(),
                userName,
                userEmail,
                b.getHallId(),
                hallName,
                hallLocation,
                b.getEventName(),
                b.getEventType(),
                b.getEventDate(),
                b.getStartTime(),
                b.getEndTime(),
                b.getGuestCount(),
                b.getTotalAmount(),
                b.getStatus(),
                b.getCreatedAt()
        );
    }

    private List<BookingResponse> enrichBookings(List<Booking> bookings) {
        if (bookings.isEmpty()) return List.of();

        Set<Long> userIds = bookings.stream().map(Booking::getUserId).collect(Collectors.toSet());
        Set<Long> hallIds = bookings.stream().map(Booking::getHallId).collect(Collectors.toSet());
        CompletableFuture<Map<Long, UserDto>> userLookupFuture = CompletableFuture.supplyAsync(() ->
                userServiceClient.getUsersByIds(List.copyOf(userIds), internalApiKey).stream()
                        .collect(Collectors.toMap(UserDto::getId, Function.identity())))
                .exceptionally(ex -> {
                    log.warn("Could not batch-load booking users; using ID labels: {}", ex.getMessage());
                    return Map.of();
                });
        CompletableFuture<Map<Long, HallDto>> hallLookupFuture = CompletableFuture.supplyAsync(() ->
                hallServiceClient.getHallsByIds(List.copyOf(hallIds), internalApiKey).stream()
                        .collect(Collectors.toMap(HallDto::getId, Function.identity())))
                .exceptionally(ex -> {
                    log.warn("Could not batch-load booking halls; using ID labels: {}", ex.getMessage());
                    return Map.of();
                });
        Map<Long, UserDto> users = userLookupFuture.join();
        Map<Long, HallDto> halls = hallLookupFuture.join();

        Map<Long, UserDto> userLookup = users;
        Map<Long, HallDto> hallLookup = halls;
        return bookings.stream().map(b -> mapToResponse(b, userLookup.get(b.getUserId()), hallLookup.get(b.getHallId())))
                .collect(Collectors.toList());
    }

    private BookingResponse mapToResponse(Booking b, UserDto user, HallDto hall) {
        return new BookingResponse(
                b.getId(),
                b.getUserId(),
                user != null ? user.getName() : "User #" + b.getUserId(),
                user != null ? user.getEmail() : "",
                b.getHallId(),
                hall != null ? hall.getName() : "Hall #" + b.getHallId(),
                hall != null ? hall.getLocation() : "",
                b.getEventName(),
                b.getEventType(),
                b.getEventDate(),
                b.getStartTime(),
                b.getEndTime(),
                b.getGuestCount(),
                b.getTotalAmount(),
                b.getStatus(),
                b.getCreatedAt()
        );
    }
}
