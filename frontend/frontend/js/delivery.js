// Configuration
const API_BASE_URL = 'http://localhost:8080/api';
let map = null;
let markers = [];
let routeLine = null;

// Initialize WarehouseAlgorithms
const warehouseAlgorithms = new WarehouseAlgorithms();

// Map Configuration
const MAP_CONFIG = {
    defaultZoom: 13,
    updateInterval: 30000, // 30 seconds
    markerColors: {
        pending: '#FFA500',    // Orange
        inProgress: '#4169E1', // Royal Blue
        delivered: '#32CD32',  // Lime Green
        cancelled: '#FF0000'   // Red
    },
    defaultCenter: {
        lat: 30.3165,  // Dehradun latitude
        lng: 78.0322   // Dehradun longitude
    },
    warehouseLocation: {
        lat: 30.3185,  // Subhash Nagar, Clement Town latitude
        lng: 78.0342,  // Subhash Nagar, Clement Town longitude
        name: 'Main Warehouse',
        address: 'Subhash Nagar, Clement Town, Dehradun'
    }
};

// Route Configuration
const ROUTE_CONFIG = {
    colors: {
        default: '#666666',
        optimized: '#32CD32',
        active: '#4169E1',
        completed: '#808080'
    },
    weights: {
        default: 3,
        optimized: 4,
        active: 4
    },
    dashArray: {
        default: '5, 5',
        active: '10, 5'
    }
};

let routeLines = [];
let optimizedRoute = null;

// Sidebar Configuration
const SIDEBAR_CONFIG = {
    zoomLevel: 15,
    animationDuration: 1000
};

// Tab Navigation
function openTab(evt, tabName) {
    // Hide all tab content
    const tabContents = document.getElementsByClassName('tab-content');
    for (let i = 0; i < tabContents.length; i++) {
        tabContents[i].style.display = 'none';
    }
    
    // Remove active class from all tab buttons
    const tabButtons = document.getElementsByClassName('tab-button');
    for (let i = 0; i < tabButtons.length; i++) {
        tabButtons[i].classList.remove('active');
    }

    // Show the selected tab content and add active class to the button
    document.getElementById(tabName).style.display = 'block';
    evt.currentTarget.classList.add('active');

    // Load data based on the selected tab
    switch (tabName) {
        case 'deliveryPoints':
                loadDeliveryPoints();
                break;
        case 'deliveryRoutes':
                loadDeliveryRoutes();
                break;
        case 'planRoute':
                loadOrders();
            setTimeout(showDehradunMSTOnLeafletMap, 100);
                break;
        case 'deliveryStatus':
            // Load delivery status data
                break;
    }
}

// Initialize the first tab
document.addEventListener('DOMContentLoaded', function() {
    // Load initial data for the first tab (Delivery Points)
    const firstTab = document.querySelector('.tab-button');
    if (firstTab) {
        firstTab.click();
    }

    // If plan route tab is visible by default, show the map
    var planRouteTab = document.getElementById('planRoute');
    if (planRouteTab && planRouteTab.style.display !== 'none') {
        setTimeout(showDehradunMSTOnLeafletMap, 200);
    }
});

// Utility Functions
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    const container = document.getElementById('toast-container') || (() => {
        const div = document.createElement('div');
        div.id = 'toast-container';
        document.body.appendChild(div);
        return div;
    })();
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

function formatDate(date) {
    return new Date(date).toLocaleString();
}

function formatDistance(distance) {
    return `${distance.toFixed(2)} km`;
}

function formatTime(hours) {
    return `${hours.toFixed(1)} hrs`;
}

// Refresh All Data
function refreshAllData() {
    loadDeliveryPoints();
    loadDeliveryRoutes();
    loadOrders();
    loadActiveDeliveries();
    loadAnalytics();
    showToast('All data refreshed successfully', 'success');
}

// Search Functions
function searchPoints() {
    const searchTerm = document.getElementById('pointSearch').value.toLowerCase();
    const rows = document.getElementById('deliveryPointsBody').getElementsByTagName('tr');
    
    for (let row of rows) {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
    }
}

function searchRoutes() {
    const searchTerm = document.getElementById('routeSearch').value.toLowerCase();
    const rows = document.getElementById('deliveryRoutesBody').getElementsByTagName('tr');
    
    for (let row of rows) {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
    }
}

// Form Reset Functions
function resetForm() {
    document.getElementById('deliveryPointForm').reset();
    currentLocation = null;
    document.getElementById('locationStatus').textContent = '';
    document.getElementById('locationStatus').className = 'location-status';
    const addButton = document.querySelector('#deliveryPointForm button');
    addButton.textContent = 'Add Delivery Point';
    addButton.onclick = addDeliveryPoint;
}

function resetRouteForm() {
    document.getElementById('deliveryRouteForm').reset();
}

// Warehouse Capacity Toggle
const isWarehouseEl = document.getElementById('isWarehouse');
if (isWarehouseEl) {
    isWarehouseEl.addEventListener('change', function() {
    const capacityDiv = document.querySelector('.warehouse-capacity');
    capacityDiv.style.display = this.checked ? 'block' : 'none';
});
}

