# Decisión de Arquitectura - Mejor Opción para Publicación Nativa en Google Play

## Contexto
El proyecto estaba mezclado (Next.js original + overlay Expo). El usuario solicitó que el equipo de agentes decida **lo mejor para publicar nativamente en Google Play**.

## Análisis por Agentes

### DevOps & Infrastructure + iOS & App Store Release Engineer (Android focus)
- Expo + EAS Build es **claramente superior** para publicación nativa en Google Play.
- Ventajas:
  - Genera AAB (Android App Bundle) optimizado fácilmente.
  - Manejo de credenciales y signing automático vía EAS.
  - Actualizaciones over-the-air con EAS Update (sin pasar por Play Store cada vez).
  - Un solo codebase para Android + iOS si se quiere en el futuro.
  - Soporte maduro para Google Play Console.
- Next.js PWA es posible publicar en Play (Google es más flexible que Apple), pero **no es "nativa"** (no usa views nativas, peor performance en mapas, peor integración con hardware como ubicación en background, notificaciones push más limitadas).
- Conclusión: Si el objetivo es "nativamente", Expo es la elección correcta.

### Real-time Systems Engineer + Database Architect
- Para visualización en tiempo real de talleres (mapa + actualizaciones de estado, ubicación, disponibilidad):
  - Supabase Realtime (Postgres changes) es excelente, seguro (respeta RLS), y ya tenemos el hook implementado y probado.
  - Firebase Realtime/Firestore también funciona (y el proyecto original lo usaba), pero Supabase ofrece mejor modelo de seguridad por defecto con Row Level Security.
- Decisión: Mantener Supabase como backend principal para la feature de tiempo real. Los datos de talleres se pueden migrar fácilmente.

### Security Architect & Red Team + Authentication Specialist
- La combinación Expo (cliente) + Supabase (con RLS estricto) es más fácil de hacer "prácticamente unhackeable" que una PWA Next.js llamando directamente a Firebase.
- SecureStore para tokens, anon key + RLS, políticas por rol.
- Recomendación: Seguir con el diseño de RLS que ya creamos.

### UI/UX + Performance + QA
- React Native + Expo da mejor control de UI nativa en Android (Material Design feel).
- Mapas (react-native-maps) funcionan muy bien en Android.
- Performance predecible.

### Senior Technical Lead - Decisión Final
**Stack ganador para Google Play nativo:**
- **Frontend**: Expo SDK 52+ (React Native) + Expo Router + EAS Build
- **Backend / Auth / Realtime / DB**: Supabase (PostgreSQL + Realtime + Auth + RLS)
- **Mapas y ubicación**: expo-location + react-native-maps
- **IA (Mavi/Genkit)**: Mantener los flows originales como referencia. Para v1 de la app móvil, exponer vía Supabase Edge Functions o usar Google Generative AI SDK directamente en el cliente (más simple). Integrar completo en v1.1.
- **Datos**: Usar/adaptar los talleres del JSON original (src/app/lib/talleres.json del proyecto descomprimido) + schema del firebase-blueprint.

**Razones por las que es lo mejor:**
- Velocidad para llegar a Google Play con app nativa de calidad.
- Mantiene la visión original (tiempo real de talleres en Medellín, roles, asistencia).
- Infraestructura simple (Supabase hosted + EAS).
- Fácil escalar a iOS App Store después.
- Evita el dolor de hacer una PWA "parezca nativa" y los problemas de aprobación/distribución.

**Plan de acción inmediato:**
1. Limpiar la carpeta a solo archivos Expo (hecho en gran parte).
2. Integrar los datos reales de talleres del proyecto original.
3. Enfocar el MVP en: Mapa en vivo + Lista + Filtros + Detalle + Simulación realtime (ya teníamos esto).
4. Preparar configuración específica para Android/Google Play (app.json, eas.json perfiles, signing).
5. Documentar pasos para build AAB y subida a Play Console.
6. Más adelante: Portar flujos de motociclista/taller como pantallas nativas.

Esta es la decisión del equipo completo de agentes.
