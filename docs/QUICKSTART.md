# Quickstart - Mevare (Prueba en menos de 1 minuto)

## Opción 1: Solo CLI (sin Docker, funciona en cualquier terminal del mundo)

```bash
# Descarga e instala el CLI
curl -fsSL https://raw.githubusercontent.com/itzhiarayuro/mevare/main/cli/mevare -o /tmp/mevare && chmod +x /tmp/mevare

# Prueba
/tmp/mevare list
/tmp/mevare watch
```

Esto usa datos demo + simulación local. Perfecto para probar inmediatamente.

## Opción 2: Con Docker (datos reales + tiempo real compartido)

```bash
cd mevare

# Levanta el backend (una sola vez)
docker compose up -d

# En otra terminal (o la misma):
MEVARE_API=http://localhost:3000 /tmp/mevare watch

# Desde otra máquina o terminal, simula una actualización:
MEVARE_API=http://localhost:3000 /tmp/mevare update taller-robledo-01 --status busy --notes "Llegamos en 8 minutos"
```

Verás cómo el `watch` se actualiza en tiempo real en todos lados.

## Ver que el backend está vivo

```bash
curl http://localhost:3000/health
curl http://localhost:3000/api/workshops
```

## Detener todo

```bash
docker compose down
```

---

**Nota importante sobre espacio (10 GB):**
La imagen es muy ligera (node:20-alpine + curl). Debería usar menos de 300 MB en total.
