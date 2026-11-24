package com.convention.user.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public record BookingCreatedNotification(
        Long bookingId,
        Long userId,
        String userEmail,
        String userName,
        Long hallId,
        String hallName,
        String eventName,
        String eventType,
        LocalDate eventDate,
        LocalTime startTime,
        LocalTime endTime,
        Integer guestCount,
        BigDecimal totalAmount,
        String status,
        LocalDateTime timestamp
) {
}
