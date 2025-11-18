package com.project.warehouseManagement.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MapDataDTO {
    private WarehouseLocationDTO warehouse;
    private List<DeliveryPointDTO> deliveryPoints;
    private List<DeliveryRouteDTO> routes;
} 