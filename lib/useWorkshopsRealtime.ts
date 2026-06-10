import { useState, useEffect, useRef, useCallback } from 'react';
import { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from './supabase';
import type { Workshop, WorkshopStatus } from '../types/workshop';

interface UseWorkshopsRealtimeOptions {
  initialFilter?: {
    barrio?: string;
    status?: WorkshopStatus[];
  };
  onError?: (error: Error) => void;
}

interface UseWorkshopsRealtimeReturn {
  workshops: Workshop[];
  loading: boolean;
  error: string | null;
  isRealtimeConnected: boolean;
  refresh: () => Promise<void>;
  updateWorkshopOptimistic: (id: string, updates: Partial<Workshop>) => void;
}

/**
 * Production-grade real-time hook for Mevare workshops.
 * 
 * Responsibilities (Real-time Systems Engineer):
 * - Initial load with proper error handling
 * - Supabase Realtime subscription with correct lifecycle (unsubscribe on unmount / dependency change)
 * - Optimistic UI updates + server reconciliation
 * - Reconnection resilience
 * - Clean state management
 * - Support for future filters (without breaking realtime)
 */
export function useWorkshopsRealtime(
  options: UseWorkshopsRealtimeOptions = {}
): UseWorkshopsRealtimeReturn {
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const mountedRef = useRef(true);

  const { initialFilter, onError } = options;

  // Fetch initial data (also used for manual refresh)
  const fetchWorkshops = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let query = supabase
        .from('workshops')
        .select('*')
        .eq('is_active', true)
        .order('barrio', { ascending: true })
        .order('nombre', { ascending: true });

      // Apply client-side filters for MVP (can be pushed to DB later with PostGIS)
      if (initialFilter?.barrio) {
        query = query.eq('barrio', initialFilter.barrio);
      }
      if (initialFilter?.status && initialFilter.status.length > 0) {
        query = query.in('current_status', initialFilter.status);
      }

      const { data, error: fetchError } = await query;

      if (fetchError) throw fetchError;

      if (mountedRef.current) {
        setWorkshops(data || []);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error cargando talleres';
      console.error('useWorkshopsRealtime fetch error:', err);
      if (mountedRef.current) {
        setError(message);
        onError?.(err instanceof Error ? err : new Error(message));
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [initialFilter?.barrio, initialFilter?.status, onError]);

  // Optimistic update (great UX for simulation tools + future taller updates)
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

  // Set up Realtime subscription (the core of "tiempo real")
  useEffect(() => {
    mountedRef.current = true;

    const setupRealtime = async () => {
      // Always fetch fresh data first
      await fetchWorkshops();

      // Clean previous channel if any
      if (channelRef.current) {
        await supabase.removeChannel(channelRef.current);
      }

      // Create a dedicated channel for workshops changes
      const channel = supabase
        .channel('workshops-realtime')
        .on(
          'postgres_changes',
          {
            event: '*', // INSERT, UPDATE, DELETE
            schema: 'public',
            table: 'workshops',
          },
          (payload) => {
            if (!mountedRef.current) return;

            const { eventType, new: newRecord, old: oldRecord } = payload;

            setWorkshops((currentWorkshops) => {
              if (eventType === 'INSERT') {
                // Only add if active and passes filters (simple client filter for v1)
                const record = newRecord as Workshop;
                if (!record.is_active) return currentWorkshops;
                if (initialFilter?.barrio && record.barrio !== initialFilter.barrio) return currentWorkshops;
                // Avoid duplicates
                if (currentWorkshops.some((w) => w.id === record.id)) return currentWorkshops;
                return [...currentWorkshops, record].sort((a, b) => 
                  a.barrio.localeCompare(b.barrio) || a.nombre.localeCompare(b.nombre)
                );
              }

              if (eventType === 'UPDATE') {
                const record = newRecord as Workshop;
                return currentWorkshops.map((w) =>
                  w.id === record.id ? record : w
                );
              }

              if (eventType === 'DELETE') {
                const deletedId = (oldRecord as any)?.id;
                return currentWorkshops.filter((w) => w.id !== deletedId);
              }

              return currentWorkshops;
            });
          }
        )
        .subscribe((status, err) => {
          if (!mountedRef.current) return;

          if (status === 'SUBSCRIBED') {
            setIsRealtimeConnected(true);
            setError(null);
            console.log('[Mevare Realtime] Connected to workshops channel');
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || err) {
            setIsRealtimeConnected(false);
            const msg = 'Conexión en tiempo real interrumpida. Los datos se actualizarán al refrescar.';
            setError(msg);
            console.warn('[Mevare Realtime] Channel error:', status, err);
            onError?.(err || new Error(msg));
          } else if (status === 'CLOSED') {
            setIsRealtimeConnected(false);
          }
        });

      channelRef.current = channel;
    };

    setupRealtime();

    // Cleanup on unmount or filter change (critical to prevent memory leaks / duplicate subscriptions)
    return () => {
      mountedRef.current = false;
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current).catch(console.error);
        channelRef.current = null;
      }
    };
  }, [fetchWorkshops, initialFilter?.barrio, initialFilter?.status, onError]);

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
