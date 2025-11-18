// Add API_BASE_URL for dashboard endpoints
const API_BASE_URL = 'http://localhost:8080/api/products';

// Initialize the dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', function () {
    initializeDashboard();
    setupEventListeners();
    // Start real-time updates
    startRealTimeUpdates();
});

// Initialize dashboard components
async function initializeDashboard() {
    try {
        await Promise.all([
            loadDashboardStats(),
            loadProducts(),
            loadCategories()
        ]);
    } catch (error) {
        console.error("Failed to initialize dashboard:", error);
        showErrorNotification("Could not load dashboard data");
    }
}

// Set up event listeners
function setupEventListeners() {
    // Search functionality with debounce
    let searchTimeout;
    document.getElementById('product-search').addEventListener('input', function () {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(filterProducts, 300);
    });

    // Category filter
    document.getElementById('product-category').addEventListener('change', filterProducts);

    // Add keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        // Ctrl/Cmd + F to focus search
        if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
            e.preventDefault();
            document.getElementById('product-search').focus();
        }
        // Esc to close modals
        if (e.key === 'Escape') {
            closeAllModals();
        }
    });
}

// Set up real-time updates
function startRealTimeUpdates() {
    // Update stats every 10 seconds
    setInterval(loadDashboardStats, 10000);
    
    // Update products every 10 seconds
    setInterval(loadProducts, 10000);
}

// Load dashboard statistics with enhanced error handling
async function loadDashboardStats() {
    console.log('Loading dashboard stats...');
    try {
        // Get total items and low stock from products
        const productsRes = await fetchWithAuth(`http://localhost:8080/api/products`);
        if (!productsRes.ok) throw new Error('Failed to fetch products');
        const products = await productsRes.json();
        console.log('Fetched products:', products);
        
        // Calculate statistics
        const totalItems = products.reduce((sum, product) => sum + product.quantity, 0);
        const lowStockItems = products.filter(product => product.quantity <= 5).length;
        console.log('Calculated stats:', { totalItems, lowStockItems });
        
        // Get pending orders
        const ordersRes = await fetchWithAuth(`http://localhost:8080/api/orders`);
        if (!ordersRes.ok) throw new Error('Failed to fetch orders');
        const orders = await ordersRes.json();
        const pendingOrders = orders.filter(order => order.status === 'PENDING').length;
        console.log('Pending orders:', pendingOrders);
        
        // Update dashboard cards with animation
        updateDashboardCards({
            totalItems,
            lowStockItems,
            pendingOrders
        });
        console.log('Dashboard cards updated');
    } catch (error) {
        console.error("Failed to load dashboard stats:", error);
        showErrorNotification("Could not load dashboard statistics");
    }
}

// Update dashboard cards with animations
function updateDashboardCards(data) {
    const cards = {
        'total-items': {
            value: data.totalItems,
            label: 'Total Items',
            icon: 'fa-boxes'
        },
        'low-stock': {
            value: data.lowStockItems,
            label: 'Low Stock Items',
            icon: 'fa-exclamation-triangle'
        },
        'pending-orders': {
            value: data.pendingOrders,
            label: 'Pending Orders',
            icon: 'fa-clock'
        }
    };

    Object.entries(cards).forEach(([id, info]) => {
        const card = document.getElementById(id);
        if (card) {
            card.classList.add('updating');
            setTimeout(() => {
                card.innerHTML = `
                    <div class="card-icon">
                        <i class="fas ${info.icon}"></i>
                    </div>
                    <div class="card-content">
                        <div class="card-value">${info.value}</div>
                        <div class="card-label">${info.label}</div>
                    </div>
                `;
                card.classList.remove('updating');
            }, 300);
        }
    });
}

// Load products with enhanced error handling and loading states
async function loadProducts() {
    console.log('Loading products...');
    const container = document.getElementById('product-container');
    container.innerHTML = '<div class="loading">Loading products...</div>';

    try {
        const res = await fetchWithAuth(`http://localhost:8080/api/products`);
        if (!res.ok) throw new Error('Failed to fetch products');
        
        allProducts = await res.json();
        console.log('Fetched products:', allProducts);
        displayProducts(allProducts);
        console.log('Products displayed');
    } catch (error) {
        console.error("Failed to load products:", error);
        container.innerHTML = `
            <div class="error-message">
                <i class="fas fa-exclamation-circle"></i>
                <p>Failed to load products. Please try again later.</p>
                <button class="btn btn-secondary" onclick="loadProducts()">
                    <i class="fas fa-sync"></i> Retry
                </button>
            </div>
        `;
    }
}

