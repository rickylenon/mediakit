import Slider from '@react-native-community/slider';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library/legacy';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SizeBadge } from '../components/SizeBadge';
import { colors, radii, spacing } from '../constants/theme';
import { formatBytes, savingsPercent } from '../utils/formatBytes';
import {
  COMPRESSION_PRESETS,
  compressImage,
  CompressionPreset,
  getFileSize,
  getTargetWidth,
  MAX_JPEG_QUALITY,
  ResizePreset,
} from '../utils/imageCompression';

type ImageCompressorScreenProps = {
  onBack: () => void;
};

const RESIZE_OPTIONS: { key: ResizePreset; shortLabel: string }[] = [
  { key: 'original', shortLabel: 'Full' },
  { key: '75', shortLabel: 'Large' },
  { key: '50', shortLabel: 'Half' },
  { key: '25', shortLabel: 'Quarter' },
];

const QUICK_PRESETS = Object.entries(COMPRESSION_PRESETS) as [
  Exclude<CompressionPreset, 'custom'>,
  (typeof COMPRESSION_PRESETS)[Exclude<CompressionPreset, 'custom'>],
][];

function matchesQuickPreset(
  preset: Exclude<CompressionPreset, 'custom'>,
  quality: number,
  resizePreset: ResizePreset,
): boolean {
  const config = COMPRESSION_PRESETS[preset];
  return (
    Math.abs(quality - config.quality) < 0.001 &&
    resizePreset === config.resizePreset
  );
}

