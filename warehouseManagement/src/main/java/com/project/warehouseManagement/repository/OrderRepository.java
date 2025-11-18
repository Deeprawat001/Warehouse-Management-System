package com.project.warehouseManagement.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.project.warehouseManagement.model.Order;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {
    Optional<Order> findByOrderNumber(String orderNumber);
    List<Order> findByStatus(String status);
    List<Order> findByCustomerNameContainingIgnoreCase(String customerName);
    List<Order> findByOrderDateBetween(LocalDateTime start, LocalDateTime end);
    List<Order> findByDueDateBefore(LocalDateTime dueDate);
    List<Order> findByStatusAndPriorityGreaterThanEqualOrderByPriorityDesc(String status, int priority);
}
