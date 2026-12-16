import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  CloudCheck,
  QrCode,
  SignIn,
  Sparkle,
  UserPlus,
} from '@phosphor-icons/react';
import { X } from 'lucide-react';
import { SPRING_CRISP } from '../lib/motion';

export type TourStepId = 'members' | 'expenses' | 'settlement' | 'invite' | 'account';

interface SpotlightOnboardingProps {
  open: boolean;
  isSignedIn: boolean;
  onClose: () => void;
  onFocusStep: (stepId: TourStepId) => void;
  onOpenAuth: () => void;
}

interface TourStep {
  id: TourStepId;
  selector: string;
  eyebrow: string;
  title: string;
  desc: string;
  closeup: 'qr' | 'split' | 'pay' | 'invite' | 'cloud';
  noScroll?: boolean;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'members',
    selector: '#member-section',
    eyebrow: 'Bước 1/5 · Nhóm & Quét QR',
    title: 'Thêm tên nhóm & tải ảnh QR ngân hàng',
    desc: 'Gõ nhanh tên từng người (có thể ngăn cách bằng dấu phẩy). Chạm vào tên người nhận tiền để tải ảnh QR ngân hàng — ChiaQR tự đọc ngân hàng và số tài khoản.',
    closeup: 'qr',
  },
  {
    id: 'expenses',
    selector: '#expense-section',
    eyebrow: 'Bước 2/5 · Khoản chi linh hoạt',
    title: 'Nhập hóa đơn & tách người không uống',
    desc: 'Bấm Thêm khoản chi, chọn người đã trả tiền. Chạm bỏ chọn người không tham gia (ví dụ không uống bia) hoặc đổi sang hệ số 0.5x cho người ăn ít.',
    closeup: 'split',
  },
  {
    id: 'settlement',
    selector: '#settlement-section',
    eyebrow: 'Bước 3/5 · Tối ưu 1 người nhận',
    title: 'Gom nợ về 1 đầu mối & mở app ngân hàng',
    desc: 'ChiaQR tự bù trừ các khoản ứng trước để cả nhóm chỉ chuyển về ít người nhận nhất, kèm mã VietQR điền sẵn số tiền và nút mở thẳng app ngân hàng.',
    closeup: 'pay',
  },
  {
    id: 'invite',
    selector: '[data-tour="invite-btn"]',
    eyebrow: 'Bước 4/5 · Cộng tác nhanh',
    title: 'Mời bạn bè tự điền khoản đã ứng',
    desc: 'Khi nhiều người cùng ứng tiền (du lịch, tăng 2), bấm Mời bạn nhập khoản để từng người tự chọn tên và gửi khoản họ đã chi vào phòng.',
    closeup: 'invite',
  },
  {
    id: 'account',
    selector: '.nav-account-btn',
    eyebrow: 'Bước 5/5 · Sao lưu Cloud',
    title: 'Đăng nhập để không mất dữ liệu',
    desc: 'Chế độ khách chỉ lưu tạm trên thiết bị này và có thể bị xóa khi dọn trình duyệt. Đăng nhập Google hoặc Email miễn phí để đồng bộ lịch sử, đội cố định và mua Pro.',
    closeup: 'cloud',
    noScroll: true,
  },
];

interface TargetRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const TOUR_EASE = [0.22, 1, 0.36, 1] as const;

