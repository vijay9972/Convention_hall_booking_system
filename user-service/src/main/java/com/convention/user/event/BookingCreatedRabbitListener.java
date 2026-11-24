package com.convention.user.event;

import com.convention.user.dto.BookingCreatedNotification;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
public class BookingCreatedRabbitListener {

    private static final Logger log = LoggerFactory.getLogger(BookingCreatedRabbitListener.class);

    @RabbitListener(queues = "${app.messaging.booking-created-queue:booking.created.queue}")
    public void receiveBookingCreated(BookingCreatedNotification event) {
        log.info("[RABBITMQ EVENT RECEIVED] Booking #{} for user {} at hall '{}' on {}",
                event.bookingId(), event.userId(), event.hallName(), event.eventDate());
    }
}
