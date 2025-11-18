package com.project.warehouseManagement.service.algorithms.search;

import org.springframework.stereotype.Component;

import com.project.warehouseManagement.model.Product;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
public class ProductHashMap {
    
    /**
     * Creates a hash map of products by SKU for constant-time lookups
     * @param products List of products
     * @return Map of SKU to product index
     */
    public Map<String, Integer> createSkuHashMap(List<Product> products) {
        Map<String, Integer> skuMap = new HashMap<>();
        
        for (int i = 0; i < products.size(); i++) {
            skuMap.put(products.get(i).getSku(), i);
        }
        
        return skuMap;
    }
    
    /**
     * Creates a hash map of products by ID for constant-time lookups
     * @param products List of products
     * @return Map of product ID to product index
     */
    public Map<Long, Integer> createIdHashMap(List<Product> products) {
        Map<Long, Integer> idMap = new HashMap<>();
        
        for (int i = 0; i < products.size(); i++) {
            idMap.put(products.get(i).getId(), i);
        }
        
        return idMap;
    }
    
    /**
     * Find product by SKU using hash map
     * @param products List of products
     * @param sku SKU to search for
     * @return Index of product if found, -1 otherwise
     */
    public int findBySku(List<Product> products, String sku) {
        Map<String, Integer> skuMap = createSkuHashMap(products);
        return skuMap.getOrDefault(sku, -1);
    }
    
    /**
     * Find product by ID using hash map
     * @param products List of products
     * @param id ID to search for
     * @return Index of product if found, -1 otherwise
     */
    public int findById(List<Product> products, Long id) {
        Map<Long, Integer> idMap = createIdHashMap(products);
        return idMap.getOrDefault(id, -1);
    }
}