// Delivery Points Functions
function loadDeliveryPoints() {
    console.log('Fetching delivery points...');
    fetch(`${API_BASE_URL}/delivery/points`)
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            console.log('Delivery points loaded:', data.length);
            const tbody = document.getElementById('deliveryPointsBody');
            if (!tbody) {
                console.error('deliveryPointsBody element not found');
                return;
            }
            tbody.innerHTML = '';
            
            data.forEach(point => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${point.id}</td>
                    <td>${point.name}</td>
                    <td>${point.address}</td>
                    <td>${point.warehouse ? 'Warehouse' : 'Delivery Point'}</td>
                    <td>${point.warehouse ? point.capacity || 'N/A' : 'N/A'}</td>
                    <td>
                        <button onclick="editDeliveryPoint(${point.id})" class="secondary-btn">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button onclick="deleteDeliveryPoint(${point.id})" class="secondary-btn">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </td>
                `;
                tbody.appendChild(row);
            });
            
            updateDeliveryPointDropdowns(data);
        })
        .catch(error => {
            console.error('Error loading delivery points:', error);
            showToast('Error loading delivery points', 'error');
        });
}

function updateDeliveryPointDropdowns(points) {
    const sourceSelect = document.getElementById('sourcePoint');
    const destSelect = document.getElementById('destinationPoint');
    
    sourceSelect.innerHTML = '';
    destSelect.innerHTML = '';
    
    points.forEach(point => {
        const option1 = document.createElement('option');
        option1.value = point.id;
        option1.textContent = point.name;
        sourceSelect.appendChild(option1);
        
        const option2 = document.createElement('option');
        option2.value = point.id;
        option2.textContent = point.name;
        destSelect.appendChild(option2);
    });
}

// Location Functions
let currentLocation = null;

function getCurrentLocation() {
    const locationStatus = document.getElementById('locationStatus');
    locationStatus.textContent = 'Getting location...';
    locationStatus.className = 'location-status';
    
    if (!navigator.geolocation) {
        locationStatus.textContent = 'Geolocation is not supported by your browser';
        locationStatus.className = 'location-status error';
        return;
    }
    
    navigator.geolocation.getCurrentPosition(
        (position) => {
            currentLocation = {
                latitude: position.coords.latitude,
                longitude: position.coords.longitude
            };
            
            getAddressFromCoordinates(currentLocation.latitude, currentLocation.longitude)
                .then(address => {
                    document.getElementById('address').value = address;
                    locationStatus.textContent = 'Location obtained successfully!';
                    locationStatus.className = 'location-status success';
                })
                .catch(error => {
                    console.error('Error getting address:', error);
                    locationStatus.textContent = 'Location obtained but could not get address';
                    locationStatus.className = 'location-status success';
                });
        },
        (error) => {
            console.error('Error getting location:', error);
            let errorMessage = 'Error getting location: ';
            switch(error.code) {
                case error.PERMISSION_DENIED:
                    errorMessage += 'Please allow location access';
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMessage += 'Location information is unavailable';
                    break;
                case error.TIMEOUT:
                    errorMessage += 'Location request timed out';
                    break;
                default:
                    errorMessage += 'An unknown error occurred';
            }
            locationStatus.textContent = errorMessage;
            locationStatus.className = 'location-status error';
        },
        {
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 0
        }
    );
}

async function getAddressFromCoordinates(latitude, longitude) {
    try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
        const data = await response.json();
        return data.display_name;
    } catch (error) {
        console.error('Error in reverse geocoding:', error);
        throw error;
    }
}

function addDeliveryPoint() {
    const name = document.getElementById('name').value;
    const address = document.getElementById('address').value;
    const isWarehouse = document.getElementById('isWarehouse').checked;
    const capacity = isWarehouse ? parseInt(document.getElementById('capacity').value) : null;
    
    if (!name || !address) {
        showToast('Please fill in all required fields', 'error');
        return;
    }
    
    if (!currentLocation) {
        showToast('Please get the location first', 'error');
        return;
    }
    
    const deliveryPoint = {
        name: name,
        address: address,
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        warehouse: isWarehouse,
        capacity: capacity
    };
    
    fetch(`${API_BASE_URL}/delivery/points`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(deliveryPoint)
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to add delivery point');
        }
        return response.json();
    })
    .then(data => {
        showToast('Delivery point added successfully!', 'success');
        document.getElementById('deliveryPointForm').reset();
        currentLocation = null;
        loadDeliveryPoints();
    })
    .catch(error => {
        console.error('Error adding delivery point:', error);
        showToast('Error adding delivery point', 'error');
    });
}

function editDeliveryPoint(id) {
    fetch(`${API_BASE_URL}/delivery/points/${id}`)
        .then(response => response.json())
        .then(point => {
            document.getElementById('name').value = point.name;
            document.getElementById('address').value = point.address;
            document.getElementById('isWarehouse').checked = point.warehouse;
            document.getElementById('capacity').value = point.capacity || '';
            
            // Store the current location
            currentLocation = {
                latitude: point.latitude,
                longitude: point.longitude
            };
            
            // Update location status
            const locationStatus = document.getElementById('locationStatus');
            locationStatus.textContent = 'Location loaded from existing point';
            locationStatus.className = 'location-status success';
            
            // Change the add button to update
            const addButton = document.querySelector('#deliveryPointForm button');
            addButton.textContent = 'Update Delivery Point';
            addButton.onclick = () => updateDeliveryPoint(id);
        })
        .catch(error => {
            console.error('Error loading delivery point:', error);
            showToast('Error loading delivery point', 'error');
        });
}

function updateDeliveryPoint(id) {
    const name = document.getElementById('name').value;
    const address = document.getElementById('address').value;
    const isWarehouse = document.getElementById('isWarehouse').checked;
    const capacity = isWarehouse ? parseInt(document.getElementById('capacity').value) : null;
    
    if (!currentLocation) {
        showToast('Location information is missing', 'error');
        return;
    }
    
    const deliveryPoint = {
        name: name,
        address: address,
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        warehouse: isWarehouse,
        capacity: capacity
    };
    
    fetch(`${API_BASE_URL}/delivery/points/${id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(deliveryPoint)
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to update delivery point');
        }
        return response.json();
    })
    .then(data => {
        showToast('Delivery point updated successfully!', 'success');
        document.getElementById('deliveryPointForm').reset();
        currentLocation = null;
        // Reset the add button
        const addButton = document.querySelector('#deliveryPointForm button');
        addButton.textContent = 'Add Delivery Point';
        addButton.onclick = addDeliveryPoint;
        loadDeliveryPoints();
    })
    .catch(error => {
        console.error('Error updating delivery point:', error);
        showToast('Error updating delivery point', 'error');
    });
}

function deleteDeliveryPoint(id) {
    if (!confirm('Are you sure you want to delete this delivery point?')) {
        return;
    }

    fetch(`${API_BASE_URL}/delivery/points/${id}`, {
        method: 'DELETE'
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        showToast('Delivery point deleted successfully!', 'success');
        loadDeliveryPoints(); // Refresh the list
    })
    .catch(error => {
        console.error('Error deleting delivery point:', error);
        showToast(`Error deleting delivery point: ${error.message}`, 'error');
    });
}

// Delivery Routes Functions
function loadDeliveryRoutes() {
    console.log('Fetching delivery routes...');
    fetch(`${API_BASE_URL}/delivery/routes`)
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            console.log('Delivery routes loaded:', data.length);
            const tbody = document.getElementById('deliveryRoutesBody');
            if (!tbody) {
                console.error('deliveryRoutesBody element not found');
                return;
            }
            tbody.innerHTML = '';
            
            data.forEach(route => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${route.id}</td>
                    <td>${route.sourcePoint.name}</td>
                    <td>${route.destinationPoint.name}</td>
                    <td>${formatDistance(route.distance)}</td>
                    <td>${formatTime(route.estimatedTime)}</td>
                    <td>${route.routeType}</td>
                    <td>
                        <button onclick="viewRouteDetails(${route.id})" class="secondary-btn">
                            <i class="fas fa-eye"></i> View
                        </button>
                        <button onclick="deleteDeliveryRoute(${route.id})" class="secondary-btn">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </td>
                `;
                tbody.appendChild(row);
            });
        })
        .catch(error => {
            console.error('Error loading delivery routes:', error);
            showToast('Error loading delivery routes', 'error');
        });
}

function viewRouteDetails(routeId) {
    fetch(`${API_BASE_URL}/delivery/routes/${routeId}`)
        .then(response => {
            if (!response.ok) {
                throw new Error('Failed to load route details');
            }
            return response.json();
        })
        .then(route => {
            const modal = document.createElement('div');
            modal.className = 'modal';
            modal.innerHTML = `
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>Route Details</h3>
                        <button onclick="this.closest('.modal').remove()" class="close-btn">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <div class="modal-body">
                        <div class="route-details">
                            <div class="route-detail-item">
                                <label>Source</label>
                                <span>${route.source.name}</span>
                            </div>
                            <div class="route-detail-item">
                                <label>Destination</label>
                                <span>${route.destination.name}</span>
                            </div>
                            <div class="route-detail-item">
                                <label>Distance</label>
                                <span>${formatDistance(route.distance)}</span>
                            </div>
                            <div class="route-detail-item">
                                <label>Estimated Time</label>
                                <span>${formatTime(route.estimatedTime)}</span>
                            </div>
                            <div class="route-detail-item">
                                <label>Route Type</label>
                                <span class="route-type ${route.routeType.toLowerCase()}">${route.routeType}</span>
                            </div>
                        </div>
                        <div id="routeDetailMap" class="route-map"></div>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
            
            // Initialize map for this route
            initializeRouteMap(route, 'routeDetailMap');
        })
        .catch(error => {
            console.error('Error loading route details:', error);
            showToast('Error loading route details', 'error');
        });
}

function initializeRoutesMap(routes) {
    const mapDiv = document.getElementById('routeMap');
    mapDiv.innerHTML = '';
    
    if (!map) {
        map = L.map(mapDiv).setView([0, 0], 2);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(map);
    } else {
        map.setView([0, 0], 2);
    }
    
    // Clear existing markers and routes
    markers.forEach(marker => map.removeLayer(marker));
    markers = [];
    if (routeLine) {
        map.removeLayer(routeLine);
        routeLine = null;
    }
    
    // Add markers and routes for each route
    const bounds = L.latLngBounds([]);
    routes.forEach(route => {
        // Add source marker
        const sourceMarker = L.marker([route.source.latitude, route.source.longitude])
            .bindPopup(`<b>${route.source.name}</b><br>${route.source.address}`)
            .addTo(map);
        markers.push(sourceMarker);
        
        // Add destination marker
        const destMarker = L.marker([route.destination.latitude, route.destination.longitude])
            .bindPopup(`<b>${route.destination.name}</b><br>${route.destination.address}`)
            .addTo(map);
        markers.push(destMarker);
        
        // Draw route line
        const routePoints = [
            [route.source.latitude, route.source.longitude],
            [route.destination.latitude, route.destination.longitude]
        ];
        const line = L.polyline(routePoints, {
            color: getRouteTypeColor(route.routeType),
            weight: 3,
            opacity: 0.7
        }).addTo(map);
        
        // Extend bounds
        bounds.extend([route.source.latitude, route.source.longitude]);
        bounds.extend([route.destination.latitude, route.destination.longitude]);
    });
    
    // Fit map to show all points
    map.fitBounds(bounds, { padding: [50, 50] });
}

