package com.convention.hall.service;

import com.convention.hall.dto.HallRequest;
import com.convention.hall.dto.HallResponse;
import com.convention.hall.entity.HallStatus;

import java.math.BigDecimal;
import java.util.List;

public interface HallService {
    List<HallResponse> getHalls(String search, String location, Integer minCapacity, BigDecimal minPrice, BigDecimal maxPrice, HallStatus status);
    HallResponse getHallById(Long id);
    List<HallResponse> getHallsByIds(List<Long> ids);
    HallResponse createHall(HallRequest request, String role);
    HallResponse updateHall(Long id, HallRequest request, String role);
    void deleteHall(Long id, String role);
}
