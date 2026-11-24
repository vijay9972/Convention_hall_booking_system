package com.convention.booking.event;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.amqp.rabbit.core.RabbitTemplate;

import java.util.concurrent.ConcurrentLinkedQueue;

/** Handles booking events on a worker thread and forwards them to user-service. */
@Component
public class BookingAsyncEventListener {

    private static final Logger log = LoggerFactory.getLogger(BookingAsyncEventListener.class);

    private final ConcurrentLinkedQueue<BookingCreatedEvent> eventAuditLog = new ConcurrentLinkedQueue<>();
    private final RabbitTemplate rabbitTemplate;

    @Autowired
    public BookingAsyncEventListener(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    @Async("eventTaskExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleBookingCreatedEvent(BookingCreatedEvent event) {
        String threadName = Thread.currentThread().getName();
        log.info("[ASYNC EVENT CONSUMER] Received BookingCreatedEvent for Booking #{} on worker thread {}",
                event.getBookingId(), threadName);
        eventAuditLog.add(event);

        try {
            rabbitTemplate.convertAndSend("booking.events", "booking.created", event);
            log.info("[ASYNC EVENT PUBLISHED] Sent BookingCreatedEvent #{} to RabbitMQ",
                    event.getBookingId());
        } catch (Exception ex) {
            log.warn("[ASYNC EVENT WARNING] Failed to deliver BookingCreatedEvent #{}: {}",
                    event.getBookingId(), ex.getMessage());
        }
    }

    public ConcurrentLinkedQueue<BookingCreatedEvent> getEventAuditLog() {
        return eventAuditLog;
    }

    public void clearEventAuditLog() {
        eventAuditLog.clear();
    }
}
