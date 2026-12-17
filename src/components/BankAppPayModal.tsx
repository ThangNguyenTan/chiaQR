import { useEffect, useRef, useState } from 'react';
import { ImageDown, Search, X } from 'lucide-react';
import {
  BANK_PAY_APPS,
  buildBankAppDeeplink,
  searchBankPayApps,
  setPreferredPayAppId,
  type BankPayApp,
} from '../lib/bankDeeplink';
import { saveTransferQrToPhotos } from '../lib/export';
import { formatVnd, sanitizeMemo } from '../lib/vietqr';
import { AnimatedModal } from './AnimatedModal';

interface BankAppPayModalProps {
  open: boolean;
  onClose: () => void;
  toName: string;
  bankLabel: string;
  recipientBankBin: string;
  accountNumber: string;
  accountName?: string;
  amount: number;
  memo: string;
  qrDataUrl?: string;
  fromName?: string;
  bankCode?: string;
  preferredAppId?: string | null;
  onSelectApp: (app: BankPayApp) => void;
  onNotify: (msg: string) => void;
}

function BankAppIcon({ app }: { app: BankPayApp }) {
  const [failed, setFailed] = useState(false);
  const isEwallet = app.kind === 'ewallet';

  return (
    <span className="pay-app-icon" style={{ backgroundColor: failed ? app.brandColor : '#ffffff' }}>
      {!failed ? (
        <img
          src={app.logo}
          alt={app.appName}
          width={44}
          height={44}
          loading="lazy"
          style={{
            width: '100%',
            height: '100%',
            objectFit: isEwallet ? 'contain' : 'cover',
            padding: isEwallet ? '4px' : 0,
          }}
          onError={() => setFailed(true)}
        />
      ) : (
        <span
          style={{
            color: '#ffffff',
            fontSize: '12px',
            fontWeight: 800,
            letterSpacing: '0.02em',
          }}
        >
          {app.code}
        </span>
      )}
    </span>
  );
}

