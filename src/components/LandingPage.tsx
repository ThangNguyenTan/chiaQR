import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowsMerge,
  CheckCircle,
  Plus,
  QrCode,
  Receipt,
  UsersThree,
  XCircle,
} from '@phosphor-icons/react';
import { VIETNAM_BANKS, findBankByBin } from '../data/banks';
import type { ThemeMode } from '../lib/theme';
import { buildVietQrPayload, formatVnd, generateVietQrDataUrl } from '../lib/vietqr';
import { BankLogo } from './BankPickerField';
import { MarketingLayout } from './MarketingLayout';
import { TaglineReveal } from './TaglineReveal';

interface LandingPageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onStartApp: (occasionTitle?: string) => void;
  onNavigate: (path: string, options?: { wizardTitle?: string }) => void;
  onOpenPro: () => void;
}

const LP_EASE = [0.22, 1, 0.36, 1] as const;

const HERO_GUESTS = [
  {
    id: 'tuan',
    name: 'Tuấn',
    amount: 470000,
    note: 'Tham gia đủ 3 khoản (Lẩu thái, Bia, Nước)',
    memo: 'CHIAQR KEO NHAU TUAN TRA HUNG',
  },
  {
    id: 'lan',
    name: 'Lan',
    amount: 335000,
    note: 'Không uống bia · 0đ tiền bia',
    memo: 'CHIAQR KEO NHAU LAN TRA HUNG',
  },
  {
    id: 'vy',
    name: 'Vy',
    amount: 335000,
    note: 'Không uống bia · 0đ tiền bia',
    memo: 'CHIAQR KEO NHAU VY TRA HUNG',
  },
];

const FAQ_ITEMS = [
  {
    q: 'ChiaQR có cần tải ứng dụng hoặc đăng nhập tài khoản không?',
    a: 'Không. Bạn mở trực tiếp trên trình duyệt điện thoại hoặc máy tính, tạo phòng chia tiền và gửi link vào nhóm Zalo để mọi người quét mã VietQR ngay.',
  },
  {
    q: 'Thuật toán gom về một người nhận hoạt động như thế nào?',
    a: 'Thay vì để từng người chuyển chéo lắt nhắt cho nhiều người, ChiaQR chọn một người nhận đầu mối (thường là người ứng nhiều nhất) để tất cả chuyển về một điểm duy nhất, sau đó đầu mối hoàn lại phần chênh lệch nếu có.',
  },
  {
    q: 'Mã VietQR tạo ra có quét được trên ứng dụng ngân hàng và ví điện tử không?',
    a: 'Có. ChiaQR tạo mã chuẩn EMVCo NAPAS 247 hỗ trợ 27 ngân hàng và ví MoMo, ZaloPay tại Việt Nam, tự động điền sẵn số tài khoản, số tiền và nội dung chuyển khoản.',
  },
  {
    q: 'Nếu có người không uống bia hoặc ăn ít hơn thì chia ra sao?',
    a: 'Mỗi khoản chi có thể tách riêng danh sách người tham gia, chia theo hệ số 1x hoặc 0.5x, hoặc nhập số tiền cụ thể cho từng người.',
  },
  {
    q: 'Dữ liệu hóa đơn và số tài khoản của nhóm được lưu ở đâu?',
    a: 'Toàn bộ dữ liệu được lưu trực tiếp trên trình duyệt của bạn và nén gọn vào đường dẫn chia sẻ. ChiaQR không lưu trữ thông tin hóa đơn hay tài khoản ngân hàng lên máy chủ.',
  },
  {
    q: 'Bạn bè ở xa có thể tự nhập khoản đã ứng vào phòng không?',
    a: 'Có. Chủ phòng chỉ cần gửi link mời bạn nhập khoản, bạn bè chọn tên mình, điền khoản đã trả hoặc tải ảnh QR ngân hàng rồi gửi link phản hồi lại để gộp vào phòng.',
  },
  {
    q: 'Bản miễn phí khác gì với ChiaQR Pro 49.000đ?',
    a: 'Bản miễn phí dùng đầy đủ tính năng chia tiền, tối ưu người nhận và tạo mã VietQR cho 27 ngân hàng và ví MoMo, ZaloPay. Bản Pro 49.000đ trả một lần mở khóa lưu đội và lịch sử không giới hạn, xuất ảnh PNG bỏ watermark và tách VAT, phí phục vụ, tiền tip.',
  },
];

