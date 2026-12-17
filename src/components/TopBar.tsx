import { useEffect, useRef, useState } from 'react';
import { ClockCounterClockwise, QrCode, Sparkle } from '@phosphor-icons/react';
import { Menu, Moon, Sun, UserCircle, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SPRING_CRISP } from '../lib/motion';
import type { ThemeMode } from '../lib/theme';

interface TopBarProps {
  theme: ThemeMode;
  isPro: boolean;
  isGuestView: boolean;
  userEmail?: string | null;
  userName?: string | null;
  userAvatarUrl?: string | null;
  onSwitchView: (view: 'organizer' | 'guest') => void;
  onToggleTheme: () => void;
  onOpenHistory: () => void;
  onOpenPro: () => void;
  onOpenAuth: () => void;
  onOpenAccount: () => void;
  onShareLink: () => void;
  onResetHome: () => void;
}

export function TopBar({
  theme,
  isPro,
  isGuestView,
  userEmail,
  userName,
  userAvatarUrl,
  onSwitchView,
  onToggleTheme,
  onOpenHistory,
  onOpenPro,
  onOpenAuth,
  onOpenAccount,
  onShareLink,
  onResetHome,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [userAvatarUrl]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  const isSignedIn = Boolean(userEmail);
  const displayLabel =
    userName?.trim().split(/\s+/)[0] || userEmail?.split('@')[0] || 'Tài khoản';
  const initial = displayLabel.charAt(0).toUpperCase();
  return (
    <header ref={headerRef} className="top-bar">
      <div className="container top-bar-inner">
        <a
          href="#top"
          className="brand-mark"
          onClick={(e) => {
            e.preventDefault();
            onResetHome();
          }}
        >
          <span className="brand-cube" aria-hidden="true">
            <span className="brand-cube-dot" />
          </span>
          <span>ChiaQR</span>
        </a>

        <nav className="top-bar-nav" aria-label="Điều hướng chính">
          <div className="nav-mode-switch" role="group" aria-label="Chế độ hiển thị">
            <button
              type="button"
              className={`nav-mode-btn ${!isGuestView ? 'is-active' : ''}`}
              title="Nhập thành viên, khoản chi và tính chia tiền"
              onClick={() => onSwitchView('organizer')}
            >
              {!isGuestView && (
                <motion.span
                  layoutId="nav-mode-pill"
                  className="sliding-pill nav-mode-pill"
                  transition={SPRING_CRISP}
                  aria-hidden="true"
                />
              )}
              Bảng tính
            </button>
            <button
              type="button"
              className={`nav-mode-btn ${isGuestView ? 'is-active' : ''}`}
              title="Trang chọn tên và quét mã VietQR để đóng tiền"
              onClick={() => onSwitchView('guest')}
            >
              {isGuestView && (
                <motion.span
                  layoutId="nav-mode-pill"
                  className="sliding-pill nav-mode-pill"
                  transition={SPRING_CRISP}
                  aria-hidden="true"
                />
              )}
              Quét QR
            </button>
          </div>

          <button
            type="button"
            className={`nav-text-btn show-640-767 ${isGuestView ? 'is-active' : ''}`}
            onClick={() => onSwitchView(isGuestView ? 'organizer' : 'guest')}
          >
            {isGuestView ? 'Bảng tính' : 'Quét QR'}
          </button>

          <button
            type="button"
            className="nav-text-btn hide-below-640"
            onClick={onOpenHistory}
          >
            <span className="label-full">Lịch sử &amp; Đội</span>
            <span className="label-compact">Lịch sử</span>
          </button>

          <button
            type="button"
            className="nav-text-btn hide-below-640"
            onClick={onOpenPro}
          >
            {isPro ? 'ChiaQR Pro' : 'Pro 49k'}
          </button>

          <span className="nav-divider" aria-hidden="true" />

          <motion.button
            type="button"
            className="theme-toggle-btn"
            whileTap={{ scale: 0.96 }}
            aria-label={
              theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'
            }
            onClick={onToggleTheme}
          >
            {theme === 'dark' ? (
              <Sun size={17} aria-hidden="true" />
            ) : (
              <Moon size={17} aria-hidden="true" />
            )}
          </motion.button>

          <motion.button
            type="button"
            className={`nav-account-btn ${isSignedIn ? 'is-signed-in' : ''}`}
            whileTap={{ scale: 0.96 }}
            aria-label={isSignedIn ? `Tài khoản ${displayLabel}` : 'Đăng nhập'}
            onClick={isSignedIn ? onOpenAccount : onOpenAuth}
          >
            {isSignedIn ? (
              userAvatarUrl && !avatarFailed ? (
                <img
                  src={userAvatarUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="nav-account-avatar"
                  onError={() => setAvatarFailed(true)}
                />
              ) : (
                <span className="nav-account-avatar" aria-hidden="true">
                  {initial}
                </span>
              )
            ) : (
              <UserCircle size={17} aria-hidden="true" />
            )}
            <span className="label-full">{isSignedIn ? displayLabel : 'Đăng nhập'}</span>
          </motion.button>

          <motion.button
            type="button"
            className="nav-icon-btn show-below-640"
            whileTap={{ scale: 0.96 }}
            aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu thêm'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X size={17} aria-hidden="true" /> : <Menu size={17} aria-hidden="true" />}
          </motion.button>

          <motion.button
            type="button"
            className="nav-cta"
            whileTap={{ scale: 0.96 }}
            onClick={onShareLink}
          >
            <span className="label-full">Chia sẻ Zalo</span>
            <span className="label-compact">Chia sẻ</span>
          </motion.button>
        </nav>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            key="nav-mobile-menu"
            className="nav-mobile-menu"
            role="menu"
            aria-label="Menu tiện ích"
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.18 }}
          >
            <button
              type="button"
              role="menuitem"
              className="nav-mobile-menu-item"
              onClick={() => {
                setMobileMenuOpen(false);
                onSwitchView(isGuestView ? 'organizer' : 'guest');
              }}
            >
              <QrCode size={18} weight="duotone" aria-hidden="true" />
              <span>{isGuestView ? 'Quay lại bảng tính' : 'Xem trang quét QR'}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="nav-mobile-menu-item"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenHistory();
              }}
            >
              <ClockCounterClockwise size={18} weight="duotone" aria-hidden="true" />
              <span>Lịch sử &amp; Đội đã lưu</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="nav-mobile-menu-item"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenPro();
              }}
            >
              <Sparkle size={18} weight="fill" aria-hidden="true" />
              <span>{isPro ? 'ChiaQR Pro (Đã mở khóa)' : 'Nâng cấp ChiaQR Pro 49k'}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