function initializeRouteMap(route, mapId) {
    const mapDiv = document.getElementById(mapId);
    const routeMap = L.map(mapDiv).setView([0, 0], 2);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(routeMap);
    
    // Add markers
    const sourceMarker = L.marker([route.source.latitude, route.source.longitude])
        .bindPopup(`<b>${route.source.name}</b><br>${route.source.address}`)
        .addTo(routeMap);
    
    const destMarker = L.marker([route.destination.latitude, route.destination.longitude])
        .bindPopup(`<b>${route.destination.name}</b><br>${route.destination.address}`)
        .addTo(routeMap);
    
    // Draw route line
    const routePoints = [
        [route.source.latitude, route.source.longitude],
        [route.destination.latitude, route.destination.longitude]
    ];
    L.polyline(routePoints, {
        color: getRouteTypeColor(route.routeType),
        weight: 3,
        opacity: 0.7
    }).addTo(routeMap);
    
    // Fit map to show the route
    routeMap.fitBounds(L.latLngBounds(routePoints), { padding: [50, 50] });
}

function getRouteTypeColor(routeType) {
    switch (routeType) {
        case 'STANDARD':
            return '#1976d2';
        case 'EXPRESS':
            return '#2e7d32';
        case 'ECONOMY':
            return '#f57c00';
        default:
            return '#666';
    }
}

function calculateDistanceFromPoints() {
    const sourceId = document.getElementById('sourcePoint').value;
    const destinationId = document.getElementById('destinationPoint').value;
    
    if (!sourceId || !destinationId) {
        showToast('Please select both source and destination points', 'error');
        return;
    }
    
    if (sourceId === destinationId) {
        showToast('Source and destination cannot be the same', 'error');
        return;
    }
    
    showToast('Calculating distance...', 'info');
    
    fetch(`${API_BASE_URL}/delivery/calculate-distance?point1Id=${sourceId}&point2Id=${destinationId}`)
        .then(response => {
            if (!response.ok) {
                throw new Error('Failed to calculate distance');
            }
            return response.json();
        })
        .then(distance => {
            document.getElementById('distance').value = distance.toFixed(2);
            // Estimate time based on route type
            const routeType = document.getElementById('routeType').value;
            const speed = getAverageSpeed(routeType);
            const time = distance / speed;
            document.getElementById('estimatedTime').value = time.toFixed(2);
            
            showToast('Distance calculated successfully', 'success');
        })
        .catch(error => {
            console.error('Error calculating distance:', error);
            showToast('Error calculating distance', 'error');
        });
}

function getAverageSpeed(routeType) {
    switch (routeType) {
        case 'EXPRESS':
            return 80; // 80 km/h
        case 'ECONOMY':
            return 40; // 40 km/h
        default:
            return 60; // 60 km/h for standard
    }
}

function addDeliveryRoute() {
    const sourceId = document.getElementById('sourcePoint').value;
    const destinationId = document.getElementById('destinationPoint').value;
    const distance = parseFloat(document.getElementById('distance').value);
    const estimatedTime = parseFloat(document.getElementById('estimatedTime').value);
    const routeType = document.getElementById('routeType').value;
    
    if (!sourceId || !destinationId || !distance || !estimatedTime) {
        showToast('Please fill in all required fields', 'error');
        return;
    }
    
    if (sourceId === destinationId) {
        showToast('Source and destination cannot be the same', 'error');
        return;
    }
    
    const deliveryRoute = {
        source: { id: sourceId },
        destination: { id: destinationId },
        distance: distance,
        estimatedTime: estimatedTime,
        routeType: routeType
    };
    
    showToast('Adding delivery route...', 'info');
    
    fetch(`${API_BASE_URL}/delivery/routes`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(deliveryRoute)
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to add delivery route');
        }
        return response.json();
    })
    .then(data => {
        showToast('Delivery route added successfully', 'success');
        document.getElementById('deliveryRouteForm').reset();
        loadDeliveryRoutes();
    })
    .catch(error => {
        console.error('Error adding delivery route:', error);
        showToast('Error adding delivery route', 'error');
    });
}

function deleteDeliveryRoute(id) {
    if (!confirm('Are you sure you want to delete this delivery route?')) {
        return;
    }
    
    showToast('Deleting delivery route...', 'info');
    
    fetch(`${API_BASE_URL}/delivery/routes/${id}`, {
        method: 'DELETE'
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to delete delivery route');
        }
        showToast('Delivery route deleted successfully', 'success');
        loadDeliveryRoutes();
    })
    .catch(error => {
        console.error('Error deleting delivery route:', error);
        showToast('Error deleting delivery route', 'error');
    });
}

// Plan Route Functions
function loadOrders() {
    console.log('Fetching orders...');
    fetch(`${API_BASE_URL}/delivery/pending-orders-for-delivery`)
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            console.log('Pending orders for delivery loaded:', data.length);
            const deliverySelectionList = document.getElementById('deliverySelectionList');
            if (!deliverySelectionList) {
                console.error('deliverySelectionList element not found');
                return;
            }
            deliverySelectionList.innerHTML = '';
            
            if (data.length === 0) {
                deliverySelectionList.innerHTML = `
                    <div style="text-align: center; padding: 2rem; color: #666;">
                        <i class="fas fa-inbox" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i>
                        <p>No pending orders available for delivery.</p>
                        <p style="font-size: 0.9rem; margin-top: 0.5rem;">Orders will appear here once they are ready for delivery planning.</p>
                    </div>
                `;
                return;
            }
            
            data.forEach(order => {
                const deliveryItem = document.createElement('div');
                deliveryItem.className = 'delivery-item-selectable';
                deliveryItem.innerHTML = `
                    <input type="checkbox" id="delivery${order.orderId}" value="${order.orderId}" 
                           data-volume="${order.totalVolume}" 
                           data-weight="${order.totalWeight}" 
                           data-address="${order.deliveryAddress}"
                           data-latitude="${order.latitude}"
                           data-longitude="${order.longitude}">
                    <label for="delivery${order.orderId}">
                        <strong>Order #${order.orderId}</strong> - ${order.customerName}<br>
                        Address: ${order.deliveryAddress}<br>
                        Volume: ${order.totalVolume.toFixed(2)} m³, Weight: ${order.totalWeight.toFixed(2)} kg
                    </label>
                `;
                deliverySelectionList.appendChild(deliveryItem);
            });
            
            // Add capacity validation listeners
            addCapacityValidationListeners();
        })
        .catch(error => {
            console.error('Error loading orders:', error);
            showToast('Error loading orders', 'error');
        });
}

function filterDeliveries() {
    const searchTerm = document.getElementById('deliverySearch').value.toLowerCase();
    const deliveryItems = document.querySelectorAll('.delivery-item-selectable');

    deliveryItems.forEach(item => {
        const text = item.textContent.toLowerCase();
        item.style.display = text.includes(searchTerm) ? 'block' : 'none';
    });
}

