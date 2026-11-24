package com.convention.hall.controller;

import com.convention.hall.dto.HallRequest;
import com.convention.hall.entity.HallStatus;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class HallControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("Should successfully list public halls")
    void testGetHallsList() throws Exception {
        mockMvc.perform(get("/halls")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }

    @Test
    @DisplayName("Should deny hall creation if requester is not admin")
    void testCreateHallNonAdminForbidden() throws Exception {
        HallRequest newHall = new HallRequest(
                "Test Convention Center",
                "Downtown Area",
                400,
                new BigDecimal("150.00"),
                "A spacious hall for private gatherings",
                "AC, WiFi, Projector",
                "/images/test.jpg",
                HallStatus.ACTIVE
        );

        mockMvc.perform(post("/halls")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(newHall)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Should allow hall creation when admin role header is present")
    void testCreateHallAdminSuccess() throws Exception {
        HallRequest newHall = new HallRequest(
                "Admin Created Hall",
                "Midtown Sector 5",
                600,
                new BigDecimal("220.00"),
                "A conference hall built for summits",
                "Audio, Stage, AC",
                "/images/admin_hall.jpg",
                HallStatus.ACTIVE
        );

        mockMvc.perform(post("/halls")
                        .header("X-User-Role", "ADMIN")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(newHall)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.name").value("Admin Created Hall"));
    }
}
