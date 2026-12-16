import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  EnvelopeSimple,
  LockKey,
  Moon,
  PaperPlaneTilt,
  SignOut,
  Sparkle,
  Sun,
} from '@phosphor-icons/react';
import { findBankByBin } from '../data/banks';
import { SPRING_CRISP } from '../lib/motion';
import type { ThemeMode } from '../lib/theme';
import { buildVietQrPayload, generateVietQrDataUrl } from '../lib/vietqr';
import { BankLogo } from './BankPickerField';

interface LoginPageProps {
  theme: ThemeMode;
  isConfigured: boolean;
  userEmail: string | null;
  userName: string | null;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
  onBack: () => void;
  onGoogleSignIn: () => Promise<{ error?: string }>;
  onMagicLinkSignIn: (email: string) => Promise<{ error?: string }>;
  onPasswordSignIn: (email: string, password: string) => Promise<{ error?: string }>;
  onPasswordSignUp: (
    email: string,
    password: string,
    displayName?: string,
  ) => Promise<{ error?: string; needsEmailConfirm?: boolean }>;
  onSignOut: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const AUTH_EASE = [0.22, 1, 0.36, 1] as const;

export function LoginPage({
  theme,
  isConfigured,
  userEmail,
  userName,
  onToggleTheme,
  onNavigate,
  onBack,
  onGoogleSignIn,
  onMagicLinkSignIn,
  onPasswordSignIn,
  onPasswordSignUp,
  onSignOut,
  onNotify,
}: LoginPageProps) {
  const [method, setMethod] = useState<'magic' | 'password'>('magic');
  const [isRegister, setIsRegister] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [magicSentTo, setMagicSentTo] = useState<string | null>(null);
  const [heroQrUrl, setHeroQrUrl] = useState<string>('');

  const acbBank = findBankByBin('970416');

  useEffect(() => {
    let active = true;
    try {
      const payload = buildVietQrPayload({
        bankBin: '970416',
        accountNumber: '10456207',
        amount: 185000,
        memo: 'CHIAQR KEO LAU T6 MINH TRA THANG',
      });
      generateVietQrDataUrl(payload, 320).then((url) => {
        if (active) setHeroQrUrl(url);
      });
    } catch {
      // Ignore fallback QR generation errors
    }
    return () => {
      active = false;
    };
  }, []);

  const handleGoogle = async () => {
    setError(null);
    setSubmitting(true);
    const res = await onGoogleSignIn();
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }

    setSubmitting(true);
    if (method === 'magic') {
      const res = await onMagicLinkSignIn(cleanEmail);
      setSubmitting(false);
      if (res.error) {
        setError(res.error);
      } else {
        setMagicSentTo(cleanEmail);
      }
      return;
    }

    if (password.length < 6) {
      setSubmitting(false);
      setError('Mật khẩu cần tối thiểu 6 ký tự.');
      return;
    }

    if (isRegister) {
      const res = await onPasswordSignUp(cleanEmail, password, displayName);
      setSubmitting(false);
      if (res.error) {
        setError(res.error);
      } else if (res.needsEmailConfirm) {
        setMagicSentTo(cleanEmail);
      } else {
        onNotify('Đăng ký thành công. Đã đồng bộ tài khoản!');
        onNavigate('/chia-tien');
      }
    } else {
      const res = await onPasswordSignIn(cleanEmail, password);
      setSubmitting(false);
      if (res.error) {
        setError(res.error);
      } else {
        onNotify('Đăng nhập thành công!');
        onNavigate('/chia-tien');
      }
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-page-form-side" aria-labelledby="auth-page-title">
        <div className="auth-page-topbar">
          <a
            href="/"
            className="brand-mark"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              onNavigate('/');
            }}
          >
            <span className="brand-cube" aria-hidden="true">
              <span className="brand-cube-dot" />
            </span>
            <span>ChiaQR</span>
          </a>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button type="button" className="nav-text-btn" onClick={onBack}>
              <ArrowLeft size={15} weight="bold" aria-hidden="true" />
              Quay lại
            </button>
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              title={theme === 'dark' ? 'Chế độ sáng' : 'Chế độ tối'}
            >
              {theme === 'dark' ? (
                <Sun size={17} weight="bold" aria-hidden="true" />
              ) : (
                <Moon size={17} weight="bold" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="auth-page-form-wrap">
          {userEmail ? (
            <div className="auth-signed-in-card">
              <div className="auth-signed-in-badge">
                <CheckCircle size={18} weight="fill" aria-hidden="true" />
                <span>Đã kết nối tài khoản</span>
              </div>
              <h1 id="auth-page-title" className="auth-page-heading">
                {userName || userEmail}
              </h1>
              <p className="auth-page-subtitle" style={{ marginTop: 0 }}>
                Đang đăng nhập với <strong>{userEmail}</strong>. Lịch sử phòng, đội cố định và
                thông tin VietQR của bạn đã sẵn sàng.
              </p>
              <div style={{ display: 'grid', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onNavigate('/chia-tien')}
                >
                  Vào bảng tính chia tiền
                  <ArrowRight size={16} weight="bold" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    onSignOut();
                    onNotify('Đã đăng xuất.');
                  }}
                >
                  <SignOut size={16} weight="bold" aria-hidden="true" />
                  Đăng xuất
                </button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <h1 id="auth-page-title" className="auth-page-heading">
                  {method === 'password' && isRegister
                    ? 'Tạo tài khoản ChiaQR'
                    : 'Đăng nhập ChiaQR'}
                </h1>
                <p className="auth-page-subtitle">
                  Đồng bộ lịch sử phòng chia tiền, đội cố định và tài khoản nhận VietQR của bạn
                  trên mọi thiết bị.
                </p>
              </div>

              {!isConfigured && (
                <div className="auth-notice-card" role="note" style={{ marginBottom: 0 }}>
                  <strong>Chế độ dùng thử (chưa nối Supabase)</strong>
                  <span>
                    Bạn vẫn chia tiền và quét VietQR bình thường không cần đăng nhập. Để bật
                    Google/Email Auth, hãy thêm <code>VITE_SUPABASE_URL</code> và{' '}
                    <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> vào <code>.env.local</code>.
                  </span>
                </div>
              )}

              {magicSentTo ? (
                <div className="inset-drawer" style={{ marginTop: 0, textAlign: 'center' }}>
                  <div style={{ fontWeight: 800, fontSize: '16px' }}>Kiểm tra hộp thư của bạn</div>
                  <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-secondary)' }}>
                    ChiaQR đã gửi liên kết đăng nhập tới <strong>{magicSentTo}</strong>. Bấm vào
                    đường dẫn trong email để vào thẳng phòng chia tiền.
                  </p>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'center',
                      gap: '8px',
                      marginTop: '6px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setMagicSentTo(null)}
                    >
                      Dùng email khác
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onNavigate('/chia-tien')}
                    >
                      Về bảng tính chia tiền
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '18px' }}>
                  <button
                    type="button"
                    className="auth-google-btn"
                    disabled={submitting}
                    onClick={handleGoogle}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.09.73-2.49 1.16-4.23 1.16-3.25 0-6.01-2.19-7-5.14H1.01v3.14C3.05 21.21 7.21 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5 14.01c-.25-.73-.39-1.52-.39-2.34s.14-1.61.39-2.34V6.19H1.01C.37 7.47 0 8.91 0 10.67c0 1.76.37 3.2 1.01 4.48l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.08 1.19 15.3 0 12 0 7.21 0 3.05 2.79 1.01 6.86l3.99 3.14c.99-2.95 3.75-5.25 7-5.25Z"
                      />
                    </svg>
                    <span>Tiếp tục với Google</span>
                  </button>

                  <div className="auth-divider">
                    <span>hoặc bằng email</span>
                  </div>

                  <div
                    className="segmented segmented-full"
                    role="group"
                    aria-label="Chọn cách đăng nhập email"
                  >
                    <button
                      type="button"
                      className={`segmented-btn ${method === 'magic' ? 'is-active' : ''}`}
                      onClick={() => {
                        setMethod('magic');
                        setError(null);
                      }}
                    >
                      {method === 'magic' && (
                        <motion.span
                          layoutId="auth-page-method-pill"
                          className="sliding-pill segmented-pill"
                          transition={SPRING_CRISP}
                          aria-hidden="true"
                        />
                      )}
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <EnvelopeSimple size={14} weight="bold" aria-hidden="true" />
                        Link nhanh
                      </span>
                    </button>
                    <button
                      type="button"
                      className={`segmented-btn ${method === 'password' ? 'is-active' : ''}`}
                      onClick={() => {
                        setMethod('password');
                        setError(null);
                      }}
                    >
                      {method === 'password' && (
                        <motion.span
                          layoutId="auth-page-method-pill"
                          className="sliding-pill segmented-pill"
                          transition={SPRING_CRISP}
                          aria-hidden="true"
                        />
                      )}
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <LockKey size={14} weight="bold" aria-hidden="true" />
                        Mật khẩu
                      </span>
                    </button>
                  </div>

                  <form onSubmit={handleEmailSubmit} className="auth-email-form">
                    <div className="field-group">
                      <label htmlFor="auth-page-email" className="field-label">
                        Địa chỉ email
                      </label>
                      <input
                        id="auth-page-email"
                        type="email"
                        className="text-input"
                        placeholder="ban@gmail.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>

                    <AnimatePresence initial={false}>
                      {method === 'password' && (
                        <motion.div
                          key="auth-password-field"
                          initial={{ height: 0, opacity: 0, y: -6 }}
                          animate={{ height: 'auto', opacity: 1, y: 0 }}
                          exit={{ height: 0, opacity: 0, y: -6 }}
                          transition={{ duration: 0.24, ease: AUTH_EASE }}
                          style={{ overflow: 'hidden' }}
                        >
                          <div className="field-group" style={{ paddingTop: '14px' }}>
                            <label htmlFor="auth-page-password" className="field-label">
                              Mật khẩu
                            </label>
                            <input
                              id="auth-page-password"
                              type="password"
                              className="text-input"
                              placeholder="Tối thiểu 6 ký tự"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                            />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <AnimatePresence initial={false}>
                      {method === 'password' && isRegister && (
                        <motion.div
                          key="auth-display-name-field"
                          initial={{ height: 0, opacity: 0, y: -6 }}
                          animate={{ height: 'auto', opacity: 1, y: 0 }}
                          exit={{ height: 0, opacity: 0, y: -6 }}
                          transition={{ duration: 0.24, ease: AUTH_EASE }}
                          style={{ overflow: 'hidden' }}
                        >
                          <div className="field-group" style={{ paddingTop: '14px' }}>
                            <label htmlFor="auth-page-display-name" className="field-label">
                              Tên hiển thị
                            </label>
                            <input
                              id="auth-page-display-name"
                              type="text"
                              className="text-input"
                              placeholder="Ví dụ: Thắng"
                              value={displayName}
                              onChange={(e) => setDisplayName(e.target.value)}
                            />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <AnimatePresence initial={false}>
                      {error && (
                        <motion.div
                          key="auth-error-alert"
                          initial={{ height: 0, opacity: 0, y: -4 }}
                          animate={{ height: 'auto', opacity: 1, y: 0 }}
                          exit={{ height: 0, opacity: 0, y: -4 }}
                          transition={{ duration: 0.2, ease: AUTH_EASE }}
                          style={{ overflow: 'hidden' }}
                        >
                          <div style={{ paddingTop: '12px' }}>
                            <div className="status-pill status-negative" role="alert">
                              {error}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <button
                      type="submit"
                      className="btn btn-primary"
                      style={{ marginTop: '16px' }}
                      disabled={submitting}
                    >
                      <PaperPlaneTilt size={16} weight="bold" aria-hidden="true" />
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={
                            submitting
                              ? 'submitting'
                              : method === 'magic'
                                ? 'magic'
                                : isRegister
                                  ? 'register'
                                  : 'login'
                          }
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.14 }}
                        >
                          {submitting
                            ? 'Đang xử lý...'
                            : method === 'magic'
                              ? 'Gửi link đăng nhập qua email'
                              : isRegister
                                ? 'Tạo tài khoản ChiaQR'
                                : 'Đăng nhập'}
                        </motion.span>
                      </AnimatePresence>
                    </button>

                    <AnimatePresence initial={false}>
                      {method === 'password' && (
                        <motion.div
                          key="auth-register-toggle"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22, ease: AUTH_EASE }}
                          style={{ overflow: 'hidden' }}
                        >
                          <div
                            style={{
                              paddingTop: '14px',
                              textAlign: 'center',
                              fontSize: '13px',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            {isRegister ? 'Đã có tài khoản? ' : 'Chưa có tài khoản? '}
                            <button
                              type="button"
                              className="link-btn"
                              style={{ display: 'inline', padding: '0 4px', minHeight: 'auto' }}
                              onClick={() => {
                                setIsRegister((prev) => !prev);
                                setError(null);
                              }}
                            >
                              {isRegister ? 'Đăng nhập ngay' : 'Đăng ký miễn phí'}
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </form>
                </div>
              )}
            </>
          )}
        </div>

        <div className="auth-page-guest-footer">
          <span>Không muốn đăng nhập?</span>
          <button
            type="button"
            className="link-btn"
            style={{ minHeight: 'auto', padding: '4px 6px', fontSize: '13px' }}
            onClick={() => onNavigate('/chia-tien')}
          >
            Dùng ngay không cần tài khoản
            <ArrowRight size={14} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </section>

      <aside className="auth-page-hero-side" aria-label="Giới thiệu ChiaQR">
        <div className="auth-page-hero-inner">
          <div className="auth-hero-eyebrow">
            <Sparkle size={14} weight="fill" aria-hidden="true" />
            <span>VietQR · NAPAS 247 · Đồng bộ PostgreSQL</span>
          </div>

          <h2 className="auth-page-hero-title">
            Chia tiền 30 giây.
            <br />
            Quét một mã là xong.
          </h2>

          <p className="auth-page-hero-lead">
            Gom toàn bộ hóa đơn về đúng một người nhận duy nhất. Đăng nhập một lần để tự điền số
            tài khoản và lưu đội đi chơi cho mọi lần sau.
          </p>

          <div className="auth-hero-ticket">
            <div className="auth-hero-ticket-head">
              <div className="auth-hero-bank">
                {acbBank && <BankLogo bank={acbBank} size="sm" />}
                <span>{acbBank?.shortName ?? 'ACB'}</span>
              </div>
              <span className="auth-hero-link-pill">chiaqr.vn/p/lau-t6</span>
            </div>

            <div className="auth-hero-ticket-body">
              <div className="auth-hero-qr-frame">
                {heroQrUrl ? (
                  <img
                    src={heroQrUrl}
                    alt="Mã VietQR mẫu minh họa cho kèo lẩu"
                    width={128}
                    height={128}
                  />
                ) : (
                  <div style={{ width: 128, height: 128 }} />
                )}
              </div>

              <div className="auth-hero-ticket-meta">
                <div className="auth-hero-route">Minh → Thắng</div>
                <div className="auth-hero-amount amount-num">185.000đ</div>
                <div className="auth-hero-memo">CHIAQR KEO LAU T6</div>
                <div className="auth-hero-check">
                  <CheckCircle size={14} weight="fill" aria-hidden="true" />
                  <span>Tự điền STK &amp; số tiền</span>
                </div>
              </div>
            </div>

            <div className="auth-hero-benefits">
              <span>Tự điền ngân hàng</span>
              <span>Link ngắn /p/...</span>
              <span>Lưu lịch sử Cloud</span>
            </div>
          </div>

          <div className="auth-hero-stats">
            <div className="auth-hero-stat">
              <strong className="amount-num">27+</strong>
              <span>Ngân hàng &amp; Ví</span>
            </div>
            <div className="auth-hero-stat">
              <strong className="amount-num">1</strong>
              <span>Người nhận tối ưu</span>
            </div>
            <div className="auth-hero-stat">
              <strong className="amount-num">0đ</strong>
              <span>Miễn phí mãi mãi</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
