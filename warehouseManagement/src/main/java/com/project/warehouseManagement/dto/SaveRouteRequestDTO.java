package com.project.warehouseManagement.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SaveRouteRequestDTO {
    private OptimizedRouteDTO optimizedRoute;
    private LocalDate deliveryDate;
} 