import QRCode from 'qrcode';

export function stripVietnameseDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sanitizeMemo(input: string, maxLen = 50): string {
  const cleaned = stripVietnameseDiacritics(input).toUpperCase();
  if (cleaned.length <= maxLen) return cleaned;
  return cleaned.slice(0, maxLen).trim();
}

function formatTlv(tag: string, value: string): string {
  const len = value.length.toString().padStart(2, '0');
  return `${tag}${len}${value}`;
}

export function crc16CcittFalse(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export interface VietQrParams {
  bankBin: string;
  accountNumber: string;
  amount?: number;
  memo?: string;
}

export function buildVietQrPayload({
  bankBin,
  accountNumber,
  amount,
  memo,
}: VietQrParams): string {
  const cleanBin = bankBin.replace(/\D/g, '');
  const cleanAccount = accountNumber.replace(/\s+/g, '');

  if (!cleanBin || !cleanAccount) {
    throw new Error('Bank BIN and account number are required to build VietQR payload.');
  }

  const roundedAmount = amount && amount > 0 ? Math.round(amount) : 0;
  const isDynamic = roundedAmount > 0;

  const merchantAccountSub =
    formatTlv('00', cleanBin) + formatTlv('01', cleanAccount);
  const napasField =
    formatTlv('00', 'A000000727') +
    formatTlv('01', merchantAccountSub) +
    formatTlv('02', 'QRIBFTTA');

  const parts: string[] = [
    formatTlv('00', '01'),
    formatTlv('01', isDynamic ? '12' : '11'),
    formatTlv('38', napasField),
    formatTlv('53', '704'),
  ];

  if (isDynamic) {
    parts.push(formatTlv('54', String(roundedAmount)));
  }

  parts.push(formatTlv('58', 'VN'));

  const cleanMemo = memo ? sanitizeMemo(memo, 50) : '';
  if (cleanMemo) {
    parts.push(formatTlv('62', formatTlv('08', cleanMemo)));
  }

  const bodyWithoutCrc = `${parts.join('')}6304`;
  const crc = crc16CcittFalse(bodyWithoutCrc);
  return `${bodyWithoutCrc}${crc}`;
}

export function formatVnd(amount: number): string {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${rounded < 0 ? '-' : ''}${formatted}đ`;
}

export async function generateVietQrSvg(payload: string): Promise<string> {
  return QRCode.toString(payload, {
    type: 'svg',
    errorCorrectionLevel: 'M',
    margin: 1,
    color: {
      dark: '#0e0f0c',
      light: '#ffffff',
    },
  });
}

export async function generateVietQrDataUrl(
  payload: string,
  width = 240,
): Promise<string> {
  return QRCode.toDataURL(payload, {
    width,
    errorCorrectionLevel: 'M',
    margin: 2,
    color: {
      dark: '#0e0f0c',
      light: '#ffffff',
    },
  });
}

export interface ParsedVietQr {
  bankBin: string;
  accountNumber: string;
  accountName?: string;
  amount?: number;
  memo?: string;
  serviceCode?: string;
  rawPayload: string;
}

function parseTlvMap(input: string): Record<string, string> | null {
  const result: Record<string, string> = {};
  let index = 0;

  while (index < input.length) {
    if (index + 4 > input.length) return null;
    const tag = input.slice(index, index + 2);
    const lenStr = input.slice(index + 2, index + 4);
    if (!/^\d{2}$/.test(lenStr)) return null;
    const len = Number(lenStr);
    const start = index + 4;
    const end = start + len;
    if (end > input.length) return null;
    result[tag] = input.slice(start, end);
    index = end;
  }

  return result;
}

export function parseVietQrPayload(
  raw: string,
): { ok: true; data: ParsedVietQr } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Không tìm thấy nội dung mã QR.' };
  }

  const top = parseTlvMap(trimmed);
  if (!top || !top['38']) {
    return {
      ok: false,
      error: 'Ảnh này không phải mã VietQR ngân hàng chuẩn NAPAS 247.',
    };
  }

  const napas = parseTlvMap(top['38']);
  if (!napas || (napas['00'] ?? '').toUpperCase() !== 'A000000727' || !napas['01']) {
    return {
      ok: false,
      error: 'Mã QR không chứa thông tin định danh ngân hàng NAPAS.',
    };
  }

  const bankInfo = parseTlvMap(napas['01']);
  const bankBin = bankInfo?.['00']?.trim() ?? '';
  const accountNumber = bankInfo?.['01']?.trim() ?? '';

  if (!/^\d{6}$/.test(bankBin) || !accountNumber) {
    return {
      ok: false,
      error: 'Không đọc được mã ngân hàng (BIN) hoặc số tài khoản từ ảnh QR.',
    };
  }

  const rawName = top['59']?.trim();
  const accountName =
    rawName && !/^(NA|N\/A)$/i.test(rawName) ? rawName : undefined;

  const rawAmount = top['54']?.trim();
  const parsedAmount = rawAmount ? Number(rawAmount) : NaN;
  const amount = Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : undefined;

  const extra = top['62'] ? parseTlvMap(top['62']) : null;
  const memo = extra?.['08']?.trim() || undefined;
  const serviceCode = napas['02']?.trim() || undefined;

  return {
    ok: true,
    data: {
      bankBin,
      accountNumber,
      ...(accountName ? { accountName } : {}),
      ...(amount ? { amount } : {}),
      ...(memo ? { memo } : {}),
      ...(serviceCode ? { serviceCode } : {}),
      rawPayload: trimmed,
    },
  };
}
