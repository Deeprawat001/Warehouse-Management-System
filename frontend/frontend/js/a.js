// const API_BASE_URL = "http://localhost:8080/api"; // Single source of truth for API base URL

// // Initialize the dashboard when DOM is loaded
// document.addEventListener('DOMContentLoaded', function() {
//     loadDashboardStats();
//     loadProducts();
//     setupEventListeners();
// });

// function setupEventListeners() {
//     // Set up search functionality with debounce
//     let searchTimeout;
//     document.getElementById('product-search').addEventListener('input', function() {
//         clearTimeout(searchTimeout);
//         searchTimeout = setTimeout(filterProducts, 300);
//     });

//     document.getElementById('product-category').addEventListener('change', filterProducts);
//     document.getElementById('add-product-form').addEventListener('submit', addProduct);
// }

// // Generic fetch function with error handling
// async function fetchWithAuth(url, options = {}) {
//     try {
//         const response = await fetch(url, {
//             ...options,
//             headers: {
//                 'Content-Type': 'application/json',
//                 ...(options.headers || {})
//             }
//         });

//         if (!response.ok) {
//             const errorData = await response.json();
//             throw new Error(errorData.message || 'Request failed');
//         }

//         return response;
//     } catch (error) {
//         console.error('API request failed:', error);
//         showErrorNotification(error.message || 'Network error occurred');
//         throw error;
//     }
// }

// // Load dashboard statistics
// async function loadDashboardStats() {
//     try {
//         const res = await fetchWithAuth(`${API_BASE_URL}/reports/stock-levels`);
//         const data = await res.json();

//         document.getElementById('total-items').textContent = `Total Items: ${data.totalItems}`;
//         document.getElementById('low-stock').textContent = `Low Stock: ${data.lowStockItems}`;
//         document.getElementById('pending-orders').textContent = `Pending Orders: ${data.pendingOrders}`;
//     } catch (error) {
//         console.error("Failed to load dashboard stats", error);
//     }
// }

// let allProducts = [];

// async function loadProducts() {
//     try {
//         const res = await fetchWithAuth(`${API_BASE_URL}/products`);
//         allProducts = await res.json();
//         displayProducts(allProducts);
//     } catch (error) {
//         document.getElementById('product-container').innerHTML =
//             '<div class="error-message">Failed to load products. Please try again later.</div>';
//     }
// }

// function displayProducts(products) {
//     const container = document.getElementById('product-container');
//     container.innerHTML = '';

//     if (products.length === 0) {
//         container.innerHTML = '<div class="no-results">No products found</div>';
//         return;
//     }

//     products.forEach(product => {
//         const stockStatusClass = product.quantity <= 5 ? 'low-stock' :
//             (product.quantity === 0 ? 'out-of-stock' : 'in-stock');

//         const productCard = document.createElement('div');
//         productCard.className = `product-card ${stockStatusClass}`;
//         productCard.innerHTML = `
//             <h3 class="product-title">${product.name}</h3>
//             <div class="product-details">
//                 <p class="product-id">SKU: ${product.sku}</p>
//                 <p class="product-stock">Quantity: ${product.quantity}</p>
//                 <p class="product-price">Price: $${product.price.toFixed(2)}</p>
//             </div>
//             <div class="product-actions">
//                 <button class="view-btn" onclick="viewProductDetails(${product.id})">
//                     <i class="fas fa-eye"></i> View
//                 </button>
//             </div>
//         `;
//         container.appendChild(productCard);
//     });
// }

// async function filterProducts() {
//     const searchTerm = document.getElementById('product-search').value.toLowerCase();
//     const categoryId = document.getElementById('product-category').value;

//     try {
//         let filteredProducts;

//         if (searchTerm) {
//             const res = await fetchWithAuth(`${API_BASE_URL}/products/search?name=${encodeURIComponent(searchTerm)}`);
//             filteredProducts = await res.json();
//         } else {
//             filteredProducts = allProducts;
//         }

