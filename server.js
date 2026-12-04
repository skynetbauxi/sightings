const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

// In-memory store for sightings
let sightings = [];

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Clean up old sightings periodically
setInterval(() => {
  const now = Date.now();
  const oneHourAgo = now - 60 * 60 * 1000;
  const before = sightings.length;
  sightings = sightings.filter(s => s.timestamp > oneHourAgo);
  if (sightings.length !== before) {
    io.emit('sightings-update', sightings);
  }
}, 10000); // Check every 10 seconds

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  // Send current sightings
  socket.emit('sightings-update', sightings);

  socket.on('new-sighting', (data) => {
    const sighting = {
      id: Date.now() + '-' + Math.random().toString(36).substr(2, 9),
      type: data.type,
      lat: data.lat,
      lng: data.lng,
      timestamp: Date.now()
    };
    sightings.push(sighting);
    io.emit('sightings-update', sightings);
    console.log('New sighting:', sighting);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Sightings server running on port ${PORT}`);
});
