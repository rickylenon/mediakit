import * as FileSystem from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';

export type ResizePreset = 'original' | '75' | '50' | '25';

export type CompressionPreset = 'balanced' | 'smaller' | 'small' | 'tiny' | 'custom';

export type CompressionOptions = {
  uri: string;
  quality: number;
  resizePreset: ResizePreset;
  originalWidth: number;
  originalHeight: number;
};

export type CompressionResult = {
  uri: string;
  width: number;
  height: number;
  sizeBytes: number;
};

export const COMPRESSION_PRESETS: Record<
  Exclude<CompressionPreset, 'custom'>,
  { quality: number; resizePreset: ResizePreset; label: string; description: string }
> = {
  balanced: {
    quality: 0.65,
    resizePreset: '75',
    label: 'Balanced',
    description: '75% size — noticeable savings, still sharp',
  },
  smaller: {
    quality: 0.55,
    resizePreset: '50',
    label: 'Smaller',
    description: 'Half size — crisp sharing',
  },
  small: {
    quality: 0.42,
    resizePreset: '50',
    label: 'Small',
    description: 'Half size, lighter file — uploads',
  },
  tiny: {
    quality: 0.35,
    resizePreset: '25',
    label: 'Tiny',
    description: 'Quarter size — max savings',
  },
};

export const MAX_JPEG_QUALITY = 0.85;

export async function getFileSize(uri: string): Promise<number> {
  const info = await FileSystem.getInfoAsync(uri);
  console.log('[imageCompression] getFileSize', { uri, size: info.exists ? info.size : 0 });
  return info.exists && typeof info.size === 'number' ? info.size : 0;
}

export function getTargetWidth(
  preset: ResizePreset,
  originalWidth: number,
): number | undefined {
  switch (preset) {
    case 'original':
      return undefined;
    case '75':
      return Math.round(originalWidth * 0.75);
    case '50':
      return Math.round(originalWidth * 0.5);
    case '25':
      return Math.round(originalWidth * 0.25);
  }
}

export function getResizeLabel(
  preset: ResizePreset,
  originalWidth: number,
): string {
  if (preset === 'original') return 'Full size';
  const targetWidth = getTargetWidth(preset, originalWidth);
  return targetWidth ? `${targetWidth}px wide` : preset;
}

export async function compressImage(
  options: CompressionOptions,
): Promise<CompressionResult> {
  const { uri, quality, resizePreset, originalWidth, originalHeight } = options;
  const targetWidth = getTargetWidth(resizePreset, originalWidth);

  const actions: ImageManipulator.Action[] = [];
  if (targetWidth && targetWidth < originalWidth) {
    actions.push({ resize: { width: targetWidth } });
  }

  const safeQuality = Math.min(quality, MAX_JPEG_QUALITY);

  console.log('[imageCompression] compressImage start', {
    resizePreset,
    targetWidth,
    quality: safeQuality,
    originalWidth,
    originalHeight,
  });

  const result = await ImageManipulator.manipulateAsync(uri, actions, {
    compress: safeQuality,
    format: ImageManipulator.SaveFormat.JPEG,
  });

  const sizeBytes = await getFileSize(result.uri);

  console.log('[imageCompression] compressImage done', {
    width: result.width,
    height: result.height,
    sizeBytes,
  });

  return {
    uri: result.uri,
    width: result.width,
    height: result.height,
    sizeBytes,
  };
}
