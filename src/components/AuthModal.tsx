import { useState } from 'react';
import { EnvelopeSimple, LockKey, PaperPlaneTilt } from '@phosphor-icons/react';
import { X } from 'lucide-react';
import { AnimatedModal } from './AnimatedModal';

interface AuthModalProps {
  open: boolean;
  isConfigured: boolean;
  onClose: () => void;
  onGoogleSignIn: () => Promise<{ error?: string }>;
  onMagicLinkSignIn: (email: string) => Promise<{ error?: string }>;
  onPasswordSignIn: (email: string, password: string) => Promise<{ error?: string }>;
  onPasswordSignUp: (
    email: string,
    password: string,
    displayName?: string,
  ) => Promise<{ error?: string; needsEmailConfirm?: boolean }>;
  onNotify: (msg: string) => void;
}

export function AuthModal({
  open,
  isConfigured,
  onClose,
  onGoogleSignIn,
  onMagicLinkSignIn,
  onPasswordSignIn,
  onPasswordSignUp,
  onNotify,
}: AuthModalProps) {
  const [method, setMethod] = useState<'magic' | 'password'>('magic');
  const [isRegister, setIsRegister] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [magicSentTo, setMagicSentTo] = useState<string | null>(null);

  const handleClose = () => {
    setError(null);
    setMagicSentTo(null);
    onClose();
  };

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
        handleClose();
      }
    } else {
      const res = await onPasswordSignIn(cleanEmail, password);
      setSubmitting(false);
      if (res.error) {
        setError(res.error);
      } else {
        onNotify('Đăng nhập thành công!');
        handleClose();
      }
    }
  };

  return (
    <AnimatedModal
      open={open}
      onClose={handleClose}
      ariaLabelledBy="auth-modal-title"
      className="modal-card"
    >
      <div className="modal-header">
        <div>
          <h2 id="auth-modal-title" className="section-heading" style={{ fontSize: '20px' }}>
            Đăng nhập ChiaQR
          </h2>
          <p className="section-subheading">
            Đồng bộ lịch sử phòng, đội cố định và tài khoản VietQR của bạn lên PostgreSQL.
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

      {!isConfigured && (
        <div className="auth-notice-card" role="note">
          <strong>Chế độ dùng thử (chưa nối Supabase)</strong>
          <span>
            Bạn vẫn chia tiền và quét VietQR bình thường không cần đăng nhập. Để bật Google/Email
            Auth, hãy thêm <code>VITE_SUPABASE_URL</code> và{' '}
            <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> vào <code>.env.local</code> theo hướng dẫn
            trong <code>SUPABASE_SETUP.md</code>.
          </span>
        </div>
      )}

      {magicSentTo ? (
        <div className="inset-drawer" style={{ marginTop: 0, textAlign: 'center' }}>
          <div style={{ fontWeight: 800, fontSize: '16px' }}>Kiểm tra hộp thư của bạn</div>
          <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-secondary)' }}>
            ChiaQR đã gửi liên kết đăng nhập tới <strong>{magicSentTo}</strong>. Bấm vào đường dẫn
            trong email để vào thẳng phòng chia tiền.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '6px' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setMagicSentTo(null)}
            >
              Dùng email khác
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleClose}>
              Đã hiểu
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
                <span className="sliding-pill segmented-pill" aria-hidden="true" />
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
                <span className="sliding-pill segmented-pill" aria-hidden="true" />
              )}
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <LockKey size={14} weight="bold" aria-hidden="true" />
                Mật khẩu
              </span>
            </button>
          </div>

          <form onSubmit={handleEmailSubmit} style={{ display: 'grid', gap: '14px' }}>
            {method === 'password' && isRegister && (
              <div className="field-group">
                <label htmlFor="auth-display-name" className="field-label">
                  Tên hiển thị
                </label>
                <input
                  id="auth-display-name"
                  type="text"
                  className="text-input"
                  placeholder="Ví dụ: Thắng"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
            )}

            <div className="field-group">
              <label htmlFor="auth-email" className="field-label">
                Địa chỉ email
              </label>
              <input
                id="auth-email"
                type="email"
                className="text-input"
                placeholder="ban@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {method === 'password' && (
              <div className="field-group">
                <label htmlFor="auth-password" className="field-label">
                  Mật khẩu
                </label>
                <input
                  id="auth-password"
                  type="password"
                  className="text-input"
                  placeholder="Tối thiểu 6 ký tự"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            )}

            {error && (
              <div className="status-pill status-negative" role="alert">
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <PaperPlaneTilt size={16} weight="bold" aria-hidden="true" />
              {submitting
                ? 'Đang xử lý...'
                : method === 'magic'
                  ? 'Gửi link đăng nhập qua email'
                  : isRegister
                    ? 'Tạo tài khoản ChiaQR'
                    : 'Đăng nhập'}
            </button>

            {method === 'password' && (
              <div style={{ textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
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
            )}
          </form>
        </div>
      )}
    </AnimatedModal>
  );
}
