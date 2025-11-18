// Base URLs for APIs
const API_BASE_URL = 'http://localhost:8080/api/orders';
const PRODUCTS_API_URL = 'http://localhost:8080/api/products';

// DOM Elements
const orderForm = document.getElementById('orderForm');
const orderItems = document.getElementById('orderItems');
const addItemBtn = document.getElementById('addItem');
const ordersTableBody = document.getElementById('ordersTableBody');
const updateStatusForm = document.getElementById('updateStatusForm');

// Order Dashboard Stats
const pendingOrdersCount = document.getElementById('pending-orders-count');
const processingOrdersCount = document.getElementById('processing-orders-count');
const deliveredOrdersCount = document.getElementById('delivered-orders-count');
const overdueOrdersCount = document.getElementById('overdue-orders-count');

// Buttons
const getAllOrdersBtn = document.getElementById('getAllOrders');
const getOverdueOrdersBtn = document.getElementById('getOverdueOrders');
const getPrioritizedOrdersBtn = document.getElementById('getPrioritizedOrders');
const filterByStatusBtn = document.getElementById('filterByStatus');
const searchByCustomerBtn = document.getElementById('searchByCustomer');
const findByOrderNumberBtn = document.getElementById('findByOrderNumber');

// Store products globally to avoid repeated API calls
let productsCache = [];

// Initialize WarehouseAlgorithms
const warehouseAlgorithms = new WarehouseAlgorithms();

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    loadProducts();
    fetchAllOrders();
    updateOrderStats();
});

/**
 * Order Stats and Counters
 */
function updateOrderStats() {
    // Get counts for different order statuses
    fetch(`${API_BASE_URL}/status/PENDING`)
        .then(response => response.json())
        .then(data => {
            pendingOrdersCount.textContent = `Pending: ${data.length}`;
        })
        .catch(error => console.error('Error fetching pending orders:', error));

    fetch(`${API_BASE_URL}/status/PROCESSING`)
        .then(response => response.json())
        .then(data => {
            processingOrdersCount.textContent = `Processing: ${data.length}`;
        })
        .catch(error => console.error('Error fetching processing orders:', error));

    fetch(`${API_BASE_URL}/status/DELIVERED`)
        .then(response => response.json())
        .then(data => {
            deliveredOrdersCount.textContent = `Delivered: ${data.length}`;
        })
        .catch(error => console.error('Error fetching delivered orders:', error));

    fetch(`${API_BASE_URL}/overdue`)
        .then(response => response.json())
        .then(data => {
            overdueOrdersCount.textContent = `Overdue: ${data.length}`;
        })
        .catch(error => console.error('Error fetching overdue orders:', error));
}

/**
 * Product Management
 */
function loadProducts() {
    // Show loading indicator
    const productSelects = document.querySelectorAll('.productId');
    productSelects.forEach(select => {
        // Clear existing options except the first one
        while (select.options.length > 1) {
            select.remove(1);
        }
        
        // Add loading option
        const loadingOption = document.createElement('option');
        loadingOption.textContent = 'Loading products...';
        loadingOption.disabled = true;
        select.appendChild(loadingOption);
    });
    
    // Fetch products from API
    fetch(PRODUCTS_API_URL)
        .then(response => {
            if (!response.ok) {
                throw new Error('Failed to load products');
            }
            return response.json();
        })
        .then(products => {
            // Store products in cache
            productsCache = products;
            
            // Update all product dropdowns
            updateProductDropdowns();
        })
        .catch(error => {
            console.error('Error fetching products:', error);
            showNotification('Failed to load products: ' + error.message, 'error');
            
            // Update dropdowns with error message
            productSelects.forEach(select => {
                // Clear existing options except the first one
                while (select.options.length > 1) {
                    select.remove(1);
                }
                
                const errorOption = document.createElement('option');
                errorOption.textContent = 'Error loading products';
                errorOption.disabled = true;
                select.appendChild(errorOption);
            });
        });
}

function updateProductDropdowns() {
    const productSelects = document.querySelectorAll('.productId');
    
    productSelects.forEach(select => {
        // Clear existing options except the first one
        while (select.options.length > 1) {
            select.remove(1);
        }
        
        // Add product options
        productsCache.forEach(product => {
            const option = document.createElement('option');
            option.value = product.id;
            option.textContent = `${product.name} (${product.price.toFixed(2)})`;
            option.dataset.price = product.price;
            select.appendChild(option);
        });
    });
}