//         if (categoryId && categoryId !== 'all') {
//             filteredProducts = filteredProducts.filter(product => 
//                 product.categoryId === parseInt(categoryId)
//             );
//         }

//         displayProducts(filteredProducts);
//     } catch (error) {
//         showErrorNotification("Error searching products. Please try again.");
//     }
// }

// async function viewProductDetails(productId) {
//     try {
//         const res = await fetchWithAuth(`${API_BASE_URL}/items/${productId}`);
//         const product = await res.json();

//         // Update modal content
//         document.getElementById('product-id').textContent = product.id;
//         document.getElementById('product-name').textContent = product.name;
//         document.getElementById('product-sku').textContent = product.sku;
//         document.getElementById('product-category-display').textContent = product.categoryName || 'N/A';
//         document.getElementById('product-quantity').textContent = product.quantity;
//         document.getElementById('product-price').textContent = product.price.toFixed(2);
//         document.getElementById('product-weight').textContent = product.weight;
//         document.getElementById('product-volume').textContent = product.volume;

//         // Update stock status
//         const stockBadge = document.getElementById('product-stock-badge');
//         if (product.quantity <= 0) {
//             stockBadge.className = 'stock-badge out-of-stock';
//             stockBadge.textContent = 'Out of Stock';
//         } else if (product.quantity <= 5) {
//             stockBadge.className = 'stock-badge low-stock';
//             stockBadge.textContent = 'Low Stock';
//         } else {
//             stockBadge.className = 'stock-badge in-stock';
//             stockBadge.textContent = 'In Stock';
//         }

//         // Show modal
//         document.getElementById('product-modal').dataset.productId = productId;
//         document.getElementById('product-modal').style.display = 'flex';

//     } catch (error) {
//         showErrorNotification("Could not load product details");
//     }
// }

// // Modal functions
// function closeProductModal() {
//     document.getElementById('product-modal').style.display = 'none';
// }

// function editProductFromModal() {
//     const productId = document.getElementById('product-modal').dataset.productId;
//     window.location.href = `inventory.html?edit=${productId}`;
// }

// function createOrderFromProduct() {
//     const productId = document.getElementById('product-modal').dataset.productId;
//     window.location.href = `orders.html?product=${productId}`;
// }

// // Add product functionality
// function showAddProductModal() {
//     document.getElementById('add-product-modal').style.display = 'flex';
// }

// function closeAddProductModal() {
//     document.getElementById('add-product-modal').style.display = 'none';
//     document.getElementById('add-product-form').reset();
// }

// async function addProduct(event) {
//     event.preventDefault();
    
//     const productData = {
//         name: document.getElementById('new-product-name').value,
//         sku: document.getElementById('new-product-sku').value,
//         category: document.getElementById('new-product-category').value,
//         quantity: parseInt(document.getElementById('new-product-quantity').value),
//         price: parseFloat(document.getElementById('new-product-price').value),
//         weight: parseFloat(document.getElementById('new-product-weight').value),
//         volume: parseFloat(document.getElementById('new-product-volume').value)
//     };

//     try {
//         const res = await fetchWithAuth(`${API_BASE_URL}/products`, {
//             method: 'POST',
//             body: JSON.stringify(productData)
//         });

//         showSuccessNotification("Product added successfully!");
//         closeAddProductModal();
//         loadProducts();
//         loadDashboardStats();
//     } catch (error) {
//         showErrorNotification(error.message || "Failed to add product");
//     }
// }

// // Notification functions
// function showSuccessNotification(message) {
//     showNotification(message, 'success');
// }

// function showErrorNotification(message) {
//     showNotification(message, 'error');
// }

// function showNotification(message, type) {
//     const notification = document.createElement('div');
//     notification.className = `notification ${type}`;
//     notification.innerHTML = `
//         <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
//         <span>${message}</span>
//     `;
    
//     document.body.appendChild(notification);
    
//     setTimeout(() => {
//         notification.classList.add('hide');
//         setTimeout(() => notification.remove(), 500);
//     }, 5000);
// }