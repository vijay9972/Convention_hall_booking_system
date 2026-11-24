package com.convention.booking.controller;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BookingControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    @DisplayName("Should successfully check availability for a hall and date")
    void testGetAvailability() throws Exception {
        LocalDate queryDate = LocalDate.now().plusDays(5);

        mockMvc.perform(get("/bookings/availability")
                        .param("hallId", "1")
                        .param("date", queryDate.toString())
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }

    @Test
    @DisplayName("Should reject booking creation when user ID header is missing")
    void testCreateBookingMissingUserHeader() throws Exception {
        String payload = """
                {
                    "hallId": 1,
                    "eventName": "Tech Summit",
                    "eventType": "Conference",
                    "eventDate": "2026-12-15",
                    "startTime": "09:00:00",
                    "endTime": "17:00:00",
                    "guestCount": 200
                }
                """;

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isBadRequest());
    }
}
