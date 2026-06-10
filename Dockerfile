# Mevare Backend - Multi-stage, lightweight, secure Dockerfile
# Optimized for machines with limited disk (10GB) and CPU/RAM.

# ==================== STAGE 1: Builder (not really needed since pure JS, but good practice) ====================
FROM node:20-alpine AS builder

WORKDIR /app

# Copy only what's needed for potential future builds
COPY backend/package.json* ./
# If we ever add deps, they would be installed here with --production

# ==================== STAGE 2: Runtime (distroless-like, very small) ====================
FROM node:20-alpine

# Create non-root user (Security Architect requirement)
RUN addgroup -g 1001 -S mevare && \
    adduser -S mevare -u 1001 -G mevare

WORKDIR /app

# Install only curl for healthchecks (very small)
RUN apk add --no-cache curl

# Copy application code
COPY --chown=mevare:mevare backend/server.js ./backend/server.js
COPY --chown=mevare:mevare backend/data ./backend/data

# Environment
ENV NODE_ENV=production
ENV PORT=3000
ENV UPDATE_INTERVAL_MS=15000

# Switch to non-root user
USER mevare

# Expose port
EXPOSE 3000

# Healthcheck (Docker & Resilience requirement)
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

# Graceful shutdown is handled in server.js via SIGTERM

# Run the pure Node server (no npm start needed)
CMD ["node", "backend/server.js"]
