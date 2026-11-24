package com.convention.hall.repository;

import com.convention.hall.entity.Hall;
import com.convention.hall.entity.HallStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface HallRepository extends JpaRepository<Hall, Long>, JpaSpecificationExecutor<Hall> {
    List<Hall> findByStatus(HallStatus status);
}
