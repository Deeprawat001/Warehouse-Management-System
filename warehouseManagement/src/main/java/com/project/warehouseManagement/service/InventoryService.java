package com.project.warehouseManagement.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.warehouseManagement.model.InventoryItem;
import com.project.warehouseManagement.model.Product;
import com.project.warehouseManagement.model.StorageUnit;
import com.project.warehouseManagement.repository.InventoryItemRepository;
import com.project.warehouseManagement.repository.ProductRepository;
import com.project.warehouseManagement.repository.StorageUnitRepository;
import com.project.warehouseManagement.service.algorithms.search.BinarySearch;
import com.project.warehouseManagement.service.algorithms.search.MergeSort;
import com.project.warehouseManagement.service.algorithms.storage.GreedyStorageAlgorithm;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class InventoryService {
    
    private final ProductRepository productRepository;
    private final StorageUnitRepository storageUnitRepository;
    private final InventoryItemRepository inventoryItemRepository;
    private final BinarySearch binarySearch;
    private final MergeSort mergeSort;
    private final GreedyStorageAlgorithm greedyStorageAlgorithm;
    
    public InventoryService(
            ProductRepository productRepository,
            StorageUnitRepository storageUnitRepository,
            InventoryItemRepository inventoryItemRepository,
            BinarySearch binarySearch,
            MergeSort mergeSort,
            GreedyStorageAlgorithm greedyStorageAlgorithm) {
        this.productRepository = productRepository;
        this.storageUnitRepository = storageUnitRepository;
        this.inventoryItemRepository = inventoryItemRepository;
        this.binarySearch = binarySearch;
        this.mergeSort = mergeSort;
        this.greedyStorageAlgorithm = greedyStorageAlgorithm;
    }
    
    /**
     * Find a product by SKU from the inventory
     */
    public Product findProductBySku(String sku) {
        // First check the database
        Optional<Product> product = productRepository.findBySku(sku);
        if (product.isPresent()) {
            return product.get();
        }
        
        // If not found in DB, show on dashboard
        List<Product> allProducts = productRepository.findAll();
        allProducts = mergeSort.sort(allProducts, Comparator.comparing(Product::getSku));
        
        int index = binarySearch.searchBySku(allProducts, sku);
        if (index >= 0) {
            return allProducts.get(index);
        }
        
        return null;
    }
    
    /**
     * Get total inventory for a product across all storage units
     */
    public int getTotalInventory(Long productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Product not found"));
        
        Integer totalQuantity = inventoryItemRepository.getTotalQuantityByProduct(product);
        return totalQuantity != null ? totalQuantity : 0;
    }
    
    /**
     * Add new inventory for a product
     */
    @Transactional
    public InventoryItem addInventory(Long productId, Long storageUnitId, int quantity) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Product not found"));
        
        StorageUnit storageUnit = storageUnitRepository.findById(storageUnitId)
                .orElseThrow(() -> new RuntimeException("Storage unit not found"));
        
        // Check if storage unit has enough capacity
        double totalWeight = product.getWeight() * quantity;
        double totalVolume = product.getVolume() * quantity;
        
        if (storageUnit.getCurrentWeight() + totalWeight > storageUnit.getMaxWeight() ||
                storageUnit.getCurrentVolume() + totalVolume > storageUnit.getMaxVolume()) {
            throw new RuntimeException("Storage unit does not have enough capacity");
        }
        
        // Update or create inventory item
        Optional<InventoryItem> existingItem = inventoryItemRepository
                .findByProductAndStorageUnit(product, storageUnit);
        
        InventoryItem inventoryItem;
        if (existingItem.isPresent()) {
            inventoryItem = existingItem.get();
            inventoryItem.setQuantity(inventoryItem.getQuantity() + quantity);
        } else {
            inventoryItem = new InventoryItem();
            inventoryItem.setProduct(product);
            inventoryItem.setStorageUnit(storageUnit);
            inventoryItem.setQuantity(quantity);
        }
        
        // Update storage unit capacity
        storageUnit.setCurrentWeight(storageUnit.getCurrentWeight() + totalWeight);
        storageUnit.setCurrentVolume(storageUnit.getCurrentVolume() + totalVolume);
        storageUnitRepository.save(storageUnit);
        
        return inventoryItemRepository.save(inventoryItem);
    }
    
    /**
     * Find optimal storage units for a list of products using the greedy knapsack algorithm
     */
    public List<StorageUnit> findOptimalStorageUnits(List<Long> productIds) {
        List<Product> products = productRepository.findAllById(productIds);
        List<StorageUnit> availableUnits = storageUnitRepository.findByAvailable(true);
        
        // Use greedy algorithm to find optimal storage assignments
        return greedyStorageAlgorithm.optimizeStorage(products, availableUnits)
                .keySet().stream().collect(Collectors.toList());
    }
    
    /**
     * Remove inventory when fulfilling orders
     */
    @Transactional
    public void removeInventory(Long productId, int quantity) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Product not found"));
        
        int remainingToRemove = quantity;
        List<InventoryItem> items = inventoryItemRepository.findByProduct(product);
        
        for (InventoryItem item : items) {
            StorageUnit unit = item.getStorageUnit();
            
            if (item.getQuantity() <= remainingToRemove) {
                // Remove all of this item
                remainingToRemove -= item.getQuantity();
                
                // Update storage unit capacity
                unit.setCurrentWeight(unit.getCurrentWeight() - (product.getWeight() * item.getQuantity()));
                unit.setCurrentVolume(unit.getCurrentVolume() - (product.getVolume() * item.getQuantity()));
                storageUnitRepository.save(unit);
                
                inventoryItemRepository.delete(item);
            } else {
                // Remove part of this item
                item.setQuantity(item.getQuantity() - remainingToRemove);
                
                // Update storage unit capacity
                unit.setCurrentWeight(unit.getCurrentWeight() - (product.getWeight() * remainingToRemove));
                unit.setCurrentVolume(unit.getCurrentVolume() - (product.getVolume() * remainingToRemove));
                storageUnitRepository.save(unit);
                
                inventoryItemRepository.save(item);
                remainingToRemove = 0;
            }
            
            if (remainingToRemove == 0) {
                break;
            }
        }
        
        if (remainingToRemove > 0) {
            throw new RuntimeException("Not enough inventory available");
        }
    }
}