/**
 * Order Item Management
 */
addItemBtn.addEventListener('click', () => {
    const itemRow = document.createElement('div');
    itemRow.className = 'item-row';
    itemRow.innerHTML = `
        <select class="productId form-control" required>
            <option value="">Select Product</option>
        </select>
        <input type="number" class="quantity form-control" placeholder="Qty" min="1" required>
        <button type="button" class="btn btn-danger btn-sm item-remove">
            <i class="fas fa-times"></i>
        </button>
    `;
    orderItems.appendChild(itemRow);
    
    // Show remove buttons for all items when there's more than one
    const removeButtons = document.querySelectorAll('.item-remove');
    if (removeButtons.length > 1) {
        removeButtons.forEach(btn => btn.style.display = 'inline-block');
    }
    
    // Add event listener to remove button
    itemRow.querySelector('.item-remove').addEventListener('click', () => {
        orderItems.removeChild(itemRow);
        
        // Hide remove button if only one item remains
        const remainingButtons = document.querySelectorAll('.item-remove');
        if (remainingButtons.length <= 1) {
            remainingButtons[0].style.display = 'none';
        }
    });
    
    // Populate products for new select
    const newSelect = itemRow.querySelector('.productId');
    
    // Add product options using cached products
    if (productsCache.length > 0) {
        productsCache.forEach(product => {
            const option = document.createElement('option');
            option.value = product.id;
            option.textContent = `${product.name} (${product.price.toFixed(2)})`;
            option.dataset.price = product.price;
            newSelect.appendChild(option);
        });
    } else {
        // If cache is empty, try loading products again
        loadProducts();
    }
});

/**
 * Order CRUD Operations
 */
// Create new order
orderForm.addEventListener('submit', function(e) {
    const nameInput = document.getElementById('customerName');
    const addressInput = document.getElementById('customerAddress');
    const name = nameInput.value.trim();
    const address = addressInput.value.trim();

    // Name validation: only letters and spaces, at least one letter
    if (!/^[A-Za-z ]+$/.test(name) || name.replace(/[^A-Za-z]/g, '').length === 0) {
        e.preventDefault();
        showNotification('Please enter a valid customer name (letters and spaces only).', 'error');
        nameInput.focus();
        return false;
    }
    // Address validation: must contain at least one letter
    if (!/[A-Za-z]/.test(address)) {
        e.preventDefault();
        showNotification('Please enter a valid address (must contain at least one letter).', 'error');
        addressInput.focus();
        return false;
    }
    
    const itemElements = document.querySelectorAll('#orderItems .item-row');
    const items = [];
    
    itemElements.forEach(item => {
        const productSelect = item.querySelector('.productId');
        const productId = productSelect.value;
        const quantity = item.querySelector('.quantity').value;
        
        if (productId && quantity) {
            items.push({
                productId: parseInt(productId),
                quantity: parseInt(quantity)
            });
        }
    });
    
    const orderData = {
        customerName: document.getElementById('customerName').value,
        customerAddress: document.getElementById('customerAddress').value,
        priority: parseInt(document.getElementById('priority').value),
        dueDate: new Date(document.getElementById('dueDate').value).toISOString(),
        status: 'PENDING',
        items: items
    };
    
    // Send order to backend
    fetch(API_BASE_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(orderData)
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to create order');
        }
        return response.json();
    })
    .then(data => {
        showNotification('Order created successfully', 'success');
        orderForm.reset();
        closeAddOrderModal();
        
        // Refresh orders list and stats
        fetchAllOrders();
        updateOrderStats();
    })
    .catch(error => {
        console.error('Error creating order:', error);
        showNotification('Failed to create order: ' + error.message, 'error');
    });
});