// Add optimize batches button handler
const optimizeBatchesBtn = document.getElementById('optimizeBatchesBtn');
if (optimizeBatchesBtn) {
    optimizeBatchesBtn.addEventListener('click', async () => {
    try {
        const selectedOrders = Array.from(document.querySelectorAll('input[type="checkbox"]:checked')).map(checkbox => {
            return {
                id: checkbox.value,
                deliveryAddress: checkbox.dataset.address,
                latitude: parseFloat(checkbox.dataset.latitude),
                longitude: parseFloat(checkbox.dataset.longitude),
                totalVolume: parseFloat(checkbox.dataset.volume),
                totalWeight: parseFloat(checkbox.dataset.weight)
            };
        });

        if (selectedOrders.length === 0) {
            showToast('Please select at least one delivery to optimize.', 'error');
            return;
        }

        const vehicleCapacity = {
            volume: parseFloat(document.getElementById('vehicleVolume').value),
            weight: parseFloat(document.getElementById('vehicleWeight').value)
        };

        // Get warehouse location
        const warehouseResponse = await fetch(`${API_BASE_URL}/delivery/warehouses`);
        const warehouses = await warehouseResponse.json();
        const warehouse = warehouses.find(w => w.address.includes('Subhash Nagar')) || warehouses[0];
        if (!warehouse) {
            showToast('No warehouse found', 'error');
            return;
        }

        // Get all available routes
        const routesResponse = await fetch(`${API_BASE_URL}/delivery/routes`);
        const allRoutes = await routesResponse.json();

        // Choose algorithm based on number of deliveries
        let optimizedRoute;
        if (selectedOrders.length <= 5) {
            // Use Dijkstra's algorithm for small number of deliveries
            const response = await fetch(`${API_BASE_URL}/delivery/routing/shortest-path`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    source: warehouse,
                    destinations: selectedOrders,
                    routes: allRoutes
                })
            });

            if (!response.ok) {
                throw new Error('Failed to optimize route with Dijkstra\'s algorithm');
            }

            optimizedRoute = await response.json();
            optimizedRoute.algorithm = 'Dijkstra';
        } else {
            // Use Kruskal's algorithm for larger number of deliveries
            const response = await fetch(`${API_BASE_URL}/delivery/routing/minimum-spanning-tree`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify([warehouse, ...selectedOrders])
            });

            if (!response.ok) {
                throw new Error('Failed to optimize route with Kruskal\'s algorithm');
            }

            optimizedRoute = await response.json();
            optimizedRoute.algorithm = 'Kruskal';
        }

        displayOptimizedRoute(optimizedRoute);
        drawOptimizedRoute(optimizedRoute);

    } catch (error) {
        console.error('Error optimizing batches:', error);
        showToast('Failed to optimize delivery batches: ' + error.message, 'error');
    }
});
}

function calculateTotalDistance(points) {
    let totalDistance = 0;
    for (let i = 0; i < points.length - 1; i++) {
        totalDistance += calculateDistance(
            points[i].latitude,
            points[i].longitude,
            points[i + 1].latitude,
            points[i + 1].longitude
        );
    }
    return totalDistance;
}

function calculateEstimatedTime(points) {
    const totalDistance = calculateTotalDistance(points);
    return calculateEstimatedTimeFromDistance(totalDistance);
}

function calculateEstimatedTimeFromDistance(distance) {
    const averageSpeed = 30; // km/h
    return distance / averageSpeed;
}

function displayOptimizedRoute(route) {
    const routeContainer = document.getElementById('optimizedRouteContainer');
    if (!routeContainer) return;
    
    let routeSteps = '';
    if (route.algorithm === 'Dijkstra') {
        routeSteps = route.points.map((point, index) => `
            <div class="route-step">
                <div class="step-number">${index + 1}</div>
                <div class="step-details">
                    <div class="step-address">${point.address || point.name}</div>
                    <div class="step-time">${index === 0 ? 'Start (Warehouse)' : `ETA: ${formatTimeSlot(new Date(Date.now() + index * 30 * 60000))}`}</div>
                </div>
            </div>
        `).join('');
    } else {
        routeSteps = route.edges.map((edge, index) => `
            <div class="route-step">
                <div class="step-number">${index + 1}</div>
                <div class="step-details">
                    <div class="step-address">Edge ${edge.source} to ${edge.destination}</div>
                    <div class="step-distance">${formatDistance(edge.weight)}</div>
                </div>
            </div>
        `).join('');
    }
    
    // Calculate total distance and time
    const totalDistance = route.totalDistance || route.edges?.reduce((sum, edge) => sum + edge.weight, 0) || 0;
    const estimatedTime = route.estimatedTime || (totalDistance * 0.1); // Rough estimate: 10 min per km
    
    routeContainer.innerHTML = `
        <div class="route-summary">
            <h3>Optimized Route (${route.algorithm}'s Algorithm)</h3>
            <div class="route-stats">
                <div class="stat">
                    <i class="fas fa-route"></i>
                    <span>Total Distance: ${formatDistance(totalDistance)}</span>
                </div>
                <div class="stat">
                    <i class="fas fa-clock"></i>
                    <span>Estimated Time: ${formatTime(estimatedTime)}</span>
                </div>
                <div class="stat">
                    <i class="fas fa-box"></i>
                    <span>Total Volume: ${route.totalVolume?.toFixed(2) || 'N/A'} m³</span>
                </div>
                <div class="stat">
                    <i class="fas fa-weight-hanging"></i>
                    <span>Total Weight: ${route.totalWeight?.toFixed(2) || 'N/A'} kg</span>
                </div>
            </div>
        </div>
        <div class="route-steps">
            ${routeSteps}
        </div>
    `;
    
    // Show the container
    routeContainer.style.display = 'block';
    
    // Store the optimized route globally for saving
    window.optimizedRoute = route;
}

// Initialize real-time map
async function initializeRealTimeMap() {
    try {
        // Get warehouse location
        const warehouseResponse = await fetch(`${API_BASE_URL}/delivery/warehouses`);
        const warehouses = await warehouseResponse.json();
        if (!Array.isArray(warehouses)) {
            showToast('No warehouses found or server error', 'error');
            return;
        }
        const warehouse = warehouses.find(w => w.address.includes('Subhash Nagar')) || warehouses[0];
        if (!warehouse) {
            showToast('No warehouse found', 'error');
            return;
        }

        // Initialize map if not already done
        if (!map) {
            map = L.map('deliveryMap').setView(
                [warehouse.latitude, warehouse.longitude],
                MAP_CONFIG.defaultZoom
            );

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors'
            }).addTo(map);

            // Add warehouse marker
            const warehouseIcon = L.divIcon({
                className: 'warehouse-marker',
                html: '<i class="fas fa-warehouse"></i>',
                iconSize: [30, 30]
            });

            L.marker([warehouse.latitude, warehouse.longitude], { icon: warehouseIcon })
                .addTo(map)
                .bindPopup(`
                    <div class="warehouse-popup">
                        <h3>${warehouse.name}</h3>
                        <p>${warehouse.address}</p>
                    </div>
                `);

            // Add layer controls
            const deliveryPointsLayer = L.layerGroup().addTo(map);
            const warehouseLayer = L.layerGroup().addTo(map);
            const routesLayer = L.layerGroup().addTo(map);
            const optimizedRoutesLayer = L.layerGroup().addTo(map);

            L.control.layers({
                'Delivery Points': deliveryPointsLayer,
                'Warehouse': warehouseLayer,
                'Routes': routesLayer,
                'Optimized Routes': optimizedRoutesLayer
            }).addTo(map);
        }

        // Get delivery points
        const pointsResponse = await fetch(`${API_BASE_URL}/delivery/points`);
        const deliveryPoints = await pointsResponse.json();

        // Get active routes
        const routesResponse = await fetch(`${API_BASE_URL}/delivery/routes`);
        const routes = await routesResponse.json();
        const activeRoutes = routes.filter(route => route.status !== 'COMPLETED');

        // Update markers and routes
        updateMapMarkers(deliveryPoints);
        updateRoutes(activeRoutes);

        // Update sidebar
        const groupedPoints = {
            pending: deliveryPoints.filter(p => p.status === 'PENDING'),
            inProgress: deliveryPoints.filter(p => p.status === 'IN_PROGRESS'),
            delivered: deliveryPoints.filter(p => p.status === 'DELIVERED'),
            cancelled: deliveryPoints.filter(p => p.status === 'CANCELLED')
        };
        updateSidebarPoints(groupedPoints);

        // Set up real-time updates
        setInterval(async () => {
            const updatedPointsResponse = await fetch(`${API_BASE_URL}/delivery/points`);
            const updatedPoints = await updatedPointsResponse.json();
            updateMapMarkers(updatedPoints);

            const updatedRoutesResponse = await fetch(`${API_BASE_URL}/delivery/routes`);
            const updatedRoutes = await updatedRoutesResponse.json();
            const updatedActiveRoutes = updatedRoutes.filter(route => route.status !== 'COMPLETED');
            updateRoutes(updatedActiveRoutes);

            // Update sidebar with new data
            const updatedGroupedPoints = {
                pending: updatedPoints.filter(p => p.status === 'PENDING'),
                inProgress: updatedPoints.filter(p => p.status === 'IN_PROGRESS'),
                delivered: updatedPoints.filter(p => p.status === 'DELIVERED'),
                cancelled: updatedPoints.filter(p => p.status === 'CANCELLED')
            };
            updateSidebarPoints(updatedGroupedPoints);
        }, MAP_CONFIG.updateInterval);

    } catch (error) {
        console.error('Error initializing real-time map:', error);
        showToast('Error loading map data', 'error');
    }
}

