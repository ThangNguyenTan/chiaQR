import { describe, expect, it } from 'vitest';
import { generateLicenseKey, verifyLicenseKey } from '../license';

describe('license', () => {
  it('generates and verifies deterministic Base32 Pro keys', () => {
    const key1 = generateLicenseKey('CQ8492');
    const key2 = generateLicenseKey('CQ8492');
    expect(key1).toBe(key2);
    expect(key1).toMatch(/^CHIA-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    expect(verifyLicenseKey(key1)).toBe(true);
    expect(verifyLicenseKey(`  ${key1.toLowerCase()}  `)).toBe(true);
  });

  it('rejects tampered or malformed keys', () => {
    const valid = generateLicenseKey('CQ8492');
    const tampered = `${valid.slice(0, -1)}${valid.endsWith('A') ? 'B' : 'A'}`;
    expect(verifyLicenseKey(tampered)).toBe(false);
    expect(verifyLicenseKey('CHIA-INVALID')).toBe(false);
    expect(verifyLicenseKey('')).toBe(false);
  });
});
