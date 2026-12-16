import jsQR from 'jsqr';

function loadImageFromFile(file: File): Promise<{ image: HTMLImageElement; cleanup: () => void }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      resolve({
        image,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Không thể đọc tệp ảnh này. Hãy thử ảnh JPG hoặc PNG khác.'));
    };
    image.src = objectUrl;
  });
}

function scanCanvasRegion(
  image: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  maxDim: number,
): string | null {
  const scale = Math.min(1, maxDim / Math.max(sw, sh));
  const width = Math.max(1, Math.round(sw * scale));
  const height = Math.max(1, Math.round(sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, width, height);

  const imgData = ctx.getImageData(0, 0, width, height);
  const decoded = jsQR(imgData.data, width, height, {
    inversionAttempts: 'attemptBoth',
  });
  return decoded?.data ?? null;
}

export async function decodeQrFromImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Vui lòng chọn tệp hình ảnh (PNG, JPG, WebP).');
  }

  const { image, cleanup } = await loadImageFromFile(file);
  try {
    const w = image.naturalWidth || image.width;
    const h = image.naturalHeight || image.height;
    if (!w || !h) {
      throw new Error('Ảnh không hợp lệ hoặc bị trống.');
    }

    // Pass 1: Full image capped at 1000px
    const pass1 = scanCanvasRegion(image, 0, 0, w, h, 1000);
    if (pass1) return pass1;

    // Pass 2: Full image at higher resolution (for tall phone screenshots)
    const pass2 = scanCanvasRegion(image, 0, 0, w, h, 2000);
    if (pass2) return pass2;

    // Pass 3: Center-cropped 70% region (for heavy banking-app framing)
    const cw = Math.round(w * 0.7);
    const ch = Math.round(h * 0.7);
    const cx = Math.round((w - cw) / 2);
    const cy = Math.round((h - ch) / 2);
    const pass3 = scanCanvasRegion(image, cx, cy, cw, ch, 1200);
    if (pass3) return pass3;

    throw new Error('Không tìm thấy mã QR trong ảnh. Hãy cắt sát khung QR hoặc thử ảnh rõ hơn.');
  } finally {
    cleanup();
  }
}
