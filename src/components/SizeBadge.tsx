import { StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing } from '../constants/theme';
import { formatBytes } from '../utils/formatBytes';

type SizeBadgeProps = {
  label: string;
  bytes: number;
  highlight?: boolean;
  warning?: boolean;
};

export function SizeBadge({ label, bytes, highlight = false, warning = false }: SizeBadgeProps) {
  return (
    <View
      style={[
        styles.badge,
        highlight && styles.badgeHighlight,
        warning && styles.badgeWarning,
      ]}
    >
      <Text style={styles.label}>{label}</Text>
      <Text
        style={[
          styles.value,
          highlight && styles.valueHighlight,
          warning && styles.valueWarning,
        ]}
      >
        {formatBytes(bytes)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flex: 1,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badgeHighlight: {
    borderColor: colors.success,
    backgroundColor: '#132818',
  },
  label: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
  value: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
  },
  valueHighlight: {
    color: colors.success,
  },
  badgeWarning: {
    borderColor: colors.warning,
    backgroundColor: '#2A2010',
  },
  valueWarning: {
    color: colors.warning,
  },
});
