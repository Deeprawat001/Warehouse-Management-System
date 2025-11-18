package com.project.warehouseManagement.service.algorithms.storage;

import org.springframework.stereotype.Component;

import com.project.warehouseManagement.model.Product;
import com.project.warehouseManagement.model.StorageUnit;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
public class KnapSackAlgorithm {
    
    /**
     * Knapsack algorithm for optimizing storage of products
     * @param products List of products to store
     * @param storageUnit Storage unit to optimize
     * @return Map of product IDs to quantities that can be stored
     */
    public Map<Long, Integer> optimizeStorage(List<Product> products, StorageUnit storageUnit) {
        int n = products.size();
        double maxWeight = storageUnit.getMaxWeight() - storageUnit.getCurrentWeight();
        double maxVolume = storageUnit.getMaxVolume() - storageUnit.getCurrentVolume();
        
        // Convert to integers for DP (multiplied by 100 to handle decimal places)
        int[] weights = new int[n];
        int[] volumes = new int[n];
        int[] values = new int[n]; // Using price as value
        int maxWeightInt = (int)(maxWeight * 100);
        int maxVolumeInt = (int)(maxVolume * 100);
        
        for (int i = 0; i < n; i++) {
            Product p = products.get(i);
            weights[i] = (int)(p.getWeight() * 100);
            volumes[i] = (int)(p.getVolume() * 100);
            values[i] = (int)(p.getPrice() * 100);
        }
        
        // 3D DP array for weight, volume, and product count constraints
        int[][][] dp = new int[n + 1][maxWeightInt + 1][maxVolumeInt + 1];
        
        // Fill the dp array
        for (int i = 1; i <= n; i++) {
            for (int w = 0; w <= maxWeightInt; w++) {
                for (int v = 0; v <= maxVolumeInt; v++) {
                    // If current item can't be included
                    if (weights[i - 1] > w || volumes[i - 1] > v) {
                        dp[i][w][v] = dp[i - 1][w][v];
                    } else {
                        // Max of including or excluding current item
                        dp[i][w][v] = Math.max(dp[i - 1][w][v],
                                dp[i - 1][w - weights[i - 1]][v - volumes[i - 1]] + values[i - 1]);
                    }
                }
            }
        }
        
        // Backtrack to find which items to include
        Map<Long, Integer> result = new HashMap<>();
        int remainingWeight = maxWeightInt;
        int remainingVolume = maxVolumeInt;
        
        for (int i = n; i > 0; i--) {
            if (remainingWeight >= weights[i - 1] && remainingVolume >= volumes[i - 1] &&
                    dp[i][remainingWeight][remainingVolume] != dp[i - 1][remainingWeight][remainingVolume]) {
                // Include this item
                Long productId = products.get(i - 1).getId();
                result.put(productId, result.getOrDefault(productId, 0) + 1);
                
                // Update remaining capacity
                remainingWeight -= weights[i - 1];
                remainingVolume -= volumes[i - 1];
                
                // Check if we can fit more of the same item
                i++; // Recheck the same item
            }
        }
        
        return result;
    }
    
    /**
     * Multi-bin knapsack optimization for multiple storage units
     * @param products List of products to store
     * @param storageUnits List of available storage units
     * @return Map of storage unit IDs to maps of product IDs and quantities
     */
    public Map<Long, Map<Long, Integer>> optimizeMultipleStorage(List<Product> products, List<StorageUnit> storageUnits) {
        Map<Long, Map<Long, Integer>> allocationMap = new HashMap<>();
        List<Product> remainingProducts = new ArrayList<>(products);
        
        // Sort storage units by capacity (largest first)
        storageUnits.sort((a, b) -> Double.compare(
                (b.getMaxWeight() - b.getCurrentWeight()) * (b.getMaxVolume() - b.getCurrentVolume()),
                (a.getMaxWeight() - a.getCurrentWeight()) * (a.getMaxVolume() - a.getCurrentVolume())
        ));
        
        // Allocate products to storage units
        for (StorageUnit unit : storageUnits) {
            if (remainingProducts.isEmpty()) {
                break;
            }
            
            // Optimize storage for this unit
            Map<Long, Integer> allocation = optimizeStorage(remainingProducts, unit);
            
            if (!allocation.isEmpty()) {
                allocationMap.put(unit.getId(), allocation);
                
                // Remove allocated products from remaining list
                List<Product> stillRemaining = new ArrayList<>();
                for (Product product : remainingProducts) {
                    int allocated = allocation.getOrDefault(product.getId(), 0);
                    if (allocated > 0) {
                        // If we allocated some but not all, create a new product with remaining quantity
                        if (allocated < product.getQuantity()) {
                            Product remainingProduct = new Product();
                            remainingProduct.setId(product.getId());
                            remainingProduct.setName(product.getName());
                            remainingProduct.setSku(product.getSku());
                            remainingProduct.setCategory(product.getCategory());
                            remainingProduct.setWeight(product.getWeight());
                            remainingProduct.setVolume(product.getVolume());
                            remainingProduct.setQuantity(product.getQuantity() - allocated);
                            remainingProduct.setPrice(product.getPrice());
                            stillRemaining.add(remainingProduct);
                        }
                    } else {
                        // Not allocated at all, keep in remaining list
                        stillRemaining.add(product);
                    }
                }
                remainingProducts = stillRemaining;
            }
        }
        
        return allocationMap;
    }
}
