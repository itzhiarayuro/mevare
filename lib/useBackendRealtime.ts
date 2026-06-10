import { useState, useEffect, useCallback } from 'react';
import type { Workshop, WorkshopStatus } from '../types/workshop';
import { MEVARE_API_BASE } from '../constants';

/**
 * Backend Realtime Hook - Integrates the new Dockerized Node.js backend (SSE + REST)
 * with the existing Expo app.
 * 
 * This is ADDED without modifying the original Supabase hook or any existing code.
 * 
 * - Fetches from the new backend API (/api/workshops)
 * - Uses polling as "realtime" (simple, no new deps, reliable)
 * - Supports the simulation updates via POST /update (used by the existing simulator button)
 * - Falls back gracefully if backend is not available (keeps the app functional)
 * 
 * Usage in screens (add this without touching old code):
 *   const USE_BACKEND = true;
 *   const hook = USE_BACKEND 
 *     ? useBackendRealtime({ initialFilter: {...} }) 
 *     : useWorkshopsRealtime({ initialFilter: {...} });
 */

// Use the shared constant for consistency with screens
const API_BASE = MEVARE_API_BASE;

interface UseBackendRealtimeOptions {
  initialFilter?: {
    barrio?: string;
    status?: WorkshopStatus[];
  };
  onError?: (error: Error) => void;
}

interface UseBackendRealtimeReturn {
  workshops: Workshop[];
  loading: boolean;
  error: string | null;
  isRealtimeConnected: boolean;
  refresh: () => Promise<void>;
  updateWorkshopOptimistic: (id: string, updates: Partial<Workshop>) => void;
}

export function useBackendRealtime(
  options: UseBackendRealtimeOptions = {}
): UseBackendRealtimeReturn {
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);

  const { initialFilter, onError } = options;

  const fetchWorkshops = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await fetch(`${API_BASE}/api/workshops`);
      if (!res.ok) throw new Error(`Backend error: ${res.status}`);

      const json = await res.json();
      let data: Workshop[] = json.workshops || json || [];

      // Apply client-side filters (same as original for compatibility)
      if (initialFilter?.barrio) {
        data = data.filter(w => w.barrio === initialFilter.barrio);
      }
      if (initialFilter?.status && initialFilter.status.length > 0) {
        data = data.filter(w => initialFilter.status!.includes(w.current_status as WorkshopStatus));
      }

      if (mountedRef.current) {
        setWorkshops(data);
        setIsRealtimeConnected(true);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error conectando al backend';
      console.error('useBackendRealtime fetch error:', err);
      if (mountedRef.current) {
        setError(message);
        setIsRealtimeConnected(false);
        onError?.(err instanceof Error ? err : new Error(message));
        // Graceful fallback: keep previous data if any
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [initialFilter?.barrio, initialFilter?.status, onError]);

  // For optimistic updates (used by simulator button)
  const updateWorkshopOptimistic = useCallback((id: string, updates: Partial<Workshop>) => {
    setWorkshops((current) =>
      current.map((w) =>
        w.id === id
          ? { 
              ...w, 
              ...updates, 
              updated_at: new Date().toISOString(),
              last_seen_at: updates.last_seen_at || new Date().toISOString()
            }
          : w
      )
    );
  }, []);

  const mountedRef = { current: true };

  // Polling for "realtime" - simple and reliable, no extra deps
  // When the backend simulation runs (every ~12s), this will pick up changes
  useEffect(() => {
    mountedRef.current = true;

    fetchWorkshops();

    const interval = setInterval(() => {
      if (mountedRef.current) {
        fetchWorkshops(); // Poll for updates from backend simulation
      }
    }, 5000); // Poll every 5s for good "live" feel without hammering

    return () => {
      mountedRef.current = false;
      clearInterval(interval);
    };
  }, [fetchWorkshops]);

  const refresh = useCallback(async () => {
    await fetchWorkshops();
  }, [fetchWorkshops]);

  return {
    workshops,
    loading,
    error,
    isRealtimeConnected,
    refresh,
    updateWorkshopOptimistic,
  };
}
