import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { apiRequest } from '@/services/api';
import { authStorage } from '@/services/authStorage';

const NOTIFICATION_SETTINGS_FILE = 'user_notification_settings.json';

export interface NotificationSettingsMap {
  push: boolean;
  matches: boolean;
  messages: boolean;
  likes: boolean;
  profileViews: boolean;
  reminders: boolean;
  promotions: boolean;
  [key: string]: boolean;
}

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettingsMap = {
  push: true,
  matches: true,
  messages: true,
  likes: true,
  profileViews: true,
  reminders: true,
  promotions: true,
};

interface RemoteNotificationSettingsPayload {
  pushEnabled?: boolean;
  newMatches?: boolean;
  newMessages?: boolean;
  newLikes?: boolean;
  profileViews?: boolean;
  reminders?: boolean;
  marketing?: boolean;
  hasSavedSettings?: boolean;
}

interface StoredNotificationSettingsState {
  settings: NotificationSettingsMap;
  pendingSync: boolean;
}

let cachedNotificationSettings: NotificationSettingsMap | null = null;
let pendingSyncSettings: NotificationSettingsMap | null = null;
let activeSyncPromise: Promise<void> | null = null;
let saveRevision = 0;

function normalizeSettings(raw: unknown): NotificationSettingsMap {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_NOTIFICATION_SETTINGS };
  }
  const source = raw as Record<string, unknown>;
  return {
    push: typeof source.push === 'boolean' ? source.push : DEFAULT_NOTIFICATION_SETTINGS.push,
    matches:
      typeof source.matches === 'boolean' ? source.matches : DEFAULT_NOTIFICATION_SETTINGS.matches,
    messages:
      typeof source.messages === 'boolean' ? source.messages : DEFAULT_NOTIFICATION_SETTINGS.messages,
    likes: typeof source.likes === 'boolean' ? source.likes : DEFAULT_NOTIFICATION_SETTINGS.likes,
    profileViews:
      typeof source.profileViews === 'boolean'
        ? source.profileViews
        : DEFAULT_NOTIFICATION_SETTINGS.profileViews,
    reminders:
      typeof source.reminders === 'boolean'
        ? source.reminders
        : DEFAULT_NOTIFICATION_SETTINGS.reminders,
    promotions:
      typeof source.promotions === 'boolean'
        ? source.promotions
        : DEFAULT_NOTIFICATION_SETTINGS.promotions,
  };
}

function mapRemoteToLocal(
  remote: RemoteNotificationSettingsPayload,
  fallback: NotificationSettingsMap,
): NotificationSettingsMap {
  return {
    push: typeof remote.pushEnabled === 'boolean' ? remote.pushEnabled : fallback.push,
    matches: typeof remote.newMatches === 'boolean' ? remote.newMatches : fallback.matches,
    messages: typeof remote.newMessages === 'boolean' ? remote.newMessages : fallback.messages,
    likes: typeof remote.newLikes === 'boolean' ? remote.newLikes : fallback.likes,
    profileViews:
      typeof remote.profileViews === 'boolean' ? remote.profileViews : fallback.profileViews,
    reminders: typeof remote.reminders === 'boolean' ? remote.reminders : fallback.reminders,
    promotions: typeof remote.marketing === 'boolean' ? remote.marketing : fallback.promotions,
  };
}

async function readLocalRecord(): Promise<StoredNotificationSettingsState | null> {
  try {
    let raw: string | null = null;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        raw = window.localStorage.getItem(NOTIFICATION_SETTINGS_FILE);
      }
    } else if (FileSystem.documentDirectory) {
      const filePath = `${FileSystem.documentDirectory}${NOTIFICATION_SETTINGS_FILE}`;
      const info = await FileSystem.getInfoAsync(filePath);
      if (info.exists) {
        raw = await FileSystem.readAsStringAsync(filePath);
      }
    }

    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return null;

    const record = parsed as Record<string, unknown>;
    if ('settings' in record && record.settings && typeof record.settings === 'object') {
      return {
        settings: normalizeSettings(record.settings),
        pendingSync: Boolean(record.pendingSync),
      };
    }

    // Backwards compatibility with previously saved flat settings JSON
    return {
      settings: normalizeSettings(parsed),
      pendingSync: false,
    };
  } catch {
    return null;
  }
}

async function writeLocalRecord(
  settings: NotificationSettingsMap,
  pendingSync: boolean,
): Promise<void> {
  try {
    const payload: StoredNotificationSettingsState = {
      settings: normalizeSettings(settings),
      pendingSync,
    };
    const serialized = JSON.stringify(payload);
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(NOTIFICATION_SETTINGS_FILE, serialized);
      }
    } else if (FileSystem.documentDirectory) {
      const filePath = `${FileSystem.documentDirectory}${NOTIFICATION_SETTINGS_FILE}`;
      await FileSystem.writeAsStringAsync(filePath, serialized);
    }
  } catch {
    // Ignore storage write errors silently
  }
}

