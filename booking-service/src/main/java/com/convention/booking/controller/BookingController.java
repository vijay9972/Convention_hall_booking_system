package com.convention.booking.controller;

import com.convention.booking.dto.BookingRequest;
import com.convention.booking.dto.BookingResponse;
import com.convention.booking.dto.BookingStatusUpdateRequest;
import com.convention.booking.dto.TimeSlotDto;
import com.convention.booking.exception.BadRequestException;
import com.convention.booking.service.BookingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/bookings")
@Tag(name = "Booking Management", description = "Endpoints for reserving halls, checking availability, and managing reservations")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping
    @Operation(summary = "Create a new booking", description = "Reserves a hall after validating capacity, pricing, past-date, and overlap rules")
    public ResponseEntity<BookingResponse> createBooking(
            @Valid @RequestBody BookingRequest request,
            @RequestHeader(value = "X-User-Id", required = false) String headerUserId) {

        if (headerUserId == null || headerUserId.isBlank()) {
            throw new BadRequestException("User identity missing from request header");
        }
        Long userId = Long.valueOf(headerUserId);
        BookingResponse response = bookingService.createBooking(request, userId);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping("/my")
    @Operation(summary = "Get user's bookings", description = "Lists all bookings created by the authenticated user")
    public ResponseEntity<List<BookingResponse>> getMyBookings(
            @RequestHeader(value = "X-User-Id", required = false) String headerUserId) {

        if (headerUserId == null || headerUserId.isBlank()) {
            throw new BadRequestException("User identity missing from request header");
        }
        Long userId = Long.valueOf(headerUserId);
        return ResponseEntity.ok(bookingService.getMyBookings(userId));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get booking details by ID", description = "Retrieves reservation details")
    public ResponseEntity<BookingResponse> getBookingById(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Id", required = false) String headerUserId,
            @RequestHeader(value = "X-User-Role", required = false) String headerUserRole) {

        Long requesterId = headerUserId != null && !headerUserId.isBlank() ? Long.valueOf(headerUserId) : null;
        return ResponseEntity.ok(bookingService.getBookingById(id, requesterId, headerUserRole));
    }

    @PutMapping("/{id}/cancel")
    @Operation(summary = "Cancel a booking", description = "Cancels a pending or confirmed booking")
    public ResponseEntity<BookingResponse> cancelBooking(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Id", required = false) String headerUserId,
            @RequestHeader(value = "X-User-Role", required = false) String headerUserRole) {

        Long requesterId = headerUserId != null && !headerUserId.isBlank() ? Long.valueOf(headerUserId) : null;
        return ResponseEntity.ok(bookingService.cancelBooking(id, requesterId, headerUserRole));
    }

    @GetMapping
    @Operation(summary = "Get all bookings (Admin only)", description = "Retrieves all bookings across the platform")
    public ResponseEntity<List<BookingResponse>> getAllBookings(
            @RequestHeader(value = "X-User-Role", required = false) String headerUserRole) {

        return ResponseEntity.ok(bookingService.getAllBookings(headerUserRole));
    }

    @PutMapping("/{id}/status")
    @Operation(summary = "Update booking status (Admin only)", description = "Approve or reject a booking")
    public ResponseEntity<BookingResponse> updateBookingStatus(
            @PathVariable Long id,
            @Valid @RequestBody BookingStatusUpdateRequest request,
            @RequestHeader(value = "X-User-Role", required = false) String headerUserRole) {

        return ResponseEntity.ok(bookingService.updateBookingStatus(id, request, headerUserRole));
    }

    @GetMapping("/availability")
    @Operation(summary = "Check hall availability", description = "Returns active booked time slots for a given hall on a specified date")
    public ResponseEntity<List<TimeSlotDto>> getAvailability(
            @RequestParam Long hallId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {

        return ResponseEntity.ok(bookingService.getAvailability(hallId, date));
    }
}
