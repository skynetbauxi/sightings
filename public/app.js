const socket = io();

const statusEl = document.getElementById('status');
const listEl = document.getElementById('sightings-list');
const btnDriving = document.getElementById('btn-driving');
const btnParked = document.getElementById('btn-parked');
const btnPerson = document.getElementById('btn-person');

let map;
let markers = {};
let userMarker;

// Initialize map
function initMap() {
  map = L.map('map', {
    zoomControl: false,
    attributionControl: true
  }).setView([47.8, 13.0], 10); // Default to around Salzburg/Austria

  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap &copy; CARTO'
  }).addTo(map);

  L.control.zoom({ position: 'bottomright' }).addTo(map);
}

function formatTime(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatAge(ts) {
  const mins = Math.floor((Date.now() - ts) / 60000);
  if (mins < 1) return 'just now';
  if (mins === 1) return '1 min ago';
  return `${mins} min ago`;
}

function updateList(sightings) {
  if (sightings.length === 0) {
    listEl.innerHTML = '<div class="empty">No sightings yet. Be the first!</div>';
    return;
  }

  // Sort newest first
  const sorted = [...sightings].sort((a, b) => b.timestamp - a.timestamp);

  listEl.innerHTML = sorted.map(s => `
    <div class="sighting-item ${s.type}">
      <div>
        <div class="sighting-type">${capitalize(s.type)}</div>
        <div class="sighting-coords">${s.lat.toFixed(5)}, ${s.lng.toFixed(5)}</div>
      </div>
      <div class="sighting-time">
        ${formatTime(s.timestamp)}<br>
        <span style="font-size:0.75rem;color:#888">${formatAge(s.timestamp)}</span>
      </div>
    </div>
  `).join('');
}

function capitalize(str) {
  return str.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function updateMap(sightings) {
  // Remove old markers
  Object.values(markers).forEach(m => map.removeLayer(m));
  markers = {};

  sightings.forEach(s => {
    const color = s.type === 'driving' ? '#4caf50' : s.type === 'parked' ? '#ff9800' : '#2196f3';
    const icon = L.divIcon({
      className: 'custom-marker',
      html: `<div style="background:${color};width:14px;height:14px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 4px rgba(0,0,0,0.5);"></div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7]
    });

    const marker = L.marker([s.lat, s.lng], { icon }).addTo(map);
    marker.bindPopup(`<b>${capitalize(s.type)}</b><br>${formatTime(s.timestamp)} (${formatAge(s.timestamp)})`);
    markers[s.id] = marker;
  });

  if (sightings.length > 0) {
    const bounds = L.latLngBounds(sightings.map(s => [s.lat, s.lng]));
    if (userMarker) bounds.extend(userMarker.getLatLng());
    map.fitBounds(bounds.pad(0.2));
  }
}

function reportSighting(type) {
  if (!navigator.geolocation) {
    alert('Geolocation is not supported by your browser.');
    return;
  }

  statusEl.textContent = 'Getting location...';
  [btnDriving, btnParked, btnPerson].forEach(b => b.disabled = true);

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      socket.emit('new-sighting', { type, lat: latitude, lng: longitude });
      statusEl.textContent = 'Sighting shared!';
      
      // Show own position
      if (userMarker) map.removeLayer(userMarker);
      userMarker = L.marker([latitude, longitude], {
        icon: L.divIcon({
          className: 'user-marker',
          html: '<div style="background:#fff;width:10px;height:10px;border-radius:50%;border:2px solid #000;"></div>',
          iconSize: [10, 10],
          iconAnchor: [5, 5]
        })
      }).addTo(map);
      map.setView([latitude, longitude], 15);

      setTimeout(() => {
        statusEl.textContent = 'Connected';
        [btnDriving, btnParked, btnPerson].forEach(b => b.disabled = false);
      }, 1500);
    },
    (err) => {
      alert('Could not get your location. Please allow GPS access.');
      statusEl.textContent = 'Location failed';
      [btnDriving, btnParked, btnPerson].forEach(b => b.disabled = false);
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
}

// Socket events
socket.on('connect', () => {
  statusEl.textContent = 'Connected';
  statusEl.style.color = '#4caf50';
});

socket.on('disconnect', () => {
  statusEl.textContent = 'Disconnected';
  statusEl.style.color = '#f44336';
});

socket.on('sightings-update', (sightings) => {
  updateList(sightings);
  updateMap(sightings);
});

// Button handlers
btnDriving.addEventListener('click', () => reportSighting('driving'));
btnParked.addEventListener('click', () => reportSighting('parked'));
btnPerson.addEventListener('click', () => reportSighting('person'));

// Init
initMap();
