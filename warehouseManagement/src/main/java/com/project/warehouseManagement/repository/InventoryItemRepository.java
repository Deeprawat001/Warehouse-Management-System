package com.project.warehouseManagement.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.project.warehouseManagement.model.InventoryItem;
import com.project.warehouseManagement.model.Product;
import com.project.warehouseManagement.model.StorageUnit;

import java.util.List;
import java.util.Optional;

@Repository
public interface InventoryItemRepository extends JpaRepository<InventoryItem, Long> {
    List<InventoryItem> findByProduct(Product product);
    List<InventoryItem> findByStorageUnit(StorageUnit storageUnit);
    Optional<InventoryItem> findByProductAndStorageUnit(Product product, StorageUnit storageUnit);
    
    @Query("SELECT SUM(i.quantity) FROM InventoryItem i WHERE i.product = ?1")
    Integer getTotalQuantityByProduct(Product product);
}