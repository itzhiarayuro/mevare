import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, STATUS_LABELS } from '../constants';
import type { WorkshopStatus } from '../types/workshop';

interface StatusBadgeProps {
  status: WorkshopStatus;
  size?: 'small' | 'medium';
}

export function StatusBadge({ status, size = 'medium' }: StatusBadgeProps) {
  const config = STATUS_LABELS[status] || STATUS_LABELS.closed;

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: config.color + '20', borderColor: config.color },
        size === 'small' && styles.small,
      ]}
    >
      <Text
        style={[
          styles.text,
          { color: config.color },
          size === 'small' && styles.textSmall,
        ]}
      >
        {config.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  small: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  textSmall: {
    fontSize: 10,
  },
});
