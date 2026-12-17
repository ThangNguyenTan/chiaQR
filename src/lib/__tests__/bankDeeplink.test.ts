import { describe, expect, it } from 'vitest';
import {
  buildBankAppDeeplink,
  detectMobilePlatform,
  findBankPayApp,
  searchBankPayApps,
} from '../bankDeeplink';

describe('bankDeeplink', () => {
  it('builds VietQR deeplink with BIN-to-code mapping, rounded amount, sanitized memo, and optional bn', () => {
    const url = buildBankAppDeeplink({
      appId: 'mb',
      recipientBankBin: '970415',
      accountNumber: '1133 6666 8888',
      amount: 125400.4,
      memo: 'ChiaQR Đà Lạt Bình trả Thắng!',
      accountName: 'Nguyễn Văn Thắng',
    });

    const parsed = new URL(url);
    expect(parsed.origin).toBe('https://dl.vietqr.io');
    expect(parsed.pathname).toBe('/pay');
    expect(parsed.searchParams.get('app')).toBe('mb');
    expect(parsed.searchParams.get('ba')).toBe('113366668888@icb');
    expect(parsed.searchParams.get('am')).toBe('125400');
    expect(parsed.searchParams.get('tn')).toBe('CHIAQR DA LAT BINH TRA THANG');
    expect(parsed.searchParams.get('bn')).toBe('NGUYEN VAN THANG');
    expect(parsed.searchParams.get('url')).toBe('https://chia-qr.vercel.app');
  });

  it('falls back to numeric BIN for MoMo and ZaloPay recipients', () => {
    const momoUrl = new URL(
      buildBankAppDeeplink({
        appId: 'acb',
        recipientBankBin: '971025',
        accountNumber: '99MM2401234567',
        amount: 80000,
      }),
    );
    expect(momoUrl.searchParams.get('ba')).toBe('99MM2401234567@971025');

    const zaloUrl = new URL(
      buildBankAppDeeplink({
        appId: 'bidv',
        recipientBankBin: '971101',
        accountNumber: '0901234567',
        amount: 50000,
      }),
    );
    expect(zaloUrl.searchParams.get('ba')).toBe('0901234567@971101');
  });

  it('finds and searches banking apps cleanly', () => {
    expect(findBankPayApp('mb')?.shortName).toBe('MB Bank');
    expect(findBankPayApp('icb')?.autofill).toBe(true);
    expect(searchBankPayApps('vietin').some((a) => a.appId === 'icb')).toBe(true);
    expect(searchBankPayApps('techcom').some((a) => a.appId === 'tcb')).toBe(true);
  });

  it('supports MoMo and ZaloPay platform-aware deeplinks and search', () => {
    expect(findBankPayApp('momo')?.shortName).toBe('MoMo');
    expect(findBankPayApp('zalopay')?.shortName).toBe('ZaloPay');
    expect(searchBankPayApps('momo').some((a) => a.appId === 'momo')).toBe(true);
    expect(searchBankPayApps('zalo').some((a) => a.appId === 'zalopay')).toBe(true);

    expect(
      detectMobilePlatform(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15',
      ),
    ).toBe('ios');
    expect(
      detectMobilePlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36'),
    ).toBe('android');
    expect(detectMobilePlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('other');

    expect(
      buildBankAppDeeplink({
        appId: 'momo',
        recipientBankBin: '970416',
        accountNumber: '10456207',
        amount: 100000,
        platform: 'ios',
      }),
    ).toBe('momo://?refId=sacombank_cashout');

    expect(
      buildBankAppDeeplink({
        appId: 'momo',
        recipientBankBin: '971025',
        accountNumber: '0901234567',
        amount: 100000,
        platform: 'ios',
      }),
    ).toBe('momo://?refId=p2p');

    expect(
      buildBankAppDeeplink({
        appId: 'momo',
        recipientBankBin: '970416',
        accountNumber: '10456207',
        amount: 100000,
        platform: 'android',
      }),
    ).toMatch(
      /^intent:\/\/\?refId=sacombank_cashout#Intent;scheme=momo;package=com\.mservice\.momotransfer;/,
    );

    expect(
      buildBankAppDeeplink({
        appId: 'zalopay',
        recipientBankBin: '970416',
        accountNumber: '10456207',
        amount: 100000,
        platform: 'ios',
      }),
    ).toBe('https://zalopay.onelink.me/TZtu/chiaqr');

    expect(
      buildBankAppDeeplink({
        appId: 'zalopay',
        recipientBankBin: '970416',
        accountNumber: '10456207',
        amount: 100000,
        platform: 'android',
      }),
    ).toMatch(/^intent:\/\/launch#Intent;scheme=zalopay;package=vn\.com\.vng\.zalopay;/);
  });
});
