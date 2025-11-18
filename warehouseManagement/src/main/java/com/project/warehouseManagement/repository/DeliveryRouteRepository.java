package com.project.warehouseManagement.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.project.warehouseManagement.model.DeliveryRoute;
import com.project.warehouseManagement.model.DeliveryPoint;
import java.util.List;

public interface DeliveryRouteRepository extends JpaRepository<DeliveryRoute, Long> {
    List<DeliveryRoute> findBySourceOrDestination(DeliveryPoint source, DeliveryPoint destination);
}
