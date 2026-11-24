package com.convention.booking.repository;

import com.convention.booking.entity.Booking;
import com.convention.booking.entity.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Collection;
import java.util.List;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {

    List<Booking> findByUserIdOrderByEventDateDescStartTimeDesc(Long userId);

    List<Booking> findAllByOrderByCreatedAtDesc();

    List<Booking> findByHallIdAndEventDateAndStatusNotInOrderByStartTimeAsc(
            Long hallId, LocalDate eventDate, Collection<BookingStatus> statuses);

    @Query("SELECT b FROM Booking b WHERE b.hallId = :hallId AND b.eventDate = :eventDate " +
           "AND b.status NOT IN (:excludedStatuses) " +
           "AND (:newStart < b.endTime AND :newEnd > b.startTime)")
    List<Booking> findOverlappingBookings(
            @Param("hallId") Long hallId,
            @Param("eventDate") LocalDate eventDate,
            @Param("newStart") LocalTime newStart,
            @Param("newEnd") LocalTime newEnd,
            @Param("excludedStatuses") Collection<BookingStatus> excludedStatuses);
}