// Load categories with enhanced error handling
async function loadCategories() {
    try {
        const res = await fetchWithAuth(`${API_BASE_URL}/categories`);
        if (!res.ok) throw new Error('Failed to fetch categories');
        
        const categories = await res.json();
        updateCategorySelect(categories);
    } catch (error) {
        console.error("Failed to load categories:", error);
        showErrorNotification("Could not load categories");
    }
}

// Update category select with enhanced UI
function updateCategorySelect(categories) {
    const select = document.getElementById('product-category');
    select.innerHTML = '<option value="all">All Categories</option>';

    categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category.id;
        option.textContent = category.name;
        select.appendChild(option);
    });
}

// Display products with enhanced UI and animations
function displayProducts(products) {
    const container = document.getElementById('product-container');
    container.innerHTML = '';

    if (products.length === 0) {
        container.innerHTML = `
            <div class="no-results">
                <i class="fas fa-search"></i>
                <p>No products found</p>
            </div>
        `;
        return;
    }

    products.forEach((product, index) => {
        const stockStatusClass = getStockStatusClass(product.quantity);
        const productCard = createProductCard(product, stockStatusClass);
        
        // Add staggered animation
        productCard.style.animationDelay = `${index * 0.1}s`;
        container.appendChild(productCard);
    });
}

// Get stock status class based on quantity
function getStockStatusClass(quantity) {
    if (quantity <= 0) return 'out-of-stock';
    if (quantity <= 5) return 'low-stock';
    return 'in-stock';
}

// Create product card with enhanced UI
function createProductCard(product, stockStatusClass) {
    const card = document.createElement('div');
    card.className = `product-card ${stockStatusClass}`;
    card.innerHTML = `
        <div class="product-header">
            <h3 class="product-title">${product.name}</h3>
            <span class="stock-badge ${stockStatusClass}">
                ${getStockStatusText(product.quantity)}
            </span>
        </div>
        <div class="product-details">
            <p class="product-category"><i class="fas fa-tag"></i> ${product.category || 'N/A'}</p>
            <p class="product-id"><i class="fas fa-barcode"></i> ${product.sku}</p>
        </div>
    `;
    return card;
}

// Get stock status text
function getStockStatusText(quantity) {
    if (quantity <= 0) return 'Out of Stock';
    if (quantity <= 5) return 'Low Stock';
    return 'In Stock';
}

// Format price in Indian Rupees
function formatIndianPrice(price) {
    // Convert USD to INR (assuming 1 USD = 83 INR)
    const inrPrice = price * 83;
    
    // Format with Indian number system
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
        minimumFractionDigits: 2
    }).format(inrPrice);
}

// Filter products with enhanced search
async function filterProducts() {
    const searchTerm = document.getElementById('product-search').value.toLowerCase();
    const categoryId = document.getElementById('product-category').value;

    try {
        let filteredProducts;

        if (searchTerm) {
            const res = await fetchWithAuth(`http://localhost:8080/api/products/search?name=${encodeURIComponent(searchTerm)}`);
            if (!res.ok) throw new Error('Failed to search products');
            filteredProducts = await res.json();
        } else {
            filteredProducts = allProducts;
        }

        if (categoryId && categoryId !== 'all') {
            filteredProducts = filteredProducts.filter(product =>
                product.categoryId === parseInt(categoryId)
            );
        }

        displayProducts(filteredProducts);
    } catch (error) {
        console.error("Failed to search products:", error);
        showErrorNotification("Error searching products");
    }
}

// Show modal with animation
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.style.display = 'flex';
    modal.style.opacity = '0';
    setTimeout(() => modal.style.opacity = '1', 10);
}

// Close all modals
function closeAllModals() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.style.opacity = '0';
        setTimeout(() => modal.style.display = 'none', 300);
    });
}

