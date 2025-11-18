package com.project.warehouseManagement.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import com.project.warehouseManagement.model.DeliveryPoint;

@Configuration
public class DehradunDeliveryConfig {
    
    @Value("${dehradun.warehouse.latitude}")
    private double warehouseLatitude;
    
    @Value("${dehradun.warehouse.longitude}")
    private double warehouseLongitude;
    
    @Value("${dehradun.warehouse.address}")
    private String warehouseAddress;
    
    @Bean
    public DeliveryPoint mainWarehouse() {
        DeliveryPoint warehouse = new DeliveryPoint();
        warehouse.setName("Dehradun Main Warehouse - Clement Town");
        warehouse.setAddress(warehouseAddress);
        warehouse.setLatitude(warehouseLatitude);
        warehouse.setLongitude(warehouseLongitude);
        warehouse.setWarehouse(true);
        return warehouse;
    }
    
    // Delivery zones in Dehradun
    public enum DeliveryZone {
        CLEMENT_TOWN("Clement Town", 5),
        RAJPUR_ROAD("Rajpur Road", 8),
        MUSSOORIE_DIVERSION("Mussoorie Diversion", 10),
        SAHARANPUR_ROAD("Saharanpur Road", 12),
        CHAKRATA_ROAD("Chakrata Road", 15),
        DOON_UNIVERSITY("Doon University Area", 7),
        ISBT("ISBT Area", 6),
        PALTAN_BAZAR("Paltan Bazar", 4),
        ASTLEY_HALL("Astley Hall", 3),
        DARBARGANJ("Darbarganj", 5);
        
        private final String zoneName;
        private final int estimatedDeliveryTime; // in minutes
        
        DeliveryZone(String zoneName, int estimatedDeliveryTime) {
            this.zoneName = zoneName;
            this.estimatedDeliveryTime = estimatedDeliveryTime;
        }
        
        public String getZoneName() {
            return zoneName;
        }
        
        public int getEstimatedDeliveryTime() {
            return estimatedDeliveryTime;
        }
    }
} 