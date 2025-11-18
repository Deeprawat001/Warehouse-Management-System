package com.project.warehouseManagement.service.algorithms.search;

import org.springframework.stereotype.Component;

import com.project.warehouseManagement.model.Product;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Component
public class MergeSort {
    
    /**
     * Merge sort algorithm for sorting products
     * @param products List of products to sort
     * @param comparator Comparator to use for sorting
     * @return Sorted list of products
     */
    public List<Product> sort(List<Product> products, Comparator<Product> comparator) {
        if (products.size() <= 1) {
            return products;
        }
        
        // Create a copy of the list to avoid modifying the original
        List<Product> result = new ArrayList<>(products);
        mergeSort(result, 0, result.size() - 1, comparator);
        return result;
    }
    
    private void mergeSort(List<Product> products, int left, int right, Comparator<Product> comparator) {
        if (left < right) {
            // Find the middle point
            int mid = left + (right - left) / 2;
            
            // Sort first and second halves
            mergeSort(products, left, mid, comparator);
            mergeSort(products, mid + 1, right, comparator);
            
            // Merge the sorted halves
            merge(products, left, mid, right, comparator);
        }
    }
    
    private void merge(List<Product> products, int left, int mid, int right, Comparator<Product> comparator) {
        // Calculate sizes of two subarrays to be merged
        int n1 = mid - left + 1;
        int n2 = right - mid;
        
        // Create temp arrays
        List<Product> leftArray = new ArrayList<>(n1);
        List<Product> rightArray = new ArrayList<>(n2);
        
        // Copy data to temp arrays
        for (int i = 0; i < n1; ++i) {
            leftArray.add(products.get(left + i));
        }
        for (int j = 0; j < n2; ++j) {
            rightArray.add(products.get(mid + 1 + j));
        }
        
        // Merge the temp arrays
        
        // Initial indexes of first and second subarrays
        int i = 0, j = 0;
        
        // Initial index of merged subarray
        int k = left;
        while (i < n1 && j < n2) {
            if (comparator.compare(leftArray.get(i), rightArray.get(j)) <= 0) {
                products.set(k, leftArray.get(i));
                i++;
            } else {
                products.set(k, rightArray.get(j));
                j++;
            }
            k++;
        }
        
        // Copy remaining elements of leftArray[] if any
        while (i < n1) {
            products.set(k, leftArray.get(i));
            i++;
            k++;
        }
        
        // Copy remaining elements of rightArray[] if any
        while (j < n2) {
            products.set(k, rightArray.get(j));
            j++;
            k++;
        }
    }
}
