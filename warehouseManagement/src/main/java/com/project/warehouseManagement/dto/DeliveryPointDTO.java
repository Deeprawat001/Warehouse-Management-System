package com.project.warehouseManagement.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DeliveryPointDTO {
    private Long id;
    private String name;
    private String address;
    private double latitude;
    private double longitude;
    private boolean isWarehouse;
} 