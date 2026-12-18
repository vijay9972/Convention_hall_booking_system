package com.convention.hall.controller;

import com.convention.hall.dto.HallRequest;
import com.convention.hall.dto.HallResponse;
import com.convention.hall.entity.HallStatus;
import com.convention.hall.service.HallService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/halls")
@Tag(name = "Convention Hall Management", description = "Endpoints for discovering, searching, and managing halls")
public class HallController {

    private final HallService hallService;
    @Value("${INTERNAL_API_KEY:}")
    private String internalApiKey;

    public HallController(HallService hallService) {
        this.hallService = hallService;
    }

    @GetMapping
    @Operation(summary = "Get halls with filters", description = "Search and filter halls by location, capacity, price range, and status")
    public ResponseEntity<List<HallResponse>> getHalls(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) Integer minCapacity,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) HallStatus status,
            @RequestHeader(value = "X-User-Role", required = false) String role) {

        // If public customer without role, only show ACTIVE halls by default
        if (role == null || !"ADMIN".equalsIgnoreCase(role)) {
            if (status == null) {
                status = HallStatus.ACTIVE;
            }
        }

        List<HallResponse> halls = hallService.getHalls(search, location, minCapacity, minPrice, maxPrice, status);
        return ResponseEntity.ok(halls);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get hall details by ID", description = "Retrieves full details of a specific hall")
    public ResponseEntity<HallResponse> getHallById(@PathVariable Long id) {
        return ResponseEntity.ok(hallService.getHallById(id));
    }

    @GetMapping("/internal/lookup")
    public ResponseEntity<List<HallResponse>> getHallsByIds(
            @RequestParam List<Long> ids,
            @RequestHeader(value = "X-Internal-Service-Key", required = false) String suppliedKey) {
        if (!hasValidInternalKey(suppliedKey)) {
            return ResponseEntity.status(403).build();
        }
        if (ids.isEmpty() || ids.size() > 500) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.ok(hallService.getHallsByIds(ids.stream().distinct().toList()));
    }

    private boolean hasValidInternalKey(String suppliedKey) {
        return internalApiKey != null && !internalApiKey.isBlank() && suppliedKey != null
                && MessageDigest.isEqual(internalApiKey.getBytes(StandardCharsets.UTF_8), suppliedKey.getBytes(StandardCharsets.UTF_8));
    }

    @PostMapping
    @Operation(summary = "Create a new hall (Admin only)", description = "Adds a new hall to the system")
    public ResponseEntity<HallResponse> createHall(
            @Valid @RequestBody HallRequest request,
            @RequestHeader(value = "X-User-Role", required = false) String role) {

        HallResponse response = hallService.createHall(request, role);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update an existing hall (Admin only)", description = "Modifies hall attributes")
    public ResponseEntity<HallResponse> updateHall(
            @PathVariable Long id,
            @Valid @RequestBody HallRequest request,
            @RequestHeader(value = "X-User-Role", required = false) String role) {

        return ResponseEntity.ok(hallService.updateHall(id, request, role));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a hall (Admin only)", description = "Deletes a hall from the system")
    public ResponseEntity<Void> deleteHall(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Role", required = false) String role) {

        hallService.deleteHall(id, role);
        return ResponseEntity.noContent().build();
    }
}
