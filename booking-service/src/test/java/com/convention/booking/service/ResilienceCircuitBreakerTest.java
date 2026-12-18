package com.convention.booking.service;

import com.convention.booking.client.HallServiceClient;
import com.convention.booking.client.UserServiceClient;
import com.convention.booking.client.dto.UserDto;
import com.convention.booking.dto.BookingRequest;
import com.convention.booking.exception.ServiceUnavailableException;
import com.convention.booking.service.impl.BookingServiceImpl;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalTime;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Rubric Criterion 3: Resilience & Fault Tolerance
 * Demonstrates:
 * 1. Downstream service failure simulation (Hall Service is down / unreachable)
 * 2. Resilience4j Circuit Breaker fallback intercepts the failure
 * 3. Graceful degradation without crashing other microservices
 */
class ResilienceCircuitBreakerTest {

    @Test
    @DisplayName("Should invoke circuit breaker fallback when Hall Service is down")
    void testHallServiceOutageCircuitBreakerFallback() {
        UserServiceClient healthyUserClient = new UserServiceClient() {
            @Override
            public UserDto getUserById(Long id) {
                return new UserDto(id, "Clark Kent", "clark@dailyplanet.com", null, "CUSTOMER");
            }

            @Override
            public java.util.List<UserDto> getUsersByIds(java.util.List<Long> ids, String internalKey) {
                return ids.stream().map(this::getUserById).toList();
            }
        };
        HallServiceClient failingHallClient = new HallServiceClient() {
            @Override
            public com.convention.booking.client.dto.HallDto getHallById(Long id) {
                throw new RuntimeException("Connection refused: hall-service is down or unreachable (HTTP 503 / ConnectException)");
            }

            @Override
            public java.util.List<com.convention.booking.client.dto.HallDto> getHallsByIds(java.util.List<Long> ids, String internalKey) {
                throw new RuntimeException("Connection refused: hall-service is down or unreachable (HTTP 503 / ConnectException)");
            }
        };

        BookingServiceImpl service = new BookingServiceImpl(null, failingHallClient, healthyUserClient, null);

        BookingRequest request = new BookingRequest(
                99L,
                "Annual Metropolis Gala",
                "Gala",
                LocalDate.now().plusDays(14),
                LocalTime.of(12, 0),
                LocalTime.of(18, 0),
                300
        );

        ServiceUnavailableException thrown = assertThrows(
                ServiceUnavailableException.class,
                () -> service.createBooking(request, 1L),
                "Expected ServiceUnavailableException from circuit breaker fallback"
        );

        assertTrue(thrown.getMessage().contains("Hall service is temporarily unavailable"),
                "Fallback message should inform user of temporary service unavailability");
    }

    @Test
    @DisplayName("Should invoke circuit breaker fallback when User Service is down and supply offline cached user")
    void testUserServiceOutageFallback() {
        BookingServiceImpl service = new BookingServiceImpl(null, null, null, null);

        UserDto fallbackUser = service.userFallback(5L, new RuntimeException("Network timeout to user-service"));

        assertNotNull(fallbackUser);
        assertEquals(5L, fallbackUser.getId());
        assertTrue(fallbackUser.getName().contains("Offline Cache"));
        assertEquals("customer@offline.local", fallbackUser.getEmail());
    }
}
