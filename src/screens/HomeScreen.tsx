import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ToolCard } from '../components/ToolCard';
import { colors, spacing } from '../constants/theme';

type HomeScreenProps = {
  onOpenCompressor: () => void;
};

export function HomeScreen({ onOpenCompressor }: HomeScreenProps) {
  console.log('[HomeScreen] render');

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={styles.brand}>MediaKit</Text>
          <Text style={styles.subtitle}>Compress, convert & clean media — on your device</Text>
        </View>

        <Text style={styles.sectionLabel}>Tools</Text>

        <View style={styles.tools}>
          <ToolCard
            icon="🗜️"
            title="Image Compressor"
            description="Shrink photos for sharing, email, and storage. All processing stays on your phone."
            onPress={onOpenCompressor}
          />
          <ToolCard
            icon="🔄"
            title="HEIC / WebP Converter"
            description="Convert to JPEG for editors and Windows."
            available={false}
          />
          <ToolCard
            icon="🔒"
            title="Metadata Stripper"
            description="Remove GPS and camera EXIF before sharing."
            available={false}
          />
          <ToolCard
            icon="🎬"
            title="Video Slimmer"
            description="Fit Discord, email, or WhatsApp size limits."
            available={false}
          />
        </View>

        <Text style={styles.footer}>Free: 1 image at a time · Premium batch coming soon</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: {
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  brand: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 16,
    lineHeight: 24,
  },
  sectionLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: spacing.sm,
  },
  tools: {
    gap: spacing.md,
  },
  footer: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: spacing.lg,
    lineHeight: 20,
  },
});
