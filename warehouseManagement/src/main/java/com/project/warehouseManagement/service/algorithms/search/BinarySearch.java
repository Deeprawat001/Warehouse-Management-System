package com.project.warehouseManagement.service.algorithms.search;


import org.springframework.stereotype.Component;

import com.project.warehouseManagement.model.Product;

import java.util.Comparator;
import java.util.List;

@Component
public class BinarySearch {
    
    /**
     * Binary search implementation for products by SKU
     * @param products Sorted list of products by SKU
     * @param sku SKU to search for
     * @return Index of product if found, -1 otherwise
     */
    public int searchBySku(List<Product> products, String sku) {
        // First sort the products by SKU
        products.sort(Comparator.comparing(Product::getSku));
        
        int left = 0;
        int right = products.size() - 1;
        
        while (left <= right) {
            int mid = left + (right - left) / 2;
            int comparison = products.get(mid).getSku().compareTo(sku);
            
            // Check if SKU is present at mid
            if (comparison == 0) {
                return mid;
            }
            
            // If SKU is greater, ignore left half
            if (comparison < 0) {
                left = mid + 1;
            } else {
                // If SKU is smaller, ignore right half
                right = mid - 1;
            }
        }
        
        // SKU not found
        return -1;
    }
    
    /**
     * Binary search implementation for products by ID
     * @param products Sorted list of products by ID
     * @param id ID to search for
     * @return Index of product if found, -1 otherwise
     */
    public int searchById(List<Product> products, Long id) {
        // First sort the products by ID
        products.sort(Comparator.comparing(Product::getId));
        
        int left = 0;
        int right = products.size() - 1;
        
        while (left <= right) {
            int mid = left + (right - left) / 2;
            long midId = products.get(mid).getId();
            
            // Check if ID is present at mid
            if (midId == id) {
                return mid;
            }
            
            // If ID is greater, ignore left half
            if (midId < id) {
                left = mid + 1;
            } else {
                // If ID is smaller, ignore right half
                right = mid - 1;
            }
        }
        
        // ID not found
        return -1;
    }
}