// Show success notification with animation
function showSuccessNotification(message) {
    showNotification(message, 'success');
}

// Show error notification with animation
function showErrorNotification(message) {
    showNotification(message, 'error');
}

// Show notification with enhanced UI
function showNotification(message, type) {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 3000);
}

// Show add product modal
function showAddProductModal() {
    document.getElementById('add-product-modal').style.display = 'flex';
    document.getElementById('add-product-form').reset();
}

// Close add product modal
function closeAddProductModal() {
    document.getElementById('add-product-modal').style.display = 'none';
    document.getElementById('add-product-form').reset();
}

// Add new product
async function addProduct(event) {
    event.preventDefault();
    
    const productData = {
        name: document.getElementById('new-product-name').value,
        sku: document.getElementById('new-product-sku').value,
        category: document.getElementById('new-product-category').value,
        quantity: parseInt(document.getElementById('new-product-quantity').value),
        // Convert INR to USD for storage (assuming 1 USD = 83 INR)
        price: parseFloat(document.getElementById('new-product-price').value) / 83,
        weight: parseFloat(document.getElementById('new-product-weight').value),
        volume: parseFloat(document.getElementById('new-product-volume').value)
    };

    try {
        const res = await fetchWithAuth(`http://localhost:8080/api/products`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(productData)
        });

        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.message || "Failed to add product");
        }

        const newProduct = await res.json();
        showSuccessNotification("Product added successfully!");
        closeAddProductModal();
        loadProducts();
        loadDashboardStats(); // Update stats immediately after adding product
    } catch (error) {
        console.error("Error adding product:", error);
        showErrorNotification(error.message || "Failed to add product");
    }
}

// Expose functions to global scope
window.loadDashboardStats = loadDashboardStats;
window.loadProducts = loadProducts;

// Modern Real-Time Dashboard Logic
async function fetchDashboardData() {
  document.getElementById('productsLoading').style.display = 'block';
  try {
    const [productsRes, ordersRes] = await Promise.all([
      fetch('/api/products'),
      fetch('/api/orders')
    ]);
    const products = await productsRes.json();
    const orders = await ordersRes.json();

    // Stats
    const totalItems = products.reduce((sum, p) => sum + p.quantity, 0);
    const lowStockItems = products.filter(p => p.quantity <= 5).length;
    const pendingOrders = orders.filter(o => o.status === 'PENDING').length;
    const processingOrders = orders.filter(o => o.status === 'PROCESSING').length;

    // Update cards
    document.getElementById('dashboardCards').innerHTML = `
      <div class="dashboard-card">
        <div class="card-icon"><i class="fas fa-boxes"></i></div>
        <div class="card-value">${totalItems}</div>
        <div class="card-label">Total Items</div>
      </div>
      <div class="dashboard-card">
        <div class="card-icon"><i class="fas fa-exclamation-triangle"></i></div>
        <div class="card-value">${lowStockItems}</div>
        <div class="card-label">Low Stock Items</div>
      </div>
      <div class="dashboard-card">
        <div class="card-icon"><i class="fas fa-clock"></i></div>
        <div class="card-value">${pendingOrders}</div>
        <div class="card-label">Pending Orders</div>
      </div>
      <div class="dashboard-card">
        <div class="card-icon"><i class="fas fa-cogs"></i></div>
        <div class="card-value">${processingOrders}</div>
        <div class="card-label">Processing Orders</div>
      </div>
    `;

    // Update products table
    const tbody = document.getElementById('productsTableBody');
    tbody.innerHTML = '';
    products.forEach(p => {
      const row = document.createElement('tr');
      if (p.quantity <= 0) row.classList.add('out-of-stock');
      else if (p.quantity <= 5) row.classList.add('low-stock');
      row.innerHTML = `
        <td>${p.name}</td>
        <td>${p.sku}</td>
        <td>${p.category}</td>
        <td>${p.quantity}</td>
        <td>${p.price}</td>
      `;
      tbody.appendChild(row);
    });
  } catch (err) {
    alert('Failed to load dashboard data!');
  }
  document.getElementById('productsLoading').style.display = 'none';
}

// Poll every 5 seconds for real-time updates
setInterval(fetchDashboardData, 5000);
fetchDashboardData();