package com.project.warehouseManagement.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DeliveryRouteDTO {
    private Long id;
    private DeliveryPointDTO sourcePoint;
    private DeliveryPointDTO destinationPoint;
    private double distance;
    private double estimatedTime;
    private String routeType;
} 