package com.project.warehouseManagement.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.warehouseManagement.model.Order;
import com.project.warehouseManagement.model.OrderItem;
import com.project.warehouseManagement.model.Product;
import com.project.warehouseManagement.model.dto.OrderDto;
import com.project.warehouseManagement.model.dto.OrderItemDto;
import com.project.warehouseManagement.repository.OrderItemRepository;
import com.project.warehouseManagement.repository.OrderRepository;
import com.project.warehouseManagement.repository.ProductRepository;
import com.project.warehouseManagement.service.algorithms.priority.OrderPriorityQueue;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Queue;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class OrderService {
    
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final ProductRepository productRepository;
    private final InventoryService inventoryService;
    private final OrderPriorityQueue orderPriorityQueue;
    
    
    public OrderService(
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            ProductRepository productRepository,
            InventoryService inventoryService,
            OrderPriorityQueue orderPriorityQueue) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.productRepository = productRepository;
        this.inventoryService = inventoryService;
        this.orderPriorityQueue = orderPriorityQueue;
    }
    
    /**
     * Create a new order
     */
    @Transactional
    public Order createOrder(OrderDto orderDto) {
        Order order = new Order();
        order.setOrderNumber(generateOrderNumber());
        order.setCustomerName(orderDto.getCustomerName());
        order.setCustomerAddress(orderDto.getCustomerAddress());
        order.setStatus("PENDING");
        order.setPriority(determinePriority(orderDto));
        order.setOrderDate(LocalDateTime.now());
        order.setDueDate(orderDto.getDueDate());
        
        Order savedOrder = orderRepository.save(order);
        
        // Add order items
        List<OrderItem> orderItems = new ArrayList<>();
        for (OrderItemDto itemDto : orderDto.getItems()) {
            Product product = productRepository.findById(itemDto.getProductId())
                    .orElseThrow(() -> new RuntimeException("Product not found"));
            
            OrderItem orderItem = new OrderItem();
            orderItem.setOrder(savedOrder);
            orderItem.setProduct(product);
            orderItem.setQuantity(itemDto.getQuantity());
            orderItem.setUnitPrice(product.getPrice());
            
            orderItems.add(orderItemRepository.save(orderItem));
        }
        
        savedOrder.setItems(orderItems);
        return savedOrder;
    }
    
    /**
     * Process orders based on priority queue
     */
    @Transactional
    public List<Order> processOrders() {
        List<Order> pendingOrders = orderRepository.findByStatus("PENDING");
        List<Order> processedOrders = new ArrayList<>();
        
        // Prioritize orders using our priority queue algorithm
        Queue<Order> prioritizedOrders = orderPriorityQueue.prioritizeOrders(pendingOrders);
        
        // Process orders in priority order
        while (!prioritizedOrders.isEmpty()) {
            Order order = prioritizedOrders.poll();
            
            try {
                // Check inventory and process order
                boolean canFulfill = true;
                for (OrderItem item : order.getItems()) {
                    int availableInventory = inventoryService.getTotalInventory(item.getProduct().getId());
                    if (availableInventory < item.getQuantity()) {
                        canFulfill = false;
                        break;
                    }
                }
                
                if (canFulfill) {
                    // Update inventory
                    for (OrderItem item : order.getItems()) {
                        inventoryService.removeInventory(item.getProduct().getId(), item.getQuantity());
                    }
                    
                    // Update order status
                    order.setStatus("PROCESSING");
                    orderRepository.save(order);
                    processedOrders.add(order);
                }
            } catch (Exception e) {
                // Log error and continue with next order
                System.err.println("Error processing order " + order.getOrderNumber() + ": " + e.getMessage());
            }
        }
        
        return processedOrders;
    }
    
    /**
     * Get prioritized list of orders
     */
    public List<Order> getPrioritizedOrders() {
        List<Order> pendingOrders = orderRepository.findByStatus("PENDING");
        Queue<Order> priorityQueue = orderPriorityQueue.prioritizeOrders(pendingOrders);
        
        List<Order> result = new ArrayList<>();
        while (!priorityQueue.isEmpty()) {
            result.add(priorityQueue.poll());
        }
        
        return result;
    }
    
    /**
     * Generate a unique order number
     */
    private String generateOrderNumber() {
        return "ORD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }
    
    /**
     * Determine order priority based on various factors
     */
    private int determinePriority(OrderDto orderDto) {
        int priority = 1; // Default priority
        
        // If due date is very soon (less than 3 days from now), increase priority
        if (orderDto.getDueDate() != null) {
            long daysUntilDue = java.time.temporal.ChronoUnit.DAYS.between(LocalDateTime.now(), orderDto.getDueDate());
            if (daysUntilDue <= 1) {
                priority += 3; // Urgent
            } else if (daysUntilDue <= 3) {
                priority += 2; // High priority
            }
        }
        
        return priority;
    }
    
    /**
     * Update order status
     */
    @Transactional
    public Order updateOrderStatus(Long orderId, String status) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));
        
        order.setStatus(status);
        return orderRepository.save(order);
    }
}