// Update map markers with delivery points
function updateMapMarkers(deliveryPoints) {
    // Clear existing markers
    markers.forEach(marker => map.removeLayer(marker));
    markers = [];

    let bounds = L.latLngBounds([
        [MAP_CONFIG.warehouseLocation.lat, MAP_CONFIG.warehouseLocation.lng]
    ]);

    // Group points by status
    const groupedPoints = {
        pending: [],
        inProgress: [],
        delivered: [],
        cancelled: []
    };

    deliveryPoints.forEach(point => {
        // Add to appropriate group
        const status = point.status.toLowerCase();
        if (groupedPoints[status]) {
            groupedPoints[status].push(point);
        }

        const markerColor = MAP_CONFIG.markerColors[point.status] || MAP_CONFIG.markerColors.pending;
        
        // Create custom marker icon
        const markerIcon = L.divIcon({
            className: 'custom-marker',
            html: `<div style="background-color: ${markerColor}; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white;"></div>`,
            iconSize: [16, 16]
        });

        // Create marker
        const marker = L.marker([point.latitude, point.longitude], { icon: markerIcon })
            .addTo(map);

        // Add popup with delivery information
        marker.bindPopup(`
            <div class="delivery-popup">
                <h3>${point.name}</h3>
                <p><strong>Address:</strong> ${point.address}</p>
                <p><strong>Status:</strong> ${point.status}</p>
                <p><strong>Last Updated:</strong> ${formatDate(point.lastUpdated)}</p>
                ${point.estimatedDeliveryTime ? `<p><strong>ETA:</strong> ${formatDate(point.estimatedDeliveryTime)}</p>` : ''}
                <p><strong>Distance from Warehouse:</strong> ${calculateDistance(
                    MAP_CONFIG.warehouseLocation.lat,
                    MAP_CONFIG.warehouseLocation.lng,
                    point.latitude,
                    point.longitude
                ).toFixed(2)} km</p>
            </div>
        `);

        // Add click handler to zoom to point
        marker.on('click', () => {
            zoomToPoint(point);
            highlightSidebarPoint(point.id);
        });

        markers.push(marker);
        bounds.extend([point.latitude, point.longitude]);
    });

    // Update sidebar with grouped points
    updateSidebarPoints(groupedPoints);

    // Fit map to show all markers
    if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [50, 50] });
    }

    // Update status counts
    updateStatusCounts(deliveryPoints);
}

// Update routes
function updateRoutes(routes) {
    // Clear existing routes
    routeLines.forEach(line => map.removeLayer(line));
    routeLines = [];

    // Draw each route
    routes.forEach(route => {
        drawRoute(route);
    });

    // Optimize routes
    optimizeRoutes(routes);
}

// Draw a single route
function drawRoute(route) {
    const points = route.points.map(point => [point.latitude, point.longitude]);
    
    // Create polyline
    const polyline = L.polyline(points, {
        color: ROUTE_CONFIG.colors.default,
        weight: ROUTE_CONFIG.weights.default,
        opacity: 0.7,
        dashArray: ROUTE_CONFIG.dashArray.default
    }).addTo(map);

    // Add popup with route information
    polyline.bindPopup(`
        <div class="route-popup">
            <h3>Route #${route.id}</h3>
            <p><strong>Status:</strong> ${route.status}</p>
            <p><strong>Total Distance:</strong> ${route.totalDistance.toFixed(2)} km</p>
            <p><strong>Estimated Time:</strong> ${formatTime(route.estimatedTime)}</p>
            <p><strong>Delivery Points:</strong> ${route.points.length}</p>
        </div>
    `);

    routeLines.push(polyline);
}

// Optimize routes using the warehouse algorithms
async function optimizeRoutes(routes) {
    try {
        // Prepare data for optimization
        const source = {
            latitude: MAP_CONFIG.warehouseLocation.lat,
            longitude: MAP_CONFIG.warehouseLocation.lng
        };

        const destinations = routes.map(route => ({
            latitude: route.points[route.points.length - 1].latitude,
            longitude: route.points[route.points.length - 1].longitude
        }));

        // Get optimized route using the warehouse algorithms
        const optimizedRouteData = await warehouseAlgorithms.findOptimalRoute(
            routes,
            source,
            destinations
        );

        // Draw optimized route
        drawOptimizedRoute(optimizedRouteData);
    } catch (error) {
        console.error('Error optimizing routes:', error);
        showToast('Error optimizing delivery routes', 'error');
    }
}

// Draw optimized route
function drawOptimizedRoute(optimizedRouteData) {
    // Remove previous optimized route if exists
    if (optimizedRoute) {
        map.removeLayer(optimizedRoute);
    }

    // Create points array including warehouse
    const points = [
        [MAP_CONFIG.warehouseLocation.lat, MAP_CONFIG.warehouseLocation.lng],
        ...optimizedRouteData.route.map(point => [point.latitude, point.longitude])
    ];

    // Create optimized route polyline
    optimizedRoute = L.polyline(points, {
        color: ROUTE_CONFIG.colors.optimized,
        weight: ROUTE_CONFIG.weights.optimized,
        opacity: 0.8
    }).addTo(map);

    // Add popup with optimization details
    optimizedRoute.bindPopup(`
        <div class="route-popup optimized">
            <h3>Optimized Route</h3>
            <p><strong>Total Distance:</strong> ${optimizedRouteData.totalDistance.toFixed(2)} km</p>
            <p><strong>Estimated Time:</strong> ${formatTime(optimizedRouteData.estimatedTime)}</p>
            <p><strong>Delivery Points:</strong> ${optimizedRouteData.route.length}</p>
            <p><strong>Optimization Score:</strong> ${optimizedRouteData.score.toFixed(2)}</p>
        </div>
    `);

    // Add to route lines array
    routeLines.push(optimizedRoute);

    // Store the optimized route globally for saving
    optimizedRoute = optimizedRouteData.route; 
}

// Update route status in real-time
async function updateRouteStatus() {
    try {
        const response = await fetch(`${API_BASE_URL}/delivery/routes/status`);
        const routeStatuses = await response.json();

        // Update route styles based on status
        routeLines.forEach((line, index) => {
            const status = routeStatuses[index]?.status;
            if (status) {
                updateRouteStyle(line, status);
            }
        });
    } catch (error) {
        console.error('Error updating route status:', error);
    }
}

// Update route style based on status
function updateRouteStyle(line, status) {
    const style = {
        color: ROUTE_CONFIG.colors[status.toLowerCase()] || ROUTE_CONFIG.colors.default,
        weight: status === 'ACTIVE' ? ROUTE_CONFIG.weights.active : ROUTE_CONFIG.weights.default,
        dashArray: status === 'ACTIVE' ? ROUTE_CONFIG.dashArray.active : ROUTE_CONFIG.dashArray.default
    };

    line.setStyle(style);
}

