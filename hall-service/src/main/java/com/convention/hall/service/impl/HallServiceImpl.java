package com.convention.hall.service.impl;

import com.convention.hall.dto.HallRequest;
import com.convention.hall.dto.HallResponse;
import com.convention.hall.entity.Hall;
import com.convention.hall.entity.HallStatus;
import com.convention.hall.exception.BadRequestException;
import com.convention.hall.exception.ResourceNotFoundException;
import com.convention.hall.repository.HallRepository;
import com.convention.hall.service.HallService;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class HallServiceImpl implements HallService {

    private final HallRepository hallRepository;

    public HallServiceImpl(HallRepository hallRepository) {
        this.hallRepository = hallRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<HallResponse> getHalls(String search, String location, Integer minCapacity,
                                       BigDecimal minPrice, BigDecimal maxPrice, HallStatus status) {

        Specification<Hall> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (search != null && !search.trim().isEmpty()) {
                String searchPattern = "%" + search.trim().toLowerCase() + "%";
                Predicate nameMatch = cb.like(cb.lower(root.get("name")), searchPattern);
                Predicate descMatch = cb.like(cb.lower(root.get("description")), searchPattern);
                predicates.add(cb.or(nameMatch, descMatch));
            }

            if (location != null && !location.trim().isEmpty()) {
                predicates.add(cb.like(cb.lower(root.get("location")), "%" + location.trim().toLowerCase() + "%"));
            }

            if (minCapacity != null && minCapacity > 0) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("capacity"), minCapacity));
            }

            if (minPrice != null && minPrice.compareTo(BigDecimal.ZERO) >= 0) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("pricePerHour"), minPrice));
            }

            if (maxPrice != null && maxPrice.compareTo(BigDecimal.ZERO) > 0) {
                predicates.add(cb.lessThanOrEqualTo(root.get("pricePerHour"), maxPrice));
            }

            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return hallRepository.findAll(spec).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public HallResponse getHallById(Long id) {
        Hall hall = hallRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hall not found with id: " + id));
        return mapToResponse(hall);
    }

    @Override
    @Transactional(readOnly = true)
    public List<HallResponse> getHallsByIds(List<Long> ids) {
        return hallRepository.findAllById(ids).stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public HallResponse createHall(HallRequest request, String role) {
        validateAdmin(role);

        Hall hall = new Hall();
        hall.setName(request.getName());
        hall.setLocation(request.getLocation());
        hall.setCapacity(request.getCapacity());
        hall.setPricePerHour(request.getPricePerHour());
        hall.setDescription(request.getDescription());
        hall.setAmenities(request.getAmenities());
        hall.setImageUrl(request.getImageUrl());
        hall.setStatus(request.getStatus() != null ? request.getStatus() : HallStatus.ACTIVE);

        Hall saved = hallRepository.save(hall);
        return mapToResponse(saved);
    }

    @Override
    @Transactional
    public HallResponse updateHall(Long id, HallRequest request, String role) {
        validateAdmin(role);

        Hall hall = hallRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hall not found with id: " + id));

        hall.setName(request.getName());
        hall.setLocation(request.getLocation());
        hall.setCapacity(request.getCapacity());
        hall.setPricePerHour(request.getPricePerHour());
        hall.setDescription(request.getDescription());
        hall.setAmenities(request.getAmenities());
        if (request.getImageUrl() != null && !request.getImageUrl().isBlank()) {
            hall.setImageUrl(request.getImageUrl());
        }
        if (request.getStatus() != null) {
            hall.setStatus(request.getStatus());
        }

        Hall updated = hallRepository.save(hall);
        return mapToResponse(updated);
    }

    @Override
    @Transactional
    public void deleteHall(Long id, String role) {
        validateAdmin(role);

        Hall hall = hallRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hall not found with id: " + id));

        // Soft delete / inactive or hard delete
        hallRepository.delete(hall);
    }

    private void validateAdmin(String role) {
        if (role == null || !"ADMIN".equalsIgnoreCase(role)) {
            throw new BadRequestException("Access denied: Admin role required for this operation");
        }
    }

    private HallResponse mapToResponse(Hall hall) {
        return new HallResponse(
                hall.getId(),
                hall.getName(),
                hall.getLocation(),
                hall.getCapacity(),
                hall.getPricePerHour(),
                hall.getDescription(),
                hall.getAmenities(),
                hall.getImageUrl(),
                hall.getStatus(),
                hall.getCreatedAt()
        );
    }
}
