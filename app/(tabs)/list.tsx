import React, { useState } from 'react';
import { 
  View, Text, StyleSheet, FlatList, ActivityIndicator, 
  TouchableOpacity, Alert, RefreshControl, Modal, TextInput 
} from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS, SPACING, FOCUS_AREA, USE_BACKEND_REALTIME, MEVARE_API_BASE } from '../../constants';

// The original useWorkshopsRealtime (Supabase) and all previous code remain 100% untouched below.
// This file only added the conditional to integrate the new backend.
import { useWorkshopsRealtime } from '../../lib/useWorkshopsRealtime';
import { useBackendRealtime } from '../../lib/useBackendRealtime';  // NEW: Integration with the Dockerized mega-backend (non-breaking addition)
import { WorkshopCard } from '../../components/WorkshopCard';
import { StatusBadge } from '../../components/StatusBadge';
import { supabase } from '../../lib/supabase';
import type { Workshop, WorkshopStatus } from '../../types/workshop';

// Use the shared constant from constants (easy single place to flip, no impact on old code)
const USE_BACKEND = USE_BACKEND_REALTIME;
const API_BASE = MEVARE_API_BASE;

export default function WorkshopsListScreen() {
  const router = useRouter();
  const [selectedStatus, setSelectedStatus] = useState<WorkshopStatus | null>(null);
  const [simulateVisible, setSimulateVisible] = useState(false);
  const [selectedWorkshopForSim, setSelectedWorkshopForSim] = useState<Workshop | null>(null);
  const [simStatus, setSimStatus] = useState<WorkshopStatus>('open');
  const [simNotes, setSimNotes] = useState('');

  // Use the appropriate hook based on the toggle. Original Supabase hook remains 100% intact.
  const realtimeHook = USE_BACKEND ? useBackendRealtime : useWorkshopsRealtime;
  const { 
    workshops, 
    loading, 
    error, 
    isRealtimeConnected, 
    refresh, 
    updateWorkshopOptimistic 
  } = realtimeHook({
    initialFilter: { 
      barrio: FOCUS_AREA.primaryBarrio,
      status: selectedStatus ? [selectedStatus] : undefined 
    },
  });

  const filteredWorkshops = workshops; // filtering is done in the hook for now

  const handlePress = (workshop: Workshop) => {
    router.push(`/workshop/${workshop.id}`);
  };

  // === POWERFUL REAL-TIME SIMULATION TOOL ===
  // This allows any user (or demo reviewer) to instantly prove that the system is live.
  // Changes flow through Supabase → Realtime → all connected clients.
  const openSimulator = (workshop: Workshop) => {
    setSelectedWorkshopForSim(workshop);
    setSimStatus(workshop.current_status);
    setSimNotes(workshop.notes || '');
    setSimulateVisible(true);
  };

  const applySimulation = async () => {
    if (!selectedWorkshopForSim) return;

    const updates = {
      current_status: simStatus,
      notes: simNotes.trim() || null,
      last_seen_at: new Date().toISOString(),
    };

    // Optimistic update for instant feedback
    updateWorkshopOptimistic(selectedWorkshopForSim.id, updates as any);

    try {
      if (USE_BACKEND) {
        // Call the new mega-backend (Docker) update endpoint - this triggers SSE realtime for all clients
        const res = await fetch(`${API_BASE}/api/workshops/${selectedWorkshopForSim.id}/update`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updates),
        });
        if (!res.ok) throw new Error('Backend update failed');
      } else {
        // Original Supabase path (untouched)
        const { error: updateError } = await supabase
          .from('workshops')
          .update(updates)
          .eq('id', selectedWorkshopForSim.id);

        if (updateError) throw updateError;
      }

      // The (new or old) realtime hook will pick up the change
      setSimulateVisible(false);
      setSelectedWorkshopForSim(null);

      Alert.alert(
        'Actualización enviada',
        USE_BACKEND 
          ? 'El cambio se propagará vía el backend Docker (SSE) a todos los clientes conectados (CLI, otros dispositivos, etc.).'
          : 'El cambio se propagará en tiempo real a todos los usuarios conectados (incluyendo esta app en otros dispositivos).',
        [{ text: 'Entendido' }]
      );
    } catch (e: any) {
      console.error('Simulation update failed:', e);
      Alert.alert('Error', USE_BACKEND 
        ? 'No se pudo actualizar en el backend. Asegúrate de que docker compose up esté corriendo.'
        : 'No se pudo actualizar el taller. Revisa tu conexión o permisos de RLS.');
      // Re-fetch to reconcile state
      refresh();
    }
  };

  const renderItem = ({ item }: { item: Workshop }) => (
    <View>
      <WorkshopCard
        workshop={item}
        onPress={() => handlePress(item)}
      />
      <TouchableOpacity 
        style={styles.simulateButton} 
        onPress={() => openSimulator(item)}
      >
        <Text style={styles.simulateText}>⚡ Simular actualización en vivo (demuestra realtime)</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Talleres en Robledo</Text>
        <Text style={styles.subtitle}>
          {isRealtimeConnected ? 'Actualizaciones en vivo activas' : 'Modo sin conexión en tiempo real'}
        </Text>
      </View>

      {/* Simple status filter */}
      <View style={styles.filters}>
        {(['open', 'busy', 'emergency_only', null] as const).map((s, idx) => (
          <TouchableOpacity
            key={idx}
            style={[styles.filterChip, selectedStatus === s && styles.filterChipActive]}
            onPress={() => setSelectedStatus(s === null ? null : s as WorkshopStatus)}
          >
            <Text style={[styles.filterText, selectedStatus === s && styles.filterTextActive]}>
              {s === null ? 'Todos' : s === 'open' ? 'Abiertos' : s === 'busy' ? 'Ocupados' : 'Solo Emergencias'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={refresh}><Text style={styles.retry}>Reintentar</Text></TouchableOpacity>
        </View>
      )}

      {loading && workshops.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredWorkshops}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          refreshControl={
            <RefreshControl 
              refreshing={loading} 
              onRefresh={refresh} 
              tintColor={COLORS.primary} 
            />
          }
          contentContainerStyle={{ paddingBottom: 120 }}
          ListEmptyComponent={
            <Text style={styles.empty}>No se encontraron talleres con los filtros actuales.</Text>
          }
        />
      )}

      {/* Simulation Modal - Extremely valuable for demos and App Store review */}
      <Modal visible={simulateVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Simular Actualización en Tiempo Real</Text>
            <Text style={styles.modalSubtitle}>
              {selectedWorkshopForSim?.nombre}
            </Text>

            <Text style={styles.label}>Nuevo estado</Text>
            <View style={styles.statusRow}>
              {(['open', 'busy', 'emergency_only', 'closed'] as const).map((st) => (
                <TouchableOpacity
                  key={st}
                  style={[styles.statusOption, simStatus === st && styles.statusOptionActive]}
                  onPress={() => setSimStatus(st)}
                >
                  <StatusBadge status={st} size="small" />
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Nota (opcional, visible para todos)</Text>
            <TextInput
              style={styles.input}
              value={simNotes}
              onChangeText={setSimNotes}
              placeholder="Ej: Llegamos en 10 min..."
              placeholderTextColor={COLORS.textMuted}
              multiline
            />

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={styles.cancelBtn} 
                onPress={() => setSimulateVisible(false)}
              >
                <Text style={styles.cancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyBtn} onPress={applySimulation}>
                <Text style={styles.applyText}>Publicar cambio (realtime)</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.disclaimer}>
              Este cambio se reflejará inmediatamente en todos los dispositivos conectados vía Supabase Realtime.
            </Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: SPACING.md, paddingBottom: SPACING.sm },
  title: { color: COLORS.text, fontSize: 22, fontWeight: '700' },
  subtitle: { color: COLORS.textSecondary, fontSize: 13, marginTop: 2 },
  filters: { flexDirection: 'row', gap: SPACING.sm, paddingHorizontal: SPACING.md, paddingBottom: SPACING.md },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: { backgroundColor: COLORS.primary + '30', borderColor: COLORS.primary },
  filterText: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '500' },
  filterTextActive: { color: COLORS.text },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorBanner: { backgroundColor: 'rgba(255,82,82,0.1)', padding: SPACING.md, margin: SPACING.md, borderRadius: 8 },
  errorText: { color: COLORS.danger },
  retry: { color: COLORS.accent, marginTop: 4, fontWeight: '600' },
  empty: { color: COLORS.textMuted, textAlign: 'center', marginTop: 60, fontSize: 15 },
  simulateButton: {
    marginHorizontal: SPACING.md,
    marginTop: -SPACING.sm,
    marginBottom: SPACING.lg,
    backgroundColor: COLORS.surface,
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary + '40',
  },
  simulateText: { color: COLORS.primary, fontWeight: '600', fontSize: 12 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: COLORS.surfaceElevated,
    padding: SPACING.lg,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  modalTitle: { color: COLORS.text, fontSize: 18, fontWeight: '700', marginBottom: 4 },
  modalSubtitle: { color: COLORS.textSecondary, marginBottom: SPACING.lg },
  label: { color: COLORS.textSecondary, fontSize: 13, marginBottom: 6, marginTop: 12 },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statusOption: { opacity: 0.6 },
  statusOptionActive: { opacity: 1, transform: [{ scale: 1.05 }] },
  input: {
    backgroundColor: COLORS.surface,
    color: COLORS.text,
    borderRadius: 8,
    padding: 12,
    minHeight: 80,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 4,
  },
  modalActions: { flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl },
  cancelBtn: { flex: 1, padding: 14, alignItems: 'center', borderRadius: 10, backgroundColor: COLORS.surface },
  cancelText: { color: COLORS.textSecondary, fontWeight: '600' },
  applyBtn: { flex: 1, padding: 14, alignItems: 'center', borderRadius: 10, backgroundColor: COLORS.primary },
  applyText: { color: '#000', fontWeight: '700' },
  disclaimer: { color: COLORS.textMuted, fontSize: 11, textAlign: 'center', marginTop: SPACING.md },
});
