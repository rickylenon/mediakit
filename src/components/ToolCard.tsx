import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing } from '../constants/theme';

type ToolCardProps = {
  title: string;
  description: string;
  icon: string;
  available?: boolean;
  onPress?: () => void;
};

export function ToolCard({
  title,
  description,
  icon,
  available = true,
  onPress,
}: ToolCardProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        !available && styles.cardDisabled,
        pressed && available && styles.cardPressed,
      ]}
      onPress={available ? onPress : undefined}
      disabled={!available}
    >
      <View style={[styles.iconWrap, !available && styles.iconWrapDisabled]}>
        <Text style={styles.icon}>{icon}</Text>
      </View>
      <View style={styles.content}>
        <Text style={[styles.title, !available && styles.titleDisabled]}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
        {!available && <Text style={styles.comingSoon}>Coming soon</Text>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },
  cardDisabled: {
    opacity: 0.55,
  },
  cardPressed: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.accent,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    backgroundColor: colors.accentMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapDisabled: {
    backgroundColor: colors.surfaceElevated,
  },
  icon: {
    fontSize: 24,
  },
  content: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  titleDisabled: {
    color: colors.textMuted,
  },
  description: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  comingSoon: {
    color: colors.warning,
    fontSize: 12,
    fontWeight: '600',
    marginTop: spacing.xs,
  },
});
