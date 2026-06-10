import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, Alert, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { COLORS, SPACING } from '../../constants';
import { StatusBadge } from '../../components/StatusBadge';
import { supabase } from '../../lib/supabase';
import type { Workshop } from '../../types/workshop';

export default function WorkshopDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [workshop, setWorkshop] = useState<Workshop | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    const load = async () => {
      const { data, error } = await supabase
        .from('workshops')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        console.error(error);
        Alert.alert('Error', 'No se pudo cargar el taller.');
        router.back();
        return;
      }
      setWorkshop(data as Workshop);
      setLoading(false);
    };

    load();
  }, [id, router]);

  if (loading || !workshop) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  }

  const call = () => {
    if (workshop.telefono) {
      Linking.openURL(`tel:${workshop.telefono.replace(/\s/g, '')}`);
    }
  };

  const whatsapp = () => {
    if (workshop.whatsapp) {
      const msg = encodeURIComponent(`Hola ${workshop.nombre}, necesito asistencia para mi moto en Medellín.`);
      Linking.openURL(`https://wa.me/${workshop.whatsapp}?text=${msg}`);
    }
  };

  const openInMaps = () => {
    const url = `https://maps.apple.com/?q=${workshop.lat},${workshop.lng}`;
    Linking.openURL(url);
  };

  const report = () => {
    Alert.alert(
      'Reportar información',
      'Esta función enviará una señal a los administradores para que verifiquen el estado del taller (próximamente con autenticación).',
      [{ text: 'OK' }]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.name}>{workshop.nombre}</Text>
        <StatusBadge status={workshop.current_status} />
      </View>

      <Text style={styles.address}>{workshop.direccion}</Text>

      {workshop.notes && (
        <View style={styles.notesBox}>
          <Text style={styles.notesLabel}>Estado actual</Text>
          <Text style={styles.notes}>{workshop.notes}</Text>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Información</Text>
        {workshop.horario && <Text style={styles.row}>🕒 {workshop.horario}</Text>}
        <Text style={styles.row}>★ {workshop.rating} ({workshop.num_reviews} reseñas)</Text>
        <Text style={styles.row}>📍 {workshop.barrio}, {workshop.ciudad}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Especialidades</Text>
        <Text style={styles.tags}>{workshop.especialidades.join('  •  ')}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Servicios</Text>
        <Text style={styles.tags}>{workshop.servicios.join('  •  ')}</Text>
      </View>

      <View style={styles.actions}>
        {workshop.telefono && (
          <TouchableOpacity style={styles.actionBtn} onPress={call}>
            <Text style={styles.actionText}>📞 Llamar</Text>
          </TouchableOpacity>
        )}
        {workshop.whatsapp && (
          <TouchableOpacity style={[styles.actionBtn, styles.whatsapp]} onPress={whatsapp}>
            <Text style={styles.actionText}>💬 WhatsApp</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.actionBtn} onPress={openInMaps}>
          <Text style={styles.actionText}>🗺️ Cómo llegar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.report]} onPress={report}>
          <Text style={styles.actionText}>⚠️ Reportar información incorrecta</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.disclaimer}>
        Los datos se actualizan en tiempo real. El estado puede cambiar.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingBottom: 60 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 8 },
  name: { color: COLORS.text, fontSize: 24, fontWeight: '700', flex: 1 },
  address: { color: COLORS.textSecondary, fontSize: 16, marginBottom: 16 },
  notesBox: { backgroundColor: COLORS.surface, padding: 14, borderRadius: 10, marginBottom: 20 },
  notesLabel: { color: COLORS.textMuted, fontSize: 12, marginBottom: 4 },
  notes: { color: COLORS.text, fontSize: 15 },
  section: { marginBottom: 20 },
  sectionTitle: { color: COLORS.primary, fontSize: 13, fontWeight: '700', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 },
  row: { color: COLORS.textSecondary, fontSize: 15, marginBottom: 4 },
  tags: { color: COLORS.text, fontSize: 15, lineHeight: 22 },
  actions: { gap: 12, marginTop: 12 },
  actionBtn: {
    backgroundColor: COLORS.surfaceElevated,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  whatsapp: { backgroundColor: '#25D36620', borderColor: '#25D36640' },
  report: { borderColor: COLORS.danger + '40' },
  actionText: { color: COLORS.text, fontWeight: '600', fontSize: 16 },
  disclaimer: { color: COLORS.textMuted, fontSize: 12, textAlign: 'center', marginTop: 32 },
});
