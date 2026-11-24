package com.convention.booking.service;

import com.convention.booking.dto.BookingRequest;
import com.convention.booking.dto.BookingResponse;
import com.convention.booking.dto.BookingStatusUpdateRequest;
import com.convention.booking.dto.TimeSlotDto;

import java.time.LocalDate;
import java.util.List;

public interface BookingService {
    BookingResponse createBooking(BookingRequest request, Long userId);
    List<BookingResponse> getMyBookings(Long userId);
    BookingResponse getBookingById(Long id, Long requesterId, String role);
    BookingResponse cancelBooking(Long id, Long requesterId, String role);
    List<BookingResponse> getAllBookings(String role);
    BookingResponse updateBookingStatus(Long id, BookingStatusUpdateRequest request, String role);
    List<TimeSlotDto> getAvailability(Long hallId, LocalDate date);
}
