package com.project.warehouseManagement.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.project.warehouseManagement.model.DeliveryPoint;
import com.project.warehouseManagement.model.DeliveryRoute;
import com.project.warehouseManagement.model.WarehouseLocation;
import com.project.warehouseManagement.repository.DeliveryPointRepository;
import com.project.warehouseManagement.repository.DeliveryRouteRepository;
import com.project.warehouseManagement.service.DeliveryService;
import com.project.warehouseManagement.service.WarehouseLocationService;
import com.project.warehouseManagement.dto.WarehouseLocationDTO;
import com.project.warehouseManagement.dto.DeliveryPointDTO;
import com.project.warehouseManagement.dto.DeliveryRouteDTO;
import com.project.warehouseManagement.dto.MapDataDTO;
import com.project.warehouseManagement.service.DehradunDeliveryService;
import com.project.warehouseManagement.dto.DeliveryDTO;
import com.project.warehouseManagement.dto.DeliveryTimeSlot;
import com.project.warehouseManagement.dto.OptimizedRouteDTO;
import com.project.warehouseManagement.dto.RouteOptimizationRequest;
import com.project.warehouseManagement.dto.DeliveryAnalyticsDTO;
import com.project.warehouseManagement.dto.OrderForDeliveryDTO;
import com.project.warehouseManagement.dto.SaveRouteRequestDTO;

import jakarta.validation.Valid;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/delivery")
public class DeliveryController {

    private final DeliveryPointRepository deliveryPointRepository;
    private final DeliveryRouteRepository deliveryRouteRepository;
    private final DeliveryService deliveryService;
    private final WarehouseLocationService warehouseLocationService;
    private final DehradunDeliveryService dehradunDeliveryService;

    public DeliveryController(
            DeliveryPointRepository deliveryPointRepository,
            DeliveryRouteRepository deliveryRouteRepository,
            DeliveryService deliveryService,
            WarehouseLocationService warehouseLocationService,
            DehradunDeliveryService dehradunDeliveryService) {
        this.deliveryPointRepository = deliveryPointRepository;
        this.deliveryRouteRepository = deliveryRouteRepository;
        this.deliveryService = deliveryService;
        this.warehouseLocationService = warehouseLocationService;
        this.dehradunDeliveryService = dehradunDeliveryService;
    }

