package com.project.warehouseManagement.model.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;


@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProductDto {
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public @NotBlank(message = "Product name is required") String getName() {
        return name;
    }

    public void setName(@NotBlank(message = "Product name is required") String name) {
        this.name = name;
    }

    public @NotBlank(message = "SKU is required") String getSku() {
        return sku;
    }

    public void setSku(@NotBlank(message = "SKU is required") String sku) {
        this.sku = sku;
    }

    public @NotBlank(message = "Category is required") String getCategory() {
        return category;
    }

    public void setCategory(@NotBlank(message = "Category is required") String category) {
        this.category = category;
    }

    public @NotNull(message = "Weight is required") @Min(value = 0, message = "Weight must be positive") Double getWeight() {
        return weight;
    }

    public void setWeight(@NotNull(message = "Weight is required") @Min(value = 0, message = "Weight must be positive") Double weight) {
        this.weight = weight;
    }

    public @NotNull(message = "Volume is required") @Min(value = 0, message = "Volume must be positive") Double getVolume() {
        return volume;
    }

    public void setVolume(@NotNull(message = "Volume is required") @Min(value = 0, message = "Volume must be positive") Double volume) {
        this.volume = volume;
    }

    public @NotNull(message = "Quantity is required") @Min(value = 0, message = "Quantity must be positive") Integer getQuantity() {
        return quantity;
    }

    public void setQuantity(@NotNull(message = "Quantity is required") @Min(value = 0, message = "Quantity must be positive") Integer quantity) {
        this.quantity = quantity;
    }

    public @NotNull(message = "Price is required") @Min(value = 0, message = "Price must be positive") Double getPrice() {
        return price;
    }

    public void setPrice(@NotNull(message = "Price is required") @Min(value = 0, message = "Price must be positive") Double price) {
        this.price = price;
    }

    private Long id;
    
    @NotBlank(message = "Product name is required")
    private String name;
    
    @NotBlank(message = "SKU is required")
    private String sku;
    
    @NotBlank(message = "Category is required")
    private String category;
    
    @NotNull(message = "Weight is required")
    @Min(value = 0, message = "Weight must be positive")
    private Double weight;
    
    @NotNull(message = "Volume is required")
    @Min(value = 0, message = "Volume must be positive")
    private Double volume;
    
    @NotNull(message = "Quantity is required")
    @Min(value = 0, message = "Quantity must be positive")
    private Integer quantity;
    
    @NotNull(message = "Price is required")
    @Min(value = 0, message = "Price must be positive")
    private Double price;
}
