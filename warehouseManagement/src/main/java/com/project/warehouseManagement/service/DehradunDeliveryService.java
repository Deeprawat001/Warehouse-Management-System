package com.project.warehouseManagement.service;

import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Autowired;
import com.project.warehouseManagement.config.DehradunDeliveryConfig;
import com.project.warehouseManagement.model.DeliveryPoint;
import com.project.warehouseManagement.model.DeliveryRoute;
import com.project.warehouseManagement.model.Order;
import com.project.warehouseManagement.dto.DeliveryTimeSlot;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DehradunDeliveryService {
    
    private final DeliveryService deliveryService;
    private final GeocodingService geocodingService;
    private final TrafficPatternService trafficPatternService;
    
    @Autowired
    public DehradunDeliveryService(
            DeliveryService deliveryService,
            GeocodingService geocodingService,
            TrafficPatternService trafficPatternService) {
        this.deliveryService = deliveryService;
        this.geocodingService = geocodingService;
        this.trafficPatternService = trafficPatternService;
    }
    
    /**
     * Get estimated delivery time based on zone and current time
     */
    public int getEstimatedDeliveryTime(String address) {
        DehradunDeliveryConfig.DeliveryZone zone = getDeliveryZone(address);
        int baseTime = zone.getEstimatedDeliveryTime();
        
        LocalDateTime now = LocalDateTime.now();
        
        // Add traffic delay
        baseTime += trafficPatternService.getTrafficDelay(zone.name(), now);
        
        return baseTime;
    }
    
    /**
     * Determine the delivery zone based on address
     */
    private DehradunDeliveryConfig.DeliveryZone getDeliveryZone(String address) {
        String upperAddress = address.toUpperCase();
        
        for (DehradunDeliveryConfig.DeliveryZone zone : DehradunDeliveryConfig.DeliveryZone.values()) {
            if (upperAddress.contains(zone.getZoneName().toUpperCase())) {
                return zone;
            }
        }
        
        // Default to Clement Town if no specific zone is found
        return DehradunDeliveryConfig.DeliveryZone.CLEMENT_TOWN;
    }
    
    /**
     * Check if current time is during peak hours
     */
    private boolean isPeakHour(LocalTime time) {
        // Morning peak: 8:00 AM - 10:00 AM
        // Evening peak: 5:00 PM - 7:00 PM
        return (time.isAfter(LocalTime.of(8, 0)) && time.isBefore(LocalTime.of(10, 0))) ||
               (time.isAfter(LocalTime.of(17, 0)) && time.isBefore(LocalTime.of(19, 0)));
    }
    
    /**
     * Get optimized delivery route considering Dehradun's specific conditions
     */
    public List<DeliveryPoint> getOptimizedRoute(List<Order> orders) {
        // Group orders by delivery zone
        Map<DehradunDeliveryConfig.DeliveryZone, List<Order>> ordersByZone = orders.stream()
            .collect(Collectors.groupingBy(order -> getDeliveryZone(order.getCustomerAddress())));
        
        // Sort zones by distance from warehouse
        List<DehradunDeliveryConfig.DeliveryZone> sortedZones = new ArrayList<>(ordersByZone.keySet());
        sortedZones.sort(Comparator.comparingInt(DehradunDeliveryConfig.DeliveryZone::getEstimatedDeliveryTime));
        
        // Create delivery points for each order
        List<DeliveryPoint> deliveryPoints = new ArrayList<>();
        for (DehradunDeliveryConfig.DeliveryZone zone : sortedZones) {
            for (Order order : ordersByZone.get(zone)) {
                DeliveryPoint point = deliveryService.findOrCreateDeliveryPoint(order.getCustomerAddress());
                deliveryPoints.add(point);
            }
        }
        
        return deliveryPoints;
    }
    
    /**
     * Get delivery time slots for a specific address with availability check
     */
    public List<DeliveryTimeSlot> getAvailableDeliverySlots(String address) {
        List<DeliveryTimeSlot> slots = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();
        DehradunDeliveryConfig.DeliveryZone zone = getDeliveryZone(address);
        
        // Generate slots for next 24 hours
        for (int hour = 0; hour < 24; hour++) {
            for (int minute = 0; minute < 60; minute += 30) {
                LocalDateTime slotTime = now.withHour(hour).withMinute(minute);
                if (slotTime.isAfter(now) && isValidDeliveryTime(slotTime)) {
                    int estimatedTime = getEstimatedDeliveryTime(address);
                    boolean isAvailable = checkSlotAvailability(slotTime, zone, estimatedTime);
                    
                    if (isAvailable) {
                        slots.add(new DeliveryTimeSlot(
                            slotTime,
                            estimatedTime,
                            getSlotCapacity(slotTime, zone),
                            true // Assuming available for now
                        ));
                    }
                }
            }
        }
        
        return slots;
    }
    
    private boolean checkSlotAvailability(LocalDateTime slotTime, DehradunDeliveryConfig.DeliveryZone zone, int estimatedTime) {
        // Check if the slot is not during peak hours
        if (isPeakHour(slotTime.toLocalTime())) {
            return false;
        }
        
        // Check traffic conditions
        int trafficDelay = trafficPatternService.getTrafficDelay(zone.name(), slotTime);
        if (trafficDelay > 10) {
            return false; // No deliveries during heavy traffic
        }
        
        return true;
    }
    
    private int getSlotCapacity(LocalDateTime slotTime, DehradunDeliveryConfig.DeliveryZone zone) {
        int baseCapacity = 5; // Base capacity per slot
        
        // Reduce capacity during peak hours
        if (isPeakHour(slotTime.toLocalTime())) {
            baseCapacity = 2;
        }
        
        return baseCapacity;
    }
    
    /**
     * Check if the given time is valid for delivery
     */
    private boolean isValidDeliveryTime(LocalDateTime dateTime) {
        LocalTime time = dateTime.toLocalTime();
        // No deliveries between 10 PM and 7 AM
        return time.isAfter(LocalTime.of(7, 0)) && time.isBefore(LocalTime.of(22, 0));
    }
} 