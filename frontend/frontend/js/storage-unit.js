document.addEventListener('DOMContentLoaded', function () {
    // DOM Elements
    const addStorageBtn = document.getElementById('addStorageBtn');
    const refreshBtn = document.getElementById('refreshBtn');
    const storageFormContainer = document.getElementById('storageFormContainer');
    const storageUnitForm = document.getElementById('storageUnitForm');
    const cancelBtn = document.getElementById('cancelBtn');
    const storageUnitsList = document.getElementById('storageUnitsList');
    const messageContainer = document.getElementById('messageContainer');

    // API Base URL
    const API_BASE_URL = "http://localhost:8080/api/storage-units";

    // Event Listeners
    addStorageBtn.addEventListener('click', showAddForm);
    refreshBtn.addEventListener('click', fetchStorageUnits);
    storageUnitForm.addEventListener('submit', handleFormSubmit);
    cancelBtn.addEventListener('click', hideForm);

    // Initialize WarehouseAlgorithms
    const warehouseAlgorithms = new WarehouseAlgorithms();

    // Add optimize storage button handler
    document.getElementById('optimizeStorageBtn').addEventListener('click', async () => {
        try {
            // Get all products and storage units
            const products = await fetchProducts();
            const storageUnits = await fetchStorageUnits();

            // Optimize storage allocation
            const allocation = await warehouseAlgorithms.optimizeStorageAllocation(products, storageUnits);

            // Update storage units with optimized allocation
            for (const [unitId, productAllocation] of Object.entries(allocation)) {
                const unit = storageUnits.find(u => u.unitId === unitId);
                if (unit) {
                    let totalVolume = 0;
                    let totalWeight = 0;

                    for (const [productId, quantity] of Object.entries(productAllocation)) {
                        const product = products.find(p => p.id === productId);
                        if (product) {
                            totalVolume += product.volume * quantity;
                            totalWeight += product.weight * quantity;
                        }
                    }

                    // Update storage unit
                    unit.currentVolume = totalVolume;
                    unit.currentWeight = totalWeight;
                    await updateStorageUnit(unit);
                }
            }

            // Refresh storage units display
            await fetchStorageUnits();
            showMessage('Storage optimization completed successfully!');
        } catch (error) {
            console.error('Error optimizing storage:', error);
            showMessage('Failed to optimize storage: ' + error.message, false);
        }
    });

    // Initial load
    fetchStorageUnits();

    // Functions
    function showAddForm() {
        storageUnitForm.reset();
        document.getElementById('id').value = '';
        document.getElementById('unitId').value = '';
        storageFormContainer.style.display = 'block';
    }

    function hideForm() {
        storageFormContainer.style.display = 'none';
    }

    function showMessage(message, isSuccess = true) {
        messageContainer.textContent = message;
        messageContainer.className = 'message-container ' + (isSuccess ? 'message-success' : 'message-error');
        messageContainer.style.display = 'block';

        setTimeout(() => {
            messageContainer.style.display = 'none';
        }, 3000);
    }

    async function fetchStorageUnits() {
        try {
            const response = await fetch(API_BASE_URL);
            if (!response.ok) {
                throw new Error('Failed to fetch storage units');
            }

            const storageUnits = await response.json();
            renderStorageUnits(storageUnits);
        } catch (error) {
            console.error('Error fetching storage units:', error);
            showMessage('Failed to load storage units: ' + error.message, false);
        }
    }

    function renderStorageUnits(storageUnits) {
        storageUnitsList.innerHTML = '';

        storageUnits.forEach(unit => {
            const row = document.createElement('tr');

            row.innerHTML = `
                <td>${unit.unitId || unit._id || ''}</td>
                <td>${unit.aisle}</td>
                <td>${unit.rack}</td>
                <td>${unit.zone}</td>
                <td>${unit.availability ? 'Occupied' : 'Available'}</td>
                <td>${unit.currentVolume}</td>
                <td>${unit.maxVolume}</td>
                <td>${unit.currentWeight}</td>
                <td>${unit.maxWeight}</td>
                <td class="action-btns">
                    <button class="action-btn edit-btn" data-id="${unit._id}">Edit</button>
                    <button class="action-btn delete-btn" data-id="${unit._id}">Delete</button>
                </td>
            `;

            storageUnitsList.appendChild(row);
        });

        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', handleEdit);
        });

        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', handleDelete);
        });
    }

    async function handleFormSubmit(e) {
        e.preventDefault();

        const formData = new FormData(storageUnitForm);
        const id = formData.get('id');

        const unitData = {
            aisle: formData.get('aisle'),
            unitId: formData.get('unitId'),
            rack: formData.get('rack'),
            zone: formData.get('zone'),
            maxVolume: parseFloat(formData.get('maxVolume')),
            currentVolume: parseFloat(formData.get('currentVolume')),
            maxWeight: parseFloat(formData.get('maxWeight')),
            currentWeight: parseFloat(formData.get('currentWeight')),
            availability: formData.get('availability') === 'on'
        };

        try {
            let response;

            if (id) {
                // Update
                response = await fetch(`${API_BASE_URL}/${id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(unitData)
                });
            } else {
                // Create
                response = await fetch(API_BASE_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(unitData)
                });
            }

            if (!response.ok) {
                throw new Error(id ? 'Failed to update storage unit' : 'Failed to create storage unit');
            }

            const result = await response.json();
            showMessage(id ? 'Storage unit updated successfully!' : 'Storage unit created successfully!');
            hideForm();
            fetchStorageUnits();
        } catch (error) {
            console.error('Error saving storage unit:', error);
            showMessage('Error: ' + error.message, false);
        }
    }

    async function handleEdit(e) {
        const id = e.target.getAttribute('data-id');

        try {
            const response = await fetch(`${API_BASE_URL}/${id}`);
            if (!response.ok) {
                throw new Error('Failed to fetch storage unit details');
            }

            const unit = await response.json();

            // Populate form
            document.getElementById('id').value = unit._id || unit.id;
            document.getElementById('unitId').value = unit.unitId || '';
            document.getElementById('aisle').value = unit.aisle;
            document.getElementById('rack').value = unit.rack;
            document.getElementById('zone').value = unit.zone;
            document.getElementById('maxVolume').value = unit.maxVolume;
            document.getElementById('currentVolume').value = unit.currentVolume;
            document.getElementById('maxWeight').value = unit.maxWeight;
            document.getElementById('currentWeight').value = unit.currentWeight;
            document.getElementById('availability').checked = unit.availability;

            storageFormContainer.style.display = 'block';
        } catch (error) {
            console.error('Error fetching storage unit:', error);
            showMessage('Failed to load storage unit: ' + error.message, false);
        }
    }

    async function handleDelete(e) {
        const id = e.target.getAttribute('data-id');

        if (!confirm('Are you sure you want to delete this storage unit?')) {
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/${id}`, {
                method: 'DELETE'
            });

            if (!response.ok) {
                throw new Error('Failed to delete storage unit');
            }

            showMessage('Storage unit deleted successfully!');
            fetchStorageUnits();
        } catch (error) {
            console.error('Error deleting storage unit:', error);
            showMessage('Failed to delete storage unit: ' + error.message, false);
        }
    }
});
