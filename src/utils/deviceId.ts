import AsyncStorage from '@react-native-async-storage/async-storage';

const DEVICE_ID_STORAGE_KEY = '@crushzo_device_id';

let cachedDeviceId: string | null = null;
let pendingLoad: Promise<string> | null = null;

function generateDeviceId(): string {
  try {
    const maybeCrypto = (globalThis as any)?.crypto;
    if (maybeCrypto && typeof maybeCrypto.randomUUID === 'function') {
      return `dev_${maybeCrypto.randomUUID().replace(/-/g, '')}`;
    }
  } catch {
    // Fallback below
  }

  const timePart = Date.now().toString(36);
  const randA = Math.random().toString(36).slice(2, 10);
  const randB = Math.random().toString(36).slice(2, 10);
  return `dev_${timePart}_${randA}${randB}`;
}

/**
 * Returns a persistent per-app-install Device ID sent via `x-device-id`
 * so shared college/office Wi-Fi users are rate-limited individually.
 */
export async function getOrCreateDeviceId(): Promise<string> {
  if (cachedDeviceId) {
    return cachedDeviceId;
  }
  if (pendingLoad) {
    return pendingLoad;
  }

  pendingLoad = (async () => {
    try {
      const stored = await AsyncStorage.getItem(DEVICE_ID_STORAGE_KEY);
      if (stored && stored.trim().length >= 8) {
        cachedDeviceId = stored.trim();
        return cachedDeviceId;
      }

      const freshId = generateDeviceId();
      cachedDeviceId = freshId;
      await AsyncStorage.setItem(DEVICE_ID_STORAGE_KEY, freshId);
      return freshId;
    } catch {
      const fallbackId = generateDeviceId();
      cachedDeviceId = fallbackId;
      return fallbackId;
    } finally {
      pendingLoad = null;
    }
  })();

  return pendingLoad;
}
