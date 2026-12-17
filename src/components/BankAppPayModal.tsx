import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, CheckCircle2, ImageDown, Search, X } from 'lucide-react';
import {
  BANK_PAY_APPS,
  buildBankAppDeeplink,
  searchBankPayApps,
  setPreferredPayAppId,
  type BankPayApp,
} from '../lib/bankDeeplink';
import {
  downloadTransferQrCardPng,
  saveTransferQrToPhotos,
  type TransferQrCardOptions,
} from '../lib/export';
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
  initialHandoffApp?: BankPayApp | null;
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
  initialHandoffApp,
  onSelectApp,
  onNotify,
}: BankAppPayModalProps) {
  const [query, setQuery] = useState('');
  const [savingQr, setSavingQr] = useState(false);
  const [handoffApp, setHandoffApp] = useState<BankPayApp | null>(null);
  const [qrDownloadState, setQrDownloadState] = useState<
    'idle' | 'downloading' | 'downloaded' | 'error'
  >('idle');
  const searchRef = useRef<HTMLInputElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const lastInitialHandoffRef = useRef<string | null>(null);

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

  const handleClose = useCallback(() => {
    setQuery('');
    setHandoffApp(null);
    setQrDownloadState('idle');
    lastInitialHandoffRef.current = null;
    onClose();
  }, [onClose]);

  const buildQrCardOptions = useCallback((): TransferQrCardOptions | null => {
    if (!qrDataUrl) return null;
    const safeTo = sanitizeMemo(toName, 18).toLowerCase().replace(/\s+/g, '-') || 'ban';
    return {
      qrDataUrl,
      fromName: fromName ?? 'ChiaQR',
      toName,
      bankCode: bankCode ?? bankLabel,
      accountNumber,
      accountName,
      amount,
      memo,
      filename: `chiaqr-${safeTo}-qr.png`,
    };
  }, [accountName, accountNumber, amount, bankCode, bankLabel, fromName, memo, qrDataUrl, toName]);

  const startNonAutofillHandoff = useCallback(
    async (app: BankPayApp) => {
      setPreferredPayAppId(app.appId);
      onSelectApp(app);
      if (accountNumber) {
        navigator.clipboard?.writeText(accountNumber).catch(() => {});
      }
      setHandoffApp(app);
      const opts = buildQrCardOptions();
      if (!opts) {
        setQrDownloadState('error');
        return;
      }
      setQrDownloadState('downloading');
      try {
        await downloadTransferQrCardPng(opts);
        setQrDownloadState('downloaded');
        onNotify(`Đã tải ảnh QR & chép STK — sẵn sàng mở ${app.shortName} để quét.`);
      } catch {
        setQrDownloadState('error');
        onNotify('Không thể tự tải ảnh QR, bạn có thể bấm lưu lại bên dưới.');
      }
    },
    [accountNumber, buildQrCardOptions, onNotify, onSelectApp],
  );

  useEffect(() => {
    if (!open) {
      setHandoffApp(null);
      setQrDownloadState('idle');
      setQuery('');
      lastInitialHandoffRef.current = null;
      return;
    }
    if (
      initialHandoffApp &&
      !initialHandoffApp.autofill &&
      qrDataUrl &&
      lastInitialHandoffRef.current !== initialHandoffApp.appId
    ) {
      lastInitialHandoffRef.current = initialHandoffApp.appId;
      void startNonAutofillHandoff(initialHandoffApp);
    }
  }, [initialHandoffApp, open, qrDataUrl, startNonAutofillHandoff]);

  const handleLaunchApp = (app: BankPayApp) => {
    setPreferredPayAppId(app.appId);
    onSelectApp(app);
    if (accountNumber) {
      navigator.clipboard?.writeText(accountNumber).catch(() => {});
    }
    onNotify(
      app.autofill
        ? `Đang mở ${app.shortName} với thông tin đã điền sẵn.`
        : `Đang mở ${app.shortName} (đã chép STK ${accountNumber} để bạn dán nhanh).`,
    );
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      handleClose();
    }, 250);
  };

  const handleConfirmOpenHandoff = (app: BankPayApp) => {
    if (accountNumber) {
      navigator.clipboard?.writeText(accountNumber).catch(() => {});
    }
    onNotify(`Đang mở ${app.shortName} — chọn Quét QR từ ảnh vừa tải nhé.`);
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      handleClose();
    }, 250);
  };

  const handleSaveToPhotos = async () => {
    const opts = buildQrCardOptions();
    if (!opts || savingQr) return;
    setSavingQr(true);
    try {
      const result = await saveTransferQrToPhotos(opts);
      if (result !== 'cancelled') {
        setQrDownloadState('downloaded');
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

    if (!app.autofill && qrDataUrl) {
      return (
        <button
          key={app.appId}
          type="button"
          className={`pay-app-tile ${isPreferred ? 'is-selected' : ''}`}
          onClick={() => void startNonAutofillHandoff(app)}
        >
          <BankAppIcon app={app} />
          <span style={{ fontSize: '13px', fontWeight: 700, lineHeight: 1.25 }}>
            {app.shortName}
          </span>
        </button>
      );
    }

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

  const handoffHref = handoffApp
    ? buildBankAppDeeplink({
        appId: handoffApp.appId,
        recipientBankBin,
        accountNumber,
        amount,
        memo,
        accountName,
      })
    : '';

  return (
    <AnimatedModal
      open={open}
      onClose={handleClose}
      ariaLabel="Mở app ngân hàng thanh toán"
      className="modal-card bank-picker-modal"
    >
      {handoffApp ? (
        <>
          <div className="modal-header" style={{ marginBottom: '12px' }}>
            <button
              type="button"
              className="link-btn"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}
              onClick={() => {
                setHandoffApp(null);
                setQrDownloadState('idle');
                lastInitialHandoffRef.current = null;
              }}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Chọn app khác</span>
            </button>
            <button
              type="button"
              className="link-btn"
              aria-label="Đóng"
              onClick={handleClose}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="pay-handoff-card">
            <div className="pay-handoff-header">
              <BankAppIcon app={handoffApp} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: '17px', fontWeight: 800, lineHeight: 1.25 }}>
                  Sẵn sàng mở {handoffApp.shortName}
                </div>
                <span className="pay-handoff-status">
                  {qrDownloadState === 'downloading' && 'Đang tải ảnh VietQR...'}
                  {qrDownloadState === 'downloaded' && (
                    <>
                      <CheckCircle2 size={13} aria-hidden="true" />
                      <span>Đã tải ảnh VietQR &amp; chép STK</span>
                    </>
                  )}
                  {qrDownloadState === 'error' && 'Chưa tự tải được — bấm lưu bên dưới'}
                </span>
              </div>
            </div>

            <p className="pay-handoff-desc">
              <strong>{handoffApp.shortName}</strong> chưa hỗ trợ tự điền thông tin từ web. ChiaQR
              đã tự tải sẵn ảnh mã VietQR (kèm đúng số tiền &amp; nội dung) và chép STK{' '}
              <span className="mono-code">{accountNumber}</span>. Hãy mở{' '}
              <strong>{handoffApp.shortName}</strong> → <strong>Quét mã QR</strong> →{' '}
              <strong>Chọn ảnh vừa tải</strong> để tự điền 100%.
            </p>

            {qrDataUrl && (
              <div className="pay-handoff-preview">
                <img
                  src={qrDataUrl}
                  alt={`Mã VietQR chuyển ${toName}`}
                  className="pay-handoff-thumb"
                />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="amount-num" style={{ fontSize: '19px', fontWeight: 900 }}>
                    {formatVnd(amount)}
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 700, marginTop: '2px' }}>
                    {toName} · {bankLabel}
                  </div>
                  <div
                    className="mono-code"
                    style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}
                  >
                    {accountNumber}
                  </div>
                </div>
              </div>
            )}

            <div className="pay-handoff-actions">
              <a
                href={handoffHref}
                className="btn btn-primary pay-handoff-open-btn"
                onClick={() => handleConfirmOpenHandoff(handoffApp)}
              >
                <span>Mở {handoffApp.shortName} ngay</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>

              <button
                type="button"
                className="btn btn-secondary pay-handoff-save-btn"
                disabled={savingQr}
                onClick={handleSaveToPhotos}
              >
                <ImageDown size={15} aria-hidden="true" />
                <span>{savingQr ? 'Đang lưu...' : 'Lưu vào Ảnh / Tải lại QR'}</span>
              </button>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="modal-header" style={{ marginBottom: '12px' }}>
            <div>
              <h2 className="section-heading" style={{ fontSize: '20px' }}>
                Mở app ngân hàng / ví thanh toán
              </h2>
              <p className="section-subheading">
                Chọn ứng dụng bạn đang dùng. App chưa hỗ trợ tự điền sẽ tự tải ảnh QR để bạn quét
                ngay.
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
                    Chạm để tự tải ảnh QR &amp; chép STK trước khi mở ví quét từ thư viện ảnh.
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
                    Tự tải ảnh QR &amp; chép STK trước khi mở app để bạn quét từ thư viện ảnh.
                  </p>
                  <div className="pay-app-grid">{quickOpenApps.map(renderAppTile)}</div>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </AnimatedModal>
  );
}
