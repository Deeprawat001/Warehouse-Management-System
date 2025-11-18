package com.project.warehouseManagement.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DeliveryAnalyticsDTO {
    private Map<String, Integer> statusDistribution;
    private Map<String, Double> routeTypeDistribution;
    private List<TimeSeriesData> deliveryTimeTrend;
    private Map<String, Integer> zoneDistribution;
    private SummaryMetrics summaryMetrics;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TimeSeriesData {
        private String timestamp;
        private int count;
        private double averageTime;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SummaryMetrics {
        private int totalDeliveries;
        private double averageDeliveryTime;
        private double totalDistance;
        private double onTimeRate;
    }
} 