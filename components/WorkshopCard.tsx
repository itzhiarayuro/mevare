import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS, SPACING } from '../constants';
import { StatusBadge } from './StatusBadge';
import type { Workshop } from '../types/workshop';

interface WorkshopCardProps {
  workshop: Workshop;
  distance?: number; // in km, optional
  onPress: () => void;
}

export function WorkshopCard({ workshop, distance, onPress }: WorkshopCardProps) {
  const lastUpdated = new Date(workshop.last_seen_at);
  const minutesAgo = Math.floor((Date.now() - lastUpdated.getTime()) / 1000 / 60);

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.header}>
        <Text style={styles.name} numberOfLines={1}>{workshop.nombre}</Text>
        <StatusBadge status={workshop.current_status} />
      </View>

      <Text style={styles.address} numberOfLines={2}>{workshop.direccion}</Text>

      <View style={styles.meta}>
        {distance !== undefined && (
          <Text style={styles.distance}>{distance.toFixed(1)} km</Text>
        )}
        <Text style={styles.updated}>
          Actualizado hace {minutesAgo} min
        </Text>
      </View>

      {workshop.notes && (
        <Text style={styles.notes} numberOfLines={2}>📝 {workshop.notes}</Text>
      )}

      <View style={styles.footer}>
        <Text style={styles.rating}>★ {workshop.rating} ({workshop.num_reviews})</Text>
        {workshop.horario && (
          <Text style={styles.horario} numberOfLines={1}>{workshop.horario}</Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 12,
    padding: SPACING.md,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  name: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '700',
    flex: 1,
  },
  address: {
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 18,
    marginBottom: SPACING.sm,
  },
  meta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  distance: {
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '600',
  },
  updated: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  notes: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontStyle: 'italic',
    marginTop: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  rating: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '500',
  },
  horario: {
    color: COLORS.textMuted,
    fontSize: 12,
    flex: 1,
    textAlign: 'right',
  },
});