const SCENARIOS = [
  {
    id: 'nhau',
    path: '/tinh-huong/di-nhau',
    roomTitle: 'Kèo nhậu cuối tuần',
    badge: 'Ăn uống cuối tuần',
    title: 'Kèo nhậu và lẩu nướng',
    desc: 'Tách riêng người không uống bia, tính nhanh tăng hai karaoke và gom về một đầu mối.',
    cta: 'Xem hướng dẫn đi nhậu',
  },
  {
    id: 'dulich',
    path: '/tinh-huong/du-lich',
    roomTitle: 'Du lịch nhóm',
    badge: 'Đi chơi nhiều ngày',
    title: 'Du lịch nhóm ba ngày hai đêm',
    desc: 'Tổng hợp nhiều người ứng tiền xe, khách sạn, ăn uống và cân đối số dư chỉ trong một bảng.',
    cta: 'Xem hướng dẫn du lịch',
  },
  {
    id: 'pickleball',
    path: '/tinh-huong/pickleball',
    roomTitle: 'Kèo Pickleball',
    badge: 'Thể thao định kỳ',
    title: 'Sân Pickleball và cầu lông',
    desc: 'Lưu sẵn danh sách đội cố định, tính chia tiền sân, tiền nước và gửi link vào nhóm chat.',
    cta: 'Xem hướng dẫn Pickleball',
  },
];

