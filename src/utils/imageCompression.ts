import * as FileSystem from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';

export type ResizePreset = 'original' | '75' | '50' | '25';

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

export async function getFileSize(uri: string): Promise<number> {
  const info = await FileSystem.getInfoAsync(uri);
  console.log('[imageCompression] getFileSize', { uri, size: info.exists ? info.size : 0 });
  return info.exists && typeof info.size === 'number' ? info.size : 0;
}

function getTargetWidth(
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

export async function compressImage(
  options: CompressionOptions,
): Promise<CompressionResult> {
  const { uri, quality, resizePreset, originalWidth, originalHeight } = options;
  const targetWidth = getTargetWidth(resizePreset, originalWidth);

  const actions: ImageManipulator.Action[] = [];
  if (targetWidth && targetWidth < originalWidth) {
    actions.push({ resize: { width: targetWidth } });
  }

  console.log('[imageCompression] compressImage start', {
    resizePreset,
    targetWidth,
    quality,
    originalWidth,
    originalHeight,
  });

  const result = await ImageManipulator.manipulateAsync(uri, actions, {
    compress: quality,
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
