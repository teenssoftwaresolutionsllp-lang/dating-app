/**
 * Screen capture protection is ALWAYS enabled in production and preview builds.
 * Only dedicated internal screenshot builds (`store-screenshots` profile in eas.json)
 * set EXPO_PUBLIC_ALLOW_SCREENSHOTS=true at build time to capture Play Store assets.
 */
export function isScreenProtectionEnabled(): boolean {
  return process.env.EXPO_PUBLIC_ALLOW_SCREENSHOTS !== 'true';
}
