package com.convention.booking.service;

import com.convention.booking.entity.Booking;
import com.convention.booking.entity.BookingStatus;
import com.convention.booking.repository.BookingRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
@ActiveProfiles("test")
class BookingOverlapLogicTest {

    @Autowired
    private BookingRepository bookingRepository;

    private final Long hallId = 101L;
    private final LocalDate eventDate = LocalDate.now().plusDays(7);
    private final List<BookingStatus> excludedStatuses = List.of(BookingStatus.CANCELLED, BookingStatus.REJECTED);

    @BeforeEach
    void setUp() {
        bookingRepository.deleteAll();

        // Seed an active baseline booking from 10:00 to 14:00
        Booking baseline = new Booking();
        baseline.setUserId(1L);
        baseline.setHallId(hallId);
        baseline.setEventName("Corporate Annual Seminar");
        baseline.setEventType("Conference");
        baseline.setEventDate(eventDate);
        baseline.setStartTime(LocalTime.of(10, 0));
        baseline.setEndTime(LocalTime.of(14, 0));
        baseline.setGuestCount(200);
        baseline.setTotalAmount(new BigDecimal("800.00"));
        baseline.setStatus(BookingStatus.CONFIRMED);
        bookingRepository.save(baseline);

        // Seed a cancelled booking from 16:00 to 20:00 (should NOT block overlaps)
        Booking cancelled = new Booking();
        cancelled.setUserId(2L);
        cancelled.setHallId(hallId);
        cancelled.setEventName("Cancelled Birthday Bash");
        cancelled.setEventType("Party");
        cancelled.setEventDate(eventDate);
        cancelled.setStartTime(LocalTime.of(16, 0));
        cancelled.setEndTime(LocalTime.of(20, 0));
        cancelled.setGuestCount(100);
        cancelled.setTotalAmount(new BigDecimal("400.00"));
        cancelled.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(cancelled);
    }

    @Test
    @DisplayName("Should detect overlap when new slot is inside existing booking (11:00 to 13:00)")
    void testOverlapEnclosed() {
        LocalTime newStart = LocalTime.of(11, 0);
        LocalTime newEnd = LocalTime.of(13, 0);

        List<Booking> overlaps = bookingRepository.findOverlappingBookings(
                hallId, eventDate, newStart, newEnd, excludedStatuses);

        assertFalse(overlaps.isEmpty(), "Expected overlap for enclosed slot");
    }

    @Test
    @DisplayName("Should detect overlap when new slot overlaps start of existing booking (09:00 to 11:30)")
    void testOverlapStart() {
        LocalTime newStart = LocalTime.of(9, 0);
        LocalTime newEnd = LocalTime.of(11, 30);

        List<Booking> overlaps = bookingRepository.findOverlappingBookings(
                hallId, eventDate, newStart, newEnd, excludedStatuses);

        assertFalse(overlaps.isEmpty(), "Expected overlap when overlapping existing start");
    }

    @Test
    @DisplayName("Should detect overlap when new slot overlaps end of existing booking (13:30 to 15:30)")
    void testOverlapEnd() {
        LocalTime newStart = LocalTime.of(13, 30);
        LocalTime newEnd = LocalTime.of(15, 30);

        List<Booking> overlaps = bookingRepository.findOverlappingBookings(
                hallId, eventDate, newStart, newEnd, excludedStatuses);

        assertFalse(overlaps.isEmpty(), "Expected overlap when overlapping existing end");
    }

    @Test
    @DisplayName("Should detect overlap when new slot completely surrounds existing booking (08:00 to 16:00)")
    void testOverlapSurrounding() {
        LocalTime newStart = LocalTime.of(8, 0);
        LocalTime newEnd = LocalTime.of(16, 0);

        List<Booking> overlaps = bookingRepository.findOverlappingBookings(
                hallId, eventDate, newStart, newEnd, excludedStatuses);

        assertFalse(overlaps.isEmpty(), "Expected overlap when enclosing existing booking");
    }

    @Test
    @DisplayName("Should NOT detect overlap when new slot ends exactly when existing starts (08:00 to 10:00)")
    void testNoOverlapTouchingStart() {
        LocalTime newStart = LocalTime.of(8, 0);
        LocalTime newEnd = LocalTime.of(10, 0);

        List<Booking> overlaps = bookingRepository.findOverlappingBookings(
                hallId, eventDate, newStart, newEnd, excludedStatuses);

        assertTrue(overlaps.isEmpty(), "Touching start boundary should not overlap");
    }

    @Test
    @DisplayName("Should NOT detect overlap when new slot starts exactly when existing ends (14:00 to 16:00)")
    void testNoOverlapTouchingEnd() {
        LocalTime newStart = LocalTime.of(14, 0);
        LocalTime newEnd = LocalTime.of(16, 0);

        List<Booking> overlaps = bookingRepository.findOverlappingBookings(
                hallId, eventDate, newStart, newEnd, excludedStatuses);

        assertTrue(overlaps.isEmpty(), "Touching end boundary should not overlap");
    }

    @Test
    @DisplayName("Should NOT detect overlap against cancelled booking (16:30 to 19:30)")
    void testNoOverlapWithCancelledBooking() {
        LocalTime newStart = LocalTime.of(16, 30);
        LocalTime newEnd = LocalTime.of(19, 30);

        List<Booking> overlaps = bookingRepository.findOverlappingBookings(
                hallId, eventDate, newStart, newEnd, excludedStatuses);

        assertTrue(overlaps.isEmpty(), "Cancelled bookings should not cause conflict");
    }
}