// Update order status
updateStatusForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const orderId = document.getElementById('updateOrderId').value;
    const newStatus = document.getElementById('newStatus').value;
    
    console.log('Updating order status:', { orderId, newStatus });
    
    fetch(`${API_BASE_URL}/${orderId}/status?status=${newStatus}`, {
        method: 'PUT'
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to update status');
        }
        return response.json();
    })
    .then(data => {
        console.log('Order status updated successfully:', data);
        showNotification('Order status updated successfully', 'success');
        closeUpdateStatusModal();
        
        // Refresh orders list and stats
        fetchAllOrders();
        updateOrderStats();
        
        // Refresh dashboard if order is marked as delivered or processing
        if (newStatus === 'DELIVERED' || newStatus === 'PROCESSING') {
            console.log('Order marked as delivered or processing, refreshing dashboard...');
            if (typeof loadDashboardStats === 'function') {
                console.log('Calling loadDashboardStats...');
                loadDashboardStats();
            } else {
                console.error('loadDashboardStats function not found!');
            }
            if (typeof loadProducts === 'function') {
                console.log('Calling loadProducts...');
                loadProducts();
            } else {
                console.error('loadProducts function not found!');
            }
        }
    })
    .catch(error => {
        console.error('Error updating status:', error);
        showNotification('Failed to update status: ' + error.message, 'error');
    });
});

/**
 * Orders Fetching and Display
 */
// Fetch all orders
function fetchAllOrders() {
    ordersTableBody.innerHTML = '<tr><td colspan="7" class="loading-message">Loading orders...</td></tr>';
    
    fetch(API_BASE_URL)
    .then(response => response.json())
    .then(data => displayOrders(data))
    .catch(error => {
        console.error('Error fetching orders:', error);
        ordersTableBody.innerHTML = '<tr><td colspan="7" class="error-message">Failed to load orders</td></tr>';
    });
}

// Display orders in table
function displayOrders(orders) {
    if (!orders || orders.length === 0) {
        ordersTableBody.innerHTML = '<tr><td colspan="7" class="info-message">No orders found</td></tr>';
        return;
    }
    
    ordersTableBody.innerHTML = '';
    
    orders.forEach(order => {
        const row = document.createElement('tr');
        
        // Add class for overdue orders
        if (order.dueDate && new Date(order.dueDate) < new Date()) {
            row.classList.add('overdue');
        }
        
        // Add class based on status
        row.classList.add(`status-${order.status.toLowerCase()}`);
        
        row.innerHTML = `
            <td>${order.orderNumber}</td>
            <td>${order.customerName}</td>
            <td><span class="status-badge ${order.status.toLowerCase()}">${order.status}</span></td>
            <td>${formatDate(order.orderDate)}</td>
            <td>${formatDate(order.dueDate)}</td>
            <td><span class="priority-badge p${order.priority}">${order.priority}</span></td>
            <td class="actions">
                <button class="btn btn-info btn-sm viewDetails" title="View Details">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn btn-warning btn-sm updateStatus" title="Update Status">
                    <i class="fas fa-edit"></i>
                </button>
            </td>
        `;
        ordersTableBody.appendChild(row);
        
        // Add event listeners
        row.querySelector('.viewDetails').addEventListener('click', () => {
            showOrderDetails(order);
        });
        
        row.querySelector('.updateStatus').addEventListener('click', () => {
            showUpdateStatusModal(order.id, order.status);
        });
    });
}

// Format date
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString();
}

/**
 * Modal Management
 */
// Order Details Modal
function showOrderDetails(order) {
    const orderInfo = document.getElementById('orderInfo');
    const itemsTableBody = document.getElementById('itemsTableBody');
    
    orderInfo.innerHTML = `
        <div class="detail-row">
            <div class="detail-label">Order Number:</div>
            <div class="detail-value">${order.orderNumber}</div>
        </div>
        <div class="detail-row">
            <div class="detail-label">Customer:</div>
            <div class="detail-value">${order.customerName}</div>
        </div>
        <div class="detail-row">
            <div class="detail-label">Address:</div>
            <div class="detail-value">${order.customerAddress}</div>
        </div>
        <div class="detail-row">
            <div class="detail-label">Status:</div>
            <div class="detail-value"><span class="status-badge ${order.status.toLowerCase()}">${order.status}</span></div>
        </div>
        <div class="detail-row">
            <div class="detail-label">Order Date:</div>
            <div class="detail-value">${formatDate(order.orderDate)}</div>
        </div>
        <div class="detail-row">
            <div class="detail-label">Due Date:</div>
            <div class="detail-value">${formatDate(order.dueDate)}</div>
        </div>
        <div class="detail-row">
            <div class="detail-label">Priority:</div>
            <div class="detail-value"><span class="priority-badge p${order.priority}">${order.priority}</span></div>
        </div>
    `;
    
    itemsTableBody.innerHTML = '';
    
    if (!order.items || order.items.length === 0) {
        itemsTableBody.innerHTML = '<tr><td colspan="4" class="info-message">No items in this order</td></tr>';
    } else {
        order.items.forEach(item => {
            const row = document.createElement('tr');
            const total = item.quantity * item.unitPrice;
            
            row.innerHTML = `
                <td>${item.product ? item.product.name : 'Unknown Product'}</td>
                <td>${item.quantity}</td>
                <td>₹${item.unitPrice.toFixed(2)}</td>
                <td>₹${total.toFixed(2)}</td>
            `;
            
            itemsTableBody.appendChild(row);
        });
    }
    
    document.getElementById('order-details-modal').style.display = 'block';
}

