package com.project.warehouseManagement.service.algorithms.routing;

import org.springframework.stereotype.Component;

import com.project.warehouseManagement.model.DeliveryPoint;
import com.project.warehouseManagement.model.DeliveryRoute;

import java.util.*;

@Component
public class DijkstraAlgorithm {
    
    /**
     * Implements Dijkstra's algorithm to find the shortest path between delivery points
     * @param allRoutes All available delivery routes
     * @param source Starting delivery point
     * @param destinations List of destinations to visit
     * @return Ordered list of delivery points for the optimized route
     */
    public List<DeliveryPoint> findShortestPath(List<DeliveryRoute> allRoutes, DeliveryPoint source, 
                                                List<DeliveryPoint> destinations) {
        // Build adjacency map from routes
        Map<Long, Map<Long, Double>> graph = buildGraph(allRoutes);
        
        // Result path
        List<DeliveryPoint> resultPath = new ArrayList<>();
        resultPath.add(source);
        
        DeliveryPoint currentPoint = source;
        Set<Long> visitedPoints = new HashSet<>();
        visitedPoints.add(source.getId());
        
        // While there are unvisited destinations
        while (visitedPoints.size() <= destinations.size()) {
            DeliveryPoint nextPoint = findNearestUnvisitedPoint(graph, currentPoint, destinations, visitedPoints);
            if (nextPoint == null) {
                break; // No more reachable points
            }
            
            resultPath.add(nextPoint);
            visitedPoints.add(nextPoint.getId());
            currentPoint = nextPoint;
        }
        
        return resultPath;
    }
    
    /**
     * Builds a graph representation from the list of delivery routes
     */
    private Map<Long, Map<Long, Double>> buildGraph(List<DeliveryRoute> routes) {
        Map<Long, Map<Long, Double>> graph = new HashMap<>();
        
        for (DeliveryRoute route : routes) {
            // Add edge from source to destination
            graph.computeIfAbsent(route.getSource().getId(), k -> new HashMap<>())
                .put(route.getDestination().getId(), route.getDistance());
            
            // Add reverse edge (assuming routes are bidirectional)
            graph.computeIfAbsent(route.getDestination().getId(), k -> new HashMap<>())
                .put(route.getSource().getId(), route.getDistance());
        }
        
        return graph;
    }
    
    /**
     * Finds the nearest unvisited destination point from the current position
     */
    private DeliveryPoint findNearestUnvisitedPoint(Map<Long, Map<Long, Double>> graph, 
                                                   DeliveryPoint current, 
                                                   List<DeliveryPoint> destinations,
                                                   Set<Long> visitedPoints) {
        // Initialize distances for Dijkstra's
        Map<Long, Double> distances = new HashMap<>();
        Map<Long, DeliveryPoint> pointsById = new HashMap<>();
        
        // Create map of points by ID for easy lookup
        for (DeliveryPoint point : destinations) {
            distances.put(point.getId(), Double.MAX_VALUE);
            pointsById.put(point.getId(), point);
        }
        
        // Set up priority queue based on distance
        PriorityQueue<Map.Entry<Long, Double>> pq = 
            new PriorityQueue<>(Comparator.comparing(Map.Entry::getValue));
        
        // Start from current point
        pq.add(new AbstractMap.SimpleEntry<>(current.getId(), 0.0));
        distances.put(current.getId(), 0.0);
        
        while (!pq.isEmpty()) {
            Map.Entry<Long, Double> entry = pq.poll();
            Long pointId = entry.getKey();
            Double distance = entry.getValue();
            
            // If this is a destination that hasn't been visited yet, return it
            if (pointsById.containsKey(pointId) && !visitedPoints.contains(pointId)) {
                return pointsById.get(pointId);
            }
            
            // If there are no neighbors for this point, continue
            if (!graph.containsKey(pointId)) {
                continue;
            }
            
            // Check all neighboring points
            for (Map.Entry<Long, Double> neighbor : graph.get(pointId).entrySet()) {
                Long neighborId = neighbor.getKey();
                Double edgeDistance = neighbor.getValue();
                Double newDistance = distance + edgeDistance;
                
                // If we found a shorter path to this neighbor
                if (newDistance < distances.getOrDefault(neighborId, Double.MAX_VALUE)) {
                    distances.put(neighborId, newDistance);
                    pq.add(new AbstractMap.SimpleEntry<>(neighborId, newDistance));
                }
            }
        }
        
        // No reachable unvisited destination
        return null;
    }
}
