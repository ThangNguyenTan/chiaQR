import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Moon, Sun, X } from '@phosphor-icons/react';
import type { ThemeMode } from '../lib/theme';

interface MarketingLayoutProps {
  currentPath: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (path: string, options?: { wizardTitle?: string }) => void;
  children: ReactNode;
}

const LP_EASE = [0.22, 1, 0.36, 1] as const;

const NAV_LINKS = [
  { path: '/huong-dan', label: 'Hướng dẫn' },
  { path: '/tinh-huong/di-nhau', label: 'Tình huống', matchPrefix: '/tinh-huong' },
  { path: '/bang-gia', label: 'Bảng giá' },
];

export function MarketingLayout({
  currentPath,
  theme,
  onToggleTheme,
  onNavigate,
  children,
}: MarketingLayoutProps) {
  const prefersReduced = useReducedMotion();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    path: string,
    options?: { wizardTitle?: string },
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate(path, options);
  };

  return (
    <div className="lp-root">
      <a href="#lp-main" className="lp-skip-link">
        Bỏ qua điều hướng, đến nội dung chính
      </a>

      {/* Floating Translucent Pill Nav */}
      <header className="lp-nav-outer">
        <nav className="lp-nav-shell" aria-label="Điều hướng chính">
          <a
            href="/"
            className="lp-brand"
            aria-current={currentPath === '/' ? 'page' : undefined}
            onClick={(e) => handleLinkClick(e, '/')}
          >
            <span className="lp-brand-mark" aria-hidden="true">
              <span className="lp-brand-dot" />
            </span>
            <span className="title-3" style={{ fontWeight: 600 }}>
              ChiaQR
            </span>
          </a>

          <div className="lp-nav-links">
            {NAV_LINKS.map((item) => {
              const isActive = item.matchPrefix
                ? currentPath.startsWith(item.matchPrefix)
                : currentPath === item.path;
              return (
                <a
                  key={item.path}
                  href={item.path}
                  className={`lp-nav-link title-4 ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => handleLinkClick(e, item.path)}
                >
                  {item.label}
                </a>
              );
            })}
          </div>

          <div className="lp-nav-actions">
            <button
              type="button"
              className="lp-icon-btn"
              aria-label={
                theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'
              }
              onClick={onToggleTheme}
            >
              {theme === 'dark' ? (
                <Sun size={18} weight="bold" aria-hidden="true" />
              ) : (
                <Moon size={18} weight="bold" aria-hidden="true" />
              )}
            </button>

            <a
              href="/dang-nhap"
              className={`lp-nav-link title-4 lp-nav-cta-desktop ${currentPath === '/dang-nhap' ? 'is-active' : ''}`}
              onClick={(e) => handleLinkClick(e, '/dang-nhap')}
            >
              Đăng nhập
            </a>

            <a
              href="/tao-phong"
              className="lp-btn-primary is-compact button-sm lp-nav-cta-desktop"
              onClick={(e) => handleLinkClick(e, '/tao-phong')}
            >
              Bắt đầu miễn phí
            </a>

            <button
              type="button"
              className="lp-icon-btn lp-mobile-toggle"
              aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                <motion.line
                  x1="2"
                  y1="5"
                  x2="16"
                  y2="5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  animate={
                    mobileMenuOpen
                      ? { y1: 9, y2: 9, rotate: 45 }
                      : { y1: 5, y2: 5, rotate: 0 }
                  }
                  transition={{ duration: 0.3, ease: LP_EASE }}
                  style={{ transformOrigin: '9px 9px' }}
                />
                <motion.line
                  x1="2"
                  y1="13"
                  x2="16"
                  y2="13"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  animate={
                    mobileMenuOpen
                      ? { y1: 9, y2: 9, rotate: -45 }
                      : { y1: 13, y2: 13, rotate: 0 }
                  }
                  transition={{ duration: 0.3, ease: LP_EASE }}
                  style={{ transformOrigin: '9px 9px' }}
                />
              </svg>
            </button>
          </div>
        </nav>
      </header>

      {/* Full-Height Mobile Menu Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            className="lp-mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu điều hướng di động"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.25, ease: LP_EASE } }}
            exit={{ opacity: 0, transition: { duration: 0.2, ease: LP_EASE } }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span className="title-2" style={{ fontWeight: 600 }}>
                  ChiaQR
                </span>
                <button
                  type="button"
                  className="lp-icon-btn"
                  aria-label="Đóng menu"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <X size={18} weight="bold" aria-hidden="true" />
                </button>
              </div>

              <div className="lp-mobile-drawer-links">
                {[
                  { path: '/', label: 'Trang chủ' },
                  { path: '/huong-dan', label: 'Hướng dẫn chia tiền' },
                  { path: '/tinh-huong/di-nhau', label: 'Tình huống thực tế' },
                  { path: '/bang-gia', label: 'Bảng giá ChiaQR' },
                  { path: '/chia-tien', label: 'Bảng tính trực tiếp' },
                  { path: '/dang-nhap', label: 'Đăng nhập' },
                ].map((item, idx) => (
                  <motion.a
                    key={item.path}
                    href={item.path}
                    className="lp-mobile-drawer-link heading-6"
                    initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 24 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      transition: {
                        duration: 0.35,
                        delay: prefersReduced ? 0 : idx * 0.06,
                        ease: LP_EASE,
                      },
                    }}
                    onClick={(e) => handleLinkClick(e, item.path)}
                  >
                    {item.label}
                  </motion.a>
                ))}
              </div>
            </div>

            <a
              href="/tao-phong"
              className="lp-btn-primary button-md"
              style={{ width: '100%' }}
              onClick={(e) => handleLinkClick(e, '/tao-phong')}
            >
              Bắt đầu chia tiền miễn phí
              <ArrowRight size={18} weight="bold" aria-hidden="true" />
            </a>
          </motion.div>
        )}
      </AnimatePresence>

      <main id="lp-main">{children}</main>

      {/* Multi-Page SEO Footer */}
      <footer className="lp-footer">
        <div className="lp-container lp-footer-cols">
          <div style={{ display: 'grid', gap: '8px', maxWidth: '300px' }}>
            <a
              href="/"
              className="lp-brand"
              style={{ paddingLeft: 0 }}
              onClick={(e) => handleLinkClick(e, '/')}
            >
              <span className="lp-brand-mark" aria-hidden="true">
                <span className="lp-brand-dot" />
              </span>
              <span className="body-4">ChiaQR</span>
            </a>
            <p className="caption-2" style={{ color: 'var(--lp-text-muted)' }}>
              Chia tiền nhóm minh bạch, gom về một người nhận và tạo mã VietQR chuẩn EMVCo
              NAPAS 247 ngay trên trình duyệt.
            </p>
          </div>

          <div className="lp-footer-group">
            <div className="caption-3" style={{ color: 'var(--lp-text)' }}>
              Ứng dụng
            </div>
            <a
              href="/tao-phong"
              className="lp-footer-btn caption-2"
              onClick={(e) => handleLinkClick(e, '/tao-phong')}
            >
              Tạo phòng chia tiền
            </a>
            <a
              href="/chia-tien"
              className="lp-footer-btn caption-2"
              onClick={(e) => handleLinkClick(e, '/chia-tien')}
            >
              Bảng tính trực tiếp
            </a>
            <a
              href="/huong-dan"
              className="lp-footer-btn caption-2"
              onClick={(e) => handleLinkClick(e, '/huong-dan')}
            >
              Hướng dẫn sử dụng
            </a>
            <a
              href="/bang-gia"
              className="lp-footer-btn caption-2"
              onClick={(e) => handleLinkClick(e, '/bang-gia')}
            >
              Bảng giá và Pro
            </a>
          </div>

          <div className="lp-footer-group">
            <div className="caption-3" style={{ color: 'var(--lp-text)' }}>
              Tình huống phổ biến
            </div>
            <a
              href="/tinh-huong/di-nhau"
              className="lp-footer-btn caption-2"
              onClick={(e) => handleLinkClick(e, '/tinh-huong/di-nhau')}
            >
              Chia tiền đi nhậu
            </a>
            <a
              href="/tinh-huong/du-lich"
              className="lp-footer-btn caption-2"
              onClick={(e) => handleLinkClick(e, '/tinh-huong/du-lich')}
            >
              Chia tiền du lịch nhóm
            </a>
            <a
              href="/tinh-huong/pickleball"
              className="lp-footer-btn caption-2"
              onClick={(e) => handleLinkClick(e, '/tinh-huong/pickleball')}
            >
              Chia tiền sân Pickleball
            </a>
            <a
              href="/tinh-huong/nha-tro"
              className="lp-footer-btn caption-2"
              onClick={(e) => handleLinkClick(e, '/tinh-huong/nha-tro')}
            >
              Chia tiền nhà trọ
            </a>
          </div>

          <div className="lp-footer-group">
            <div className="caption-3" style={{ color: 'var(--lp-text)' }}>
              Pháp lý
            </div>
            <a
              href="/chinh-sach"
              className="lp-footer-btn caption-2"
              onClick={(e) => handleLinkClick(e, '/chinh-sach')}
            >
              Chính sách bảo mật
            </a>
            <a
              href="/chinh-sach"
              className="lp-footer-btn caption-2"
              onClick={(e) => handleLinkClick(e, '/chinh-sach')}
            >
              Điều khoản sử dụng
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
