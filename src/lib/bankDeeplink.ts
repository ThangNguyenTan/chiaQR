import { sanitizeMemo, stripVietnameseDiacritics } from './vietqr';

export type MobilePlatform = 'ios' | 'android' | 'other';

export function detectMobilePlatform(userAgent?: string): MobilePlatform {
  const ua = userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
  return 'other';
}

export interface BankPayApp {
  appId: string;
  appName: string;
  shortName: string;
  code: string;
  logo: string;
  brandColor: string;
  autofill: boolean;
  kind?: 'bank' | 'ewallet';
  aliases?: string;
}

export const BANK_PAY_APPS: BankPayApp[] = [
  // Autofill-supported apps
  {
    appId: 'mb',
    appName: 'MB Bank',
    shortName: 'MB Bank',
    code: 'MB',
    logo: 'https://cdn.vietqr.io/bank-app-icon/mb-ios.webp',
    brandColor: '#141ed2',
    autofill: true,
    aliases: 'MBBank Quan doi',
  },
  {
    appId: 'icb',
    appName: 'VietinBank iPay',
    shortName: 'VietinBank',
    code: 'VTB',
    logo: 'https://cdn.vietqr.io/bank-app-icon/icb-ios.webp',
    brandColor: '#0056a6',
    autofill: true,
    aliases: 'VTB ICB Vietin iPay',
  },
  {
    appId: 'bidv',
    appName: 'BIDV SmartBanking',
    shortName: 'BIDV',
    code: 'BIDV',
    logo: 'https://cdn.vietqr.io/bank-app-icon/bidv-ios.webp',
    brandColor: '#00529c',
    autofill: true,
    aliases: 'SmartBanking',
  },
  {
    appId: 'acb',
    appName: 'ACB ONE',
    shortName: 'ACB',
    code: 'ACB',
    logo: 'https://cdn.vietqr.io/bank-app-icon/acb-ios.webp',
    brandColor: '#005baa',
    autofill: true,
    aliases: 'ACB ONE A Chau',
  },
  {
    appId: 'ocb',
    appName: 'OCB OMNI',
    shortName: 'OCB',
    code: 'OCB',
    logo: 'https://cdn.vietqr.io/bank-app-icon/ocb-ios.webp',
    brandColor: '#008c44',
    autofill: true,
    aliases: 'OMNI Phuong Dong',
  },
  // E-wallets (platform-aware native scheme / universal link + clipboard copy)
  {
    appId: 'momo',
    appName: 'Ví MoMo',
    shortName: 'MoMo',
    code: 'MOMO',
    logo: 'https://cdn.vietqr.io/img/momo.png',
    brandColor: '#a50064',
    autofill: false,
    kind: 'ewallet',
    aliases: 'Vi MoMo MService Vi dien tu',
  },
  {
    appId: 'zalopay',
    appName: 'ZaloPay',
    shortName: 'ZaloPay',
    code: 'ZALOPAY',
    logo: 'https://cdn.vietqr.io/img/ZALOPAY.png',
    brandColor: '#0068ff',
    autofill: false,
    kind: 'ewallet',
    aliases: 'Vi ZaloPay Zalo Pay Zion Vi dien tu',
  },
  // Quick-open banking apps
  {
    appId: 'vcb',
    appName: 'VCB Digibank',
    shortName: 'Vietcombank',
    code: 'VCB',
    logo: 'https://cdn.vietqr.io/bank-app-icon/vcb-ios.webp',
    brandColor: '#006838',
    autofill: false,
    aliases: 'Digibank Ngoai thuong',
  },
  {
    appId: 'tcb',
    appName: 'Techcombank Mobile',
    shortName: 'Techcombank',
    code: 'TCB',
    logo: 'https://cdn.vietqr.io/bank-app-icon/tcb-ios.webp',
    brandColor: '#ed1c24',
    autofill: false,
    aliases: 'Ky thuong',
  },
  {
    appId: 'vpb',
    appName: 'VPBank NEO',
    shortName: 'VPBank',
    code: 'VPB',
    logo: 'https://cdn.vietqr.io/bank-app-icon/vpb-ios.webp',
    brandColor: '#00a859',
    autofill: false,
    aliases: 'NEO Thinh Vuong',
  },
  {
    appId: 'tpb',
    appName: 'TPBank Mobile',
    shortName: 'TPBank',
    code: 'TPB',
    logo: 'https://cdn.vietqr.io/bank-app-icon/tpb-ios.webp',
    brandColor: '#5c2d91',
    autofill: false,
    aliases: 'Tien Phong',
  },
  {
    appId: 'vba',
    appName: 'Agribank Plus',
    shortName: 'Agribank',
    code: 'VBA',
    logo: 'https://cdn.vietqr.io/bank-app-icon/vba-ios.webp',
    brandColor: '#9e1b32',
    autofill: false,
    aliases: 'Nong nghiep',
  },
  {
    appId: 'vib-2',
    appName: 'MyVIB',
    shortName: 'VIB',
    code: 'VIB',
    logo: 'https://cdn.vietqr.io/bank-app-icon/vib-2-ios.webp',
    brandColor: '#0066b3',
    autofill: false,
    aliases: 'MyVIB Quoc te',
  },
  {
    appId: 'hdb',
    appName: 'HDBank',
    shortName: 'HDBank',
    code: 'HDB',
    logo: 'https://cdn.vietqr.io/bank-app-icon/hdb-ios.webp',
    brandColor: '#be1e2d',
    autofill: false,
  },
  {
    appId: 'shb',
    appName: 'SHB SAHA',
    shortName: 'SHB',
    code: 'SHB',
    logo: 'https://cdn.vietqr.io/bank-app-icon/shb-ios.webp',
    brandColor: '#f37021',
    autofill: false,
  },
  {
    appId: 'lpb',
    appName: 'LPBank',
    shortName: 'LPBank',
    code: 'LPB',
    logo: 'https://cdn.vietqr.io/bank-app-icon/lpb-ios.webp',
    brandColor: '#f7941d',
    autofill: false,
    aliases: 'LienViet Loc Phat',
  },
  {
    appId: 'seab',
    appName: 'SeAMobile',
    shortName: 'SeABank',
    code: 'SEAB',
    logo: 'https://cdn.vietqr.io/bank-app-icon/seab-ios.webp',
    brandColor: '#c8102e',
    autofill: false,
  },
  {
    appId: 'cake',
    appName: 'CAKE by VPBank',
    shortName: 'CAKE',
    code: 'CAKE',
    logo: 'https://cdn.vietqr.io/bank-app-icon/cake-ios.webp',
    brandColor: '#ff2f92',
    autofill: false,
  },
  {
    appId: 'timo',
    appName: 'Timo by BVBank',
    shortName: 'Timo',
    code: 'TIMO',
    logo: 'https://cdn.vietqr.io/bank-app-icon/timo-ios.webp',
    brandColor: '#6d2c91',
    autofill: false,
  },
  {
    appId: 'shbvn',
    appName: 'Shinhan SOL Vietnam',
    shortName: 'Shinhan Bank',
    code: 'SHBVN',
    logo: 'https://cdn.vietqr.io/bank-app-icon/shbvn-ios.webp',
    brandColor: '#0046ff',
    autofill: false,
  },
  {
    appId: 'eib',
    appName: 'Eximbank EDigi',
    shortName: 'Eximbank',
    code: 'EIB',
    logo: 'https://cdn.vietqr.io/bank-app-icon/eib-ios.webp',
    brandColor: '#0072bc',
    autofill: false,
  },
  {
    appId: 'nab',
    appName: 'Nam A Bank Open Banking',
    shortName: 'Nam A Bank',
    code: 'NAB',
    logo: 'https://cdn.vietqr.io/bank-app-icon/nab-ios.webp',
    brandColor: '#005596',
    autofill: false,
  },
  {
    appId: 'abb',
    appName: 'ABBank',
    shortName: 'ABBANK',
    code: 'ABB',
    logo: 'https://cdn.vietqr.io/bank-app-icon/abb-ios.webp',
    brandColor: '#008c99',
    autofill: false,
  },
  {
    appId: 'scb',
    appName: 'SCB Mobile Banking',
    shortName: 'SCB',
    code: 'SCB',
    logo: 'https://cdn.vietqr.io/bank-app-icon/scb-ios.webp',
    brandColor: '#005a9e',
    autofill: false,
  },
];

