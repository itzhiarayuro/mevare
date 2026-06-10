// Mevare Design Tokens & Constants
// Apple HIG inspired + professional dark mode first (common in utility apps)

export const COLORS = {
  background: '#0A0A0A',
  surface: '#121212',
  surfaceElevated: '#1C1C1E',
  primary: '#00C853', // Verde confianza / "disponible"
  primaryDark: '#00A043',
  warning: '#FFB300', // Ocupado
  danger: '#FF5252',  // Cerrado / emergencia
  text: '#FFFFFF',
  textSecondary: '#A0A0A0',
  textMuted: '#6B6B6B',
  border: '#2C2C2E',
  accent: '#3B82F6',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const FOCUS_AREA = {
  // Prioridad del MVP: Robledo, Medellín
  primaryBarrio: 'Robledo',
  city: 'Medellín',
};

export const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  open: { label: 'Abierto', color: COLORS.primary },
  busy: { label: 'Ocupado', color: COLORS.warning },
  emergency_only: { label: 'Solo Emergencias', color: COLORS.danger },
  closed: { label: 'Cerrado', color: COLORS.textMuted },
};

export const DEFAULT_REGION = {
  // Centro aproximado de Robledo, Medellín
  latitude: 6.275,
  longitude: -75.591,
  latitudeDelta: 0.035,
  longitudeDelta: 0.025,
};

// Integration config for the new Docker mega-backend (added without touching previous Supabase/Expo logic)
// Set EXPO_PUBLIC_MEVARE_API in your .env or use this default.
// For Android emulator: 'http://10.0.2.2:3000'
// For iOS simulator / physical device on same network: 'http://<your-machine-ip>:3000'
export const MEVARE_API_BASE = process.env.EXPO_PUBLIC_MEVARE_API || 'http://localhost:3000';

// Toggle for screens (kept here so it's easy to flip without editing multiple files)
export const USE_BACKEND_REALTIME = true;  // true = use the new backend + SSE/polling integration