export function LandingPage({
  theme,
  onToggleTheme,
  onStartApp,
  onNavigate,
  onOpenPro,
}: LandingPageProps) {
  const prefersReduced = useReducedMotion();
  const [activeGuestId, setActiveGuestId] = useState<string>('tuan');
  const [heroQrUrl, setHeroQrUrl] = useState<string>('');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const hubBank = findBankByBin('970422');
  const popularBanks = VIETNAM_BANKS.filter((b) => b.popular);
  const activeGuest =
    HERO_GUESTS.find((g) => g.id === activeGuestId) ?? HERO_GUESTS[0];

  useEffect(() => {
    let active = true;
    try {
      const payload = buildVietQrPayload({
        bankBin: '970422',
        accountNumber: '0901234567',
        amount: activeGuest.amount,
        memo: activeGuest.memo,
      });
      generateVietQrDataUrl(payload, 180).then((url) => {
        if (active) setHeroQrUrl(url);
      });
    } catch {
      if (active) setHeroQrUrl('');
    }
    return () => {
      active = false;
    };
  }, [activeGuest]);

  const scrollRevealProps = prefersReduced
    ? {}
    : {
        initial: { opacity: 0, y: 32 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.15 },
        transition: { duration: 0.65, ease: LP_EASE },
      };

  return (
    <MarketingLayout
      currentPath="/"
      theme={theme}
      onToggleTheme={onToggleTheme}
      onNavigate={onNavigate}
    >
      {/* 1. HERO SECTION */}
      <section className="lp-hero">
          <div className="lp-container">
            <motion.div
              className="lp-hero-header"
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 20 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: { duration: 0.5, ease: LP_EASE },
              }}
            >
              <h1 className="heading-1 lp-hero-gradient">
                Chia tiền nhóm trong 30 giây
                <br />
                mà không cần tải app
              </h1>

              <p className="title-2 lp-hero-sub">
                Gom toàn bộ khoản chi về một người nhận duy nhất, tạo mã VietQR điền sẵn số
                tiền và gửi thẳng vào nhóm Zalo.
              </p>

              <button
                type="button"
                className="lp-btn-primary button-md"
                onClick={() => onStartApp()}
              >
                Bắt đầu chia tiền miễn phí
                <ArrowRight size={18} weight="bold" aria-hidden="true" />
              </button>

              <div className="lp-hero-proof">
                <p className="caption-2" style={{ color: 'var(--lp-text-muted)' }}>
                  Hỗ trợ 27 ngân hàng &amp; ví MoMo, ZaloPay · Không cần đăng nhập · Miễn phí dùng ngay
                </p>
                <div className="lp-bank-strip" aria-label="Ngân hàng hỗ trợ VietQR">
                  {popularBanks.map((bank) => (
                    <BankLogo key={bank.bin} bank={bank} size="sm" />
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Interactive Hero Product Visual */}
            <motion.div
              className="lp-hero-visual"
              aria-label="Minh họa chia tiền và quét mã VietQR trực tiếp"
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 28 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: { duration: 0.6, delay: 0.12, ease: LP_EASE },
              }}
            >
              <div className="lp-hero-visual-top">
                <div>
                  <div className="body-1">Kèo Nhậu Cuối Tuần · 5 thành viên</div>
                  <div className="caption-2" style={{ color: 'var(--lp-text-muted)' }}>
                    Tổng chi{' '}
                    <span className="lp-mono" style={{ fontWeight: 600 }}>
                      2.080.000đ
                    </span>{' '}
                    · Chọn tên bạn để xem mã VietQR
                  </div>
                </div>
                <span className="lp-pill-badge caption-3">
                  <ArrowsMerge size={14} weight="bold" aria-hidden="true" />
                  Gom về 1 người nhận: Hùng
                </span>
              </div>

              <div className="lp-guest-tabs" role="group" aria-label="Chọn thành viên xem thử">
                {HERO_GUESTS.map((guest) => {
                  const isActive = activeGuestId === guest.id;
                  return (
                    <button
                      key={guest.id}
                      type="button"
                      className={`lp-guest-tab button-sm ${isActive ? 'is-active' : ''}`}
                      onClick={() => setActiveGuestId(guest.id)}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="lp-hero-pill"
                          className="lp-guest-tab-pill"
                          transition={{ duration: 0.35, ease: LP_EASE }}
                          aria-hidden="true"
                        />
                      )}
                      {guest.name} ·{' '}
                      <span className="lp-mono">{formatVnd(guest.amount)}</span>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeGuest.id}
                  className="lp-hero-qr-grid"
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.25, ease: LP_EASE },
                  }}
                  exit={
                    prefersReduced
                      ? { opacity: 0 }
                      : { opacity: 0, y: -6, transition: { duration: 0.18, ease: LP_EASE } }
                  }
                >
                  <div style={{ display: 'grid', gap: '8px' }}>
                    <div className="caption-3" style={{ color: 'var(--lp-positive)' }}>
                      {activeGuest.note}
                    </div>
                    <div className="heading-3 lp-mono">
                      {formatVnd(activeGuest.amount)}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap',
                      }}
                    >
                      {hubBank && <BankLogo bank={hubBank} size="sm" />}
                      <span className="body-4">
                        Chuyển cho Hùng · MB Bank ·{' '}
                        <span className="lp-mono">0901234567</span>
                      </span>
                    </div>
                    <div
                      className="caption-2 lp-mono"
                      style={{ color: 'var(--lp-text-muted)' }}
                    >
                      Nội dung: {activeGuest.memo}
                    </div>
                  </div>

                  <div className="lp-qr-box">
                    {heroQrUrl ? (
                      <img
                        src={heroQrUrl}
                        alt={`Mã VietQR chuyển ${formatVnd(activeGuest.amount)} cho Hùng`}
                        width={132}
                        height={132}
                      />
                    ) : (
                      <span className="caption-3" style={{ color: '#0e0f0c' }}>
                        VietQR
                      </span>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </div>
        </section>

        {/* 2. PROBLEM -> SOLUTION SECTION */}
        <motion.section
          id="van-de"
          className="lp-section"
          {...scrollRevealProps}
        >
          <div className="lp-container">
            <div style={{ maxWidth: '680px', marginBottom: '32px', display: 'grid', gap: '12px' }}>
              <h2 className="heading-3">
                Chia tiền sau buổi đi chơi không nên rối như ma trận
              </h2>
              <p className="body-3" style={{ color: 'var(--lp-text-muted)' }}>
                Khi nhiều người cùng ứng tiền, chuyển khoản qua lại dễ nhầm số tiền và khiến
                cả nhóm ngại kiểm tra lại.
              </p>
            </div>

            <div className="lp-grid-2">
              <article className="lp-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <XCircle size={22} weight="bold" color="var(--lp-negative)" aria-hidden="true" />
                  <h3 className="heading-6">Cách cũ trên nhóm chat</h3>
                </div>
                <div className="lp-card-nested body-6" style={{ color: 'var(--lp-text-muted)' }}>
                  Bốn người ứng bốn hóa đơn khác nhau, tạo ra chín lượt chuyển khoản chéo
                  qua lại giữa các thành viên.
                </div>
                <div className="lp-card-nested body-6" style={{ color: 'var(--lp-text-muted)' }}>
                  Từng người phải tự gõ số tài khoản, tự bấm máy tính tiền bia riêng và dễ
                  chuyển nhầm số lẻ.
                </div>
              </article>

              <article className="lp-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle size={22} weight="bold" color="var(--lp-positive)" aria-hidden="true" />
                  <h3 className="heading-6">Với ChiaQR</h3>
                </div>
                <div className="lp-card-nested body-6">
                  Gom toàn bộ người cần trả về đúng một người nhận đầu mối, cắt giảm tối đa số
                  lượt chuyển khoản thừa.
                </div>
                <div className="lp-card-nested body-6">
                  Mỗi người chạm tên mình, xem rõ từng món đã tính và quét ngay mã VietQR điền
                  sẵn số tiền.
                </div>
              </article>
            </div>
          </div>
        </motion.section>

        {/* 3. BENEFITS SECTION */}
        <motion.section
          id="loi-ich"
          className="lp-section"
          {...scrollRevealProps}
        >
          <div className="lp-container">
            <div style={{ maxWidth: '680px', marginBottom: '32px', display: 'grid', gap: '12px' }}>
              <h2 className="heading-3">
                Bốn điểm giúp cả nhóm chốt tiền nhanh hơn
              </h2>
              <p className="body-3" style={{ color: 'var(--lp-text-muted)' }}>
                Thiết kế cho điện thoại ngay tại bàn ăn hoặc trên đường về nhà.
              </p>
            </div>

            <div className="lp-grid-2">
              <article className="lp-card">
                <span className="lp-icon-badge" aria-hidden="true">
                  <ArrowsMerge size={20} weight="bold" />
                </span>
                <h3 className="heading-6">Gom về một người nhận duy nhất</h3>
                <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
                  Thay vì chuyển cho ba hay bốn người khác nhau, cả nhóm chỉ chuyển về một
                  tài khoản đầu mối rồi đầu mối hoàn lại phần chênh lệch.
                </p>
              </article>

              <article className="lp-card">
                <span className="lp-icon-badge" aria-hidden="true">
                  <QrCode size={20} weight="bold" />
                </span>
                <h3 className="heading-6">Quét mã VietQR điền sẵn số tiền</h3>
                <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
                  Hỗ trợ 27 ngân hàng và ví MoMo, ZaloPay kèm bộ chọn logo trực quan và tính năng tải ảnh QR sẵn có
                  để tự động nhận diện số tài khoản.
                </p>
              </article>

              <article className="lp-card">
                <span className="lp-icon-badge" aria-hidden="true">
                  <Receipt size={20} weight="bold" />
                </span>
                <h3 className="heading-6">Minh bạch từng món cho từng người</h3>
                <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
                  Tách riêng người không uống bia, chia theo hệ số 1x hoặc 0.5x và hiển thị
                  bảng giải thích chi tiết từng khoản khi bạn bè mở link.
                </p>
              </article>

              <article className="lp-card">
                <span className="lp-icon-badge" aria-hidden="true">
                  <UsersThree size={20} weight="bold" />
                </span>
                <h3 className="heading-6">Mời bạn bè tự điền khoản đã ứng</h3>
                <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
                  Gửi link mời phòng để bạn bè tự chọn tên, nhập khoản đã trả trước và gộp
                  ngược lại chỉ bằng một thao tác dán link.
                </p>
              </article>
            </div>
          </div>
        </motion.section>

        {/* 4. MANDATORY TAGLINE REVEAL SECTION (B11) */}
        <TaglineReveal text="Đi chơi với bạn bè để vui, không phải để ngồi cộng hóa đơn đến khuya và ngại nhắc nhau trả tiền." />

        {/* 5. HOW IT WORKS SECTION */}
        <motion.section
          id="cach-dung"
          className="lp-section"
          {...scrollRevealProps}
        >
          <div className="lp-container">
            <div style={{ maxWidth: '680px', marginBottom: '32px', display: 'grid', gap: '12px' }}>
              <h2 className="heading-3">Ba bước từ hóa đơn đến mã QR</h2>
              <p className="body-3" style={{ color: 'var(--lp-text-muted)' }}>
                Không cần tạo tài khoản. Toàn bộ phiên chia tiền được nén gọn vào đường dẫn
                gửi qua Zalo.
              </p>
            </div>

            <div className="lp-grid-3">
              <article className="lp-card">
                <span className="caption-3 lp-mono" style={{ color: 'var(--lp-positive)' }}>
                  BƯỚC 01
                </span>
                <h3 className="heading-6">Tạo phòng và chọn ngân hàng</h3>
                <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
                  Đặt tên buổi đi chơi, thêm danh sách bạn bè và chọn logo ngân hàng hoặc tải
                  ảnh QR sẵn có của người nhận.
                </p>
              </article>

              <article className="lp-card">
                <span className="caption-3 lp-mono" style={{ color: 'var(--lp-positive)' }}>
                  BƯỚC 02
                </span>
                <h3 className="heading-6">Nhập khoản chi hoặc mời bạn điền</h3>
                <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
                  Thêm hóa đơn ăn uống, vé xe, tiền sân. Gắn riêng người tham gia cho các món
                  như bia hoặc đồ uống.
                </p>
              </article>

              <article className="lp-card">
                <span className="caption-3 lp-mono" style={{ color: 'var(--lp-positive)' }}>
                  BƯỚC 03
                </span>
                <h3 className="heading-6">Gửi một link vào nhóm Zalo</h3>
                <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
                  Mỗi người mở link, chạm vào thẻ tên của mình để xem số tiền cần chuyển và
                  quét mã VietQR ngay trên màn hình.
                </p>
              </article>
            </div>
          </div>
        </motion.section>

        {/* 6. SCENARIOS & TRANSPARENT PRICING */}
        <motion.section
          id="tinh-huong"
          className="lp-section"
          {...scrollRevealProps}
        >
          <div className="lp-container" style={{ display: 'grid', gap: '64px' }}>
            <div>
              <div style={{ maxWidth: '680px', marginBottom: '32px', display: 'grid', gap: '12px' }}>
                <h2 className="heading-3">Dùng thử ngay với tình huống thực tế</h2>
                <p className="body-3" style={{ color: 'var(--lp-text-muted)' }}>
                  Chạm vào một mẫu bên dưới để mở ngay bảng chia tiền tương ứng.
                </p>
              </div>

              <div className="lp-grid-3">
                {SCENARIOS.map((item) => (
                  <a
                    key={item.id}
                    href={item.path}
                    className="lp-scenario-card"
                    style={{ textDecoration: 'none' }}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                      e.preventDefault();
                      onNavigate(item.path);
                    }}
                  >
                    <div style={{ display: 'grid', gap: '8px' }}>
                      <span className="caption-3" style={{ color: 'var(--lp-positive)' }}>
                        {item.badge}
                      </span>
                      <span className="heading-6">{item.title}</span>
                      <span className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
                        {item.desc}
                      </span>
                    </div>
                    <span
                      className="button-sm"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                    >
                      {item.cta}
                      <ArrowRight size={16} weight="bold" aria-hidden="true" />
                    </span>
                  </a>
                ))}
              </div>
            </div>

            <div>
              <div style={{ maxWidth: '680px', marginBottom: '32px', display: 'grid', gap: '12px' }}>
                <h2 className="heading-3">Miễn phí toàn bộ phần chia tiền</h2>
                <p className="body-3" style={{ color: 'var(--lp-text-muted)' }}>
                  Chỉ nâng cấp Pro một lần duy nhất nếu bạn hay tổ chức cho đội thể thao hoặc
                  cần tách VAT, phí phục vụ.
                </p>
              </div>

              <div className="lp-grid-2">
                <article className="lp-card">
                  <div className="caption-3" style={{ color: 'var(--lp-text-muted)' }}>
                    BẢN TIÊU CHUẨN
                  </div>
                  <div className="heading-4 lp-mono">0đ mãi mãi</div>
                  <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
                    Chia tiền không giới hạn nhóm, thuật toán gom một người nhận, mã VietQR cho
                    27 ngân hàng và ví MoMo, ZaloPay, lưu 1 đội và 2 sự kiện trên trình duyệt.
                  </p>
                  <button
                    type="button"
                    className="lp-btn-outline button-sm"
                    onClick={() => onStartApp()}
                  >
                    Dùng ngay miễn phí
                  </button>
                </article>

                <article className="lp-card lp-pricing-pro">
                  <div className="caption-3" style={{ color: 'var(--lp-positive)' }}>
                    CHIAQR PRO
                  </div>
                  <div className="heading-4 lp-mono">49.000đ trả một lần</div>
                  <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
                    Lưu đội và lịch sử sự kiện không giới hạn, xuất ảnh PNG tổng kết bỏ
                    watermark và tách riêng VAT, phí phục vụ, tiền tip.
                  </p>
                  <button
                    type="button"
                    className="lp-btn-primary button-sm"
                    onClick={onOpenPro}
                  >
                    Xem chi tiết Pro 49.000đ
                  </button>
                </article>
              </div>
            </div>
          </div>
        </motion.section>

        {/* 7. FAQ SECTION */}
        <motion.section
          id="hoi-dap"
          className="lp-section"
          {...scrollRevealProps}
        >
          <div className="lp-container">
            <div
              style={{
                maxWidth: '680px',
                marginInline: 'auto',
                marginBottom: '32px',
                textAlign: 'center',
                display: 'grid',
                gap: '12px',
              }}
            >
              <h2 className="heading-3">Câu hỏi thường gặp</h2>
              <p className="body-3" style={{ color: 'var(--lp-text-muted)' }}>
                Giải đáp nhanh về cách tính tiền, mã VietQR và quyền riêng tư dữ liệu.
              </p>
            </div>

            <div className="lp-faq-list">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.q} className="lp-faq-item">
                    <button
                      type="button"
                      className="lp-faq-trigger body-1"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    >
                      <span>{item.q}</span>
                      <Plus
                        size={18}
                        weight="bold"
                        className={`lp-faq-icon ${isOpen ? 'is-open' : ''}`}
                        aria-hidden="true"
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                          animate={{
                            opacity: 1,
                            y: 0,
                            transition: { duration: 0.25, ease: LP_EASE },
                          }}
                          exit={
                            prefersReduced
                              ? { opacity: 0 }
                              : { opacity: 0, y: -4, transition: { duration: 0.18, ease: LP_EASE } }
                          }
                          className="lp-faq-answer body-6"
                        >
                          {item.a}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.section>

        {/* 8. RISK REVERSAL & FINAL CTA */}
        <motion.section
          className="lp-section"
          style={{ paddingTop: '32px' }}
          {...scrollRevealProps}
        >
          <div className="lp-container">
            <div className="lp-final-cta">
              <h2 className="heading-3" style={{ maxWidth: '680px' }}>
                Sẵn sàng chốt hóa đơn cuối tuần gọn trong một link?
              </h2>
              <p
                className="body-3"
                style={{ maxWidth: '580px', color: 'var(--lp-text-muted)' }}
              >
                Dùng miễn phí toàn bộ tính năng chia tiền và tạo mã VietQR. Không cần thẻ,
                không tạo tài khoản, dữ liệu nằm ngay trên thiết bị của bạn.
              </p>
              <button
                type="button"
                className="lp-btn-primary button-md"
                onClick={() => onStartApp()}
              >
                Bắt đầu chia tiền miễn phí
                <ArrowRight size={18} weight="bold" aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.section>
    </MarketingLayout>
  );
}