// Update sidebar with grouped points
function updateSidebarPoints(groupedPoints) {
    // Update counts
    Object.entries(groupedPoints).forEach(([status, points]) => {
        const countElement = document.getElementById(`sidebar${status.charAt(0).toUpperCase() + status.slice(1)}Count`);
        if (countElement) {
            countElement.textContent = points.length;
        }
    });

    // Update point lists
    Object.entries(groupedPoints).forEach(([status, points]) => {
        const container = document.getElementById(`${status}Points`);
        if (container) {
            container.innerHTML = points.map(point => createSidebarPointElement(point)).join('');
        }
    });

    // Add click handlers to group headers
    document.querySelectorAll('.group-header').forEach(header => {
        header.onclick = () => {
            const group = header.parentElement;
            group.classList.toggle('expanded');
        };
    });

    // Add click handlers to point items
    document.querySelectorAll('.delivery-point-item').forEach(item => {
        item.onclick = () => {
            const pointId = item.dataset.pointId;
            const point = findPointById(pointId);
            if (point) {
                zoomToPoint(point);
                highlightSidebarPoint(pointId);
            }
        };
    });
}

// Create sidebar point element
function createSidebarPointElement(point) {
    const distance = calculateDistance(
        MAP_CONFIG.warehouseLocation.lat,
        MAP_CONFIG.warehouseLocation.lng,
        point.latitude,
        point.longitude
    );
    
    const eta = point.estimatedDeliveryTime 
        ? formatDate(point.estimatedDeliveryTime)
        : calculateETA(distance);

    return `
        <div class="delivery-point-item" data-point-id="${point.id}">
            <h5>${point.name}</h5>
            <p>${point.address}</p>
            <div class="eta">
                <i class="fas fa-clock"></i>
                <span>ETA: ${eta}</span>
            </div>
        </div>
    `;
}

// Zoom to a specific point
function zoomToPoint(point) {
    map.setView([point.latitude, point.longitude], SIDEBAR_CONFIG.zoomLevel, {
        animate: true,
        duration: SIDEBAR_CONFIG.animationDuration
    });
}

// Highlight point in sidebar
function highlightSidebarPoint(pointId) {
    // Remove active class from all points
    document.querySelectorAll('.delivery-point-item').forEach(item => {
        item.classList.remove('active');
    });

    // Add active class to selected point
    const selectedPoint = document.querySelector(`.delivery-point-item[data-point-id="${pointId}"]`);
    if (selectedPoint) {
        selectedPoint.classList.add('active');
        selectedPoint.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

// Find point by ID
function findPointById(pointId) {
    return markers.find(marker => marker.getPopup().getContent().includes(`data-point-id="${pointId}"`));
}

// Calculate ETA based on distance
function calculateETA(distance) {
    const averageSpeed = 30; // km/h
    const timeInHours = distance / averageSpeed;
    const now = new Date();
    const eta = new Date(now.getTime() + timeInHours * 60 * 60 * 1000);
    return formatDate(eta);
}

// Filter sidebar points
function filterSidebarPoints() {
    const searchTerm = document.getElementById('sidebarSearch').value.toLowerCase();
    
    document.querySelectorAll('.delivery-point-item').forEach(item => {
        const text = item.textContent.toLowerCase();
        const shouldShow = text.includes(searchTerm);
        item.style.display = shouldShow ? '' : 'none';
    });

    // Expand groups that have visible items
    document.querySelectorAll('.status-group').forEach(group => {
        const hasVisibleItems = Array.from(group.querySelectorAll('.delivery-point-item'))
            .some(item => item.style.display !== 'none');
        group.classList.toggle('expanded', hasVisibleItems);
    });
}

// Real-time Delivery Tracking
function initializeDeliveryTracking() {
    const trackingInterval = setInterval(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/delivery/active`);
            const activeDeliveries = await response.json();
            
            activeDeliveries.forEach(delivery => {
                updateDeliveryStatus(delivery);
                updateDeliveryMarker(delivery);
                updateDeliveryETA(delivery);
            });
        } catch (error) {
            console.error('Error updating delivery tracking:', error);
        }
    }, 30000); // Update every 30 seconds
    
    return trackingInterval;
}

function updateDeliveryStatus(delivery) {
    const statusElement = document.querySelector(`#delivery-${delivery.id} .delivery-status`);
    if (statusElement) {
        statusElement.textContent = delivery.status;
        statusElement.className = `delivery-status ${delivery.status.toLowerCase()}`;
    }
}

function updateDeliveryMarker(delivery) {
    const marker = markers.find(m => m.deliveryId === delivery.id);
    if (marker) {
        marker.setLatLng([delivery.currentLocation.latitude, delivery.currentLocation.longitude]);
        marker.setIcon(getMarkerIcon(delivery.status));
    }
}

function updateDeliveryETA(delivery) {
    const etaElement = document.querySelector(`#delivery-${delivery.id} .delivery-eta`);
    if (etaElement) {
        const eta = calculateETA(delivery.distanceRemaining);
        etaElement.textContent = `ETA: ${eta}`;
    }
}

// Time Slot Management
async function loadAvailableTimeSlots(address) {
    try {
        const response = await fetch(`${API_BASE_URL}/delivery/slots?address=${encodeURIComponent(address)}`);
        const slots = await response.json();
        displayTimeSlots(slots);
    } catch (error) {
        console.error('Error loading time slots:', error);
        showToast('Failed to load delivery time slots', 'error');
    }
}

function displayTimeSlots(slots) {
    const slotsContainer = document.getElementById('timeSlotsContainer');
    if (!slotsContainer) return;
    
    slotsContainer.innerHTML = '';
    
    slots.forEach(slot => {
        const slotElement = document.createElement('div');
        slotElement.className = `time-slot ${slot.available ? 'available' : 'unavailable'}`;
        slotElement.innerHTML = `
            <div class="slot-time">${formatTimeSlot(slot.time)}</div>
            <div class="slot-details">
                <span class="estimated-time">${slot.estimatedTime} mins</span>
                <span class="capacity">${slot.availableCapacity} slots left</span>
            </div>
            ${slot.available ? `
                <button onclick="selectTimeSlot('${slot.time}')" class="select-slot-btn">
                    Select
                </button>
            ` : ''}
        `;
        slotsContainer.appendChild(slotElement);
    });
}

function formatTimeSlot(time) {
    return new Date(time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function selectTimeSlot(time) {
    const selectedSlot = document.querySelector('.time-slot.selected');
    if (selectedSlot) {
        selectedSlot.classList.remove('selected');
    }
    
    const slot = document.querySelector(`.time-slot[data-time="${time}"]`);
    if (slot) {
        slot.classList.add('selected');
        document.getElementById('selectedTimeSlot').value = time;
    }
}

// Route Optimization
async function optimizeDeliveryRoute(deliveries, vehicleCapacity) {
    try {
        // Get warehouse location
        const warehouseResponse = await fetch(`${API_BASE_URL}/delivery/warehouses`);
        const warehouses = await warehouseResponse.json();
        let warehouse = null;
        if (Array.isArray(warehouses)) {
            warehouse = warehouses.find(w => w.address && w.address.includes('Subhash Nagar')) || warehouses[0];
        }
        if (!warehouse) {
            throw new Error('No warehouse found');
        }

        // Get all available routes
        const routesResponse = await fetch(`${API_BASE_URL}/delivery/routes`);
        const allRoutes = await routesResponse.json();

        // Choose algorithm based on number of deliveries
        let optimizedRoute;
        if (deliveries.length <= 5) {
            // Use Dijkstra's algorithm for small number of deliveries
            const response = await fetch(`${API_BASE_URL}/delivery/routing/shortest-path`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    source: warehouse,
                    destinations: deliveries,
                    routes: allRoutes
                })
            });

            if (!response.ok) {
                throw new Error('Failed to optimize route with Dijkstra\'s algorithm');
            }

            optimizedRoute = await response.json();
            optimizedRoute.algorithm = 'Dijkstra';
        } else {
            // Use Kruskal's algorithm for larger number of deliveries
            const response = await fetch(`${API_BASE_URL}/delivery/routing/minimum-spanning-tree`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify([warehouse, ...deliveries])
            });

            if (!response.ok) {
                throw new Error('Failed to optimize route with Kruskal\'s algorithm');
            }

            optimizedRoute = await response.json();
            optimizedRoute.algorithm = 'Kruskal';
        }

        displayOptimizedRoute(optimizedRoute);
        drawOptimizedRoute(optimizedRoute);
        return optimizedRoute;

    } catch (error) {
        console.error('Error optimizing route:', error);
        showToast('Failed to optimize delivery route: ' + error.message, 'error');
        throw error;
    }
}

// Main function to optimize selected route
async function optimizeSelectedRoute() {
    try {
        // Get selected deliveries
        const selectedCheckboxes = document.querySelectorAll('#deliverySelectionList input[type=checkbox]:checked');
        
        if (selectedCheckboxes.length === 0) {
            showToast('Please select at least one delivery to optimize route.', 'error');
            return;
        }

        // Get vehicle capacity
        const vehicleVolume = parseFloat(document.getElementById('vehicleVolume').value);
        const vehicleWeight = parseFloat(document.getElementById('vehicleWeight').value);

        if (!vehicleVolume || !vehicleWeight) {
            showToast('Please enter vehicle capacity (volume and weight).', 'error');
            return;
        }

        // Calculate total volume and weight of selected deliveries
        let totalVolume = 0;
        let totalWeight = 0;
        const selectedDeliveries = [];

        selectedCheckboxes.forEach(checkbox => {
            const volume = parseFloat(checkbox.dataset.volume);
            const weight = parseFloat(checkbox.dataset.weight);
            const address = checkbox.dataset.address;
            const latitude = parseFloat(checkbox.dataset.latitude);
            const longitude = parseFloat(checkbox.dataset.longitude);
            const orderId = checkbox.value;

            totalVolume += volume;
            totalWeight += weight;

            selectedDeliveries.push({
                id: orderId,
                address: address,
                latitude: latitude,
                longitude: longitude,
                volume: volume,
                weight: weight
            });
        });

        // Validate vehicle capacity
        if (totalVolume > vehicleVolume) {
            showToast(`Total volume (${totalVolume.toFixed(2)} m³) exceeds vehicle capacity (${vehicleVolume} m³).`, 'error');
            return;
        }

        if (totalWeight > vehicleWeight) {
            showToast(`Total weight (${totalWeight.toFixed(2)} kg) exceeds vehicle capacity (${vehicleWeight} kg).`, 'error');
            return;
        }

        // Show loading state
        showToast('Optimizing route...', 'info');
        
        // Get warehouse location
        const warehouseResponse = await fetch(`${API_BASE_URL}/delivery/warehouses`);
        const warehouses = await warehouseResponse.json();
        const warehouse = warehouses.find(w => w.address.includes('Subhash Nagar')) || warehouses[0];

        if (!warehouse) {
            throw new Error('No warehouse found');
        }

        // Get all available routes
        const routesResponse = await fetch(`${API_BASE_URL}/delivery/routes`);
        const allRoutes = await routesResponse.json();

        // Choose algorithm based on number of deliveries
        let optimizedRoute;
        if (selectedDeliveries.length <= 5) {
            // Use Dijkstra's algorithm for small number of deliveries
            const response = await fetch(`${API_BASE_URL}/delivery/routing/shortest-path`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    source: warehouse,
                    destinations: selectedDeliveries,
                    routes: allRoutes
                })
            });

            if (!response.ok) {
                throw new Error('Failed to optimize route with Dijkstra\'s algorithm');
            }

            optimizedRoute = await response.json();
            optimizedRoute.algorithm = 'Dijkstra';
            optimizedRoute.totalVolume = totalVolume;
            optimizedRoute.totalWeight = totalWeight;
            optimizedRoute.vehicleCapacity = { volume: vehicleVolume, weight: vehicleWeight };
        } else {
            // Use Kruskal's algorithm for larger number of deliveries
            const response = await fetch(`${API_BASE_URL}/delivery/routing/minimum-spanning-tree`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify([warehouse, ...selectedDeliveries])
            });

            if (!response.ok) {
                throw new Error('Failed to optimize route with Kruskal\'s algorithm');
            }

            optimizedRoute = await response.json();
            optimizedRoute.algorithm = 'Kruskal';
            optimizedRoute.totalVolume = totalVolume;
            optimizedRoute.totalWeight = totalWeight;
            optimizedRoute.vehicleCapacity = { volume: vehicleVolume, weight: vehicleWeight };
        }

        // Display the optimized route
        displayOptimizedRoute(optimizedRoute);
        
        // Show success message
        showToast(`Route optimized successfully using ${optimizedRoute.algorithm}'s algorithm!`, 'success');

    } catch (error) {
        console.error('Error optimizing route:', error);
        showToast('Failed to optimize delivery route: ' + error.message, 'error');
    }
}

