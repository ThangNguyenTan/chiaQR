import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle, LockKey } from '@phosphor-icons/react';
import { X } from 'lucide-react';
import { SELLER_CONFIG } from '../config/seller';
import { findBankByBin } from '../data/banks';
import { activateLicenseKey } from '../lib/license';
import {
  buildVietQrPayload,
  formatVnd,
  generateVietQrDataUrl,
} from '../lib/vietqr';
import { AnimatedModal } from './AnimatedModal';

interface ProModalProps {
  open: boolean;
  isPro: boolean;
  licenseKey: string | null;
  userEmail: string | null;
  onClose: () => void;
  onRequireLogin: () => void;
  onActivated: (key: string) => void;
  onDeactivate: () => void;
  onNotify: (msg: string) => void;
}

function makeOrderCode(): string {
  const chars = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
  let code = 'CQ';
  for (let i = 0; i < 4; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function ProModal({
  open,
  isPro,
  licenseKey,
  userEmail,
  onClose,
  onRequireLogin,
  onActivated,
  onDeactivate,
  onNotify,
}: ProModalProps) {
  const [orderCode] = useState<string>(() => makeOrderCode());
  const [qrUrl, setQrUrl] = useState<string>('');
  const [keyInput, setKeyInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const memo = useMemo(() => `CHIAQR PRO ${orderCode}`, [orderCode]);
  const sellerBank = findBankByBin(SELLER_CONFIG.bankBin);

  useEffect(() => {
    if (!open || isPro || !userEmail) return;
    let active = true;
    const payload = buildVietQrPayload({
      bankBin: SELLER_CONFIG.bankBin,
      accountNumber: SELLER_CONFIG.accountNumber,
      amount: SELLER_CONFIG.proPriceVnd,
      memo,
    });
    generateVietQrDataUrl(payload, 220).then((url) => {
      if (active) setQrUrl(url);
    });
    return () => {
      active = false;
    };
  }, [open, isPro, memo]);

  const handleActivate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userEmail) {
      onRequireLogin();
      return;
    }
    const res = activateLicenseKey(keyInput);
    if (!res.ok || !res.normalizedKey) {
      setError(res.error ?? 'Mã kích hoạt không hợp lệ.');
      return;
    }
    setError(null);
    setKeyInput('');
    onActivated(res.normalizedKey);
    onNotify('Đã kích hoạt ChiaQR Pro trọn đời!');
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`Đã sao chép ${label}.`);
    } catch {
      onNotify('Trình duyệt không cho phép sao chép tự động.');
    }
  };

  return (
    <AnimatedModal
      open={open}
      onClose={onClose}
      ariaLabelledBy="pro-modal-title"
    >
      <div className="modal-header">
          <div>
            <h2 id="pro-modal-title" className="section-heading">
              ChiaQR Pro: Mở khóa trọn đời
            </h2>
            <p className="section-subheading">
              Thanh toán 1 lần {formatVnd(SELLER_CONFIG.proPriceVnd)}, dùng mãi mãi không thu phí
              tháng.
            </p>
          </div>
          <button
            type="button"
            className="link-btn"
            aria-label="Đóng cửa sổ"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {isPro ? (
          <div className="inset-drawer" style={{ marginBottom: '16px' }}>
            <span className="status-pill status-positive">Đã kích hoạt ChiaQR Pro</span>
            <div
              className="mono-code"
              style={{ marginTop: '10px', fontSize: '18px', fontWeight: 700 }}
            >
              {licenseKey}
            </div>
            <p
              style={{
                margin: '8px 0 14px',
                fontSize: '14px',
                color: 'var(--text-secondary)',
              }}
            >
              Đã mở khóa toàn bộ tính năng: không giới hạn đội, lịch sử sự kiện, 4 giao diện ảnh
              PNG không watermark, và tách VAT / Phí phục vụ / Tip.
            </p>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onDeactivate}
            >
              Gỡ mã kích hoạt trên máy này
            </button>
          </div>
        ) : (
          <>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '12px',
                marginBottom: '18px',
              }}
            >
              <div className="inset-drawer">
                <div style={{ fontWeight: 800, marginBottom: '8px' }}>Bản Miễn Phí (0đ)</div>
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: '18px',
                    fontSize: '14px',
                    color: 'var(--text-secondary)',
                    display: 'grid',
                    gap: '6px',
                  }}
                >
                  <li>Chia bill &amp; tối ưu lượt chuyển khoản</li>
                  <li>VietQR chuẩn cho 27 ngân hàng &amp; ví MoMo, ZaloPay</li>
                  <li>Link Zalo &amp; Trang quét QR đóng tiền</li>
                  <li>Lưu tối đa 1 đội (6 người), 2 sự kiện</li>
                </ul>
              </div>

              <div className="inset-drawer" style={{ boxShadow: '0 0 0 1.5px var(--accent-primary)' }}>
                <div style={{ fontWeight: 800, marginBottom: '8px' }}>
                  ChiaQR Pro ({formatVnd(SELLER_CONFIG.proPriceVnd)} trọn đời)
                </div>
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: '18px',
                    fontSize: '14px',
                    color: 'var(--text-secondary)',
                    display: 'grid',
                    gap: '6px',
                  }}
                >
                  <li>Lưu đội &amp; thành viên không giới hạn</li>
                  <li>Lưu lịch sử sự kiện + Sao lưu JSON</li>
                  <li>Ảnh PNG bỏ chữ ChiaQR.vn + 4 chủ đề</li>
                  <li>Tách VAT, Phí phục vụ &amp; Tiền Tip</li>
                </ul>
              </div>
            </div>

            {!userEmail ? (
              <div className="pro-login-gate" role="region" aria-label="Yêu cầu đăng nhập">
                <div className="pro-login-gate-head">
                  <span className="pro-login-gate-icon" aria-hidden="true">
                    <LockKey size={18} weight="bold" />
                  </span>
                  <strong>Đăng nhập trước khi nâng cấp ChiaQR Pro</strong>
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: '14px',
                    lineHeight: 1.55,
                    color: 'var(--text-secondary)',
                  }}
                >
                  Gói ChiaQR Pro trọn đời sẽ gắn trực tiếp với tài khoản của bạn để đồng bộ trên
                  mọi thiết bị và không lo mất bản quyền khi đổi máy hoặc xóa dữ liệu trình duyệt.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={onRequireLogin}
                >
                  Đăng nhập để mua ChiaQR Pro
                  <ArrowRight size={16} weight="bold" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <>
                <div className="cloud-sync-banner" style={{ marginBottom: '14px' }}>
                  <CheckCircle size={17} weight="fill" aria-hidden="true" />
                  <span>
                    Nâng cấp gắn với tài khoản: <strong>{userEmail}</strong>
                  </span>
                </div>

                <div
                  className="inset-drawer"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '16px',
                    alignItems: 'center',
                    marginBottom: '16px',
                  }}
                >
                  <div style={{ textAlign: 'center' }}>
                    <div className="qr-frame" style={{ width: '196px', height: '196px' }}>
                      {qrUrl ? (
                        <img
                          src={qrUrl}
                          alt="Mã VietQR nâng cấp ChiaQR Pro 49.000đ"
                          width={180}
                          height={180}
                        />
                      ) : (
                        <span style={{ fontSize: '12px', color: '#454745' }}>
                          Đang tạo mã QR...
                        </span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gap: '8px', fontSize: '14px' }}>
                    <div>
                      <strong>Bước 1:</strong> Quét VietQR chuyển{' '}
                      <span className="amount-num" style={{ fontWeight: 800 }}>
                        {formatVnd(SELLER_CONFIG.proPriceVnd)}
                      </span>
                    </div>
                    <div>
                      Ngân hàng: <strong>{sellerBank?.shortName ?? 'MB Bank'}</strong>
                    </div>
                    <div className="mono-code">
                      STK: <strong>{SELLER_CONFIG.accountNumber}</strong> (
                      {SELLER_CONFIG.accountName})
                    </div>
                    <div className="mono-code">
                      Nội dung: <strong>{memo}</strong>
                    </div>

                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginLeft: '-10px' }}>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => copyText(SELLER_CONFIG.accountNumber, 'STK')}
                      >
                        Copy STK
                      </button>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => copyText(memo, 'nội dung')}
                      >
                        Copy nội dung
                      </button>
                      <a
                        href={SELLER_CONFIG.zaloLink}
                        target="_blank"
                        rel="noreferrer"
                        className="link-btn"
                        style={{ textDecoration: 'none' }}
                      >
                        Nhận mã qua Zalo
                      </a>
                    </div>
                  </div>
                </div>

                <form
                  onSubmit={handleActivate}
                  className="inset-drawer"
                  style={{ display: 'grid', gap: '10px' }}
                >
                  <label htmlFor="pro-key-input" className="field-label">
                    Bước 2: Nhập mã kích hoạt (CHIA-XXXX-YYYY-ZZZZ)
                  </label>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <input
                      id="pro-key-input"
                      type="text"
                      className="text-input mono-code"
                      style={{ flex: '1 1 220px', textTransform: 'uppercase' }}
                      placeholder="CHIA-XXXX-YYYY-ZZZZ"
                      value={keyInput}
                      onChange={(e) => setKeyInput(e.target.value)}
                    />
                    <button type="submit" className="btn btn-primary btn-sm">
                      Kích hoạt ngay
                    </button>
                  </div>
                  {error && (
                    <div className="status-pill status-negative" role="alert">
                      {error}
                    </div>
                  )}
                </form>
              </>
            )}
          </>
        )}
    </AnimatedModal>
  );
}
