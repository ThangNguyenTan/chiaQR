import { SELLER_CONFIG } from '../config/seller';

const BASE32_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const LICENSE_STORAGE_KEY = 'chiaqr_pro_license_v1';

function fnv1a32(input: string, seed = 0x811c9dc5): number {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  // Final avalanche mix
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b) >>> 0;
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35) >>> 0;
  hash ^= hash >>> 16;
  return hash >>> 0;
}

export function normalizeOrderTag(orderCode: string): string {
  const cleaned = orderCode
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1')
    .replace(/U/g, 'V');

  const valid = cleaned
    .split('')
    .filter((ch) => BASE32_ALPHABET.includes(ch))
    .join('');

  if (valid.length >= 4) {
    return valid.slice(-4);
  }
  return valid.padStart(4, '0');
}

export function generateLicenseKey(
  orderCode: string,
  salt = SELLER_CONFIG.licenseSalt,
): string {
  const tag = normalizeOrderTag(orderCode);
  const h1 = fnv1a32(`${salt}:${tag}:1`, 0x811c9dc5);
  const h2 = fnv1a32(`${salt}:${tag}:2`, 0x9e3779b9);

  // 8 Base32 chars = 40 bits from h1 (low 20 bits) + h2 (low 20 bits)
  let sig = '';
  for (let i = 0; i < 4; i += 1) {
    sig += BASE32_ALPHABET[(h1 >>> (i * 5)) & 31];
  }
  for (let i = 0; i < 4; i += 1) {
    sig += BASE32_ALPHABET[(h2 >>> (i * 5)) & 31];
  }

  return `CHIA-${tag}-${sig.slice(0, 4)}-${sig.slice(4, 8)}`;
}

export function verifyLicenseKey(
  rawKey: string,
  salt = SELLER_CONFIG.licenseSalt,
): boolean {
  const normalized = rawKey.trim().toUpperCase();
  const match = /^CHIA-([0-9A-HJKMNP-TV-Z]{4})-([0-9A-HJKMNP-TV-Z]{4})-([0-9A-HJKMNP-TV-Z]{4})$/.exec(
    normalized,
  );
  if (!match) return false;
  const orderTag = match[1];
  const expected = generateLicenseKey(orderTag, salt);
  return expected === normalized;
}

export function getStoredLicense(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.localStorage.getItem(LICENSE_STORAGE_KEY);
    if (saved && verifyLicenseKey(saved)) {
      return saved;
    }
    return null;
  } catch {
    return null;
  }
}

export function activateLicenseKey(rawKey: string): {
  ok: boolean;
  normalizedKey?: string;
  error?: string;
} {
  const normalized = rawKey.trim().toUpperCase();
  if (!verifyLicenseKey(normalized)) {
    return {
      ok: false,
      error: 'Mã kích hoạt không hợp lệ. Vui lòng kiểm tra định dạng CHIA-XXXX-YYYY-ZZZZ.',
    };
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LICENSE_STORAGE_KEY, normalized);
    } catch {
      return { ok: false, error: 'Không thể lưu mã vào trình duyệt.' };
    }
  }
  return { ok: true, normalizedKey: normalized };
}

export function clearLicense(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LICENSE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
