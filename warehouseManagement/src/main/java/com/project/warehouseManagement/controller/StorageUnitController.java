package com.project.warehouseManagement.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.project.warehouseManagement.model.StorageUnit;
import com.project.warehouseManagement.repository.StorageUnitRepository;

import jakarta.validation.Valid;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/storage-units")
public class StorageUnitController {

    private final StorageUnitRepository storageUnitRepository;

    public StorageUnitController(StorageUnitRepository storageUnitRepository) {
        this.storageUnitRepository = storageUnitRepository;
    }

    @GetMapping
    public ResponseEntity<List<StorageUnit>> getAllStorageUnits() {
        List<StorageUnit> storageUnits = storageUnitRepository.findAll();
        return ResponseEntity.ok(storageUnits);
    }

    @GetMapping("/{id}")
    public ResponseEntity<StorageUnit> getStorageUnitById(@PathVariable Long id) {
        Optional<StorageUnit> storageUnit = storageUnitRepository.findById(id);
        return storageUnit.map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/available")
    public ResponseEntity<List<StorageUnit>> getAvailableStorageUnits() {
        List<StorageUnit> availableUnits = storageUnitRepository.findByAvailable(true);
        return ResponseEntity.ok(availableUnits);
    }

    @GetMapping("/zone/{zone}")
    public ResponseEntity<List<StorageUnit>> getStorageUnitsByZone(@PathVariable String zone) {
        List<StorageUnit> units = storageUnitRepository.findByZone(zone);
        return ResponseEntity.ok(units);
    }

    @GetMapping("/suitable")
    public ResponseEntity<List<StorageUnit>> getSuitableStorageUnits(
            @RequestParam double weight, @RequestParam double volume) {
        List<StorageUnit> units = storageUnitRepository.findAvailableUnitsForProduct(weight, volume);
        return ResponseEntity.ok(units);
    }

    @PostMapping
    public ResponseEntity<StorageUnit> createStorageUnit(@Valid @RequestBody StorageUnit storageUnit) {
        StorageUnit savedUnit = storageUnitRepository.save(storageUnit);
        return new ResponseEntity<>(savedUnit, HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    public ResponseEntity<StorageUnit> updateStorageUnit(
            @PathVariable Long id, @Valid @RequestBody StorageUnit storageUnit) {
        if (!storageUnitRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        
        storageUnit.setId(id);
        StorageUnit updatedUnit = storageUnitRepository.save(storageUnit);
        return ResponseEntity.ok(updatedUnit);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteStorageUnit(@PathVariable Long id) {
        if (!storageUnitRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        
        storageUnitRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
