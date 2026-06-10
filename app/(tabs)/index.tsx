import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { COLORS, SPACING, DEFAULT_REGION, FOCUS_AREA, USE_BACKEND_REALTIME, MEVARE_API_BASE } from '../../constants';
import { useWorkshopsRealtime } from '../../lib/useWorkshopsRealtime';
import { useBackendRealtime } from '../../lib/useBackendRealtime';  // NEW integration - original Supabase import untouched
import { StatusBadge } from '../../components/StatusBadge';
import type { Workshop } from '../../types/workshop';

// Use shared constant (single source of truth, old Supabase logic untouched)
const USE_BACKEND = USE_BACKEND_REALTIME;

export default function LiveMapScreen() {
  const router = useRouter();
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);

  // Conditional hook - keeps the original Supabase implementation completely untouched.
  const realtimeHook = USE_BACKEND ? useBackendRealtime : useWorkshopsRealtime;
  const { workshops, loading, error, isRealtimeConnected, refresh } = realtimeHook({
    initialFilter: { barrio: FOCUS_AREA.primaryBarrio },
    onError: (err) => console.warn('Realtime error on map:', err),
  });

  // Request user location (privacy compliant - only when user interacts)
  const requestLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permiso de ubicación',
          'Para calcular distancias y centrar el mapa en tu posición necesitamos acceso a tu ubicación aproximada. Puedes activarlo en Ajustes.'
        );
        return;
      }
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setUserLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
    } catch (e) {
      console.warn('Location error:', e);
    }
  };

  const handleMarkerPress = (workshop: Workshop) => {
    router.push(`/workshop/${workshop.id}`);
  };

  const region = useMemo(() => {
    if (userLocation) {
      return {
        ...userLocation,
        latitudeDelta: 0.025,
        longitudeDelta: 0.02,
      };
    }
    return DEFAULT_REGION;
  }, [userLocation]);

  if (loading && workshops.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando talleres en tiempo real...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Real-time status banner */}
      <View style={[styles.statusBanner, isRealtimeConnected ? styles.connected : styles.disconnected]}>
        <Text style={styles.statusText}>
          {isRealtimeConnected 
            ? '● EN VIVO — Actualizaciones en tiempo real activas' 
            : '○ Sin conexión en tiempo real (pull para actualizar)'}
        </Text>
        {error && <Text style={styles.errorText}>{error}</Text>}
      </View>

      <MapView
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        initialRegion={DEFAULT_REGION}
        region={region}
        showsUserLocation={!!userLocation}
        showsMyLocationButton={false}
      >
        {workshops.map((workshop) => (
          <Marker
            key={workshop.id}
            coordinate={{ latitude: workshop.lat, longitude: workshop.lng }}
            title={workshop.nombre}
            description={workshop.direccion}
            onPress={() => handleMarkerPress(workshop)}
            pinColor={
              workshop.current_status === 'open' ? COLORS.primary :
              workshop.current_status === 'busy' ? COLORS.warning : COLORS.danger
            }
          />
        ))}
      </MapView>

      {/* Floating controls */}
      <View style={styles.controls}>
        <TouchableOpacity style={styles.button} onPress={requestLocation}>
          <Text style={styles.buttonText}>📍 Mi ubicación</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={refresh}>
          <Text style={styles.buttonText}>↻ Refrescar</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          {workshops.length} talleres en Robledo • Toque un marcador para detalles
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  loadingText: { color: COLORS.textSecondary, marginTop: 16, fontSize: 15 },
  map: { flex: 1 },
  statusBanner: {
    paddingVertical: 8,
    paddingHorizontal: SPACING.md,
    alignItems: 'center',
  },
  connected: { backgroundColor: 'rgba(0, 200, 83, 0.15)' },
  disconnected: { backgroundColor: 'rgba(255, 82, 82, 0.15)' },
  statusText: { color: COLORS.text, fontSize: 12, fontWeight: '600' },
  errorText: { color: COLORS.danger, fontSize: 11, marginTop: 2 },
  controls: {
    position: 'absolute',
    bottom: 90,
    right: SPACING.md,
    gap: SPACING.sm,
  },
  button: {
    backgroundColor: COLORS.surfaceElevated,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  buttonText: { color: COLORS.text, fontWeight: '600', fontSize: 13 },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  footerText: { color: COLORS.textMuted, textAlign: 'center', fontSize: 12 },
});
