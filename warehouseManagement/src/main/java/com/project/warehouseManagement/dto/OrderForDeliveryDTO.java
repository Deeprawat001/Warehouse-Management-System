package com.project.warehouseManagement.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class OrderForDeliveryDTO {
    private Long orderId;
    private String customerName;
    private String deliveryAddress;
    private double totalVolume;
    private double totalWeight;
    private Double latitude;
    private Double longitude;
    private List<ProductForDeliveryDTO> items;
} 