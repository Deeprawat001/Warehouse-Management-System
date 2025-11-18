package com.project.warehouseManagement.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProductForDeliveryDTO {
    private Long productId;
    private String name;
    private double volume;
    private double weight;
} 