function CloseupPreview({ kind }: { kind: TourStep['closeup'] }) {
  if (kind === 'qr') {
    return (
      <div className="spotlight-closeup" aria-hidden="true">
        <div className="spotlight-closeup-left">
          <div className="spotlight-mini-chip">
            <span className="spotlight-mini-dot" />
            <span>An · ACB</span>
          </div>
          <span className="spotlight-closeup-caption">Tự đọc STK từ ảnh QR</span>
        </div>
        <div className="spotlight-mini-qr">
          <QrCode size={28} weight="regular" />
        </div>
      </div>
    );
  }

  if (kind === 'split') {
    return (
      <div className="spotlight-closeup" aria-hidden="true">
        <div style={{ display: 'grid', gap: '6px', width: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700 }}>
            <span>Bia thùng</span>
            <span className="amount-num" style={{ color: '#9fe870' }}>420.000đ</span>
          </div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <span className="spotlight-mini-chip is-on">An ✓</span>
            <span className="spotlight-mini-chip is-on">Bình ✓</span>
            <span className="spotlight-mini-chip">Châu · 0đ</span>
            <span className="spotlight-mini-chip">0.5x</span>
          </div>
        </div>
      </div>
    );
  }

  if (kind === 'pay') {
    return (
      <div className="spotlight-closeup" aria-hidden="true">
        <div className="spotlight-mini-qr">
          <QrCode size={26} weight="regular" />
        </div>
        <div style={{ display: 'grid', gap: '4px', flex: 1 }}>
          <span style={{ fontSize: '12px', fontWeight: 700 }}>1 người nhận duy nhất</span>
          <span className="spotlight-mini-cta">Mở app ngân hàng</span>
        </div>
      </div>
    );
  }

  if (kind === 'invite') {
    return (
      <div className="spotlight-closeup" aria-hidden="true">
        <div style={{ display: 'grid', gap: '4px' }}>
          <span className="mono-code" style={{ fontSize: '11px', color: '#9fe870' }}>
            chiaqr.vn/#join=...
          </span>
          <span className="spotlight-closeup-caption">Bạn bè tự nhập khoản &amp; QR</span>
        </div>
        <span className="spotlight-mini-chip is-on">
          <UserPlus size={13} weight="bold" />
          <span>Mời nhóm</span>
        </span>
      </div>
    );
  }

  return (
    <div className="spotlight-closeup" aria-hidden="true">
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
        <span className="spotlight-mini-chip is-on">
          <CloudCheck size={13} weight="fill" />
          <span>Cloud Sync</span>
        </span>
        <span className="spotlight-mini-chip">Link ngắn /p/...</span>
        <span className="spotlight-mini-chip">
          <Sparkle size={12} weight="fill" />
          <span>ChiaQR Pro</span>
        </span>
      </div>
    </div>
  );
}

