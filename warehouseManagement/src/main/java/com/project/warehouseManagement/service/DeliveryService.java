package com.project.warehouseManagement.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.project.warehouseManagement.model.DeliveryPoint;
import com.project.warehouseManagement.model.DeliveryRoute;
import com.project.warehouseManagement.model.Order;
import com.project.warehouseManagement.model.OrderItem;
import com.project.warehouseManagement.model.Product;
import com.project.warehouseManagement.repository.DeliveryPointRepository;
import com.project.warehouseManagement.repository.DeliveryRouteRepository;
import com.project.warehouseManagement.repository.OrderItemRepository;
import com.project.warehouseManagement.repository.OrderRepository;
import com.project.warehouseManagement.repository.ProductRepository;
import com.project.warehouseManagement.service.algorithms.routing.DijkstraAlgorithm;
import com.project.warehouseManagement.dto.DeliveryDTO;
import com.project.warehouseManagement.dto.OrderForDeliveryDTO;
import com.project.warehouseManagement.dto.ProductForDeliveryDTO;
import com.project.warehouseManagement.dto.OptimizedRouteDTO;
import com.project.warehouseManagement.dto.OptimizedRouteDTO.RouteStep;
import com.project.warehouseManagement.dto.VehicleCapacityDTO;
import com.project.warehouseManagement.dto.DeliveryAnalyticsDTO;
import com.project.warehouseManagement.dto.DeliveryAnalyticsDTO.SummaryMetrics;
import com.project.warehouseManagement.dto.DeliveryAnalyticsDTO.TimeSeriesData;
import com.project.warehouseManagement.dto.LocationDTO;
import com.project.warehouseManagement.dto.DeliveryPointDTO;
import com.project.warehouseManagement.dto.SaveRouteRequestDTO;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import java.time.LocalDateTime;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.Arrays;

@Service
public class DeliveryService {
    
    private final DeliveryPointRepository deliveryPointRepository;
    private final DeliveryRouteRepository deliveryRouteRepository;
    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final OrderItemRepository orderItemRepository;
    private final DijkstraAlgorithm dijkstraAlgorithm;
    private final GeocodingService geocodingService;
    
    public DeliveryService(
            DeliveryPointRepository deliveryPointRepository,
            DeliveryRouteRepository deliveryRouteRepository,
            OrderRepository orderRepository,
            ProductRepository productRepository,
            OrderItemRepository orderItemRepository,
            DijkstraAlgorithm dijkstraAlgorithm,
            GeocodingService geocodingService) {
        this.deliveryPointRepository = deliveryPointRepository;
        this.deliveryRouteRepository = deliveryRouteRepository;
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.orderItemRepository = orderItemRepository;
        this.dijkstraAlgorithm = dijkstraAlgorithm;
        this.geocodingService = geocodingService;
    }
    
    /**
     * Find the optimal delivery route for a set of orders
     */
    public List<DeliveryPoint> planDeliveryRoute(List<Long> orderIds) {
        // Get the warehouse (starting point)
        List<DeliveryPoint> allPoints = deliveryPointRepository.findAll();
        if (allPoints.isEmpty()) {
            throw new RuntimeException("No delivery points found in the system");
        }
        DeliveryPoint warehouse = allPoints.get(0);
        
        // Get all delivery points for the orders
        List<Order> orders = orderRepository.findAllById(orderIds);
        
        // Create or find delivery points for each order's delivery address
        List<DeliveryPoint> deliveryPoints = new ArrayList<>();
        for (Order order : orders) {
            String address = order.getCustomerAddress();
            DeliveryPoint deliveryPoint = findOrCreateDeliveryPoint(address);
            deliveryPoints.add(deliveryPoint);
        }
        
        // Get all possible routes between points
        List<DeliveryRoute> allRoutes = deliveryRouteRepository.findAll();
        
        // Use Dijkstra's algorithm to find the optimal route
        return dijkstraAlgorithm.findShortestPath(allRoutes, warehouse, deliveryPoints);
    }
    
    /**
     * Find or create a delivery point for an address
     */
    public DeliveryPoint findOrCreateDeliveryPoint(String address) {
        // Search for existing points with the same address
        List<DeliveryPoint> points = deliveryPointRepository.findAll();
        for (DeliveryPoint point : points) {
            if (point.getAddress().equals(address)) {
                return point;
            }
        }
        
        // Get coordinates from geocoding service
        GeocodingService.Coordinates coordinates = geocodingService.getCoordinatesFromAddress(address);
        
        // Create a new delivery point
        DeliveryPoint newPoint = new DeliveryPoint();
        newPoint.setName("Delivery to " + address);
        newPoint.setAddress(address);
        newPoint.setLatitude(coordinates.getLatitude());
        newPoint.setLongitude(coordinates.getLongitude());
        newPoint.setWarehouse(false);
        
        return deliveryPointRepository.save(newPoint);
    }
    
