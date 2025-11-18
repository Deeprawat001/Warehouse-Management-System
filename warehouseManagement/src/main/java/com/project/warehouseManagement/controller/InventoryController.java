package com.project.warehouseManagement.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.project.warehouseManagement.model.InventoryItem;
import com.project.warehouseManagement.model.StorageUnit;
import com.project.warehouseManagement.repository.InventoryItemRepository;
import com.project.warehouseManagement.service.InventoryService;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/inventory")
public class InventoryController {

    private final InventoryItemRepository inventoryItemRepository;
    private final InventoryService inventoryService;

    public InventoryController(
            InventoryItemRepository inventoryItemRepository,
            InventoryService inventoryService) {
        this.inventoryItemRepository = inventoryItemRepository;
        this.inventoryService = inventoryService;
    }

    @GetMapping
    public ResponseEntity<List<InventoryItem>> getAllInventoryItems() {
        List<InventoryItem> items = inventoryItemRepository.findAll();
        return ResponseEntity.ok(items);
    }

    @GetMapping("/{id}")
    public ResponseEntity<InventoryItem> getInventoryItemById(@PathVariable Long id) {
        Optional<InventoryItem> item = inventoryItemRepository.findById(id);
        return item.map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/add")
    public ResponseEntity<InventoryItem> addInventory(
            @RequestParam Long productId,
            @RequestParam Long storageUnitId,
            @RequestParam int quantity) {
        try {
            InventoryItem inventoryItem = inventoryService.addInventory(productId, storageUnitId, quantity);
            return new ResponseEntity<>(inventoryItem, HttpStatus.CREATED);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/remove")
    public ResponseEntity<Void> removeInventory(
            @RequestParam Long productId,
            @RequestParam int quantity) {
        try {
            inventoryService.removeInventory(productId, quantity);
            return ResponseEntity.ok().build();
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/optimal-storage")
    public ResponseEntity<List<StorageUnit>> findOptimalStorage(@RequestParam List<Long> productIds) {
        List<StorageUnit> optimalUnits = inventoryService.findOptimalStorageUnits(productIds);
        return ResponseEntity.ok(optimalUnits);
    }
}