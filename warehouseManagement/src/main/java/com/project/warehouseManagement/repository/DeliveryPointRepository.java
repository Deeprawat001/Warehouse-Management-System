package com.project.warehouseManagement.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.project.warehouseManagement.model.DeliveryPoint;

import java.util.List;

@Repository
public interface DeliveryPointRepository extends JpaRepository<DeliveryPoint, Long> {
}