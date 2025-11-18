package com.project.warehouseManagement.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.project.warehouseManagement.model.StorageUnit;

import java.util.List;

@Repository
public interface StorageUnitRepository extends JpaRepository<StorageUnit, Long> {
    List<StorageUnit> findByZone(String zone);
    List<StorageUnit> findByAvailable(boolean available);
    
    @Query("SELECT s FROM StorageUnit s WHERE s.available = true AND s.maxWeight - s.currentWeight >= ?1 AND s.maxVolume - s.currentVolume >= ?2")
    List<StorageUnit> findAvailableUnitsForProduct(double weight, double volume);

}
