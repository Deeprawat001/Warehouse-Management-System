document.addEventListener('DOMContentLoaded', () => {
  fetchInventoryItems();
  fetchStorageUnits();
  setupEventListeners();
});

function setupEventListeners() {
  const searchInput = document.getElementById('searchInput');
  const zoneFilter = document.getElementById('zoneFilter');
  const capacityFilter = document.getElementById('capacityFilter');

  searchInput.addEventListener('input', filterStorageUnits);
  zoneFilter.addEventListener('change', filterStorageUnits);
  capacityFilter.addEventListener('change', filterStorageUnits);
}

async function fetchStorageUnits() {
  try {
    const response = await fetch('http://localhost:8080/api/storage-units');
    const units = await response.json();
    const storageUnitsContainer = document.getElementById('storage-units-container');
    storageUnitsContainer.innerHTML = '';

    if (units.length === 0) {
      showEmptyState();
      return;
    }

    units.forEach(unit => {
      const unitCard = createStorageUnitCard(unit);
      storageUnitsContainer.appendChild(unitCard);
    });
  } catch (error) {
    console.error('Error fetching storage units:', error);
    showError('Failed to load storage units');
  }
}

function createStorageUnitCard(unit) {
  const unitCard = document.createElement('div');
  unitCard.className = 'storage-unit-card';
  unitCard.dataset.unitId = unit.id;
  unitCard.dataset.zone = unit.zone;
  unitCard.dataset.capacity = calculateCapacityPercentage(unit);

  const weightPercentage = (unit.currentWeight / unit.maxWeight) * 100;
  const volumePercentage = (unit.currentVolume / unit.maxVolume) * 100;
  const capacityClass = getCapacityClass(Math.max(weightPercentage, volumePercentage));

  unitCard.innerHTML = `
    <div class="unit-header">
      <h3><i class="fas fa-warehouse"></i> Storage Unit: ${unit.unitId}</h3>
      <p><i class="fas fa-map-marker-alt"></i> Zone: ${unit.zone} | Aisle: ${unit.aisle} | Rack: ${unit.rack}</p>
    </div>
    <div class="capacity-info">
      <div class="capacity-bar">
        <div class="capacity-fill ${capacityClass}" style="width: ${Math.max(weightPercentage, volumePercentage)}%"></div>
      </div>
      <div class="capacity-text">
        <span>Weight: ${unit.currentWeight.toFixed(1)}/${unit.maxWeight.toFixed(1)} kg</span>
        <span>Volume: ${unit.currentVolume.toFixed(1)}/${unit.maxVolume.toFixed(1)} m³</span>
      </div>
    </div>
    <div class="unit-items" id="unit-items-${unit.id}">
      <h4><i class="fas fa-boxes"></i> Items in this unit</h4>
      <div class="items-list"></div>
    </div>
  `;
  return unitCard;
}

async function fetchInventoryItems() {
  try {
    const response = await fetch('http://localhost:8080/api/inventory');
    const items = await response.json();
    
    // Group items by storage unit
    const itemsByUnit = items.reduce((acc, item) => {
      if (!acc[item.storageUnitId]) {
        acc[item.storageUnitId] = [];
      }
      acc[item.storageUnitId].push(item);
      return acc;
    }, {});

    // Update each storage unit's items list
    Object.entries(itemsByUnit).forEach(([unitId, unitItems]) => {
      const itemsList = document.querySelector(`#unit-items-${unitId} .items-list`);
      if (itemsList) {
        itemsList.innerHTML = '';
        unitItems.forEach(item => {
          const itemElement = createInventoryItemElement(item);
          itemsList.appendChild(itemElement);
        });
      }
    });
  } catch (error) {
    console.error('Error fetching inventory:', error);
    showError('Failed to load inventory items');
  }
}

function createInventoryItemElement(item) {
  const itemElement = document.createElement('div');
  itemElement.className = 'inventory-item';
  itemElement.innerHTML = `
    <div class="item-details">
      <p><strong>Product ID:</strong> ${item.productId}</p>
      <span class="quantity">${item.quantity} units</span>
    </div>
  `;
  return itemElement;
}

function filterStorageUnits() {
  const searchTerm = document.getElementById('searchInput').value.toLowerCase();
  const zoneFilter = document.getElementById('zoneFilter').value;
  const capacityFilter = document.getElementById('capacityFilter').value;
  
  const cards = document.querySelectorAll('.storage-unit-card');
  
  cards.forEach(card => {
    const unitId = card.dataset.unitId;
    const zone = card.dataset.zone;
    const capacity = parseFloat(card.dataset.capacity);
    
    const matchesSearch = card.textContent.toLowerCase().includes(searchTerm);
    const matchesZone = !zoneFilter || zone === zoneFilter;
    const matchesCapacity = !capacityFilter || 
      (capacityFilter === 'available' && capacity < 80) ||
      (capacityFilter === 'full' && capacity >= 80);
    
    card.style.display = matchesSearch && matchesZone && matchesCapacity ? 'block' : 'none';
  });
}

function calculateCapacityPercentage(unit) {
  const weightPercentage = (unit.currentWeight / unit.maxWeight) * 100;
  const volumePercentage = (unit.currentVolume / unit.maxVolume) * 100;
  return Math.max(weightPercentage, volumePercentage);
}

function getCapacityClass(percentage) {
  if (percentage >= 90) return 'danger';
  if (percentage >= 70) return 'warning';
  return '';
}

function showEmptyState() {
  const container = document.getElementById('storage-units-container');
  container.innerHTML = `
    <div class="empty-state">
      <i class="fas fa-warehouse"></i>
      <h3>No Storage Units Found</h3>
      <p>Add new storage units to start managing your inventory</p>
    </div>
  `;
}

function showError(message) {
  const container = document.getElementById('storage-units-container');
  container.innerHTML = `
    <div class="empty-state">
      <i class="fas fa-exclamation-circle"></i>
      <h3>Error</h3>
      <p>${message}</p>
    </div>
  `;
}

const vehicleCapacity = {
    volume: parseFloat(document.getElementById('vehicleVolume').value),
    weight: parseFloat(document.getElementById('vehicleWeight').value)
};
