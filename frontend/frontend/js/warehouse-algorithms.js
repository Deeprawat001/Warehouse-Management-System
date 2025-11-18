// Warehouse Management System - Algorithm Integration
// This file handles API calls to the backend algorithms

class WarehouseAlgorithms {
    constructor() {
        this.API_BASE_URL = 'http://localhost:8080/api';
    }

    // Optimize storage allocation using Knapsack algorithm
    async optimizeStorageAllocation(products, storageUnits) {
        try {
            const response = await fetch(`${this.API_BASE_URL}/storage/optimize`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    products: products,
                    storageUnits: storageUnits
                })
            });

            if (!response.ok) {
                throw new Error('Failed to optimize storage allocation');
            }

            return await response.json();
        } catch (error) {
            console.error('Error optimizing storage:', error);
            throw error;
        }
    }

    // Find optimal delivery route using Dijkstra's algorithm
    async findOptimalRoute(allRoutes, source, destinations) {
        try {
            const response = await fetch(`${this.API_BASE_URL}/delivery/optimize-route`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    routes: allRoutes,
                    source: source,
                    destinations: destinations
                })
            });

            if (!response.ok) {
                throw new Error('Failed to find optimal route');
            }

            return await response.json();
        } catch (error) {
            console.error('Error finding optimal route:', error);
            throw error;
        }
    }

    // Optimize order picking sequence
    async optimizeOrderPicking(orderItems, storageUnits) {
        try {
            const response = await fetch(`${this.API_BASE_URL}/orders/optimize-picking`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    orderItems: orderItems,
                    storageUnits: storageUnits
                })
            });

            if (!response.ok) {
                throw new Error('Failed to optimize order picking');
            }

            return await response.json();
        } catch (error) {
            console.error('Error optimizing order picking:', error);
            throw error;
        }
    }

    // Calculate optimal batch size for delivery
    async calculateOptimalBatchSize(orders, vehicleCapacity) {
        try {
            const response = await fetch(`${this.API_BASE_URL}/delivery/optimize-batches`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    orders: orders,
                    vehicleCapacity: vehicleCapacity
                })
            });

            if (!response.ok) {
                throw new Error('Failed to calculate optimal batch size');
            }

            return await response.json();
        } catch (error) {
            console.error('Error calculating optimal batch size:', error);
            throw error;
        }
    }
}

// Export the algorithms handler
window.WarehouseAlgorithms = WarehouseAlgorithms; 