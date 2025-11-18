package com.project.warehouseManagement.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DeliveryDTO {
    private Long id;
    private String status;
    private DeliveryPointDTO deliveryPoint;
    private LocationDTO currentLocation;
    private double distanceRemaining;
    private String estimatedArrivalTime;
    private String driverName;
    private String vehicleNumber;
} 