function closeOrderDetailsModal() {
    document.getElementById('order-details-modal').style.display = 'none';
}

// Add Order Modal
function showAddOrderModal() {
    // Reset form
    orderForm.reset();
    
    // Clear items except first one
    const items = document.querySelectorAll('#orderItems .item-row');
    for (let i = 1; i < items.length; i++) {
        items[i].remove();
    }
    
    // Hide remove button for the first item
    const firstRemoveBtn = document.querySelector('#orderItems .item-remove');
    if (firstRemoveBtn) {
        firstRemoveBtn.style.display = 'none';
    }
    
    // Set default due date (7 days from now)
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 7);
    document.getElementById('dueDate').value = dueDate.toISOString().slice(0, 16);
    
    // Refresh products list if needed
    if (productsCache.length === 0) {
        loadProducts();
    } else {
        updateProductDropdowns();
    }
    
    // Show modal
    document.getElementById('add-order-modal').style.display = 'block';
}

function closeAddOrderModal() {
    document.getElementById('add-order-modal').style.display = 'none';
}

// Update Status Modal
function showUpdateStatusModal(orderId, currentStatus) {
    document.getElementById('updateOrderId').value = orderId;
    document.getElementById('newStatus').value = currentStatus;
    document.getElementById('update-status-modal').style.display = 'block';
}

function closeUpdateStatusModal() {
    document.getElementById('update-status-modal').style.display = 'none';
}

/**
 * Utility Functions
 */
function showNotification(message, type = 'info') {
    // Check if notification container exists, if not create it
    let notifContainer = document.getElementById('notification-container');
    if (!notifContainer) {
        notifContainer = document.createElement('div');
        notifContainer.id = 'notification-container';
        document.body.appendChild(notifContainer);
    }
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    // Add to container
    notifContainer.appendChild(notification);
    
    // Remove after timeout
    setTimeout(() => {
        notification.classList.add('fade-out');
        setTimeout(() => {
            notifContainer.removeChild(notification);
        }, 300);
    }, 3000);
}

/**
 * Event Listeners for Filter Buttons
 */
getAllOrdersBtn.addEventListener('click', fetchAllOrders);

getOverdueOrdersBtn.addEventListener('click', () => {
    ordersTableBody.innerHTML = '<tr><td colspan="7" class="loading-message">Loading overdue orders...</td></tr>';
    
    fetch(`${API_BASE_URL}/overdue`)
    .then(response => response.json())
    .then(data => displayOrders(data))
    .catch(error => {
        console.error('Error fetching overdue orders:', error);
        ordersTableBody.innerHTML = '<tr><td colspan="7" class="error-message">Failed to load orders</td></tr>';
    });
});

getPrioritizedOrdersBtn.addEventListener('click', () => {
    ordersTableBody.innerHTML = '<tr><td colspan="7" class="loading-message">Loading prioritized orders...</td></tr>';
    
    fetch(`${API_BASE_URL}/prioritized`)
    .then(response => response.json())
    .then(data => displayOrders(data))
    .catch(error => {
        console.error('Error fetching prioritized orders:', error);
        ordersTableBody.innerHTML = '<tr><td colspan="7" class="error-message">Failed to load orders</td></tr>';
    });
});

