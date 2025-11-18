package com.project.warehouseManagement.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DeliveryTimeSlot {
    private LocalDateTime time;
    private int estimatedTime;
    private int availableCapacity;
    private boolean available;
} 