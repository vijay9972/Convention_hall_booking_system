package com.convention.user.controller;

import com.convention.user.dto.UserResponse;
import com.convention.user.dto.UserUpdateRequest;
import com.convention.user.exception.BadRequestException;
import com.convention.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

import java.util.List;

@RestController
@RequestMapping("/users")
@Tag(name = "User Management", description = "Endpoints for managing users and profiles")
public class UserController {

    private final UserService userService;
    @Value("${INTERNAL_API_KEY:}")
    private String internalApiKey;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    @Operation(summary = "Get current user profile", description = "Retrieves the profile of the authenticated user")
    public ResponseEntity<UserResponse> getMe(@RequestHeader(value = "X-User-Id", required = false) String headerUserId) {
        if (headerUserId == null || headerUserId.isBlank()) {
            throw new BadRequestException("Missing user identity in request header");
        }
        Long userId = Long.valueOf(headerUserId);
        return ResponseEntity.ok(userService.getCurrentUser(userId));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get user by ID", description = "Retrieves user details by user ID")
    public ResponseEntity<UserResponse> getUserById(@PathVariable Long id) {
        return ResponseEntity.ok(userService.getUserById(id));
    }

    @GetMapping("/internal/lookup")
    public ResponseEntity<List<UserResponse>> getUsersByIds(
            @RequestParam List<Long> ids,
            @RequestHeader(value = "X-Internal-Service-Key", required = false) String suppliedKey) {
        if (!hasValidInternalKey(suppliedKey)) {
            return ResponseEntity.status(403).build();
        }
        if (ids.isEmpty() || ids.size() > 500) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.ok(userService.getUsersByIds(ids.stream().distinct().toList()));
    }

    private boolean hasValidInternalKey(String suppliedKey) {
        return internalApiKey != null && !internalApiKey.isBlank() && suppliedKey != null
                && MessageDigest.isEqual(internalApiKey.getBytes(StandardCharsets.UTF_8), suppliedKey.getBytes(StandardCharsets.UTF_8));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update user profile", description = "Updates user name and phone number")
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UserUpdateRequest request,
            @RequestHeader(value = "X-User-Id", required = false) String headerUserId,
            @RequestHeader(value = "X-User-Role", required = false) String headerUserRole) {

        Long requesterId = headerUserId != null && !headerUserId.isBlank() ? Long.valueOf(headerUserId) : null;
        return ResponseEntity.ok(userService.updateUser(id, request, requesterId, headerUserRole));
    }

    @GetMapping
    @Operation(summary = "Get all users (Admin only)", description = "Retrieves all registered users")
    public ResponseEntity<List<UserResponse>> getAllUsers(
            @RequestHeader(value = "X-User-Role", required = false) String role) {

        if (role != null && !"ADMIN".equalsIgnoreCase(role)) {
            throw new BadRequestException("Access denied. Admin role required.");
        }
        return ResponseEntity.ok(userService.getAllUsers());
    }
}