filterByStatusBtn.addEventListener('click', () => {
    const status = document.getElementById('orderStatus').value;
    
    if (!status) {
        fetchAllOrders();
        return;
    }
    
    ordersTableBody.innerHTML = '<tr><td colspan="7" class="loading-message">Loading filtered orders...</td></tr>';
    
    fetch(`${API_BASE_URL}/status/${status}`)
    .then(response => response.json())
    .then(data => displayOrders(data))
    .catch(error => {
        console.error('Error fetching orders by status:', error);
        ordersTableBody.innerHTML = '<tr><td colspan="7" class="error-message">Failed to load orders</td></tr>';
    });
});

searchByCustomerBtn.addEventListener('click', () => {
    const customerName = document.getElementById('searchCustomer').value;
    
    if (!customerName) {
        fetchAllOrders();
        return;
    }
    
    ordersTableBody.innerHTML = '<tr><td colspan="7" class="loading-message">Searching orders...</td></tr>';
    
    fetch(`${API_BASE_URL}/customer?name=${encodeURIComponent(customerName)}`)
    .then(response => response.json())
    .then(data => displayOrders(data))
    .catch(error => {
        console.error('Error searching orders by customer:', error);
        ordersTableBody.innerHTML = '<tr><td colspan="7" class="error-message">Failed to load orders</td></tr>';
    });
});

findByOrderNumberBtn.addEventListener('click', () => {
    const orderNumber = document.getElementById('orderNumber').value;
    
    if (!orderNumber) {
        fetchAllOrders();
        return;
    }
    
    ordersTableBody.innerHTML = '<tr><td colspan="7" class="loading-message">Finding order...</td></tr>';
    
    fetch(`${API_BASE_URL}/number/${encodeURIComponent(orderNumber)}`)
    .then(response => {
        if (!response.ok) {
            throw new Error('Order not found');
        }
        return response.json();
    })
    .then(data => displayOrders([data]))
    .catch(error => {
        console.error('Error finding order:', error);
        ordersTableBody.innerHTML = `<tr><td colspan="7" class="error-message">Order not found: ${orderNumber}</td></tr>`;
    });
});

// Add optimize picking button handler
document.getElementById('optimizePickingBtn').addEventListener('click', async () => {
    try {
        const selectedOrders = Array.from(document.querySelectorAll('input[name="orders"]:checked'))
            .map(checkbox => checkbox.value);

        if (selectedOrders.length === 0) {
            showToast('Please select at least one order', 'error');
            return;
        }

        // Get order items and storage units
        const orderItems = await fetchOrderItems(selectedOrders);
        const storageUnits = await fetchStorageUnits();

        // Get optimized picking sequence
        const pickingSequence = await warehouseAlgorithms.optimizeOrderPicking(orderItems, storageUnits);

        // Display picking sequence
        const pickingDiv = document.getElementById('pickingSequence');
        pickingDiv.innerHTML = '<h3>Optimized Picking Sequence</h3>';
        
        const sequenceList = document.createElement('ul');
        sequenceList.className = 'picking-sequence-list';

        pickingSequence.forEach((step, index) => {
            const stepItem = document.createElement('li');
            stepItem.className = 'picking-step';
            
            const unit = storageUnits.find(u => u.unitId === step.unitId);
            stepItem.innerHTML = `
                <h4>Step ${index + 1}: Storage Unit ${unit.unitId}</h4>
                <p>Location: Aisle ${unit.aisle}, Rack ${unit.rack}, Zone ${unit.zone}</p>
                <ul>
                    ${step.items.map(item => `
                        <li>
                            ${item.name} (SKU: ${item.sku})<br>
                            Quantity: ${item.quantity}<br>
                            Volume: ${item.volume.toFixed(2)} m³, 
                            Weight: ${item.weight.toFixed(2)} kg
                        </li>
                    `).join('')}
                </ul>
            `;
            
            sequenceList.appendChild(stepItem);
        });

        pickingDiv.appendChild(sequenceList);
    } catch (error) {
        console.error('Error optimizing picking sequence:', error);
        showToast('Failed to optimize picking sequence: ' + error.message, 'error');
    }
});

// Update fetchOrderItems function to include volume and weight
async function fetchOrderItems(orderIds) {
    try {
        const response = await fetch(`${API_BASE_URL}/orders/${orderIds.join(',')}/items`);
        if (!response.ok) {
            throw new Error('Failed to fetch order items');
        }
        return await response.json();
    } catch (error) {
        console.error('Error fetching order items:', error);
        throw error;
    }
}