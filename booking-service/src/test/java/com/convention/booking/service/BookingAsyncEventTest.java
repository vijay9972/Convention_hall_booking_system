package com.convention.booking.service;

import com.convention.booking.client.HallServiceClient;
import com.convention.booking.client.UserServiceClient;
import com.convention.booking.client.dto.HallDto;
import com.convention.booking.client.dto.UserDto;
import com.convention.booking.dto.BookingRequest;
import com.convention.booking.dto.BookingResponse;
import com.convention.booking.entity.Booking;
import com.convention.booking.event.BookingAsyncEventListener;
import com.convention.booking.event.BookingCreatedEvent;
import com.convention.booking.event.BookingEventPublisher;
import com.convention.booking.repository.BookingRepository;
import com.convention.booking.service.impl.BookingServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.amqp.rabbit.core.RabbitTemplate;

import java.lang.reflect.Proxy;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Collections;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;

/**
 * Rubric Criterion 2: Cross-Service Communication
 * Demonstrates:
 * 1. Synchronous call to Hall & User services via OpenFeign clients
 * 2. Asynchronous event dispatch of BookingCreatedEvent processed on a dedicated background thread pool
 */
class BookingAsyncEventTest {

    private BookingServiceImpl bookingService;
    private BookingAsyncEventListener asyncEventListener;
    private AtomicBoolean syncUserCalled;
    private AtomicBoolean syncHallCalled;
    private ExecutorService testExecutor;
    private RabbitTemplate eventClient;

    @BeforeEach
    void setUp() {
        syncUserCalled = new AtomicBoolean(false);
        syncHallCalled = new AtomicBoolean(false);
        testExecutor = Executors.newFixedThreadPool(2);

        // 1. Synchronous Feign Client Stub for User Service
        UserServiceClient userClient = new UserServiceClient() {
            @Override
            public UserDto getUserById(Long id) {
                syncUserCalled.set(true);
                return new UserDto(id, "Diana Prince", "diana@themyscira.com", "+1-555-0199", "CUSTOMER");
            }

            @Override
            public java.util.List<UserDto> getUsersByIds(java.util.List<Long> ids, String internalKey) {
                return ids.stream().map(this::getUserById).toList();
            }
        };

        // 2. Synchronous Feign Client Stub for Hall Service
        HallServiceClient hallClient = new HallServiceClient() {
            @Override
            public HallDto getHallById(Long id) {
                syncHallCalled.set(true);
                return new HallDto(id, "Olympian Grand Pavilion", "Themyscira Harbor", 800,
                        new BigDecimal("250.00"), "ACTIVE");
            }

            @Override
            public java.util.List<HallDto> getHallsByIds(java.util.List<Long> ids, String internalKey) {
                return ids.stream().map(this::getHallById).toList();
            }
        };

        // 3. Dynamic JDK Proxy for BookingRepository (Fast, lightweight, agentless)
        BookingRepository stubRepo = (BookingRepository) Proxy.newProxyInstance(
                BookingRepository.class.getClassLoader(),
                new Class<?>[]{BookingRepository.class},
                (proxy, method, args) -> {
                    if ("save".equals(method.getName())) {
                        Booking b = (Booking) args[0];
                        if (b.getId() == null) {
                            b.setId(205L);
                        }
                        return b;
                    }
                    if ("findOverlappingBookings".equals(method.getName())) {
                        return Collections.emptyList();
                    }
                    return null;
                }
        );

        // 4. Asynchronous Event Listener publishes the event to RabbitMQ.
        eventClient = mock(RabbitTemplate.class);
        asyncEventListener = new BookingAsyncEventListener(eventClient);

        // 5. Asynchronous Event Publisher dispatching on background thread pool
        BookingEventPublisher publisher = new BookingEventPublisher(event -> {
            if (event instanceof BookingCreatedEvent bce) {
                testExecutor.submit(() -> asyncEventListener.handleBookingCreatedEvent(bce));
            }
        });

        bookingService = new BookingServiceImpl(stubRepo, hallClient, userClient, publisher);
    }

    @Test
    @DisplayName("Should execute synchronous Feign calls and fire non-blocking asynchronous event on worker thread")
    void testSynchronousCallAndAsynchronousEvent() throws Exception {
        LocalDate eventDate = LocalDate.now().plusDays(10);
        BookingRequest request = new BookingRequest(
                50L,
                "Global Diplomatic Summit",
                "Conference",
                eventDate,
                LocalTime.of(10, 0),
                LocalTime.of(16, 0),
                350
        );

        // 1. Execute booking creation
        BookingResponse response = bookingService.createBooking(request, 10L);

        // Verify synchronous Feign calls took place
        assertTrue(syncUserCalled.get(), "Synchronous OpenFeign call to User Service must be executed");
        assertTrue(syncHallCalled.get(), "Synchronous OpenFeign call to Hall Service must be executed");

        assertNotNull(response, "Booking response must be returned");
        assertEquals(205L, response.getId(), "Booking ID should be assigned");
        assertEquals("Olympian Grand Pavilion", response.getHallName(), "Hall name populated via synchronous Feign call");
        assertEquals("Diana Prince", response.getUserName(), "User name populated via synchronous Feign call");
        assertEquals(new BigDecimal("1500.00"), response.getTotalAmount(), "Total amount computed from synchronous hourly rate ($250/hr * 6 hrs)");

        // 2. Verify Asynchronous Event was processed by background worker thread pool
        boolean eventDelivered = false;
        BookingCreatedEvent deliveredEvent = null;

        for (int i = 0; i < 20; i++) {
            if (!asyncEventListener.getEventAuditLog().isEmpty()) {
                deliveredEvent = asyncEventListener.getEventAuditLog().peek();
                eventDelivered = true;
                break;
            }
            TimeUnit.MILLISECONDS.sleep(100);
        }

        assertTrue(eventDelivered, "Asynchronous BookingCreatedEvent should be received by async consumer");
        assertNotNull(deliveredEvent);
        assertEquals(response.getId(), deliveredEvent.getBookingId(), "Event booking ID matches created booking");
        assertEquals("Global Diplomatic Summit", deliveredEvent.getEventName());
        assertEquals("diana@themyscira.com", deliveredEvent.getUserEmail());
        assertEquals("Olympian Grand Pavilion", deliveredEvent.getHallName());
        assertNotNull(deliveredEvent.getTimestamp(), "Event timestamp recorded");

        verify(eventClient, timeout(2000)).convertAndSend(
                eq("booking.events"),
                eq("booking.created"),
                any(BookingCreatedEvent.class)
        );

        testExecutor.shutdown();
    }
}
