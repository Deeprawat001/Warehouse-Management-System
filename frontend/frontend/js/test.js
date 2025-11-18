// test.js
// 8 hypothetical orders/locations in Dehradun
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

// Simple MST (Kruskal's) for small set: connect in a chain for demo
const mstEdges = [
  { source: 0, dest: 1 },
  { source: 1, dest: 2 },
  { source: 2, dest: 3 },
  { source: 2, dest: 4 },
  { source: 1, dest: 5 },
  { source: 0, dest: 6 },
  { source: 6, dest: 7 }
];

function showDehradunMSTOnGoogleMap() {
  // Create map if not already present
  let mapDiv = document.getElementById('dehradunMSTMap');
  if (!mapDiv) {
    mapDiv = document.createElement('div');
    mapDiv.id = 'dehradunMSTMap';
    mapDiv.style.width = '100%';
    mapDiv.style.height = '600px';
    mapDiv.style.margin = '24px 0';
    document.body.appendChild(mapDiv);
  }
  mapDiv.innerHTML = '';

  // Center map on Dehradun
  const center = { lat: 30.33, lng: 78.04 };
  const map = new google.maps.Map(mapDiv, {
    zoom: 12,
    center: center,
    mapTypeId: 'roadmap'
  });

  // Add markers
  dehradunOrders.forEach(loc => {
    new google.maps.Marker({
      position: { lat: loc.lat, lng: loc.lng },
      map: map,
      title: loc.name
    });
  });

  // Draw MST edges
  mstEdges.forEach(edge => {
    const src = dehradunOrders[edge.source];
    const dst = dehradunOrders[edge.dest];
    const line = new google.maps.Polyline({
      path: [ { lat: src.lat, lng: src.lng }, { lat: dst.lat, lng: dst.lng } ],
      geodesic: true,
      strokeColor: '#4285F4',
      strokeOpacity: 0.8,
      strokeWeight: 4,
      map: map
    });
  });
}

// To use: include this file and Google Maps JS API in your HTML, then call showDehradunMSTOnGoogleMap() on Kruskal's MST button click. 