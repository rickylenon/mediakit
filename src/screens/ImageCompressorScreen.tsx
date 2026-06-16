import Slider from '@react-native-community/slider';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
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
  compressImage,
  getFileSize,
  ResizePreset,
} from '../utils/imageCompression';

type ImageCompressorScreenProps = {
  onBack: () => void;
};

const RESIZE_OPTIONS: { key: ResizePreset; label: string }[] = [
  { key: 'original', label: 'Original' },
  { key: '75', label: '75%' },
  { key: '50', label: '50%' },
  { key: '25', label: '25%' },
];

export function ImageCompressorScreen({ onBack }: ImageCompressorScreenProps) {
  const [sourceUri, setSourceUri] = useState<string | null>(null);
  const [sourceSize, setSourceSize] = useState(0);
  const [sourceWidth, setSourceWidth] = useState(0);
  const [sourceHeight, setSourceHeight] = useState(0);
  const [quality, setQuality] = useState(0.7);
  const [resizePreset, setResizePreset] = useState<ResizePreset>('original');
  const [compressedUri, setCompressedUri] = useState<string | null>(null);
  const [compressedSize, setCompressedSize] = useState(0);
  const [compressedWidth, setCompressedWidth] = useState(0);
  const [compressedHeight, setCompressedHeight] = useState(0);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const savings = useMemo(
    () => savingsPercent(sourceSize, compressedSize),
    [sourceSize, compressedSize],
  );

  const resetCompressed = useCallback(() => {
    setCompressedUri(null);
    setCompressedSize(0);
    setCompressedWidth(0);
    setCompressedHeight(0);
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
                label="Compressed"
                bytes={compressedSize || sourceSize}
                highlight={compressedSize > 0 && compressedSize < sourceSize}
              />
            </View>

            {compressedSize > 0 && compressedSize < sourceSize && (
              <Text style={styles.savingsText}>
                Saved {formatBytes(sourceSize - compressedSize)} ({savings}% smaller)
              </Text>
            )}

            {compressedWidth > 0 && (
              <Text style={styles.dimensions}>
                {compressedWidth} × {compressedHeight}px
                {resizePreset !== 'original' ? ` · resized from ${sourceWidth}×${sourceHeight}` : ''}
              </Text>
            )}

            <Text style={styles.controlLabel}>Quality · {Math.round(quality * 100)}%</Text>
            <Slider
              style={styles.slider}
              minimumValue={0.2}
              maximumValue={1}
              step={0.05}
              value={quality}
              onValueChange={setQuality}
              minimumTrackTintColor={colors.accent}
              maximumTrackTintColor={colors.border}
              thumbTintColor={colors.accent}
            />

            <Text style={styles.controlLabel}>Resize</Text>
            <View style={styles.presetRow}>
              {RESIZE_OPTIONS.map((option) => {
                const selected = resizePreset === option.key;
                return (
                  <Pressable
                    key={option.key}
                    style={[styles.presetChip, selected && styles.presetChipSelected]}
                    onPress={() => setResizePreset(option.key)}
                  >
                    <Text
                      style={[styles.presetText, selected && styles.presetTextSelected]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.actions}>
              <Pressable style={styles.secondaryButton} onPress={pickImage}>
                <Text style={styles.secondaryButtonText}>Change photo</Text>
              </Pressable>

              {compressedUri && !isCompressing && (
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
  dimensions: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  controlLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: spacing.sm,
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
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  presetChipSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentMuted,
  },
  presetText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  presetTextSelected: {
    color: colors.text,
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
