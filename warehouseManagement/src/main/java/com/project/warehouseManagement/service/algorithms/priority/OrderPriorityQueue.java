package com.project.warehouseManagement.service.algorithms.priority;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.PriorityQueue;
import java.util.Queue;

import org.springframework.stereotype.Component;

import com.project.warehouseManagement.model.Order;

@Component
public class OrderPriorityQueue {
    
    /**
     * Creates a priority queue of orders based on custom priority criteria
     * @param orders List of orders to prioritize
     * @return Priority queue of orders
     */
    public Queue<Order> prioritizeOrders(List<Order> orders) {
        // Create a priority queue with custom comparator
        Queue<Order> priorityQueue = new PriorityQueue<>(createOrderComparator());
        priorityQueue.addAll(orders);
        return priorityQueue;
    }
    
    /**
     * Creates a comparator for order prioritization based on multiple criteria:
     * 1. Explicit priority level (higher numbers are higher priority)
     * 2. Due date proximity (closer due dates are higher priority)
     * 3. Order date (older orders are higher priority)
     */
    private Comparator<Order> createOrderComparator() {
        return (o1, o2) -> {
            // First compare by explicit priority (higher priority comes first)
            int priorityComparison = Integer.compare(o2.getPriority(), o1.getPriority());
            if (priorityComparison != 0) {
                return priorityComparison;
            }
            
            // Then compare by due date proximity (if due dates exist)
            if (o1.getDueDate() != null && o2.getDueDate() != null) {
                LocalDateTime now = LocalDateTime.now();
                long days1 = ChronoUnit.DAYS.between(now, o1.getDueDate());
                long days2 = ChronoUnit.DAYS.between(now, o2.getDueDate());
                
                // Orders with closer due dates come first
                int dueComparison = Long.compare(days1, days2);
                if (dueComparison != 0) {
                    return dueComparison;
                }
            } else if (o1.getDueDate() != null) {
                // If only o1 has a due date, it comes first
                return -1;
            } else if (o2.getDueDate() != null) {
                // If only o2 has a due date, it comes first
                return 1;
            }
            
            // Finally, compare by order date (older orders come first)
            return o1.getOrderDate().compareTo(o2.getOrderDate());
        };
    }
}
