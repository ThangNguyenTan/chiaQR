import { toPng } from 'html-to-image';
import type { SettlementResult } from './settlement';
import { formatVnd, sanitizeMemo } from './vietqr';
import type { SplitSession } from '../types/split';

export function formatZaloSummaryText(
  session: SplitSession,
  settlement: SettlementResult,
  shareUrl: string,
  isPro: boolean,
): string {
  const memberMap = new Map(session.members.map((m) => [m.id, m]));
  const lines: string[] = [
    `${session.title.toUpperCase()} (${session.date || 'Hôm nay'})`,
    `Tổng chi: ${formatVnd(settlement.totalSpend)} | ${session.members.length} người`,
    '',
  ];

  if (settlement.transfers.length === 0) {
    lines.push('Nhóm đã cân bằng, không cần chuyển khoản thêm.');
  } else {
    const collect = settlement.transfers.filter((t) => t.kind !== 'reimburse');
    const reimburse = settlement.transfers.filter((t) => t.kind === 'reimburse');
    const hubName =
      (settlement.hubMemberId && memberMap.get(settlement.hubMemberId)?.name) || 'Đầu mối';

    lines.push(
      `Gom về 1 đầu mối (${hubName}) - ${settlement.transfers.length} lượt (tiết kiệm ${settlement.savedTransferCount} lượt):`,
    );
    for (const tr of collect) {
      const from = memberMap.get(tr.fromId)?.name ?? 'Bạn';
      const to = memberMap.get(tr.toId)?.name ?? 'Bạn';
      const status = tr.paid ? ' [Đã chuyển]' : '';
      lines.push(`- ${from} -> ${to}: ${formatVnd(tr.amount)}${status}`);
    }
    if (reimburse.length > 0) {
      lines.push('');
      lines.push(`${hubName} hoàn lại người ứng chung:`);
      for (const tr of reimburse) {
        const from = memberMap.get(tr.fromId)?.name ?? 'Bạn';
        const to = memberMap.get(tr.toId)?.name ?? 'Bạn';
        const status = tr.paid ? ' [Đã chuyển]' : '';
        lines.push(`- ${from} -> ${to}: ${formatVnd(tr.amount)}${status}`);
      }
    }
  }

  lines.push('');
  lines.push(`Mở link để quét VietQR phần của bạn: ${shareUrl}`);
  if (!isPro) {
    lines.push('Chia nhanh bằng ChiaQR.vn');
  }
  return lines.join('\n');
}

function triggerDownload(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function exportNodeToPng(
  element: HTMLElement,
  filename: string,
): Promise<void> {
  const rect = element.getBoundingClientRect();
  const width = Math.ceil(rect.width);
  const height = Math.ceil(rect.height);
  const options = {
    pixelRatio: 2,
    cacheBust: true,
    width,
    height,
    style: {
      margin: '0',
      transform: 'none',
    },
  };

  try {
    const dataUrl = await toPng(element, options);
    triggerDownload(dataUrl, filename);
  } catch {
    // Fallback skipping external font stylesheets if CORS blocks font embedding
    const dataUrl = await toPng(element, {
      ...options,
      skipFonts: true,
    });
    triggerDownload(dataUrl, filename);
  }
}

export interface TransferQrCardOptions {
  qrDataUrl: string;
  fromName: string;
  toName: string;
  bankCode: string;
  accountNumber: string;
  accountName?: string;
  amount?: number;
  memo?: string;
  filename: string;
}

async function renderTransferQrCardCanvas(
  opts: TransferQrCardOptions,
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 820;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  ctx.fillStyle = '#e8ebe6';
  ctx.fillRect(0, 0, 640, 820);

  // White rounded card
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(32, 32, 576, 756, 24);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#0e0f0c';
  ctx.stroke();

  // Header
  ctx.fillStyle = '#0e0f0c';
  ctx.font = '900 28px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ChiaQR VietQR', 320, 92);

  ctx.fillStyle = '#454745';
  ctx.font = '600 22px Inter, sans-serif';
  ctx.fillText(`${opts.fromName} -> ${opts.toName}`, 320, 134);

  // Amount or static subtitle
  ctx.fillStyle = '#0e0f0c';
  if (opts.amount && opts.amount > 0) {
    ctx.font = '900 44px Inter, sans-serif';
    ctx.fillText(formatVnd(opts.amount), 320, 196);
  } else {
    ctx.font = '800 28px Inter, sans-serif';
    ctx.fillText('Nhận chuyển khoản nhanh', 320, 192);
  }

  // QR Image
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Không thể tải ảnh QR.'));
    image.src = opts.qrDataUrl;
  });
  ctx.drawImage(img, 140, 224, 360, 360);

  // Bank details
  ctx.fillStyle = '#0e0f0c';
  ctx.font = '700 22px Inter, sans-serif';
  ctx.fillText(`${opts.bankCode}  |  ${opts.accountNumber}`, 320, 636);

  if (opts.accountName) {
    ctx.fillStyle = '#454745';
    ctx.font = '600 18px Inter, sans-serif';
    ctx.fillText(opts.accountName.toUpperCase(), 320, 668);
  }

  if (opts.memo) {
    ctx.fillStyle = '#5e605d';
    ctx.font = '500 17px Inter, sans-serif';
    ctx.fillText(`ND: ${sanitizeMemo(opts.memo, 42)}`, 320, 714);
  }

  return canvas;
}

export async function downloadTransferQrCardPng(
  opts: TransferQrCardOptions,
): Promise<void> {
  const canvas = await renderTransferQrCardCanvas(opts);
  triggerDownload(canvas.toDataURL('image/png'), opts.filename);
}

export async function saveTransferQrToPhotos(
  opts: TransferQrCardOptions,
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const canvas = await renderTransferQrCardCanvas(opts);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((result) => resolve(result), 'image/png'),
  );

  if (blob && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const file = new File([blob], opts.filename, { type: 'image/png' });
    const canShareFiles =
      typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
    if (canShareFiles) {
      try {
        await navigator.share({ files: [file], title: 'Mã VietQR ChiaQR' });
        return 'shared';
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return 'cancelled';
        }
      }
    }
  }

  triggerDownload(canvas.toDataURL('image/png'), opts.filename);
  return 'downloaded';
}
