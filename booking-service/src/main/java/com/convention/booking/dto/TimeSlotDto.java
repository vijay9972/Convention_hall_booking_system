package com.convention.booking.dto;

import com.convention.booking.entity.BookingStatus;

import java.time.LocalTime;

public class TimeSlotDto {

    private LocalTime startTime;
    private LocalTime endTime;
    private String eventName;
    private BookingStatus status;

    public TimeSlotDto() {
    }

    public TimeSlotDto(LocalTime startTime, LocalTime endTime, String eventName, BookingStatus status) {
        this.startTime = startTime;
        this.endTime = endTime;
        this.eventName = eventName;
        this.status = status;
    }

    public LocalTime getStartTime() {
        return startTime;
    }

    public void setStartTime(LocalTime startTime) {
        this.startTime = startTime;
    }

    public LocalTime getEndTime() {
        return endTime;
    }

    public void setEndTime(LocalTime endTime) {
        this.endTime = endTime;
    }

    public String getEventName() {
        return eventName;
    }

    public void setEventName(String eventName) {
        this.eventName = eventName;
    }

    public BookingStatus getStatus() {
        return status;
    }

    public void setStatus(BookingStatus status) {
        this.status = status;
    }
}
