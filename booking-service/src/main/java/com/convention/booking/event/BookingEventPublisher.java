package com.convention.booking.event;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

/**
 * Event publisher that publishes domain events asynchronously.
 */
@Component
public class BookingEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(BookingEventPublisher.class);

    private final ApplicationEventPublisher applicationEventPublisher;

    public BookingEventPublisher(ApplicationEventPublisher applicationEventPublisher) {
        this.applicationEventPublisher = applicationEventPublisher;
    }

    public void publishBookingCreated(BookingCreatedEvent event) {
        log.info("📢 [ASYNCHRONOUS EVENT PUBLISHER] Publishing BookingCreatedEvent for Booking #{} on thread: {}",
                event.getBookingId(), Thread.currentThread().getName());
        applicationEventPublisher.publishEvent(event);
    }
}
