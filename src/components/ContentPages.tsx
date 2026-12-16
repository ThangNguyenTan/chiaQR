import {
  ArrowLeft,
  ArrowRight,
  ArrowsMerge,
  CheckCircle,
  QrCode,
  Receipt,
  ShieldCheck,
  UsersThree,
  XCircle,
} from '@phosphor-icons/react';
import { USE_CASE_PAGES, type UseCasePageData } from '../data/seoPages';
import type { ThemeMode } from '../lib/theme';
import { MarketingLayout } from './MarketingLayout';

interface BasePageProps {
  currentPath: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (path: string, options?: { wizardTitle?: string }) => void;
}

function handleNav(
  e: React.MouseEvent<HTMLAnchorElement>,
  onNavigate: BasePageProps['onNavigate'],
  path: string,
  options?: { wizardTitle?: string },
) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  onNavigate(path, options);
}

export function GuidePage({
  currentPath,
  theme,
  onToggleTheme,
  onNavigate,
}: BasePageProps) {
  return (
    <MarketingLayout
      currentPath={currentPath}
      theme={theme}
      onToggleTheme={onToggleTheme}
      onNavigate={onNavigate}
    >
      <section className="lp-section" style={{ paddingTop: '48px' }}>
        <div className="lp-container" style={{ display: 'grid', gap: '48px' }}>
          <div style={{ maxWidth: '680px', display: 'grid', gap: '16px' }}>
            <div className="lp-breadcrumb caption-2">
              <a href="/" onClick={(e) => handleNav(e, onNavigate, '/')}>
                Trang chủ
              </a>
              <span aria-hidden="true">/</span>
              <span>Hướng dẫn</span>
            </div>
            <h1 className="heading-2 lp-hero-gradient">
              Hướng dẫn chia tiền nhóm và tạo mã VietQR trong 30 giây
            </h1>
            <p className="title-2" style={{ color: 'var(--lp-text-muted)' }}>
              Quy trình ba bước giúp cả nhóm chốt hóa đơn công bằng, gom về đúng một người
              nhận và gửi link quét QR thẳng vào nhóm Zalo.
            </p>
            <div>
              <a
                href="/tao-phong"
                className="lp-btn-primary button-md"
                onClick={(e) => handleNav(e, onNavigate, '/tao-phong')}
              >
                Tạo phòng chia tiền ngay
                <ArrowRight size={18} weight="bold" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lp-grid-3">
            <article className="lp-card">
              <span className="lp-icon-badge" aria-hidden="true">
                <UsersThree size={20} weight="bold" />
              </span>
              <span className="caption-3 lp-mono" style={{ color: 'var(--lp-positive)' }}>
                BƯỚC 01
              </span>
              <h2 className="heading-6">Tạo phòng và thêm thành viên</h2>
              <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
                Đặt tên buổi đi chơi và thêm tên các thành viên. Bạn có thể chọn logo ngân
                hàng hoặc tải trực tiếp ảnh QR ngân hàng sẵn có để ChiaQR tự động đọc số
                tài khoản.
              </p>
            </article>

            <article className="lp-card">
              <span className="lp-icon-badge" aria-hidden="true">
                <Receipt size={20} weight="bold" />
              </span>
              <span className="caption-3 lp-mono" style={{ color: 'var(--lp-positive)' }}>
                BƯỚC 02
              </span>
              <h2 className="heading-6">Nhập khoản chi hoặc mời bạn điền</h2>
              <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
                Ghi lại từng hóa đơn ăn uống, tiền sân, tiền xe. Với món riêng như bia,
                chỉ cần chọn đúng người uống hoặc dùng chế độ hệ số 1x và 0.5x.
              </p>
            </article>

            <article className="lp-card">
              <span className="lp-icon-badge" aria-hidden="true">
                <QrCode size={20} weight="bold" />
              </span>
              <span className="caption-3 lp-mono" style={{ color: 'var(--lp-positive)' }}>
                BƯỚC 03
              </span>
              <h2 className="heading-6">Gửi một link vào nhóm Zalo</h2>
              <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
                ChiaQR tự gom mọi khoản cần trả về một đầu mối duy nhất. Bạn bè mở link,
                chạm tên mình để quét mã VietQR điền sẵn số tiền và nội dung.
              </p>
            </article>
          </div>

          <div className="lp-grid-2">
            <article className="lp-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ArrowsMerge size={20} weight="bold" color="var(--lp-positive)" aria-hidden="true" />
                <h2 className="heading-6">Thuật toán một người nhận hoạt động thế nào?</h2>
              </div>
              <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
                Thay vì để người này chuyển 50.000đ cho A rồi chuyển thêm 70.000đ cho B,
                ChiaQR chọn một người nhận đầu mối (mặc định là người ứng nhiều nhất) để
                tất cả thành viên đang âm chuyển đúng một lần về đầu mối đó.
              </p>
            </article>

            <article className="lp-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={20} weight="bold" color="var(--lp-positive)" aria-hidden="true" />
                <h2 className="heading-6">Mẹo gửi link để bạn bè tự điền khoản</h2>
              </div>
              <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
                Nếu có nhiều người ở xa cùng ứng tiền, bấm Mời bạn nhập khoản và gửi link
                vào nhóm. Bạn bè tự điền hóa đơn của họ rồi gửi link phản hồi lại để chủ
                phòng gộp vào bảng tính.
              </p>
            </article>
          </div>

          <div>
            <h2 className="heading-5" style={{ marginBottom: '16px' }}>
              Xem hướng dẫn theo từng tình huống
            </h2>
            <div className="lp-grid-2">
              {USE_CASE_PAGES.map((u) => (
                <a
                  key={u.slug}
                  href={u.path}
                  className="lp-scenario-card"
                  style={{ textDecoration: 'none' }}
                  onClick={(e) => handleNav(e, onNavigate, u.path)}
                >
                  <div style={{ display: 'grid', gap: '4px' }}>
                    <span className="caption-3" style={{ color: 'var(--lp-positive)' }}>
                      {u.badge}
                    </span>
                    <span className="heading-6">{u.headline}</span>
                  </div>
                  <span
                    className="button-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    Xem chi tiết
                    <ArrowRight size={15} weight="bold" aria-hidden="true" />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}

interface PricingPageProps extends BasePageProps {
  onOpenPro: () => void;
}

export function PricingPage({
  currentPath,
  theme,
  onToggleTheme,
  onNavigate,
  onOpenPro,
}: PricingPageProps) {
  return (
    <MarketingLayout
      currentPath={currentPath}
      theme={theme}
      onToggleTheme={onToggleTheme}
      onNavigate={onNavigate}
    >
      <section className="lp-section" style={{ paddingTop: '48px' }}>
        <div className="lp-container" style={{ display: 'grid', gap: '48px' }}>
          <div style={{ maxWidth: '680px', display: 'grid', gap: '16px' }}>
            <div className="lp-breadcrumb caption-2">
              <a href="/" onClick={(e) => handleNav(e, onNavigate, '/')}>
                Trang chủ
              </a>
              <span aria-hidden="true">/</span>
              <span>Bảng giá</span>
            </div>
            <h1 className="heading-2 lp-hero-gradient">
              Miễn phí toàn bộ phần chia tiền. Pro chỉ 49.000đ trả một lần.
            </h1>
            <p className="title-2" style={{ color: 'var(--lp-text-muted)' }}>
              Không thu phí hàng tháng, không quảng cáo làm phiền và không bắt buộc đăng
              nhập tài khoản.
            </p>
          </div>

          <div className="lp-grid-2">
            <article className="lp-card">
              <span className="caption-3" style={{ color: 'var(--lp-text-muted)' }}>
                BẢN TIÊU CHUẨN
              </span>
              <h2 className="heading-4 lp-mono">0đ mãi mãi</h2>
              <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
                Đầy đủ công cụ chia tiền nhóm cho đi nhậu, ăn trưa và du lịch cuối tuần.
              </p>
              <div className="lp-card-nested body-6">
                Chia tiền không giới hạn nhóm và số lượng thành viên
              </div>
              <div className="lp-card-nested body-6">
                Tối ưu gom về 1 người nhận và tạo mã VietQR cho 27 ngân hàng &amp; ví MoMo, ZaloPay
              </div>
              <div className="lp-card-nested body-6">
                Tải ảnh QR ngân hàng sẵn có để tự điền số tài khoản
              </div>
              <div className="lp-card-nested body-6">
                Lưu tối đa 1 đội (6 người) và 2 sự kiện trên trình duyệt
              </div>
              <a
                href="/tao-phong"
                className="lp-btn-outline button-sm"
                onClick={(e) => handleNav(e, onNavigate, '/tao-phong')}
              >
                Bắt đầu dùng miễn phí
              </a>
            </article>

            <article className="lp-card lp-pricing-pro">
              <span className="caption-3" style={{ color: 'var(--lp-positive)' }}>
                CHIAQR PRO
              </span>
              <h2 className="heading-4 lp-mono">49.000đ trọn đời</h2>
              <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
                Dành cho trưởng nhóm thể thao, hội văn phòng và người hay đi chơi đông.
              </p>
              <div className="lp-card-nested body-6">
                Bao gồm toàn bộ tính năng miễn phí ở cột bên cạnh
              </div>
              <div className="lp-card-nested body-6">
                Lưu không giới hạn danh sách đội cố định và lịch sử sự kiện
              </div>
              <div className="lp-card-nested body-6">
                Tách riêng thuế VAT, phí phục vụ và tiền tip cho từng hóa đơn
              </div>
              <div className="lp-card-nested body-6">
                Xuất ảnh PNG tổng kết bỏ dòng watermark và sao lưu JSON
              </div>
              <button
                type="button"
                className="lp-btn-primary button-sm"
                onClick={onOpenPro}
              >
                Mở khóa ChiaQR Pro 49.000đ
              </button>
            </article>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}

export function LegalPage({
  currentPath,
  theme,
  onToggleTheme,
  onNavigate,
}: BasePageProps) {
  return (
    <MarketingLayout
      currentPath={currentPath}
      theme={theme}
      onToggleTheme={onToggleTheme}
      onNavigate={onNavigate}
    >
      <section className="lp-section" style={{ paddingTop: '48px' }}>
        <div className="lp-container" style={{ maxWidth: '760px', display: 'grid', gap: '32px' }}>
          <div style={{ display: 'grid', gap: '12px' }}>
            <div className="lp-breadcrumb caption-2">
              <a href="/" onClick={(e) => handleNav(e, onNavigate, '/')}>
                Trang chủ
              </a>
              <span aria-hidden="true">/</span>
              <span>Chính sách &amp; Điều khoản</span>
            </div>
            <h1 className="heading-2 lp-hero-gradient">
              Chính sách bảo mật và Điều khoản sử dụng
            </h1>
          </div>

          <article className="lp-card">
            <h2 className="heading-6">1. Lưu trữ dữ liệu cục bộ trên trình duyệt</h2>
            <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
              ChiaQR hoạt động hoàn toàn phía trình duyệt. Tên thành viên, danh sách khoản
              chi, lịch sử đội và thông tin ngân hàng nhận tiền được lưu trực tiếp trong
              localStorage trên thiết bị của bạn. ChiaQR không thu thập hay lưu trữ dữ liệu
              hóa đơn của bạn lên máy chủ bên thứ ba.
            </p>
          </article>

          <article className="lp-card">
            <h2 className="heading-6">2. Cơ chế chia sẻ qua đường dẫn</h2>
            <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
              Khi bạn sao chép đường dẫn chia sẻ hoặc đường dẫn mời bạn bè, dữ liệu phiên
              chia tiền được nén trực tiếp vào phần tham số trên URL để người nhận mở xem
              ngay trên trình duyệt của họ.
            </p>
          </article>

          <article className="lp-card">
            <h2 className="heading-6">3. Điều khoản sử dụng mã VietQR</h2>
            <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
              ChiaQR tạo mã QR theo chuẩn EMVCo NAPAS 247 dựa trên ngân hàng, số tài khoản
              và số tiền bạn nhập. Người chuyển tiền cần kiểm tra lại đúng tên chủ tài
              khoản và số tiền hiển thị trên ứng dụng ngân hàng trước khi xác nhận giao
              dịch.
            </p>
          </article>

          <div>
            <a
              href="/tao-phong"
              className="lp-btn-primary button-md"
              onClick={(e) => handleNav(e, onNavigate, '/tao-phong')}
            >
              Tạo phòng chia tiền ngay
              <ArrowRight size={18} weight="bold" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}

interface UseCasePageProps extends BasePageProps {
  useCase: UseCasePageData;
}

export function UseCasePage({
  useCase,
  currentPath,
  theme,
  onToggleTheme,
  onNavigate,
}: UseCasePageProps) {
  const otherCases = USE_CASE_PAGES.filter((u) => u.slug !== useCase.slug);

  return (
    <MarketingLayout
      currentPath={currentPath}
      theme={theme}
      onToggleTheme={onToggleTheme}
      onNavigate={onNavigate}
    >
      <section className="lp-section" style={{ paddingTop: '48px' }}>
        <div className="lp-container" style={{ display: 'grid', gap: '48px' }}>
          <div style={{ maxWidth: '680px', display: 'grid', gap: '16px' }}>
            <div className="lp-breadcrumb caption-2">
              <a href="/" onClick={(e) => handleNav(e, onNavigate, '/')}>
                Trang chủ
              </a>
              <span aria-hidden="true">/</span>
              <span>{useCase.badge}</span>
            </div>
            <h1 className="heading-2 lp-hero-gradient">{useCase.headline}</h1>
            <p className="title-2" style={{ color: 'var(--lp-text-muted)' }}>
              {useCase.subheadline}
            </p>
            <div>
              <a
                href="/tao-phong"
                className="lp-btn-primary button-md"
                onClick={(e) =>
                  handleNav(e, onNavigate, '/tao-phong', { wizardTitle: useCase.roomTitle })
                }
              >
                Tạo phòng {useCase.roomTitle} ngay
                <ArrowRight size={18} weight="bold" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lp-grid-2">
            <article className="lp-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <XCircle size={20} weight="bold" color="var(--lp-negative)" aria-hidden="true" />
                <h2 className="heading-6">Vấn đề thường gặp</h2>
              </div>
              {useCase.painPoints.map((pt) => (
                <div
                  key={pt}
                  className="lp-card-nested body-6"
                  style={{ color: 'var(--lp-text-muted)' }}
                >
                  {pt}
                </div>
              ))}
            </article>

            <article className="lp-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle size={20} weight="bold" color="var(--lp-positive)" aria-hidden="true" />
                <h2 className="heading-6">Cách ChiaQR giải quyết</h2>
              </div>
              {useCase.solutions.map((sol) => (
                <div key={sol} className="lp-card-nested body-6">
                  {sol}
                </div>
              ))}
            </article>
          </div>

          <div className="lp-card">
            <h2 className="heading-5">{useCase.exampleTitle}</h2>
            <div className="lp-table-wrap">
              <table className="lp-table body-6">
                <thead>
                  <tr>
                    <th>Khoản chi</th>
                    <th>Người ứng</th>
                    <th>Cách chia</th>
                    <th style={{ textAlign: 'right' }}>Số tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {useCase.exampleRows.map((row) => (
                    <tr key={row.item}>
                      <td className="body-4">{row.item}</td>
                      <td>{row.payer}</td>
                      <td style={{ color: 'var(--lp-text-muted)' }}>{row.splitRule}</td>
                      <td className="lp-mono" style={{ textAlign: 'right', fontWeight: 600 }}>
                        {row.amount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ display: 'grid', gap: '16px' }}>
            <h2 className="heading-5">Câu hỏi thường gặp</h2>
            <div className="lp-grid-2">
              {useCase.faqs.map((faq) => (
                <article key={faq.q} className="lp-card">
                  <h3 className="heading-6">{faq.q}</h3>
                  <p className="body-6" style={{ color: 'var(--lp-text-muted)' }}>
                    {faq.a}
                  </p>
                </article>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gap: '16px' }}>
            <h2 className="heading-5">Các tình huống chia tiền khác</h2>
            <div className="lp-grid-3">
              {otherCases.map((item) => (
                <a
                  key={item.slug}
                  href={item.path}
                  className="lp-scenario-card"
                  style={{ textDecoration: 'none' }}
                  onClick={(e) => handleNav(e, onNavigate, item.path)}
                >
                  <div style={{ display: 'grid', gap: '6px' }}>
                    <span className="caption-3" style={{ color: 'var(--lp-positive)' }}>
                      {item.badge}
                    </span>
                    <span className="heading-6">{item.roomTitle}</span>
                  </div>
                  <span
                    className="button-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    Xem hướng dẫn
                    <ArrowRight size={15} weight="bold" aria-hidden="true" />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}

export function NotFoundPage({
  currentPath,
  theme,
  onToggleTheme,
  onNavigate,
}: BasePageProps) {
  return (
    <MarketingLayout
      currentPath={currentPath}
      theme={theme}
      onToggleTheme={onToggleTheme}
      onNavigate={onNavigate}
    >
      <section className="lp-section">
        <div className="lp-container">
          <div className="lp-final-cta">
            <span className="caption-3 lp-mono" style={{ color: 'var(--lp-positive)' }}>
              LỖI 404
            </span>
            <h1 className="heading-2">Không tìm thấy trang bạn yêu cầu</h1>
            <p className="body-3" style={{ maxWidth: '520px', color: 'var(--lp-text-muted)' }}>
              Đường dẫn này không tồn tại hoặc đã thay đổi. Bạn có thể quay về trang chủ
              hoặc tạo ngay một phòng chia tiền mới.
            </p>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
              <a
                href="/"
                className="lp-btn-outline button-md"
                onClick={(e) => handleNav(e, onNavigate, '/')}
              >
                <ArrowLeft size={18} weight="bold" aria-hidden="true" />
                Về trang chủ
              </a>
              <a
                href="/tao-phong"
                className="lp-btn-primary button-md"
                onClick={(e) => handleNav(e, onNavigate, '/tao-phong')}
              >
                Tạo phòng chia tiền
                <ArrowRight size={18} weight="bold" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
