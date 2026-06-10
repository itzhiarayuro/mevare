#!/usr/bin/env node
/**
 * Mevare Backend - Core Workshops & Real-time Service
 * 
 * This is the heart of the application for Google Play / terminal access.
 * 
 * Design principles (Resilience Engineer + Backend Architect):
 * - Workshops + Realtime is the CORE module. It must NEVER go down because of other features.
 * - Currently there are no other modules (users, auth, etc.). When added later, they will be isolated
 *   (separate routes or even separate containers). Failures in future modules will return 503 only for their endpoints.
 * - All errors in workshops are gracefully handled.
 * - Realtime via Server-Sent Events (SSE) - simple, no extra deps, works everywhere (curl, browser, CLI).
 * - Data is loaded from JSON (easy to replace with DB later without breaking API).
 * - Simulation of "real-time updates from mechanics" runs in background.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

// ==================== CONFIG ====================
const PORT = process.env.PORT || 3000;
const UPDATE_INTERVAL_MS = parseInt(process.env.UPDATE_INTERVAL_MS || '12000', 10); // Simulate real updates
const DATA_FILE = path.join(__dirname, 'data', 'talleres.json');

// ==================== DATA LOADING (isolated module) ====================
let workshops = [];

function loadWorkshops() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    workshops = JSON.parse(raw);
    console.log(`[Mevare] Loaded ${workshops.length} workshops from ${DATA_FILE}`);
  } catch (err) {
    console.error('[Mevare] Failed to load workshops data. Using fallback.', err.message);
    // Minimal fallback so the service never dies
    workshops = [
      { id: 'fallback-1', nombre: 'Fallback Taller Robledo', current_status: 'open', lat: 6.21, lng: -75.58, updated_at: new Date().toISOString() }
    ];
  }
}

function saveWorkshops() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(workshops, null, 2));
  } catch (err) {
    console.error('[Mevare] Could not persist workshops (non-fatal):', err.message);
  }
}

// ==================== REALTIME (SSE) - Core resilient feature ====================
const clients = new Set(); // Connected SSE clients (CLI, future mobile, curl)

function broadcastUpdate(workshop) {
  const data = `data: ${JSON.stringify({ type: 'workshop_update', workshop, timestamp: new Date().toISOString() })}\n\n`;
  for (const res of clients) {
    try {
      res.write(data);
    } catch (e) {
      // Client disconnected - will be cleaned on close
    }
  }
  console.log(`[Realtime] Broadcast update for ${workshop.id} - ${workshop.nombre} -> ${workshop.current_status}`);
}

function addClient(res) {
  clients.add(res);
  console.log(`[Realtime] New client connected. Total: ${clients.size}`);
  
  // Send current state immediately
  res.write(`data: ${JSON.stringify({ type: 'initial_state', workshops, timestamp: new Date().toISOString() })}\n\n`);
  
  res.on('close', () => {
    clients.delete(res);
    console.log(`[Realtime] Client disconnected. Total: ${clients.size}`);
  });
}

// ==================== SIMULATION ENGINE (Real-time from "the field") ====================
// This simulates mechanics updating status in the real world.
// It only touches the workshops module. Nothing else can break it.
function startSimulation() {
  setInterval(() => {
    if (workshops.length === 0) return;

    // Pick a random workshop and give it a realistic update
    const index = Math.floor(Math.random() * workshops.length);
    const w = workshops[index];

    const possibleStatuses = ['open', 'busy', 'emergency_only', 'open'];
    const newStatus = possibleStatuses[Math.floor(Math.random() * possibleStatuses.length)];
    
    const oldStatus = w.current_status;
    w.current_status = newStatus;
    w.last_seen_at = new Date().toISOString();
    
    // Sometimes add a note
    if (Math.random() > 0.6) {
      const notes = [
        'Llegamos en 15 min',
        'Atendiendo emergencia',
        'Disponible de nuevo',
        'Solo grúas por el momento',
        null
      ];
      w.notes = notes[Math.floor(Math.random() * notes.length)];
    }

    saveWorkshops();
    broadcastUpdate(w);

    if (oldStatus !== newStatus) {
      console.log(`[Simulation] ${w.nombre} status changed: ${oldStatus} → ${newStatus}`);
    }
  }, UPDATE_INTERVAL_MS);

  console.log(`[Simulation] Real-time simulation started (updates every ~${UPDATE_INTERVAL_MS / 1000}s)`);
}

// ==================== API HANDLERS (modular & resilient) ====================
function sendJSON(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(data, null, 2));
}

function sendError(res, status, message, code = 'INTERNAL_ERROR') {
  // Never let internal errors kill the process
  sendJSON(res, status, { error: true, code, message, timestamp: new Date().toISOString() });
}

function getAllWorkshops(req, res) {
  // This is the CORE endpoint. It must always work.
  sendJSON(res, 200, {
    success: true,
    count: workshops.length,
    workshops: workshops.map(w => ({
      ...w,
      // Add distance placeholder for CLI (real calc would be in client or with PostGIS later)
      distance_km: null
    }))
  });
}

function getWorkshop(req, res, id) {
  const workshop = workshops.find(w => w.id === id);
  if (!workshop) {
    return sendError(res, 404, 'Taller no encontrado', 'NOT_FOUND');
  }
  sendJSON(res, 200, { success: true, workshop });
}

function updateWorkshop(req, res, id) {
  // This endpoint exists so the CLI (and future admin) can force updates and see realtime in action.
  let body = '';
  req.on('data', chunk => body += chunk);
  req.on('end', () => {
    try {
      const updates = JSON.parse(body || '{}');
      const index = workshops.findIndex(w => w.id === id);
      if (index === -1) return sendError(res, 404, 'Taller no encontrado');

      const allowed = ['current_status', 'notes', 'lat', 'lng'];
      const before = { ...workshops[index] };

      Object.keys(updates).forEach(key => {
        if (allowed.includes(key)) workshops[index][key] = updates[key];
      });
      workshops[index].last_seen_at = new Date().toISOString();

      saveWorkshops();
      broadcastUpdate(workshops[index]);

      sendJSON(res, 200, {
        success: true,
        message: 'Actualización aplicada. Los clientes conectados recibirán el cambio en tiempo real.',
        before,
        after: workshops[index]
      });
    } catch (e) {
      sendError(res, 400, 'JSON inválido o campos no permitidos');
    }
  });
}

function healthCheck(req, res) {
  sendJSON(res, 200, {
    status: 'healthy',
    service: 'mevare-workshops-realtime',
    version: '1.0.0',
    workshops_count: workshops.length,
    connected_clients: clients.size,
    uptime_seconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
}

// ==================== SERVER ====================
const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  // CORS preflight (useful for future web clients)
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  try {
    if (pathname === '/health' || pathname === '/api/health') {
      return healthCheck(req, res);
    }
    if (pathname === '/api/workshops' && req.method === 'GET') {
      return getAllWorkshops(req, res);
    }
    if (pathname.match(/^\/api\/workshops\/[^/]+$/) && req.method === 'GET') {
      const id = pathname.split('/').pop();
      return getWorkshop(req, res, id);
    }
    if (pathname.match(/^\/api\/workshops\/[^/]+\/update$/) && req.method === 'POST') {
      const id = pathname.split('/')[3];
      return updateWorkshop(req, res, id);
    }
    if (pathname === '/events' || pathname === '/api/events') {
      // Server-Sent Events for real-time (the magic for CLI and future clients)
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*'
      });
      addClient(res);
      return;
    }

    // 404 - but never break core
    sendError(res, 404, 'Ruta no encontrada. Ver /api/workshops o /events para tiempo real.', 'NOT_FOUND');
  } catch (err) {
    console.error('[Mevare] Uncaught error in request handler (isolated):', err);
    sendError(res, 500, 'Error interno del servidor. El módulo de talleres sigue operativo.', 'INTERNAL_ERROR');
  }
});

// Graceful shutdown (important for Docker)
function shutdown(signal) {
  console.log(`\n[Mevare] Received ${signal}. Graceful shutdown...`);
  server.close(() => {
    console.log('[Mevare] HTTP server closed.');
    process.exit(0);
  });
  // Force exit after 5s if something hangs
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// ==================== START ====================
loadWorkshops();
startSimulation();

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[Mevare] Backend running on http://0.0.0.0:${PORT}`);
  console.log(`[Mevare] API: GET /api/workshops`);
  console.log(`[Mevare] Realtime: GET /events (SSE)`);
  console.log(`[Mevare] Health: GET /health`);
  console.log(`[Mevare] Update simulation: POST /api/workshops/<id>/update`);
});
