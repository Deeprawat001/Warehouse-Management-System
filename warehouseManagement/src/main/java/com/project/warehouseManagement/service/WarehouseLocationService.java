package com.project.warehouseManagement.service;

import com.project.warehouseManagement.model.WarehouseLocation;
import com.project.warehouseManagement.repository.WarehouseLocationRepository;
import org.springframework.stereotype.Service;
import jakarta.annotation.PostConstruct;

import java.util.List;
import java.util.Optional;

@Service
public class WarehouseLocationService {

    private final WarehouseLocationRepository warehouseLocationRepository;

    public WarehouseLocationService(WarehouseLocationRepository warehouseLocationRepository) {
        this.warehouseLocationRepository = warehouseLocationRepository;
    }

    @PostConstruct
    public void initializeDefaultWarehouse() {
        if (warehouseLocationRepository.count() == 0) {
            WarehouseLocation defaultWarehouse = new WarehouseLocation(
                null, // ID will be generated
                "Main Warehouse Dehradun",
                "Subhash Nagar, Clement Town, Dehradun, Uttarakhand 248002",
                30.3185,
                78.0342
            );
            warehouseLocationRepository.save(defaultWarehouse);
            System.out.println("Default warehouse initialized.");
        }
    }

    public List<WarehouseLocation> getAllWarehouseLocations() {
        return warehouseLocationRepository.findAll();
    }

    public Optional<WarehouseLocation> getWarehouseLocationById(Long id) {
        return warehouseLocationRepository.findById(id);
    }

    public WarehouseLocation saveOrUpdateWarehouseLocation(WarehouseLocation warehouseLocation) {
        return warehouseLocationRepository.save(warehouseLocation);
    }

    public void deleteWarehouseLocation(Long id) {
        warehouseLocationRepository.deleteById(id);
    }
} 