export function BankAppPayModal({
  open,
  onClose,
  toName,
  bankLabel,
  recipientBankBin,
  accountNumber,
  accountName,
  amount,
  memo,
  qrDataUrl,
  fromName,
  bankCode,
  preferredAppId,
  onSelectApp,
  onNotify,
}: BankAppPayModalProps) {
  const [query, setQuery] = useState('');
  const [savingQr, setSavingQr] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const isDesktop =
      typeof window !== 'undefined' &&
      window.innerWidth >= 768 &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!isDesktop) return;
    const timer = window.setTimeout(() => {
      searchRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [open]);

  const isSearching = query.trim().length > 0;
  const filteredApps = searchBankPayApps(query);
  const autofillApps = BANK_PAY_APPS.filter((a) => a.autofill);
  const ewalletApps = BANK_PAY_APPS.filter((a) => a.kind === 'ewallet');
  const quickOpenApps = BANK_PAY_APPS.filter((a) => !a.autofill && a.kind !== 'ewallet');

  const handleClose = () => {
    setQuery('');
    onClose();
  };

  const handleLaunchApp = (app: BankPayApp) => {
    setPreferredPayAppId(app.appId);
    onSelectApp(app);
    if (accountNumber) {
      navigator.clipboard?.writeText(accountNumber).catch(() => {});
    }
    const notifyMsg = app.autofill
      ? `Đang mở ${app.shortName} với thông tin đã điền sẵn.`
      : app.kind === 'ewallet'
        ? `Đang mở ${app.shortName} (đã chép STK ${accountNumber} — dán nhanh hoặc quét ảnh QR từ thư viện).`
        : `Đang mở ${app.shortName} (đã chép STK ${accountNumber} để bạn dán nhanh).`;
    onNotify(notifyMsg);
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      handleClose();
    }, 250);
  };

  const handleSaveQr = async () => {
    if (!qrDataUrl || savingQr) return;
    setSavingQr(true);
    try {
      const safeTo = sanitizeMemo(toName, 18).toLowerCase().replace(/\s+/g, '-') || 'ban';
      const result = await saveTransferQrToPhotos({
        qrDataUrl,
        fromName: fromName ?? 'ChiaQR',
        toName,
        bankCode: bankCode ?? bankLabel,
        accountNumber,
        accountName,
        amount,
        memo,
        filename: `chiaqr-${safeTo}-qr.png`,
      });
      if (result !== 'cancelled') {
        onNotify(
          'Đã lưu ảnh QR — mở ngân hàng/ví -> Quét QR -> Chọn ảnh từ thư viện để tự điền 100%.',
        );
      }
    } catch {
      onNotify('Không thể tạo ảnh QR, bạn hãy thử lại nhé.');
    } finally {
      setSavingQr(false);
    }
  };

  const renderAppTile = (app: BankPayApp) => {
    const href = buildBankAppDeeplink({
      appId: app.appId,
      recipientBankBin,
      accountNumber,
      amount,
      memo,
      accountName,
    });
    const isPreferred = preferredAppId === app.appId;

    return (
      <a
        key={app.appId}
        href={href}
        className={`pay-app-tile ${isPreferred ? 'is-selected' : ''}`}
        onClick={() => handleLaunchApp(app)}
      >
        <BankAppIcon app={app} />
        <span style={{ fontSize: '13px', fontWeight: 700, lineHeight: 1.25 }}>
          {app.shortName}
        </span>
        {app.autofill && <span className="pay-app-autofill-tag">Tự điền</span>}
      </a>
    );
  };

  return (
    <AnimatedModal
      open={open}
      onClose={handleClose}
      ariaLabel="Mở app ngân hàng thanh toán"
      className="modal-card bank-picker-modal"
    >
      <div className="modal-header" style={{ marginBottom: '12px' }}>
        <div>
          <h2 className="section-heading" style={{ fontSize: '20px' }}>
            Mở app ngân hàng / ví thanh toán
          </h2>
          <p className="section-subheading">
            Chọn ứng dụng ngân hàng hoặc ví điện tử bạn đang dùng để chuyển nhanh không cần quét QR.
          </p>
        </div>
        <button
          type="button"
          className="link-btn"
          aria-label="Đóng"
          onClick={handleClose}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="pay-app-summary">
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>
            Chuyển cho {toName}
          </div>
          <div style={{ fontSize: '13px', fontWeight: 700 }}>
            {bankLabel} · <span className="mono-code">{accountNumber}</span>
          </div>
        </div>
        <div className="amount-num" style={{ fontSize: '18px', fontWeight: 900 }}>
          {formatVnd(amount)}
        </div>
      </div>

      {qrDataUrl && (
        <div className="pay-app-qr-strip">
          <div className="pay-app-qr-strip-text">
            <div className="pay-app-qr-strip-title">Dùng VCB, Techcombank, MoMo, ZaloPay?</div>
            <div className="pay-app-qr-strip-sub">
              Lưu ảnh QR vào máy rồi chọn từ thư viện ảnh để tự điền 100%.
            </div>
          </div>
          <button
            type="button"
            className="pay-app-qr-save-btn"
            disabled={savingQr}
            onClick={handleSaveQr}
          >
            <ImageDown size={15} aria-hidden="true" />
            <span>{savingQr ? 'Đang lưu...' : 'Lưu ảnh QR'}</span>
          </button>
        </div>
      )}

      <div className="bank-search-wrap">
        <Search size={16} className="bank-search-icon" aria-hidden="true" />
        <input
          ref={searchRef}
          type="text"
          className="text-input bank-search-input"
          placeholder="Tìm app (MB, VCB, MoMo, ZaloPay...)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            type="button"
            className="bank-search-clear"
            aria-label="Xóa từ khóa tìm app"
            onClick={() => setQuery('')}
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="bank-picker-scroll">
        {isSearching ? (
          filteredApps.length === 0 ? (
            <div className="inset-drawer" style={{ marginTop: 0, textAlign: 'center' }}>
              <div style={{ fontWeight: 700 }}>Không tìm thấy app phù hợp</div>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                Thử tìm theo tên như MB, VCB, MoMo, ZaloPay hoặc ACB.
              </div>
            </div>
          ) : (
            <div className="pay-app-grid">{filteredApps.map(renderAppTile)}</div>
          )
        ) : (
          <>
            <div>
              <div className="field-label" style={{ marginBottom: '8px' }}>
                Tự động điền sẵn số tiền &amp; STK
              </div>
              <div className="pay-app-grid">{autofillApps.map(renderAppTile)}</div>
            </div>

            <div>
              <div className="field-label" style={{ marginBottom: '4px' }}>
                Ví điện tử phổ biến
              </div>
              <p
                style={{
                  margin: '0 0 10px',
                  fontSize: '12px',
                  color: 'var(--text-muted)',
                  lineHeight: 1.45,
                }}
              >
                MoMo &amp; ZaloPay không hỗ trợ tự điền từ web — ChiaQR tự chép STK để dán nhanh,
                hoặc tải ảnh QR rồi quét từ thư viện ảnh.
              </p>
              <div className="pay-app-grid">{ewalletApps.map(renderAppTile)}</div>
            </div>

            <div>
              <div className="field-label" style={{ marginBottom: '4px' }}>
                Mở nhanh app ngân hàng khác
              </div>
              <p
                style={{
                  margin: '0 0 10px',
                  fontSize: '12px',
                  color: 'var(--text-muted)',
                  lineHeight: 1.45,
                }}
              >
                Tự chép STK vào bộ nhớ tạm trước khi mở app để bạn dán ngay.
              </p>
              <div className="pay-app-grid">{quickOpenApps.map(renderAppTile)}</div>
            </div>
          </>
        )}
      </div>
    </AnimatedModal>
  );
}