    @GetMapping("/map-data")
    public ResponseEntity<MapDataDTO> getMapData() {
        try {
            Optional<WarehouseLocation> warehouseLocationOptional = warehouseLocationService.getAllWarehouseLocations().stream().findFirst();
            WarehouseLocationDTO warehouseDTO = null;
            if (warehouseLocationOptional.isPresent()) {
                WarehouseLocation warehouse = warehouseLocationOptional.get();
                warehouseDTO = new WarehouseLocationDTO(
                    warehouse.getId(),
                    warehouse.getName(),
                    warehouse.getAddress(),
                    warehouse.getLatitude(),
                    warehouse.getLongitude()
                );
            }

            List<DeliveryPointDTO> deliveryPointDTOs = deliveryPointRepository.findAll().stream()
                .map(point -> new DeliveryPointDTO(
                    point.getId(),
                    point.getName(),
                    point.getAddress(),
                    point.getLatitude(),
                    point.getLongitude(),
                    point.isWarehouse()
                ))
                .collect(Collectors.toList());

            List<DeliveryRouteDTO> deliveryRouteDTOs = deliveryRouteRepository.findAll().stream()
                .map(route -> new DeliveryRouteDTO(
                    route.getId(),
                    new DeliveryPointDTO(
                        route.getSource().getId(),
                        route.getSource().getName(),
                        route.getSource().getAddress(),
                        route.getSource().getLatitude(),
                        route.getSource().getLongitude(),
                        route.getSource().isWarehouse()
                    ),
                    new DeliveryPointDTO(
                        route.getDestination().getId(),
                        route.getDestination().getName(),
                        route.getDestination().getAddress(),
                        route.getDestination().getLatitude(),
                        route.getDestination().getLongitude(),
                        route.getDestination().isWarehouse()
                    ),
                    route.getDistance(),
                    route.getEstimatedTime(),
                    route.getRouteType()
                ))
                .collect(Collectors.toList());

            MapDataDTO mapData = new MapDataDTO(warehouseDTO, deliveryPointDTOs, deliveryRouteDTOs);
            return ResponseEntity.ok(mapData);
        } catch (Exception e) {
            System.err.println("Error fetching map data: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/warehouse")
    public ResponseEntity<WarehouseLocationDTO> getWarehouseLocation() {
        Optional<WarehouseLocation> warehouseLocationOptional = warehouseLocationService.getAllWarehouseLocations().stream().findFirst();
        if (warehouseLocationOptional.isPresent()) {
            WarehouseLocation warehouse = warehouseLocationOptional.get();
            WarehouseLocationDTO dto = new WarehouseLocationDTO(
                warehouse.getId(),
                warehouse.getName(),
                warehouse.getAddress(),
                warehouse.getLatitude(),
                warehouse.getLongitude()
            );
            return ResponseEntity.ok(dto);
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    @PutMapping("/warehouse")
    public ResponseEntity<WarehouseLocationDTO> updateWarehouseLocation(@Valid @RequestBody WarehouseLocationDTO warehouseLocationDTO) {
        Optional<WarehouseLocation> existingWarehouseOptional = warehouseLocationService.getAllWarehouseLocations().stream().findFirst();
        WarehouseLocation warehouseToUpdate;

        if (existingWarehouseOptional.isPresent()) {
            warehouseToUpdate = existingWarehouseOptional.get();
            warehouseToUpdate.setName(warehouseLocationDTO.getName());
            warehouseToUpdate.setAddress(warehouseLocationDTO.getAddress());
            warehouseToUpdate.setLatitude(warehouseLocationDTO.getLatitude());
            warehouseToUpdate.setLongitude(warehouseLocationDTO.getLongitude());
        } else {
            // If no warehouse exists, create a new one (though PostConstruct should prevent this)
            warehouseToUpdate = new WarehouseLocation(
                null, // ID will be generated
                warehouseLocationDTO.getName(),
                warehouseLocationDTO.getAddress(),
                warehouseLocationDTO.getLatitude(),
                warehouseLocationDTO.getLongitude()
            );
        }
        WarehouseLocation updatedWarehouse = warehouseLocationService.saveOrUpdateWarehouseLocation(warehouseToUpdate);
        WarehouseLocationDTO updatedDto = new WarehouseLocationDTO(
            updatedWarehouse.getId(),
            updatedWarehouse.getName(),
            updatedWarehouse.getAddress(),
            updatedWarehouse.getLatitude(),
            updatedWarehouse.getLongitude()
        );
        return ResponseEntity.ok(updatedDto);
    }

    @GetMapping("/points")
    public ResponseEntity<List<DeliveryPointDTO>> getAllDeliveryPoints() {
        List<DeliveryPointDTO> points = deliveryPointRepository.findAll().stream()
            .map(point -> new DeliveryPointDTO(
                point.getId(),
                point.getName(),
                point.getAddress(),
                point.getLatitude(),
                point.getLongitude(),
                point.isWarehouse()
            ))
            .collect(Collectors.toList());
        return ResponseEntity.ok(points);
    }

    @GetMapping("/points/{id}")
    public ResponseEntity<DeliveryPointDTO> getDeliveryPointById(@PathVariable Long id) {
        Optional<DeliveryPoint> pointOptional = deliveryPointRepository.findById(id);
        return pointOptional.map(point -> new DeliveryPointDTO(
                    point.getId(),
                    point.getName(),
                    point.getAddress(),
                    point.getLatitude(),
                    point.getLongitude(),
                    point.isWarehouse()
                ))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/points")
    public ResponseEntity<DeliveryPointDTO> createDeliveryPoint(@Valid @RequestBody DeliveryPointDTO deliveryPointDTO) {
        DeliveryPoint deliveryPoint = new DeliveryPoint(
            null,
            deliveryPointDTO.getName(),
            deliveryPointDTO.getAddress(),
            deliveryPointDTO.getLatitude(),
            deliveryPointDTO.getLongitude(),
            deliveryPointDTO.isWarehouse()
        );
        DeliveryPoint savedPoint = deliveryPointRepository.save(deliveryPoint);
        DeliveryPointDTO savedPointDTO = new DeliveryPointDTO(
            savedPoint.getId(),
            savedPoint.getName(),
            savedPoint.getAddress(),
            savedPoint.getLatitude(),
            savedPoint.getLongitude(),
            savedPoint.isWarehouse()
        );
        return new ResponseEntity<>(savedPointDTO, HttpStatus.CREATED);
    }

    @DeleteMapping("/points/{id}")
    public ResponseEntity<Void> deleteDeliveryPoint(@PathVariable Long id) {
        Optional<DeliveryPoint> deliveryPointOptional = deliveryPointRepository.findById(id);
        if (!deliveryPointOptional.isPresent()) {
            return ResponseEntity.notFound().build();
        }

        DeliveryPoint deliveryPoint = deliveryPointOptional.get();

        // Check if the delivery point is used in any routes
        List<DeliveryRoute> associatedRoutes = deliveryRouteRepository.findBySourceOrDestination(deliveryPoint, deliveryPoint);
        if (!associatedRoutes.isEmpty()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).build();
        }

        deliveryPointRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/routes")
    public ResponseEntity<List<DeliveryRouteDTO>> getAllDeliveryRoutes() {
        List<DeliveryRouteDTO> routes = deliveryRouteRepository.findAll().stream()
            .map(route -> new DeliveryRouteDTO(
                route.getId(),
                new DeliveryPointDTO(
                    route.getSource().getId(),
                    route.getSource().getName(),
                    route.getSource().getAddress(),
                    route.getSource().getLatitude(),
                    route.getSource().getLongitude(),
                    route.getSource().isWarehouse()
                ),
                new DeliveryPointDTO(
                    route.getDestination().getId(),
                    route.getDestination().getName(),
                    route.getDestination().getAddress(),
                    route.getDestination().getLatitude(),
                    route.getDestination().getLongitude(),
                    route.getDestination().isWarehouse()
                ),
                route.getDistance(),
                route.getEstimatedTime(),
                route.getRouteType()
            ))
            .collect(Collectors.toList());
        return ResponseEntity.ok(routes);
    }

    @PostMapping("/routes")
    public ResponseEntity<DeliveryRouteDTO> addDeliveryRoute(
            @Valid @RequestBody DeliveryRouteDTO deliveryRouteDTO) {
        DeliveryPoint sourcePoint = deliveryPointRepository.findById(deliveryRouteDTO.getSourcePoint().getId())
                                    .orElseThrow(() -> new RuntimeException("Source point not found"));
        DeliveryPoint destinationPoint = deliveryPointRepository.findById(deliveryRouteDTO.getDestinationPoint().getId())
                                        .orElseThrow(() -> new RuntimeException("Destination point not found"));

        DeliveryRoute deliveryRoute = new DeliveryRoute(
            null,
            sourcePoint,
            destinationPoint,
            deliveryRouteDTO.getDistance(),
            deliveryRouteDTO.getEstimatedTime(),
            deliveryRouteDTO.getRouteType()
        );
        DeliveryRoute savedRoute = deliveryRouteRepository.save(deliveryRoute);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(new DeliveryRouteDTO(
                savedRoute.getId(),
                new DeliveryPointDTO(
                    savedRoute.getSource().getId(),
                    savedRoute.getSource().getName(),
                    savedRoute.getSource().getAddress(),
                    savedRoute.getSource().getLatitude(),
                    savedRoute.getSource().getLongitude(),
                    savedRoute.getSource().isWarehouse()
                ),
                new DeliveryPointDTO(
                    savedRoute.getDestination().getId(),
                    savedRoute.getDestination().getName(),
                    savedRoute.getDestination().getAddress(),
                    savedRoute.getDestination().getLatitude(),
                    savedRoute.getDestination().getLongitude(),
                    savedRoute.getDestination().isWarehouse()
                ),
                savedRoute.getDistance(),
                savedRoute.getEstimatedTime(),
                savedRoute.getRouteType()
            ));
    }

    @GetMapping("/plan-route")
    public ResponseEntity<List<DeliveryPoint>> planDeliveryRoute(@RequestParam List<Long> orderIds) {
        try {
            System.out.println("testing");
            List<DeliveryPoint> route = deliveryService.planDeliveryRoute(orderIds);
            return ResponseEntity.ok(route);
        } catch (RuntimeException e) {
            System.out.println("testing");
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/calculate-distance")
    public ResponseEntity<Double> calculateDistance(
            @RequestParam Long point1Id, @RequestParam Long point2Id) {
        Optional<DeliveryPoint> point1 = deliveryPointRepository.findById(point1Id);
        Optional<DeliveryPoint> point2 = deliveryPointRepository.findById(point2Id);
        
        if (point1.isPresent() && point2.isPresent()) {
            double distance = deliveryService.calculateDistance(point1.get(), point2.get());
            return ResponseEntity.ok(distance);
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/active")
    public ResponseEntity<List<DeliveryDTO>> getActiveDeliveries() {
        List<DeliveryDTO> activeDeliveries = deliveryService.getActiveDeliveries();
        return ResponseEntity.ok(activeDeliveries);
    }

    @GetMapping("/slots")
    public ResponseEntity<List<DeliveryTimeSlot>> getAvailableTimeSlots(
            @RequestParam String address) {
        List<DeliveryTimeSlot> slots = dehradunDeliveryService.getAvailableDeliverySlots(address);
        return ResponseEntity.ok(slots);
    }

    @PostMapping("/optimize")
    public ResponseEntity<OptimizedRouteDTO> optimizeRoute(
            @RequestBody RouteOptimizationRequest request) {
        OptimizedRouteDTO optimizedRoute = deliveryService.optimizeRoute(
            request.getDeliveries(),
            request.getVehicleCapacity()
        );
        return ResponseEntity.ok(optimizedRoute);
    }

    @PutMapping("/points/{id}")
    public ResponseEntity<DeliveryPointDTO> updateDeliveryPoint(
            @PathVariable Long id,
            @Valid @RequestBody DeliveryPointDTO deliveryPointDTO) {
        Optional<DeliveryPoint> pointOptional = deliveryPointRepository.findById(id);
        if (!pointOptional.isPresent()) {
            return ResponseEntity.notFound().build();
        }

        DeliveryPoint point = pointOptional.get();
        point.setName(deliveryPointDTO.getName());
        point.setAddress(deliveryPointDTO.getAddress());
        point.setLatitude(deliveryPointDTO.getLatitude());
        point.setLongitude(deliveryPointDTO.getLongitude());
        point.setWarehouse(deliveryPointDTO.isWarehouse());

        DeliveryPoint updatedPoint = deliveryPointRepository.save(point);
        return ResponseEntity.ok(new DeliveryPointDTO(
            updatedPoint.getId(),
            updatedPoint.getName(),
            updatedPoint.getAddress(),
            updatedPoint.getLatitude(),
            updatedPoint.getLongitude(),
            updatedPoint.isWarehouse()
        ));
    }

    @GetMapping("/analytics")
    public ResponseEntity<DeliveryAnalyticsDTO> getDeliveryAnalytics(
            @RequestParam String timeRange) {
        DeliveryAnalyticsDTO analytics = deliveryService.getDeliveryAnalytics(timeRange);
        return ResponseEntity.ok(analytics);
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> exportDeliveryData(
            @RequestParam String timeRange,
            @RequestParam String format) {
        byte[] exportData = deliveryService.exportDeliveryData(timeRange, format);
        return ResponseEntity.ok()
            .header("Content-Type", "application/octet-stream")
            .header("Content-Disposition", "attachment; filename=delivery_data." + format)
            .body(exportData);
    }

    // Get all pending orders for delivery optimization
    @GetMapping("/pending-orders-for-delivery")
    public ResponseEntity<List<OrderForDeliveryDTO>> getPendingOrdersForDelivery() {
        List<OrderForDeliveryDTO> pendingOrders = deliveryService.getPendingOrdersForDelivery();
        return ResponseEntity.ok(pendingOrders);
    }

    // Save a planned delivery route
    @PostMapping("/save-route")
    public ResponseEntity<DeliveryRoute> savePlannedRoute(@RequestBody SaveRouteRequestDTO request) {
        try {
            DeliveryRoute savedRoute = deliveryService.saveOptimizedRoute(request);
            return ResponseEntity.status(HttpStatus.CREATED).body(savedRoute);
        } catch (Exception e) {
            System.err.println("Error saving planned route: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(null);
        }
    }

    @GetMapping("/warehouses")
    public ResponseEntity<List<DeliveryPointDTO>> getWarehouses() {
        List<DeliveryPoint> points = deliveryPointRepository.findAll();
        List<DeliveryPointDTO> dtos = points.stream()
            .map(dp -> new DeliveryPointDTO(
                dp.getId(),
                dp.getName(),
                dp.getAddress(),
                dp.getLatitude(),
                dp.getLongitude(),
                dp.isWarehouse()
            ))
            .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }
}