async function patchRemoteNotificationSettings(
  settings: NotificationSettingsMap,
): Promise<NotificationSettingsMap | null> {
  const token = await authStorage.getToken();
  if (!token) return null;

  const updated = await apiRequest<RemoteNotificationSettingsPayload>(
    '/api/v1/users/notification-settings',
    {
      method: 'PATCH',
      body: JSON.stringify({
        pushEnabled: Boolean(settings.push),
        newMatches: Boolean(settings.matches),
        newMessages: Boolean(settings.messages),
        newLikes: Boolean(settings.likes),
        profileViews: Boolean(settings.profileViews),
        reminders: Boolean(settings.reminders),
        marketing: Boolean(settings.promotions),
      }),
    },
  );

  if (updated && typeof updated === 'object') {
    return mapRemoteToLocal(updated, settings);
  }
  return settings;
}

function enqueueRemoteSync(settings: NotificationSettingsMap): Promise<void> {
  pendingSyncSettings = normalizeSettings(settings);

  if (!activeSyncPromise) {
    activeSyncPromise = (async () => {
      while (pendingSyncSettings) {
        const revisionAtStart = saveRevision;
        const payload = pendingSyncSettings;
        pendingSyncSettings = null;

        try {
          const confirmed = await patchRemoteNotificationSettings(payload);
          if (confirmed && saveRevision === revisionAtStart && !pendingSyncSettings) {
            cachedNotificationSettings = confirmed;
            await writeLocalRecord(confirmed, false);
          }
        } catch {
          // Keep pendingSync=true on local disk so next load retries pushing instead of overwriting
        }
      }
    })().finally(() => {
      activeSyncPromise = null;
    });
  }

  return activeSyncPromise;
}

export function getCachedNotificationSettings(): NotificationSettingsMap | null {
  return cachedNotificationSettings ? { ...cachedNotificationSettings } : null;
}

export async function readLocalNotificationSettings(): Promise<NotificationSettingsMap | null> {
  const record = await readLocalRecord();
  if (!record) return null;
  cachedNotificationSettings = record.settings;
  return { ...record.settings };
}

export async function clearNotificationSettingsCache(): Promise<void> {
  cachedNotificationSettings = null;
  pendingSyncSettings = null;
  saveRevision += 1;

  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(NOTIFICATION_SETTINGS_FILE);
      }
    } else if (FileSystem.documentDirectory) {
      const filePath = `${FileSystem.documentDirectory}${NOTIFICATION_SETTINGS_FILE}`;
      const info = await FileSystem.getInfoAsync(filePath);
      if (info.exists) {
        await FileSystem.deleteAsync(filePath, { idempotent: true });
      }
    }
  } catch {
    // Ignore storage clear errors silently
  }
}

export async function getNotificationSettings(): Promise<NotificationSettingsMap> {
  // Always let any in-flight toggle PATCH finish before reading from the backend
  if (activeSyncPromise) {
    await activeSyncPromise;
  }

  const revisionBeforeFetch = saveRevision;
  const localRecord = await readLocalRecord();
  const localSettings = localRecord?.settings ?? { ...DEFAULT_NOTIFICATION_SETTINGS };
  let pendingSync = localRecord?.pendingSync ?? false;

  if (localRecord) {
    cachedNotificationSettings = localSettings;
  }

  try {
    const token = await authStorage.getToken();
    if (token) {
      // If a previous offline/failed save is still pending, push it to the database first
      if (pendingSync) {
        const synced = await patchRemoteNotificationSettings(localSettings);
        if (synced) {
          pendingSync = false;
          cachedNotificationSettings = synced;
          await writeLocalRecord(synced, false);
          return { ...synced };
        }
      }

      const remote = await apiRequest<RemoteNotificationSettingsPayload>(
        '/api/v1/users/notification-settings',
        { method: 'GET' },
      );

      // Ignore stale GET result if user toggled while GET was in-flight
      if (saveRevision !== revisionBeforeFetch) {
        return getCachedNotificationSettings() ?? localSettings;
      }

      if (remote && typeof remote === 'object') {
        if (remote.hasSavedSettings === false && localRecord) {
          // User has no saved DB row yet, but has local preferences: sync local -> DB instead of resetting
          void enqueueRemoteSync(localSettings);
          cachedNotificationSettings = localSettings;
          return { ...localSettings };
        }

        const merged = mapRemoteToLocal(remote, localSettings);
        cachedNotificationSettings = merged;
        await writeLocalRecord(merged, false);
        return { ...merged };
      }
    }
  } catch {
    // Keep local settings if offline or request fails
  }

  return { ...localSettings };
}

export async function saveNotificationSettings(
  settings: NotificationSettingsMap,
): Promise<void> {
  const normalized = normalizeSettings(settings);
  saveRevision += 1;
  cachedNotificationSettings = normalized;

  await writeLocalRecord(normalized, true);
  await enqueueRemoteSync(normalized);
}