    /**
     * Calculate distance between two points using Haversine formula
     */
    public double calculateDistance(DeliveryPoint point1, DeliveryPoint point2) {
        final int R = 6371; // Radius of the earth in km
        
        double latDistance = Math.toRadians(point2.getLatitude() - point1.getLatitude());
        double lonDistance = Math.toRadians(point2.getLongitude() - point1.getLongitude());
        
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(point1.getLatitude())) * Math.cos(Math.toRadians(point2.getLatitude()))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        
        return R * c; // Distance in km
    }

    /**
     * Get all pending orders for delivery optimization
     */
    public List<OrderForDeliveryDTO> getPendingOrdersForDelivery() {
        // For now, let's assume all orders are 'pending' for delivery purposes.
        // In a real scenario, you'd filter orders by their status (e.g., 'READY_FOR_DELIVERY').
        List<Order> orders = orderRepository.findAll(); 
        
        return orders.stream().map(order -> {
            double totalVolume = 0.0;
            double totalWeight = 0.0;
            List<ProductForDeliveryDTO> productItems = new ArrayList<>();

            List<OrderItem> orderItems = orderItemRepository.findByOrder(order);
            for (OrderItem item : orderItems) {
                Optional<Product> productOptional = productRepository.findById(item.getProduct().getId());
                if (productOptional.isPresent()) {
                    Product product = productOptional.get();
                    double itemVolume = product.getVolume() * item.getQuantity();
                    double itemWeight = product.getWeight() * item.getQuantity();
                    totalVolume += itemVolume;
                    totalWeight += itemWeight;
                    productItems.add(new ProductForDeliveryDTO(
                        product.getId(),
                        product.getName(),
                        product.getVolume(),
                        product.getWeight()
                    ));
                }
            }
            
            // Generate dummy coordinates for Dehradun area
            // In a real application, you would use a geocoding service
            Double latitude = generateDummyLatitude();
            Double longitude = generateDummyLongitude();
            
            return new OrderForDeliveryDTO(
                order.getId(),
                order.getCustomerName(),
                order.getCustomerAddress(),
                totalVolume,
                totalWeight,
                latitude,
                longitude,
                productItems
            );
        }).collect(Collectors.toList());
    }
    
    /**
     * Generate  latitude for Dehradun area (30.3 to 30.4)
     */
    private Double generateDummyLatitude() {
        return 30.3 + (Math.random() * 0.1);
    }
    
    /**
     * Generate  longitude for Dehradun area (77.9 to 78.1)
     */
    private Double generateDummyLongitude() {
        return 77.9 + (Math.random() * 0.2);
    }

    /**
     * Get a list of active deliveries for real-time tracking.
     * which will be processed  implementation for now.
     */
    public List<DeliveryDTO> getActiveDeliveries() {
        List<DeliveryDTO> deliveries = new ArrayList<>();
        // Dummy data for active deliveries
        deliveries.add(new DeliveryDTO(
            1L,
            "IN_PROGRESS",
            new DeliveryPointDTO(1L, "Customer A", "123 Main St", 30.32, 78.04, false),
            new LocationDTO(30.319, 78.035, "123 Main St, near here", LocalDateTime.now().format(DateTimeFormatter.ISO_LOCAL_DATE_TIME)),
            5.2,
            "10:30 AM",
            "Driver John",
            "DL1234"
        ));
        deliveries.add(new DeliveryDTO(
            2L,
            "PENDING",
            new DeliveryPointDTO(2L, "Customer B", "456 Oak Ave", 30.33, 78.05, false),
            new LocationDTO(30.3185, 78.0342, "Warehouse", LocalDateTime.now().format(DateTimeFormatter.ISO_LOCAL_DATE_TIME)),
            0.0,
            "N/A",
            "Driver Jane",
            "DL5678"
        ));
        return deliveries;
    }

    /**
     * Optimize the delivery route based on a list of deliveries and vehicle capacity.
     * This is a dummy implementation for now.
     */
    public OptimizedRouteDTO optimizeRoute(List<DeliveryDTO> deliveries, VehicleCapacityDTO vehicleCapacity) {
        // Dummy implementation for route optimization
        List<RouteStep> steps = new ArrayList<>();
        double totalDistance = 0.0;
        double estimatedTime = 0.0;

        // Assuming deliveries are already sorted by some optimization logic (e.g., closest first)
        // In a real scenario, a complex algorithm would be here.

        for (int i = 0; i < deliveries.size(); i++) {
            DeliveryDTO delivery = deliveries.get(i);
            steps.add(new RouteStep(
                new DeliveryPointDTO(
                    delivery.getDeliveryPoint().getId(),
                    delivery.getDeliveryPoint().getName(),
                    delivery.getDeliveryPoint().getAddress(),
                    delivery.getDeliveryPoint().getLatitude(),
                    delivery.getDeliveryPoint().getLongitude(),
                    delivery.getDeliveryPoint().isWarehouse()
                ),
                LocalDateTime.now().plusMinutes(30 * (i + 1)).format(DateTimeFormatter.ofPattern("HH:mm")), // Dummy estimated time
                i + 1
            ));
            totalDistance += 5.0; // Dummy distance
            estimatedTime += 0.5; // Dummy time
        }

        return new OptimizedRouteDTO(steps, totalDistance, estimatedTime, deliveries, vehicleCapacity);
    }

    /**
     * Get delivery analytics based on time range.
     * This is a dummy implementation for now.
     */
    public DeliveryAnalyticsDTO getDeliveryAnalytics(String timeRange) {
        // Dummy data for analytics
        Map<String, Integer> statusDistribution = new HashMap<>();
        statusDistribution.put("PENDING", 10);
        statusDistribution.put("IN_PROGRESS", 5);
        statusDistribution.put("DELIVERED", 20);
        statusDistribution.put("CANCELLED", 2);

        Map<String, Double> routeTypeDistribution = new HashMap<>();
        routeTypeDistribution.put("STANDARD", 0.7);
        routeTypeDistribution.put("EXPRESS", 0.2);
        routeTypeDistribution.put("ECONOMY", 0.1);

        List<TimeSeriesData> deliveryTimeTrend = Arrays.asList(
            new TimeSeriesData("2023-01-01", 10, 30.5),
            new TimeSeriesData("2023-01-02", 12, 28.0),
            new TimeSeriesData("2023-01-03", 8, 35.2)
        );

        Map<String, Integer> zoneDistribution = new HashMap<>();
        zoneDistribution.put("CLEMENT_TOWN", 15);
        zoneDistribution.put("RAJPUR_ROAD", 8);
        zoneDistribution.put("MUSSOORIE_DIVERSION", 7);

        SummaryMetrics summaryMetrics = new SummaryMetrics(
            37, // totalDeliveries
            31.2, // averageDeliveryTime
            150.5, // totalDistance
            95.0 // onTimeRate
        );

        return new DeliveryAnalyticsDTO(statusDistribution, routeTypeDistribution, deliveryTimeTrend, zoneDistribution, summaryMetrics);
    }

    /**
     * Export delivery data based on time range and format.
     * This is a dummy implementation for now.
     */
    public byte[] exportDeliveryData(String timeRange, String format) {
        String dummyData = "Exported delivery data for " + timeRange + " in " + format + " format.";
        return dummyData.getBytes();
    }

    /**
     * Save an optimized delivery route to the database.
     */
    public DeliveryRoute saveOptimizedRoute(SaveRouteRequestDTO request) {
        OptimizedRouteDTO optimizedRouteDTO = request.getOptimizedRoute();
        LocalDate deliveryDate = request.getDeliveryDate();

        // Assuming the first step in the optimized route is the source (e.g., warehouse)
        // and subsequent steps are destinations.
        // In a more robust system, you'd have more sophisticated mapping and validation.
        
        if (optimizedRouteDTO.getSteps().isEmpty()) {
            throw new IllegalArgumentException("Optimized route must have at least one step.");
        }

        // Get or create source point (typically the warehouse)
        DeliveryPointDTO sourcePointDTO = optimizedRouteDTO.getSteps().get(0).getAddress();
        DeliveryPoint sourcePoint = findOrCreateDeliveryPoint(sourcePointDTO.getAddress());

        // Create and save individual delivery routes for each segment
        // For simplicity, we'll create a single route from source to final destination
        // or you could iterate through steps to create multiple segments.
        DeliveryRoute newDeliveryRoute = new DeliveryRoute();
        newDeliveryRoute.setSource(sourcePoint);

        // Find the actual delivery points from the optimized route steps
        List<DeliveryPoint> routePoints = new ArrayList<>();
        for (OptimizedRouteDTO.RouteStep step : optimizedRouteDTO.getSteps()) {
            // Ensure delivery points from the optimized route are persisted
            DeliveryPoint dp = findOrCreateDeliveryPoint(step.getAddress().getAddress());
            dp.setLatitude(step.getAddress().getLatitude());
            dp.setLongitude(step.getAddress().getLongitude());
            deliveryPointRepository.save(dp);
            routePoints.add(dp);
        }

        // Set the last point as the destination for this simplified route
        newDeliveryRoute.setDestination(routePoints.get(routePoints.size() - 1));

        newDeliveryRoute.setDistance(optimizedRouteDTO.getTotalDistance());
        newDeliveryRoute.setEstimatedTime(optimizedRouteDTO.getEstimatedTime());
        newDeliveryRoute.setRouteType("OPTIMIZED"); // Set as String literal
        // You might want to store deliveryDate or link it to specific orders if needed

        return deliveryRouteRepository.save(newDeliveryRoute);
    }
}