const BIN_TO_VIETQR_CODE: Record<string, string> = {
  '970436': 'vcb',
  '970407': 'tcb',
  '970422': 'mb',
  '970415': 'icb',
  '970418': 'bidv',
  '970416': 'acb',
  '970432': 'vpb',
  '970423': 'tpb',
  '970405': 'vba',
  '970403': 'stb',
  '970437': 'hdb',
  '970441': 'vib',
  '970443': 'shb',
  '970431': 'eib',
  '970426': 'msb',
  '970448': 'ocb',
  '970440': 'seab',
  '970449': 'lpb',
  '970428': 'nab',
  '970414': 'mbv',
  '970429': 'scb',
  '970425': 'abb',
  '970438': 'bvb',
  '970454': 'vccb',
  '970424': 'shbvn',
};

const PREFERRED_APP_KEY = 'chiaqr_preferred_pay_app_v1';

export interface BuildBankDeeplinkParams {
  appId: string;
  recipientBankBin: string;
  accountNumber: string;
  amount?: number;
  memo?: string;
  accountName?: string;
  returnUrl?: string;
  platform?: MobilePlatform;
}

export function buildBankAppDeeplink({
  appId,
  recipientBankBin,
  accountNumber,
  amount,
  memo,
  accountName,
  returnUrl,
  platform,
}: BuildBankDeeplinkParams): string {
  const cleanBin = recipientBankBin.replace(/\D/g, '');
  const resolvedPlatform = platform ?? detectMobilePlatform();

  if (appId === 'momo') {
    const refId = cleanBin === '971025' ? 'p2p' : 'sacombank_cashout';
    if (resolvedPlatform === 'android') {
      const fallback = encodeURIComponent(
        'https://play.google.com/store/apps/details?id=com.mservice.momotransfer',
      );
      return `intent://?refId=${refId}#Intent;scheme=momo;package=com.mservice.momotransfer;S.browser_fallback_url=${fallback};end`;
    }
    return `momo://?refId=${refId}`;
  }

  if (appId === 'zalopay') {
    if (resolvedPlatform === 'android') {
      const fallback = encodeURIComponent(
        'https://play.google.com/store/apps/details?id=vn.com.vng.zalopay',
      );
      return `intent://launch#Intent;scheme=zalopay;package=vn.com.vng.zalopay;S.browser_fallback_url=${fallback};end`;
    }
    return 'https://zalopay.onelink.me/TZtu/chiaqr';
  }

  const cleanAccount = accountNumber.replace(/\s+/g, '');
  const bankIdent = BIN_TO_VIETQR_CODE[cleanBin] ?? cleanBin;

  const params = new URLSearchParams();
  params.set('app', appId);
  params.set('ba', `${cleanAccount}@${bankIdent}`);

  const roundedAmount = amount && amount > 0 ? Math.round(amount) : 0;
  if (roundedAmount > 0) {
    params.set('am', String(roundedAmount));
  }

  const cleanMemo = memo ? sanitizeMemo(memo, 50) : '';
  if (cleanMemo) {
    params.set('tn', cleanMemo);
  }

  const cleanName = accountName ? sanitizeMemo(accountName, 50) : '';
  if (cleanName) {
    params.set('bn', cleanName);
  }

  const defaultReturnUrl =
    typeof window !== 'undefined' && window.location.protocol === 'https:'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://chia-qr.vercel.app';
  const safeReturnUrl =
    returnUrl && returnUrl.startsWith('https://') ? returnUrl : defaultReturnUrl;
  params.set('url', safeReturnUrl);

  return `https://dl.vietqr.io/pay?${params.toString()}`;
}

export function findBankPayApp(appId?: string | null): BankPayApp | undefined {
  if (!appId) return undefined;
  return BANK_PAY_APPS.find((a) => a.appId === appId);
}

export function searchBankPayApps(query: string): BankPayApp[] {
  const normalized = stripVietnameseDiacritics(query).toLowerCase().trim();
  if (!normalized) return BANK_PAY_APPS;
  return BANK_PAY_APPS.filter((app) => {
    const haystack = stripVietnameseDiacritics(
      `${app.appId} ${app.code} ${app.shortName} ${app.appName} ${app.aliases ?? ''}`,
    ).toLowerCase();
    return haystack.includes(normalized);
  });
}

export function getPreferredPayAppId(): string | null {
  try {
    const val = window.localStorage.getItem(PREFERRED_APP_KEY);
    return val && findBankPayApp(val) ? val : null;
  } catch {
    return null;
  }
}

export function setPreferredPayAppId(appId: string): void {
  try {
    window.localStorage.setItem(PREFERRED_APP_KEY, appId);
  } catch {
    // Ignore storage quota or private mode failures
  }
}