// Save Delivery Route
async function saveDeliveryRoute() {
    if (!window.optimizedRoute) {
        showToast('Please optimize a route first before saving.', 'error');
        return;
    }

    const deliveryDate = document.getElementById('deliveryDate').value;
    if (!deliveryDate) {
        showToast('Please select a delivery date.', 'error');
        return;
    }

    try {
        showToast('Saving route...', 'info');
        
        const response = await fetch(`${API_BASE_URL}/delivery/save-route`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                optimizedRoute: window.optimizedRoute,
                deliveryDate: deliveryDate,
                algorithm: window.optimizedRoute.algorithm,
                totalVolume: window.optimizedRoute.totalVolume,
                totalWeight: window.optimizedRoute.totalWeight,
                vehicleCapacity: window.optimizedRoute.vehicleCapacity
            })
        });

        if (!response.ok) {
            throw new Error(`Failed to save route: ${response.statusText}`);
        }

        const result = await response.json();
        showToast('Route saved successfully!', 'success');
        console.log('Saved route:', result);
        
        // Clear the optimized route display
        const routeContainer = document.getElementById('optimizedRouteContainer');
        if (routeContainer) {
            routeContainer.style.display = 'none';
        }
        
        // Reset the form
        document.getElementById('vehicleVolume').value = '';
        document.getElementById('vehicleWeight').value = '';
        document.getElementById('deliveryDate').value = '';
        
        // Uncheck all delivery checkboxes
        const checkboxes = document.querySelectorAll('#deliverySelectionList input[type=checkbox]');
        checkboxes.forEach(checkbox => checkbox.checked = false);
        
        // Clear the global optimized route
        window.optimizedRoute = null;
        
    } catch (error) {
        console.error('Error saving route:', error);
        showToast(`Error saving route: ${error.message}`, 'error');
    }
}

// Validate vehicle capacity against selected deliveries
function validateVehicleCapacity() {
    const vehicleVolume = parseFloat(document.getElementById('vehicleVolume').value) || 0;
    const vehicleWeight = parseFloat(document.getElementById('vehicleWeight').value) || 0;
    
    if (vehicleVolume === 0 || vehicleWeight === 0) {
        return; // Don't validate if capacity not set
    }
    
    const selectedCheckboxes = document.querySelectorAll('#deliverySelectionList input[type=checkbox]:checked');
    let totalVolume = 0;
    let totalWeight = 0;
    
    selectedCheckboxes.forEach(checkbox => {
        totalVolume += parseFloat(checkbox.dataset.volume) || 0;
        totalWeight += parseFloat(checkbox.dataset.weight) || 0;
    });
    
    // Remove existing warning
    const existingWarning = document.querySelector('.capacity-warning');
    if (existingWarning) {
        existingWarning.remove();
    }
    
    // Show warning if capacity exceeded
    if (totalVolume > vehicleVolume || totalWeight > vehicleWeight) {
        const warning = document.createElement('div');
        warning.className = 'capacity-warning show';
        warning.innerHTML = `
            <i class="fas fa-exclamation-triangle"></i>
            <strong>Capacity Warning:</strong> 
            ${totalVolume > vehicleVolume ? `Volume (${totalVolume.toFixed(2)} m³) exceeds capacity (${vehicleVolume} m³). ` : ''}
            ${totalWeight > vehicleWeight ? `Weight (${totalWeight.toFixed(2)} kg) exceeds capacity (${vehicleWeight} kg).` : ''}
        `;
        
        const deliveryList = document.getElementById('deliverySelectionList');
        deliveryList.parentNode.insertBefore(warning, deliveryList.nextSibling);
    }
}

