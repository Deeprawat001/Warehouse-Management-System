package com.project.warehouseManagement.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class OptimizedRouteDTO {
    private List<RouteStep> steps;
    private double totalDistance;
    private double estimatedTime;
    private List<DeliveryDTO> deliveries;
    private VehicleCapacityDTO vehicleCapacity;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RouteStep {
        private DeliveryPointDTO address;
        private String estimatedTime;
        private int sequence;
    }
} 