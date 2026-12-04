# Sightings

Simple real-time web app for sharing GPS sightings of driving cars, parked cars, or persons.

## Features
- Three large one-hand friendly buttons
- Instant GPS location share on button press
- Real-time updates to all connected users via WebSockets
- Dark theme, mobile-first
- Sightings auto-expire after exactly 1 hour
- List view + simple dark map (Leaflet + CartoDB tiles)
- No login required

## Run locally

```bash
npm install
npm start
```

Open http://localhost:3000

## Publish / Deploy (recommended: Render.com – free, supports WebSockets)

1. Create a free account at https://render.com
2. Push this folder to a public GitHub repository
3. On Render: New → Web Service → connect the GitHub repo
4. Settings:
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment: Node
5. Deploy. You’ll get a public URL like `https://sightings-xxxx.onrender.com`

Works on Railway, Fly.io, or any Node host that supports WebSockets the same way.

## Install as app (PWA)
On your phone:
- **iPhone**: Open the site in Safari → Share → Add to Home Screen
- **Android**: Open in Chrome → menu → Add to Home screen / Install app

It will get its own icon and open full-screen like a native app.
- Sightings are stored in memory (lost on server restart). Fine for a demo.
- For production: add persistence (Redis, SQLite, etc.), rate limiting, optional auth, HTTPS.
- Map defaults to Austria area; it auto-zooms to sightings.
- Works best on mobile browsers with GPS.
