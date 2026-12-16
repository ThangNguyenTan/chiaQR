import { describe, expect, it } from 'vitest';
import { findBankByBin, isEwalletBin, searchBanks } from '../../data/banks';
import {
  buildVietQrPayload,
  crc16CcittFalse,
  formatVnd,
  parseVietQrPayload,
  sanitizeMemo,
  stripVietnameseDiacritics,
} from '../vietqr';

describe('vietqr', () => {
  it('computes standard CRC-16/CCITT-FALSE vector', () => {
    expect(crc16CcittFalse('123456789')).toBe('29B1');
  });

  it('strips Vietnamese diacritics including đ and Đ', () => {
    expect(stripVietnameseDiacritics('Đà Lạt 3N2Đ - Minh trả Hùng!')).toBe(
      'Da Lat 3N2D Minh tra Hung',
    );
  });

  it('sanitizes memo to uppercase and max length', () => {
    const memo = sanitizeMemo('ChiaQR Đà Lạt Minh trả Hùng cuối tuần', 20);
    expect(memo).toBe('CHIAQR DA LAT MINH T');
    expect(memo.length).toBeLessThanOrEqual(20);
  });

  it('builds dynamic EMVCo NAPAS 247 VietQR with valid trailing CRC', () => {
    const payload = buildVietQrPayload({
      bankBin: '970422',
      accountNumber: '0901234567',
      amount: 245000,
      memo: 'CHIAQR DA LAT MINH TRA HUNG',
    });

    expect(payload.startsWith('000201010212')).toBe(true);
    expect(payload).toContain('A000000727');
    expect(payload).toContain('970422');
    expect(payload).toContain('0901234567');
    expect(payload).toContain('5303704');
    expect(payload).toContain('5406245000');
    expect(payload).toContain('5802VN');

    const body = payload.slice(0, -4);
    const crc = payload.slice(-4);
    expect(crc16CcittFalse(body)).toBe(crc);
  });

  it('builds static VietQR when amount is omitted or 0', () => {
    const payload = buildVietQrPayload({
      bankBin: '970436',
      accountNumber: '1012345678',
    });
    expect(payload.startsWith('000201010211')).toBe(true);
    expect(payload).toContain('53037045802VN');
  });

  it('formats VND amounts cleanly', () => {
    expect(formatVnd(245000)).toBe('245.000đ');
    expect(formatVnd(-50000)).toBe('-50.000đ');
    expect(formatVnd(0)).toBe('0đ');
  });

  it('parses static and dynamic VietQR payloads including Tag 59 account name', () => {
    const dynamicPayload = buildVietQrPayload({
      bankBin: '970422',
      accountNumber: '0901234567',
      amount: 150000,
      memo: 'CHIAQR TEST',
    });
    const parsedDyn = parseVietQrPayload(dynamicPayload);
    expect(parsedDyn.ok).toBe(true);
    if (parsedDyn.ok) {
      expect(parsedDyn.data.bankBin).toBe('970422');
      expect(parsedDyn.data.accountNumber).toBe('0901234567');
      expect(parsedDyn.data.amount).toBe(150000);
      expect(parsedDyn.data.memo).toBe('CHIAQR TEST');
    }

    // Payload with Tag 59 account holder name
    const baseWithoutCrc =
      '00020101021138550010A000000727012500069704070111190388899990208QRIBFTTA53037045802VN5913TRAN VAN TUAN6304';
    const withName = `${baseWithoutCrc}${crc16CcittFalse(baseWithoutCrc)}`;
    const parsedNamed = parseVietQrPayload(withName);
    expect(parsedNamed.ok).toBe(true);
    if (parsedNamed.ok) {
      expect(parsedNamed.data.bankBin).toBe('970407');
      expect(parsedNamed.data.accountNumber).toBe('19038889999');
      expect(parsedNamed.data.accountName).toBe('TRAN VAN TUAN');
    }
  });

  it('rejects non-VietQR payloads cleanly', () => {
    expect(parseVietQrPayload('https://example.com').ok).toBe(false);
    expect(parseVietQrPayload('').ok).toBe(false);
    expect(parseVietQrPayload('000201010211').ok).toBe(false);
  });

  it('supports MoMo and ZaloPay e-wallets in bank lookup, search, and VietQR round-trip', () => {
    const momo = findBankByBin('971025');
    const zalopay = findBankByBin('971101');

    expect(momo?.shortName).toBe('MoMo');
    expect(momo?.kind).toBe('ewallet');
    expect(momo?.logo.endsWith('/momo.png')).toBe(true);

    expect(zalopay?.shortName).toBe('ZaloPay');
    expect(zalopay?.kind).toBe('ewallet');
    expect(zalopay?.logo.endsWith('/ZALOPAY.png')).toBe(true);

    expect(isEwalletBin('971025')).toBe(true);
    expect(isEwalletBin('971101')).toBe(true);
    expect(isEwalletBin('970422')).toBe(false);

    expect(searchBanks('momo').some((b) => b.bin === '971025')).toBe(true);
    expect(searchBanks('zalopay').some((b) => b.bin === '971101')).toBe(true);

    const momoPayload = buildVietQrPayload({
      bankBin: '971025',
      accountNumber: '99MM2401234567',
      amount: 120000,
      memo: 'CHIAQR MOMO TEST',
    });
    const parsedMomo = parseVietQrPayload(momoPayload);
    expect(parsedMomo.ok).toBe(true);
    if (parsedMomo.ok) {
      expect(parsedMomo.data.bankBin).toBe('971025');
      expect(parsedMomo.data.accountNumber).toBe('99MM2401234567');
      expect(parsedMomo.data.amount).toBe(120000);
    }

    const zaloPayload = buildVietQrPayload({
      bankBin: '971101',
      accountNumber: '0901234567',
      amount: 85000,
    });
    const parsedZalo = parseVietQrPayload(zaloPayload);
    expect(parsedZalo.ok).toBe(true);
    if (parsedZalo.ok) {
      expect(parsedZalo.data.bankBin).toBe('971101');
      expect(parsedZalo.data.accountNumber).toBe('0901234567');
      expect(parsedZalo.data.amount).toBe(85000);
    }
  });
});