export function ImageCompressorScreen({ onBack }: ImageCompressorScreenProps) {
  const [sourceUri, setSourceUri] = useState<string | null>(null);
  const [sourceSize, setSourceSize] = useState(0);
  const [sourceWidth, setSourceWidth] = useState(0);
  const [sourceHeight, setSourceHeight] = useState(0);
  const [quality, setQuality] = useState(COMPRESSION_PRESETS.balanced.quality);
  const [resizePreset, setResizePreset] = useState<ResizePreset>(
    COMPRESSION_PRESETS.balanced.resizePreset,
  );
  const [compressedUri, setCompressedUri] = useState<string | null>(null);
  const [compressedSize, setCompressedSize] = useState(0);
  const [compressedWidth, setCompressedWidth] = useState(0);
  const [compressedHeight, setCompressedHeight] = useState(0);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const activeQuickPreset = useMemo((): CompressionPreset => {
    for (const [key] of QUICK_PRESETS) {
      if (matchesQuickPreset(key, quality, resizePreset)) return key;
    }
    return 'custom';
  }, [quality, resizePreset]);

  const savings = useMemo(
    () => savingsPercent(sourceSize, compressedSize),
    [sourceSize, compressedSize],
  );

  const outputLargerThanInput = compressedSize > sourceSize && compressedSize > 0;

  const resetCompressed = useCallback(() => {
    setCompressedUri(null);
    setCompressedSize(0);
    setCompressedWidth(0);
    setCompressedHeight(0);
  }, []);

  const applyQuickPreset = useCallback(
    (preset: Exclude<CompressionPreset, 'custom'>) => {
      const config = COMPRESSION_PRESETS[preset];
      console.log('[ImageCompressor] applyQuickPreset', { preset, config });
      setQuality(config.quality);
      setResizePreset(config.resizePreset);
    },
    [],
  );

  const handleQualityChange = useCallback((value: number) => {
    console.log('[ImageCompressor] quality changed', { value });
    setQuality(value);
  }, []);

  const handleResizeChange = useCallback((preset: ResizePreset) => {
    console.log('[ImageCompressor] resize changed', { preset });
    setResizePreset(preset);
  }, []);

  const pickImage = useCallback(async () => {
    console.log('[ImageCompressor] pickImage start');

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Allow photo library access to pick images.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: false,
      quality: 1,
    });

    if (result.canceled || !result.assets[0]) {
      console.log('[ImageCompressor] pickImage canceled');
      return;
    }

    const asset = result.assets[0];
    console.log('[ImageCompressor] pickImage selected', {
      uri: asset.uri,
      width: asset.width,
      height: asset.height,
      fileSize: asset.fileSize,
    });

    const sizeBytes =
      typeof asset.fileSize === 'number'
        ? asset.fileSize
        : await getFileSize(asset.uri);

    setSourceUri(asset.uri);
    setSourceWidth(asset.width ?? 0);
    setSourceHeight(asset.height ?? 0);
    setSourceSize(sizeBytes);
    setQuality(COMPRESSION_PRESETS.balanced.quality);
    setResizePreset(COMPRESSION_PRESETS.balanced.resizePreset);
    resetCompressed();
  }, [resetCompressed]);

  const runCompression = useCallback(async () => {
    if (!sourceUri || !sourceWidth) return;

    setIsCompressing(true);
    resetCompressed();

    try {
      const result = await compressImage({
        uri: sourceUri,
        quality,
        resizePreset,
        originalWidth: sourceWidth,
        originalHeight: sourceHeight,
      });

      setCompressedUri(result.uri);
      setCompressedSize(result.sizeBytes);
      setCompressedWidth(result.width);
      setCompressedHeight(result.height);
    } catch (error) {
      console.error('[ImageCompressor] runCompression failed', error);
      Alert.alert('Compression failed', 'Something went wrong. Try another image.');
    } finally {
      setIsCompressing(false);
    }
  }, [
    quality,
    resetCompressed,
    resizePreset,
    sourceHeight,
    sourceUri,
    sourceWidth,
  ]);

  useEffect(() => {
    if (!sourceUri) return;

    const timer = setTimeout(() => {
      void runCompression();
    }, 400);

    return () => clearTimeout(timer);
  }, [sourceUri, quality, resizePreset, runCompression]);

  const saveToGallery = useCallback(async () => {
    if (!compressedUri) return;

    setIsSaving(true);
    console.log('[ImageCompressor] saveToGallery start', { compressedUri });

    try {
      const permission = await MediaLibrary.requestPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission needed', 'Allow photo library access to save images.');
        return;
      }

      await MediaLibrary.saveToLibraryAsync(compressedUri);
      Alert.alert('Saved', `Compressed image saved (${formatBytes(compressedSize)}).`);
    } catch (error) {
      console.error('[ImageCompressor] saveToGallery failed', error);
      Alert.alert('Save failed', 'Could not save to your photo library.');
    } finally {
      setIsSaving(false);
    }
  }, [compressedSize, compressedUri]);

  const shareImage = useCallback(async () => {
    if (!compressedUri) return;

    console.log('[ImageCompressor] shareImage start', { compressedUri });

    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) {
      Alert.alert('Sharing unavailable', 'Sharing is not supported on this device.');
      return;
    }

    await Sharing.shareAsync(compressedUri, {
      mimeType: 'image/jpeg',
      dialogTitle: 'Share compressed image',
    });
  }, [compressedUri]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <Pressable onPress={onBack} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <Text style={styles.title}>Image Compressor</Text>
        <View style={styles.topBarSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        {!sourceUri ? (
          <Pressable style={styles.pickArea} onPress={pickImage}>
            <Text style={styles.pickIcon}>📷</Text>
            <Text style={styles.pickTitle}>Choose a photo</Text>
            <Text style={styles.pickHint}>JPEG, PNG, HEIC · 1 image (free tier)</Text>
          </Pressable>
        ) : (
          <>
            <View style={styles.previewWrap}>
              <Image source={{ uri: compressedUri ?? sourceUri }} style={styles.preview} />
              {isCompressing && (
                <View style={styles.previewOverlay}>
                  <ActivityIndicator color={colors.accent} size="large" />
                </View>
              )}
            </View>

            <View style={styles.sizeRow}>
              <SizeBadge label="Original" bytes={sourceSize} />
              <SizeBadge
                label="Output"
                bytes={compressedSize || sourceSize}
                highlight={compressedSize > 0 && compressedSize < sourceSize}
                warning={outputLargerThanInput}
              />
            </View>

            {compressedSize > 0 && compressedSize < sourceSize && (
              <Text style={styles.savingsText}>
                Saved {formatBytes(sourceSize - compressedSize)} ({savings}% smaller)
              </Text>
            )}

            {outputLargerThanInput && (
              <View style={styles.warningBox}>
                <Text style={styles.warningTitle}>Output is larger than original</Text>
                <Text style={styles.warningText}>
                  Your photo may be HEIC — a very efficient format. Converting to JPEG at high
                  quality can increase file size. Try a preset like Smaller or Small, or lower JPEG
                  quality.
                </Text>
              </View>
            )}

            {compressedWidth > 0 && (
              <Text style={styles.dimensions}>
                Output: {compressedWidth} × {compressedHeight}px
                {resizePreset !== 'original'
                  ? ` (from ${sourceWidth} × ${sourceHeight}px)`
                  : ''}
              </Text>
            )}

            <Text style={styles.sectionTitle}>Quick presets</Text>
            <Text style={styles.sectionHint}>
              Balanced is a good default — each preset adjusts dimensions and JPEG quality together.
            </Text>
            <View style={styles.quickPresetGrid}>
              {QUICK_PRESETS.map(([key, config]) => {
                const selected = activeQuickPreset === key;
                return (
                  <Pressable
                    key={key}
                    style={[styles.quickPresetCard, selected && styles.quickPresetCardSelected]}
                    onPress={() => applyQuickPreset(key)}
                  >
                    <Text
                      style={[styles.quickPresetLabel, selected && styles.quickPresetLabelSelected]}
                    >
                      {config.label}
                    </Text>
                    <Text style={styles.quickPresetDesc}>{config.description}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionTitle}>Fine-tune</Text>
            {activeQuickPreset === 'custom' && (
              <Text style={styles.customBadge}>Custom settings</Text>
            )}

            <Text style={styles.controlLabel}>
              JPEG quality · {Math.round(quality * 100)}%
            </Text>
            <Text style={styles.controlHint}>
              How much detail to keep when saving as JPEG — does not change pixel dimensions.
            </Text>
            <Slider
              style={styles.slider}
              minimumValue={0.2}
              maximumValue={MAX_JPEG_QUALITY}
              step={0.05}
              value={Math.min(quality, MAX_JPEG_QUALITY)}
              onValueChange={handleQualityChange}
              minimumTrackTintColor={colors.accent}
              maximumTrackTintColor={colors.border}
              thumbTintColor={colors.accent}
            />

            <Text style={styles.controlLabel}>Dimensions</Text>
            <Text style={styles.controlHint}>
              Scales width and height — separate from JPEG quality above.
            </Text>
            <View style={styles.presetRow}>
              {RESIZE_OPTIONS.map((option) => {
                const selected = resizePreset === option.key;
                const targetWidth = getTargetWidth(option.key, sourceWidth);
                const dimensionLabel =
                  option.key === 'original'
                    ? `${sourceWidth}px`
                    : targetWidth
                      ? `${targetWidth}px`
                      : option.shortLabel;

                return (
                  <Pressable
                    key={option.key}
                    style={[styles.presetChip, selected && styles.presetChipSelected]}
                    onPress={() => handleResizeChange(option.key)}
                  >
                    <Text
                      style={[styles.presetText, selected && styles.presetTextSelected]}
                    >
                      {option.shortLabel}
                    </Text>
                    <Text
                      style={[styles.presetSubtext, selected && styles.presetSubtextSelected]}
                    >
                      {dimensionLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.actions}>
              <Pressable style={styles.secondaryButton} onPress={pickImage}>
                <Text style={styles.secondaryButtonText}>Change photo</Text>
              </Pressable>

              {compressedUri && !isCompressing && !outputLargerThanInput && (
                <>
                  <Pressable
                    style={styles.primaryButton}
                    onPress={saveToGallery}
                    disabled={isSaving}
                  >
                    {isSaving ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.primaryButtonText}>Save to gallery</Text>
                    )}
                  </Pressable>
                  <Pressable style={styles.outlineButton} onPress={shareImage}>
                    <Text style={styles.outlineButtonText}>Share</Text>
                  </Pressable>
                </>
              )}

              {compressedUri && !isCompressing && outputLargerThanInput && (
                <Pressable style={styles.outlineButton} onPress={shareImage}>
                  <Text style={styles.outlineButtonText}>Share anyway</Text>
                </Pressable>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: spacing.sm,
  },
  backText: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: '600',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  topBarSpacer: {
    width: 64,
  },
  container: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  pickArea: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderRadius: radii.xl,
    paddingVertical: spacing.xl * 2,
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
  },
  pickIcon: {
    fontSize: 40,
  },
  pickTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
  },
  pickHint: {
    color: colors.textMuted,
    fontSize: 14,
  },
  previewWrap: {
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  preview: {
    width: '100%',
    aspectRatio: 1,
    resizeMode: 'contain',
    backgroundColor: colors.surfaceElevated,
  },
  previewOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 17, 23, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizeRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  savingsText: {
    color: colors.success,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  warningBox: {
    backgroundColor: '#2A2010',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.warning,
    padding: spacing.md,
    gap: spacing.xs,
  },
  warningTitle: {
    color: colors.warning,
    fontSize: 14,
    fontWeight: '700',
  },
  warningText: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  dimensions: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginTop: spacing.sm,
  },
  sectionHint: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: -spacing.xs,
  },
  quickPresetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  quickPresetCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
  },
  quickPresetCardSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentMuted,
  },
  quickPresetLabel: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  quickPresetLabelSelected: {
    color: '#fff',
  },
  quickPresetDesc: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  customBadge: {
    color: colors.warning,
    fontSize: 12,
    fontWeight: '600',
  },
  controlLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: spacing.xs,
  },
  controlHint: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: -spacing.xs,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  presetRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  presetChip: {
    flex: 1,
    minWidth: '22%',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    gap: 2,
  },
  presetChipSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentMuted,
  },
  presetText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  presetTextSelected: {
    color: colors.text,
  },
  presetSubtext: {
    color: colors.textMuted,
    fontSize: 11,
  },
  presetSubtextSelected: {
    color: '#CBD5E1',
  },
  actions: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  primaryButton: {
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryButtonText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  outlineButton: {
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.accent,
  },
  outlineButtonText: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: '700',
  },
});
