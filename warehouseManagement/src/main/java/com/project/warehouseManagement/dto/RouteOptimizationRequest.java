package com.project.warehouseManagement.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RouteOptimizationRequest {
    private List<DeliveryDTO> deliveries;
    private VehicleCapacityDTO vehicleCapacity;
} 