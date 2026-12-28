interface OtpCooldownState {
  phone: string;
  expiresAtMs: number;
}

let lastOtpCooldown: OtpCooldownState | null = null;

export function setOtpCooldown(phone: string, cooldownSeconds: number = 30): void {
  const cleaned = phone.replace(/\D/g, '');
  if (!cleaned || cooldownSeconds <= 0) return;
  lastOtpCooldown = {
    phone: cleaned,
    expiresAtMs: Date.now() + cooldownSeconds * 1000,
  };
}

export function getRemainingOtpCooldownSeconds(phone: string): number {
  if (!lastOtpCooldown) return 0;
  const cleaned = phone.replace(/\D/g, '');
  if (!cleaned || lastOtpCooldown.phone !== cleaned) return 0;
  const remainingMs = lastOtpCooldown.expiresAtMs - Date.now();
  if (remainingMs <= 0) {
    lastOtpCooldown = null;
    return 0;
  }
  return Math.ceil(remainingMs / 1000);
}
