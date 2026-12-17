# Mevare — Talleres de Motos en Medellín en Tiempo Real

Aplicación profesional para visualizar talleres de motocicletas en Robledo/Medellín con actualizaciones en **tiempo real**.

## Arquitectura Actual (Nivel Startup)

- **Backend**: Node.js puro (sin dependencias pesadas) con API REST + Server-Sent Events (SSE) para realtime.
- **Infraestructura**: Docker Compose profesional, optimizado para máquinas con solo ~10 GB libres.
- **Resiliencia**: El módulo de talleres + tiempo real está completamente aislado. Futuros módulos (usuarios, autenticación, etc.) no podrán tumbarlo.
- **Acceso remoto**: CLI que funciona desde **cualquier terminal del mundo** con una sola instrucción (incluso sin clonar ni levantar Docker).

## Inicio Rápido (Local con Docker)

```bash
# 1. Entra a la carpeta
cd mevare

# 2. Levanta todo (una sola vez)
docker compose up -d

# 3. Mira los logs
docker compose logs -f mevare-api
```

El backend estará disponible en `http://localhost:3000`

## Usar "Mevare" desde CUALQUIER terminal (la parte más importante)

### Opción recomendada (sin clonar nada)

```bash
# Descarga una revisión inmutable y verifica su SHA-256 antes de instalar.
# Actualiza ambos valores cuando publiques y valides una nueva versión.
set -eu
VERSION=4251a9792bb415c0e0a89ede881b90e82a6a0991
EXPECTED_SHA256=845d201125caf61bec5c2141cbf40b135f03ffbf9b426c6ecf70c00b88de0809
TMP_FILE="$(mktemp)"
trap 'rm -f "$TMP_FILE"' EXIT

curl -fsSL \
  "https://raw.githubusercontent.com/itzhiarayuro/mevare/${VERSION}/cli/mevare" \
  -o "$TMP_FILE"

if command -v sha256sum >/dev/null 2>&1; then
  ACTUAL_SHA256="$(sha256sum "$TMP_FILE" | awk '{print $1}')"
elif command -v shasum >/dev/null 2>&1; then
  ACTUAL_SHA256="$(shasum -a 256 "$TMP_FILE" | awk '{print $1}')"
else
  echo "Se necesita sha256sum o shasum para verificar la descarga." >&2
  exit 1
fi

if [ "$ACTUAL_SHA256" != "$EXPECTED_SHA256" ]; then
  echo "La verificación SHA-256 falló; no se instalará Mevare." >&2
  exit 1
fi

mkdir -p "$HOME/.local/bin"
install -m 755 "$TMP_FILE" "$HOME/.local/bin/mevare"
```

Asegúrate de que `$HOME/.local/bin` esté en tu `PATH`:

```bash
export PATH="$HOME/.local/bin:$PATH"

# Prueba inmediatamente (modo demo, funciona sin Docker)
mevare list
mevare watch
```

### Con el backend local (datos reales + tiempo real)

```bash
MEVARE_API=http://localhost:3000 mevare watch

# Simula una actualización desde otro terminal
MEVARE_API=http://localhost:3000 mevare update taller-robledo-01 --status busy --notes "Llegamos en 10 min"
```

Verás cómo `watch` se actualiza en tiempo real en todos los terminales conectados.

## Comandos Principales del CLI

```bash
mevare list                 # Lista actual con estados
mevare watch                # Vista en vivo (realtime)
mevare update <id> --status busy --notes "texto"
mevare status
```

## Estructura del Proyecto (Simple pero Profesional)

```
mevare/
├── docker-compose.yml          # Toda la infraestructura
├── Dockerfile                  # Imagen ligera + non-root + healthchecks
├── .dockerignore
├── backend/
│   ├── server.js               # El servicio core (workshops + realtime)
│   └── data/talleres.json
├── cli/
│   └── mevare                  # CLI portable (bash) - funciona en cualquier terminal
├── docs/
│   ├── API.md
│   └── SUPABASE_SETUP.md (referencia futura)
└── .env.example
```

## Resiliencia (cómo está implementada)

- Un solo servicio principal por ahora (`mevare-api`).
- El código está escrito de forma que el endpoint de talleres y el canal de realtime **nunca dependen** de otros módulos.
- Si en el futuro agregamos un servicio de "usuarios", este puede caerse completamente y `/api/workshops` + `/events` seguirán funcionando.
- Healthchecks + restart policies + límites de recursos.
- Manejo graceful de errores en todo el servidor.

## Seguridad

- Contenedor corre como usuario no-root.
- Filesystem read-only + tmpfs.
- Red aislada.
- Sin secretos hardcodeados (todo por variables de entorno).
- Healthchecks y límites de recursos.

## Próximos Pasos Recomendados (despliegue)

1. Subir esta imagen a un VPS barato (o usar un servicio como Railway, Render, Fly.io, etc.).
2. Exponer el puerto 3000 (o usar un reverse proxy).
3. El CLI funcionará desde cualquier parte del mundo apuntando a esa URL (`MEVARE_API=https://tu-dominio mevare watch`).
4. Más adelante: agregar el móvil (Expo) consumiendo esta misma API + WebSocket/SSE.

## Comandos Útiles de Docker

```bash
docker compose up -d
docker compose down
docker compose logs -f
docker compose ps
docker stats mevare-api          # Ver consumo real de recursos
```

---

**Listo para probar en tiempo real.**

Ejecuta los comandos de arriba y verás el sistema de tiempo real funcionando en tu terminal en menos de 30 segundos.

Cualquier duda o error, copia el output y pégalo aquí.
