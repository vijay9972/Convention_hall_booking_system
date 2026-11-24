package com.convention.user.event;

import com.convention.user.dto.BookingCreatedNotification;
import org.junit.jupiter.api.Test;
import org.springframework.amqp.rabbit.annotation.RabbitListener;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class BookingCreatedRabbitListenerTest {

    @Test
    void consumesBookingCreatedEventFromConfiguredQueue() throws NoSuchMethodException {
        RabbitListener annotation = BookingCreatedRabbitListener.class
                .getMethod("receiveBookingCreated", BookingCreatedNotification.class)
                .getAnnotation(RabbitListener.class);

        assertNotNull(annotation);
        assertEquals("${app.messaging.booking-created-queue:booking.created.queue}", annotation.queues()[0]);

        BookingCreatedNotification event = new BookingCreatedNotification(
                42L, 7L, "customer@example.com", "Demo Customer", 3L,
                "Grand Ballroom", "Demo Event", "Conference", LocalDate.of(2026, 12, 1),
                LocalTime.of(10, 0), LocalTime.of(11, 0), 50,
                new BigDecimal("350.00"), "PENDING", LocalDateTime.now()
        );

        assertDoesNotThrow(() -> new BookingCreatedRabbitListener().receiveBookingCreated(event));
    }
}
