package com.convention.user.service;

import com.convention.user.dto.*;

import java.util.List;

public interface UserService {
    AuthResponse register(RegisterRequest request);
    AuthResponse login(LoginRequest request);
    UserResponse getUserById(Long id);
    List<UserResponse> getUsersByIds(List<Long> ids);
    UserResponse getCurrentUser(Long id);
    UserResponse updateUser(Long id, UserUpdateRequest request, Long requesterId, String requesterRole);
    List<UserResponse> getAllUsers();
}
