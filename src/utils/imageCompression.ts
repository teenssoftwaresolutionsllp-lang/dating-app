import { SaveFormat, manipulateAsync } from 'expo-image-manipulator';

export interface CompressImageOptions {
  maxWidth?: number;
  compress?: number;
}

/**
 * Resizes and compresses a local image URI to JPEG before uploading so KYC
 * and profile photos stay sharp while keeping upload size around 150-300 KB.
 */
export async function compressImageForUpload(
  uri: string,
  options: CompressImageOptions = {},
): Promise<string> {
  if (!uri || uri.startsWith('http://') || uri.startsWith('https://')) {
    return uri;
  }

  const maxWidth = options.maxWidth ?? 1080;
  const compress = options.compress ?? 0.72;

  try {
    const result = await manipulateAsync(
      uri,
      [{ resize: { width: maxWidth } }],
      {
        compress,
        format: SaveFormat.JPEG,
      },
    );
    return result?.uri || uri;
  } catch {
    return uri;
  }
}
