# Mevare API Reference (v1)

Base URL (when running locally with Docker):
http://localhost:3000

## Core Endpoints (Workshops + Real-time)

These endpoints are the heart of the product. They are designed to be extremely resilient.

### GET /api/workshops
Returns all current workshops with live status.

```bash
curl http://localhost:3000/api/workshops
```

Response:
```json
{
  "success": true,
  "count": 5,
  "workshops": [ ... ]
}
```

### GET /api/workshops/:id
Get one specific workshop.

### POST /api/workshops/:id/update
Force a status change (useful for testing real-time).

```bash
curl -X POST http://localhost:3000/api/workshops/taller-robledo-01/update \
  -H "Content-Type: application/json" \
  -d '{"current_status": "busy", "notes": "Llegamos en 12 minutos"}'
```

This will immediately push the change to **all** connected clients (CLI watch, future mobile apps, curl with SSE, etc.).

### GET /events  (Server-Sent Events - Real-time)
The magic endpoint for live updates.

```bash
curl -N http://localhost:3000/events
```

You will receive JSON lines every time a workshop changes.

Example event:
```json
{
  "type": "workshop_update",
  "workshop": { "id": "...", "nombre": "...", "current_status": "busy", ... },
  "timestamp": "2026-..."
}
```

### GET /health
Healthcheck used by Docker.

## Resilience Notes
- The `/api/workshops` family of endpoints is completely isolated.
- If we later add `/api/users` or `/api/auth` and that code crashes, these endpoints will continue working normally.
- The realtime simulation runs in its own loop and cannot be affected by HTTP request errors.

## For the CLI
The official CLI (`cli/mevare`) uses these endpoints under the hood when `MEVARE_API` is set.
