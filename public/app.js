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

function typeLabel(type) {
  if (type === 'driving') return 'Auto (fahrend)';
  if (type === 'parked') return 'Auto (geparkt)';
  if (type === 'person') return 'Personen';
  return type;
}

function updateMap(sightings) {
  Object.values(markers).forEach(m => map.removeLayer(m));
  markers = {};

  sightings.forEach(s => {
    const color = s.type === 'driving' ? '#4caf50' : s.type === 'parked' ? '#ff9800' : '#2196f3';
    const timeLabel = formatTime(s.timestamp);
    const icon = L.divIcon({
      className: 'custom-marker',
      html: `<div style="display:flex;flex-direction:column;align-items:center;pointer-events:none;"><div style="background:rgba(0,0,0,0.75);color:#fff;font-size:11px;font-weight:600;padding:2px 6px;border-radius:4px;white-space:nowrap;margin-bottom:4px;">${timeLabel}</div><div style="background:${color};width:28px;height:28px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 6px rgba(0,0,0,0.6);"></div></div>`,
      iconSize: [60, 48],
      iconAnchor: [30, 48]
    });

    const marker = L.marker([s.lat, s.lng], { icon }).addTo(map);
    marker.bindPopup(`<b>${typeLabel(s.type)}</b><br>${timeLabel}`);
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
    alert('Standort wird nicht unterst\u00fctzt.');
    return;
  }

  statusEl.textContent = 'Standort wird ermittelt...';
  [btnDriving, btnParked, btnPerson].forEach(b => b.disabled = true);

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      socket.emit('new-sighting', { type, lat: latitude, lng: longitude });
      statusEl.textContent = 'Meldung gesendet!';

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
        statusEl.textContent = 'Verbunden';
        [btnDriving, btnParked, btnPerson].forEach(b => b.disabled = false);
      }, 1500);
    },
    () => {
      alert('Standort konnte nicht ermittelt werden. Bitte GPS erlauben.');
      statusEl.textContent = 'Standortfehler';
      [btnDriving, btnParked, btnPerson].forEach(b => b.disabled = false);
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
}

socket.on('connect', () => {
  statusEl.textContent = 'Verbunden';
  statusEl.style.color = '#4caf50';
});

socket.on('disconnect', () => {
  statusEl.textContent = 'Getrennt';
  statusEl.style.color = '#f44336';
});

socket.on('sightings-update', (sightings) => {
  updateMap(sightings);
});

btnDriving.addEventListener('click', () => reportSighting('driving'));
btnParked.addEventListener('click', () => reportSighting('parked'));
btnPerson.addEventListener('click', () => reportSighting('person'));

const installBtn = document.getElementById('btn-install');
const installHint = document.getElementById('install-hint');
const hintText = document.getElementById('hint-text');
const hintClose = document.getElementById('hint-close');
let deferredPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
});

function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

installBtn.addEventListener('click', async () => {
  if (isStandalone()) {
    hintText.textContent = 'Die App ist bereits auf dem Home Screen installiert.';
    installHint.classList.remove('hidden');
    return;
  }

  if (deferredPrompt) {
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    deferredPrompt = null;
    if (outcome === 'accepted') installBtn.style.display = 'none';
    return;
  }

  if (isIOS()) {
    hintText.innerHTML = 'Auf iPhone/iPad:<br>1. Tippe auf das Teilen-Symbol<br>2. W\u00e4hle \u201eZum Home-Bildschirm\u201c<br>3. Tippe auf \u201eHinzuf\u00fcgen\u201c';
  } else if (/android/i.test(navigator.userAgent)) {
    hintText.innerHTML = 'In Chrome:<br>Men\u00fc (\u22ee) \u2192 \u201eZum Startbildschirm hinzuf\u00fcgen\u201c oder \u201eApp installieren\u201c';
  } else {
    hintText.innerHTML = 'Im Browser-Men\u00fc nach \u201eZum Startbildschirm hinzuf\u00fcgen\u201c, \u201eInstallieren\u201c oder \u201eApp installieren\u201c suchen.';
  }
  installHint.classList.remove('hidden');
});

hintClose.addEventListener('click', () => {
  installHint.classList.add('hidden');
});

initMap();