export function SpotlightOnboarding({
  open,
  isSignedIn,
  onClose,
  onFocusStep,
  onOpenAuth,
}: SpotlightOnboardingProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<TargetRect | null>(null);
  const [tooltipHeight, setTooltipHeight] = useState(260);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  const step = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];

  const measureTarget = useCallback(() => {
    if (!open || typeof window === 'undefined') return;
    setViewport({ w: window.innerWidth, h: window.innerHeight });
    const el = document.querySelector(step.selector);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const pad = step.id === 'account' || step.id === 'invite' ? 6 : 8;
    setRect({
      left: Math.max(4, r.left - pad),
      top: Math.max(4, r.top - pad),
      width: Math.min(window.innerWidth - 8, r.width + pad * 2),
      height: r.height + pad * 2,
    });
  }, [open, step.id, step.selector]);

  useEffect(() => {
    if (!open) {
      setStepIndex(0);
      return;
    }
    onFocusStep(step.id);

    let rafId = 0;
    let timerId = 0;

    rafId = window.requestAnimationFrame(() => {
      const el = document.querySelector(step.selector);
      if (el && !step.noScroll) {
        if (window.innerWidth < 640) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          const r = el.getBoundingClientRect();
          const inView = r.top >= 72 && r.bottom <= window.innerHeight - 40;
          if (!inView) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      }
      measureTarget();
      timerId = window.setTimeout(measureTarget, 260);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [open, step.id, step.noScroll, step.selector, onFocusStep, measureTarget]);

  useLayoutEffect(() => {
    if (!open) return;
    const onResizeOrScroll = () => measureTarget();
    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, { passive: true });
    return () => {
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll);
    };
  }, [open, measureTarget]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (stepIndex < TOUR_STEPS.length - 1) {
          setStepIndex((prev) => prev + 1);
        } else {
          onClose();
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setStepIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, stepIndex, onClose]);

  useLayoutEffect(() => {
    if (!open || !tooltipRef.current) return;
    const h = tooltipRef.current.getBoundingClientRect().height;
    if (h > 0 && Math.abs(h - tooltipHeight) > 2) {
      setTooltipHeight(h);
    }
  }, [open, stepIndex, viewport.w, viewport.h, rect, tooltipHeight]);

  if (!open || !rect) return null;

  const tooltipW = Math.min(368, viewport.w - 24);
  const margin = 12;
  const bottomSafe = viewport.w < 1024 ? 76 : 16;
  const gap = 12;
  const spaceBelow = viewport.h - bottomSafe - (rect.top + rect.height + gap);
  const spaceAbove = rect.top - (viewport.w < 640 ? 72 : 16) - gap;

  let placement: 'below' | 'above' | 'pinned' = 'pinned';
  let top = Math.max(margin, viewport.h - bottomSafe - tooltipHeight);

  if (spaceBelow >= tooltipHeight) {
    placement = 'below';
    top = rect.top + rect.height + gap;
  } else if (spaceAbove >= tooltipHeight) {
    placement = 'above';
    top = Math.max(margin, rect.top - tooltipHeight - gap);
  } else if (spaceBelow >= spaceAbove) {
    top = Math.min(
      Math.max(margin, rect.top + rect.height + gap),
      Math.max(margin, viewport.h - bottomSafe - tooltipHeight),
    );
  } else {
    top = Math.max(margin, rect.top - tooltipHeight - gap);
  }

  const targetCenterX = rect.left + rect.width / 2;
  const left = Math.min(
    Math.max(12, targetCenterX - tooltipW / 2),
    Math.max(12, viewport.w - tooltipW - 12),
  );
  const arrowLeft = Math.min(Math.max(22, targetCenterX - left), tooltipW - 22);

  const isLast = stepIndex === TOUR_STEPS.length - 1;

  return (
    <AnimatePresence>
      <div className="spotlight-layer" role="dialog" aria-modal="false" aria-label="Hướng dẫn sử dụng ChiaQR">
        <motion.div
          className="spotlight-cutout"
          initial={false}
          animate={{
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
          }}
          transition={SPRING_CRISP}
        />

        <motion.div
          ref={tooltipRef}
          key={step.id}
          className="spotlight-tooltip"
          style={{ width: `${tooltipW}px` }}
          initial={{ opacity: 0, y: placement === 'above' ? -8 : 8, scale: 0.97, left, top }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1,
            left,
            top,
            transition: { duration: 0.24, ease: TOUR_EASE },
          }}
          exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.14 } }}
        >
          {placement !== 'pinned' && (
            <span
              className={`spotlight-arrow ${placement === 'below' ? 'is-top' : 'is-bottom'}`}
              style={{ left: `${arrowLeft}px` }}
              aria-hidden="true"
            />
          )}

          <div className="spotlight-head">
            <span className="spotlight-eyebrow">{step.eyebrow}</span>
            <button
              type="button"
              className="link-btn"
              style={{ minHeight: '26px', padding: '2px 4px' }}
              aria-label="Đóng hướng dẫn"
              onClick={onClose}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          <CloseupPreview kind={step.closeup} />

          <div style={{ display: 'grid', gap: '4px' }}>
            <div className="spotlight-title">{step.title}</div>
            <p className="spotlight-desc">{step.desc}</p>
          </div>

          {isLast && !isSignedIn && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ width: '100%' }}
              onClick={onOpenAuth}
            >
              <SignIn size={15} weight="bold" aria-hidden="true" />
              Đăng nhập miễn phí ngay
            </button>
          )}

          <div className="spotlight-footer">
            <div className="spotlight-dots" role="tablist" aria-label="Các bước hướng dẫn">
              {TOUR_STEPS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === stepIndex}
                  aria-label={`Bước ${idx + 1}`}
                  className={`onboarding-tip-dot ${idx === stepIndex ? 'is-active' : ''}`}
                  onClick={() => setStepIndex(idx)}
                />
              ))}
            </div>

            <div className="spotlight-actions">
              <button
                type="button"
                className="link-btn"
                style={{ minHeight: '32px', padding: '4px 8px', fontSize: '12px' }}
                onClick={onClose}
              >
                Bỏ qua
              </button>
              {stepIndex > 0 && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                >
                  <ArrowLeft size={13} weight="bold" aria-hidden="true" />
                  Trước
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  if (isLast) {
                    onClose();
                  } else {
                    setStepIndex((prev) => prev + 1);
                  }
                }}
              >
                {isLast ? (
                  <>
                    <CheckCircle size={14} weight="bold" aria-hidden="true" />
                    Bắt đầu dùng
                  </>
                ) : (
                  <>
                    Tiếp theo
                    <ArrowRight size={13} weight="bold" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
