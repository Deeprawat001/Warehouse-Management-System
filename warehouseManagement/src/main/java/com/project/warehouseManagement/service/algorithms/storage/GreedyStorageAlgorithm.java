package com.project.warehouseManagement.service.algorithms.storage;

import org.springframework.stereotype.Component;

import com.project.warehouseManagement.model.Product;
import com.project.warehouseManagement.model.StorageUnit;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Component
public class GreedyStorageAlgorithm {
    
    /**
     * Greedy algorithm for storage optimization based on product value density
     * (value per unit volume or weight)
     * 
     * @param products List of products to store
     * @param storageUnits List of available storage units
     * @return Map of storage units to lists of products assigned to them
     */
    public Map<StorageUnit, List<Product>> optimizeStorage(List<Product> products, List<StorageUnit> storageUnits) {
        Map<StorageUnit, List<Product>> assignments = new HashMap<>();
        Map<StorageUnit, Double> remainingWeight = new HashMap<>();
        Map<StorageUnit, Double> remainingVolume = new HashMap<>();
        
        // Initialize storage units with their available capacity
        for (StorageUnit unit : storageUnits) {
            assignments.put(unit, new ArrayList<>());
            remainingWeight.put(unit, unit.getMaxWeight() - unit.getCurrentWeight());
            remainingVolume.put(unit, unit.getMaxVolume() - unit.getCurrentVolume());
        }
        
        // Sort products by value density (price per unit volume) in descending order
        List<Product> sortedProducts = products.stream()
                .sorted(Comparator.comparing((Product p) -> p.getPrice() / p.getVolume()).reversed())
                .collect(Collectors.toList());
        
        // Assign products to storage units using greedy approach
        for (Product product : sortedProducts) {
            StorageUnit bestUnit = null;
            double bestFitScore = Double.MAX_VALUE;
            
            // Find the best storage unit for this product
            for (StorageUnit unit : storageUnits) {
                double unitRemainingWeight = remainingWeight.get(unit);
                double unitRemainingVolume = remainingVolume.get(unit);
                
                // Check if product fits in this unit
                if (product.getWeight() <= unitRemainingWeight && product.getVolume() <= unitRemainingVolume) {
                    // Calculate a fit score (lower is better) - how much capacity is wasted
                    double weightRatio = product.getWeight() / unitRemainingWeight;
                    double volumeRatio = product.getVolume() / unitRemainingVolume;
                    double fitScore = 2 - (weightRatio + volumeRatio); // Lower score means better fit
                    
                    if (fitScore < bestFitScore) {
                        bestFitScore = fitScore;
                        bestUnit = unit;
                    }
                }
            }
            
            // If a suitable storage unit was found, assign the product
            if (bestUnit != null) {
                assignments.get(bestUnit).add(product);
                remainingWeight.put(bestUnit, remainingWeight.get(bestUnit) - product.getWeight());
                remainingVolume.put(bestUnit, remainingVolume.get(bestUnit) - product.getVolume());
            }
        }
        
        return assignments;
    }
}