// Add event listeners for capacity validation
function addCapacityValidationListeners() {
    const vehicleVolumeInput = document.getElementById('vehicleVolume');
    const vehicleWeightInput = document.getElementById('vehicleWeight');
    
    if (vehicleVolumeInput) {
        vehicleVolumeInput.addEventListener('input', validateVehicleCapacity);
    }
    if (vehicleWeightInput) {
        vehicleWeightInput.addEventListener('input', validateVehicleCapacity);
    }
    
    // Add event listeners to checkboxes
    const deliveryList = document.getElementById('deliverySelectionList');
    if (deliveryList) {
        deliveryList.addEventListener('change', function(e) {
            if (e.target.type === 'checkbox') {
                validateVehicleCapacity();
            }
        });
    }
}

// Patch for map cleanup in demo functions
function showDijkstraPath(locations) {
    if (window.routeMap) {
        window.routeMap.remove();
        window.routeMap = null;
    }
    window.routeMap = L.map('routeMap').setView([30.33, 78.04], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(window.routeMap);
    const latlngs = [];
    locations.forEach(loc => {
        latlngs.push([loc.latitude, loc.longitude]);
        L.marker([loc.latitude, loc.longitude]).addTo(window.routeMap)
            .bindPopup(`<b>${loc.address}</b>`);
    });
    L.polyline(latlngs, {color: 'red', weight: 4}).addTo(window.routeMap);
    window.routeMap.fitBounds(latlngs, {padding: [30, 30]});
}

function showKruskalMST(locations, mstEdges) {
    if (window.routeMap) {
        window.routeMap.remove();
        window.routeMap = null;
    }
    window.routeMap = L.map('routeMap').setView([30.33, 78.04], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(window.routeMap);
    locations.forEach(loc => {
        L.marker([loc.latitude, loc.longitude]).addTo(window.routeMap)
            .bindPopup(`<b>${loc.address}</b>`);
    });
    mstEdges.forEach(edge => {
        const src = locations.find(l => l.id === edge.source);
        const dst = locations.find(l => l.id === edge.destination);
        if (src && dst) {
            L.polyline([[src.latitude, src.longitude], [dst.latitude, dst.longitude]], {
                color: 'blue', weight: 4, opacity: 0.7
            }).addTo(window.routeMap);
        }
    });
    const latlngs = locations.map(loc => [loc.latitude, loc.longitude]);
    window.routeMap.fitBounds(latlngs, {padding: [30, 30]});
}

function showMSTOnMap() {
    if (window.mstMap) {
        window.mstMap.remove();
        window.mstMap = null;
    }
    window.mstMap = L.map('mstMap').setView([30.33, 78.04], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(window.mstMap);
    // Add markers
    mstDemoLocations.forEach(loc => {
        L.marker([loc.latitude, loc.longitude]).addTo(window.mstMap)
            .bindPopup(`<b>${loc.name}</b>`);
    });
    // Draw MST edges
    mstDemoEdges.forEach(edge => {
        const src = mstDemoLocations[edge.source];
        const dst = mstDemoLocations[edge.dest];
        L.polyline([[src.latitude, src.longitude], [dst.latitude, dst.longitude]], {
            color: 'blue', weight: 4, opacity: 0.7
        }).addTo(window.mstMap);
    });
    // Fit map to markers
    const latlngs = mstDemoLocations.map(loc => [loc.latitude, loc.longitude]);
    window.mstMap.fitBounds(latlngs, {padding: [30, 30]});
}

function initializePlanRouteMap(deliveryPoints, retryCount = 0) {
    const mapContainer = document.getElementById('planRouteMap');
    if (!mapContainer) {
        if (retryCount < 10) {
            setTimeout(() => initializePlanRouteMap(deliveryPoints, retryCount + 1), 100);
        }
        return;
    }
    // Remove previous map if exists
    if (window.planRouteMap) {
        window.planRouteMap.remove();
        window.planRouteMap = null;
    }
    // Create map
    window.planRouteMap = L.map('planRouteMap').setView([30.33, 78.04], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(window.planRouteMap);
    // Add markers if deliveryPoints provided
    if (Array.isArray(deliveryPoints) && deliveryPoints.length > 0) {
        const latlngs = [];
        deliveryPoints.forEach(point => {
            if (point.latitude && point.longitude) {
                latlngs.push([point.latitude, point.longitude]);
                L.marker([point.latitude, point.longitude]).addTo(window.planRouteMap)
                    .bindPopup(`<b>${point.name || point.customerName || point.address}</b><br>${point.address || ''}`);
            }
        });
        if (latlngs.length > 0) {
            window.planRouteMap.fitBounds(latlngs, {padding: [30, 30]});
        }
    }
}

// 8 hypothetical Dehradun locations for MST demo
const dehradunOrders = [
  { id: 1, name: 'Clock Tower', lat: 30.3256, lng: 78.0437 },
  { id: 2, name: 'ISBT', lat: 30.2900, lng: 78.0535 },
  { id: 3, name: 'Rajpur Road', lat: 30.3547, lng: 78.0800 },
  { id: 4, name: 'Prem Nagar', lat: 30.3542, lng: 77.9470 },
  { id: 5, name: 'Sahastradhara', lat: 30.3872, lng: 78.1317 },
  { id: 6, name: 'Subhash Nagar', lat: 30.3342, lng: 78.0517 },
  { id: 7, name: 'Vasant Vihar', lat: 30.3200, lng: 78.0120 },
  { id: 8, name: 'Dalanwala', lat: 30.3362, lng: 78.0627 }
];

// Simple MST edges for demo
const mstEdges = [
  { source: 0, dest: 1 },
  { source: 1, dest: 2 },
  { source: 2, dest: 3 },
  { source: 2, dest: 4 },
  { source: 1, dest: 5 },
  { source: 0, dest: 6 },
  { source: 6, dest: 7 }
];

function showDehradunMSTOnLeafletMap() {
  // Remove previous map if exists
  if (window.planRouteMap) {
    window.planRouteMap.remove();
    window.planRouteMap = null;
  }
  const mapDiv = document.getElementById('planRouteMap');
  if (!mapDiv) return;
  window.planRouteMap = L.map('planRouteMap').setView([30.33, 78.04], 12);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors'
  }).addTo(window.planRouteMap);
  // Add markers
  dehradunOrders.forEach(loc => {
    L.marker([loc.lat, loc.lng]).addTo(window.planRouteMap)
      .bindPopup(`<b>${loc.name}</b>`);
  });
  // Draw MST edges
  mstEdges.forEach(edge => {
    const src = dehradunOrders[edge.source];
    const dst = dehradunOrders[edge.dest];
    L.polyline([
      [src.lat, src.lng],
      [dst.lat, dst.lng]
    ], {
      color: '#4169E1',
      weight: 4,
      opacity: 0.8
    }).addTo(window.planRouteMap);
  });
}

// Auto-calculate estimated time for Add/Edit Delivery Route
function getAverageSpeed(routeType) {
    switch (routeType) {
        case 'EXPRESS': return 60;
        case 'ECONOMY': return 30;
        default: return 40; // Standard
    }
}

function updateEstimatedTime() {
    const distance = parseFloat(document.getElementById('distance').value);
    const routeType = document.getElementById('routeType').value;
    if (!isNaN(distance) && distance > 0) {
        const speed = getAverageSpeed(routeType);
        const time = distance / speed;
        document.getElementById('estimatedTime').value = time.toFixed(2);
    }
}

const distanceInput = document.getElementById('distance');
const routeTypeInput = document.getElementById('routeType');
if (distanceInput) distanceInput.addEventListener('input', updateEstimatedTime);
if (routeTypeInput) routeTypeInput.addEventListener('change', updateEstimatedTime);