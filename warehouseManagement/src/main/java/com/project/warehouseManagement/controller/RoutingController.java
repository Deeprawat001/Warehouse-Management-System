package com.project.warehouseManagement.controller;

import com.project.warehouseManagement.model.DeliveryPoint;
import com.project.warehouseManagement.model.DeliveryRoute;
import com.project.warehouseManagement.service.algorithms.routing.DijkstraAlgorithm;
import com.project.warehouseManagement.service.algorithms.routing.KruskalAlgorithm;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/delivery/routing")
public class RoutingController {

    @Autowired
    private DijkstraAlgorithm dijkstraAlgorithm;

    @PostMapping("/shortest-path")
    public ResponseEntity<?> findShortestPath(@RequestBody Map<String, Object> request) {
        try {
            DeliveryPoint source = convertToDeliveryPoint((Map<String, Object>) request.get("source"));
            List<DeliveryPoint> destinations = ((List<Map<String, Object>>) request.get("destinations"))
                .stream()
                .map(this::convertToDeliveryPoint)
                .collect(Collectors.toList());
            List<DeliveryRoute> allRoutes = ((List<Map<String, Object>>) request.get("routes"))
                .stream()
                .map(this::convertToDeliveryRoute)
                .collect(Collectors.toList());

            List<DeliveryPoint> optimizedRoute = dijkstraAlgorithm.findShortestPath(allRoutes, source, destinations);
            return ResponseEntity.ok(optimizedRoute);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Error processing request: " + e.getMessage());
        }
    }

    @PostMapping("/minimum-spanning-tree")
    public ResponseEntity<?> findMinimumSpanningTree(@RequestBody List<Map<String, Object>> locations) {
        try {
            List<KruskalAlgorithm.DeliveryLocation> deliveryLocations = locations.stream()
                .map(loc -> new KruskalAlgorithm.DeliveryLocation(
                    ((Number) loc.get("id")).intValue(),
                    ((Number) loc.get("latitude")).doubleValue(),
                    ((Number) loc.get("longitude")).doubleValue(),
                    (String) loc.get("address")
                ))
                .collect(Collectors.toList());

            KruskalAlgorithm.MSTResult result = KruskalAlgorithm.findMST(deliveryLocations);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Error processing request: " + e.getMessage());
        }
    }

    private DeliveryPoint convertToDeliveryPoint(Map<String, Object> data) {
        DeliveryPoint point = new DeliveryPoint();
        point.setId(((Number) data.get("id")).longValue());
        point.setName((String) data.get("name"));
        point.setAddress((String) data.get("address"));
        point.setLatitude(((Number) data.get("latitude")).doubleValue());
        point.setLongitude(((Number) data.get("longitude")).doubleValue());
        return point;
    }

    private DeliveryRoute convertToDeliveryRoute(Map<String, Object> data) {
        DeliveryRoute route = new DeliveryRoute();
        route.setId(((Number) data.get("id")).longValue());
        route.setSource(convertToDeliveryPoint((Map<String, Object>) data.get("source")));
        route.setDestination(convertToDeliveryPoint((Map<String, Object>) data.get("destination")));
        route.setDistance(((Number) data.get("distance")).doubleValue());
        return route;
    }
} 