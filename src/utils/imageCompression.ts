import { SaveFormat, manipulateAsync } from 'expo-image-manipulator';

export interface CompressImageOptions {
  maxWidth?: number;
  compress?: number;
}

export interface PreparePhotoUploadOptions extends CompressImageOptions {
  fileSize?: number | null;
  mimeType?: string | null;
  fileName?: string | null;
  maxDirectBytes?: number;
}

const DEFAULT_MAX_DIRECT_BYTES = 4.5 * 1024 * 1024;
const DIRECT_COMPATIBLE_MIMES = new Set(["image/jpeg", "image/jpg", "image/png"]);
const DIRECT_COMPATIBLE_EXTS = new Set(["jpg", "jpeg", "png"]);

/**
 * Prepares a picked photo for upload while preserving original JPEG/PNG metadata (EXIF/XMP/C2PA)
 * whenever possible, only re-encoding non-JPEG/PNG formats (e.g. HEIC/WebP) or oversized files.
 */
export async function preparePhotoForUpload(
  uri: string,
  options: PreparePhotoUploadOptions = {},
): Promise<{ uri: string; mimeType: string; didCompress: boolean }> {
  if (!uri || uri.startsWith("http://") || uri.startsWith("https://")) {
    return { uri, mimeType: "image/jpeg", didCompress: false };
  }

  const maxDirectBytes = options.maxDirectBytes ?? DEFAULT_MAX_DIRECT_BYTES;
  const normMime = (options.mimeType || "").toLowerCase().trim();
  const sourceName = (options.fileName || uri.split("?")[0] || "").toLowerCase();
  const ext = sourceName.includes(".") ? sourceName.split(".").pop() || "" : "";

  const isCompatibleFormat =
    DIRECT_COMPATIBLE_MIMES.has(normMime) || DIRECT_COMPATIBLE_EXTS.has(ext);
  const isWithinDirectSize =
    typeof options.fileSize === "number" &&
    options.fileSize > 0 &&
    options.fileSize <= maxDirectBytes;

  if (isCompatibleFormat && (isWithinDirectSize || options.fileSize === undefined)) {
    const resolvedMime =
      normMime === "image/png" || ext === "png" ? "image/png" : "image/jpeg";
    return { uri, mimeType: resolvedMime, didCompress: false };
  }

  const compressedUri = await compressImageForUpload(uri, {
    maxWidth: options.maxWidth ?? 1080,
    compress: options.compress ?? 0.78,
  });
  return { uri: compressedUri, mimeType: "image/jpeg", didCompress: true };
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
