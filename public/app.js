const socket = io();

const statusEl = document.getElementById('status');
const btnDriving = document.getElementById('btn-driving');
const btnParked = document.getElementById('btn-parked');
const btnPerson = document.getElementById('btn-person');

let map;
let markers = {};
let userMarker;

function initMap() {
  map = L.map('map', {
    zoomControl: false,
    attributionControl: true
  }).setView([47.8, 13.0], 10);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  L.control.zoom({ position: 'bottomright' }).addTo(map);
}

function formatTime(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function capitalize(str) {
  return str.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function updateMap(sightings) {
  Object.values(markers).forEach(m => map.removeLayer(m));
  markers = {};

  sightings.forEach(s => {
    const color = s.type === 'driving' ? '#4caf50' : s.type === 'parked' ? '#ff9800' : '#2196f3';
    const timeLabel = formatTime(s.timestamp);
    const icon = L.divIcon({
      className: 'custom-marker',
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;pointer-events:none;">
          <div style="background:rgba(0,0,0,0.75);color:#fff;font-size:11px;font-weight:600;padding:2px 6px;border-radius:4px;white-space:nowrap;margin-bottom:4px;text-shadow:0 1px 2px #000;">${timeLabel}</div>
          <div style="background:${color};width:28px;height:28px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 6px rgba(0,0,0,0.6);"></div>
        </div>
      `,
      iconSize: [60, 48],
      iconAnchor: [30, 48]
    });

    const marker = L.marker([s.lat, s.lng], { icon }).addTo(map);
    marker.bindPopup(`<b>${capitalize(s.type)}</b><br>${timeLabel}`);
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

socket.on('connect', () => {
  statusEl.textContent = 'Connected';
  statusEl.style.color = '#4caf50';
});

socket.on('disconnect', () => {
  statusEl.textContent = 'Disconnected';
  statusEl.style.color = '#f44336';
});

socket.on('sightings-update', (sightings) => {
  updateMap(sightings);
});

btnDriving.addEventListener('click', () => reportSighting('driving'));
btnParked.addEventListener('click', () => reportSighting('parked'));
btnPerson.addEventListener('click', () => reportSighting('person'));

initMap();
