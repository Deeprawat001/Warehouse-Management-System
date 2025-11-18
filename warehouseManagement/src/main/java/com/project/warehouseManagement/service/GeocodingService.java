package com.project.warehouseManagement.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.ResponseEntity;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class GeocodingService {
    
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    
    @Value("${geocoding.api.key}")
    private String apiKey;
    
    public GeocodingService() {
        this.restTemplate = new RestTemplate();
        this.objectMapper = new ObjectMapper();
    }
    
    public class Coordinates {
        private double latitude;
        private double longitude;
        
        public Coordinates(double latitude, double longitude) {
            this.latitude = latitude;
            this.longitude = longitude;
        }
        
        public double getLatitude() {
            return latitude;
        }
        
        public double getLongitude() {
            return longitude;
        }
    }
    
    public Coordinates getCoordinatesFromAddress(String address) {
        try {
            // Format address for API call
            String formattedAddress = address.replace(" ", "+");
            String apiUrl = String.format(
                "https://api.opencagedata.com/geocode/v1/json?q=%s&key=%s",
                formattedAddress,
                apiKey
            );
            
            ResponseEntity<String> response = restTemplate.getForEntity(apiUrl, String.class);
            JsonNode root = objectMapper.readTree(response.getBody());
            
            if (root.path("results").isArray() && root.path("results").size() > 0) {
                JsonNode firstResult = root.path("results").get(0);
                JsonNode geometry = firstResult.path("geometry");
                
                double lat = geometry.path("lat").asDouble();
                double lng = geometry.path("lng").asDouble();
                
                return new Coordinates(lat, lng);
            }
            
            throw new RuntimeException("No coordinates found for address: " + address);
        } catch (Exception e) {
            throw new RuntimeException("Error geocoding address: " + address, e);
        }
    }
} 