import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '..', 'dist');
const templatePath = path.join(distDir, 'index.html');

if (!fs.existsSync(templatePath)) {
  console.error('dist/index.html not found. Run vite build first.');
  process.exit(1);
}

const template = fs.readFileSync(templatePath, 'utf8');
const ORIGIN = 'https://chiaqr.vn';

const ROUTES = [
  {
    path: '/',
    title: 'ChiaQR: Chia tiền nhóm trong 30 giây và tạo mã VietQR tự động',
    description:
      'Gom toàn bộ khoản chi về một người nhận duy nhất, tạo mã VietQR điền sẵn số tiền cho 27 ngân hàng và ví MoMo, ZaloPay rồi gửi thẳng vào nhóm Zalo.',
    heading: 'Chia tiền nhóm trong 30 giây mà không cần tải app',
    summary:
      'Gom toàn bộ khoản chi về một người nhận duy nhất, tạo mã VietQR điền sẵn số tiền và gửi thẳng vào nhóm Zalo.',
  },
  {
    path: '/tao-phong',
    title: 'Tạo phòng chia tiền mới trong 4 bước | ChiaQR',
    description:
      'Thiết lập phòng chia tiền mới cho nhóm đi chơi, gắn ngân hàng hoặc tải ảnh QR sẵn có và mời bạn bè tự nhập khoản chi.',
    heading: 'Tạo phòng chia tiền mới',
    summary: 'Thiết lập tên buổi đi chơi, thông tin chủ phòng, danh sách thành viên và khoản chi đầu tiên.',
  },
  {
    path: '/chia-tien',
    title: 'Bảng tính chia tiền nhóm & Tạo mã VietQR | ChiaQR',
    description:
      'Nhập thành viên, khoản chi và xem ngay phương án chuyển khoản tối ưu một người nhận kèm mã VietQR.',
    heading: 'Bảng tính chia tiền nhóm ChiaQR',
    summary: 'Thêm thành viên, nhập hóa đơn và xuất mã VietQR cho từng người chỉ trong 30 giây.',
  },
  {
    path: '/huong-dan',
    title: 'Hướng dẫn chia tiền nhóm và quét mã VietQR trên Zalo | ChiaQR',
    description:
      'Hướng dẫn chi tiết 3 bước chia tiền nhóm không cần cài app: tạo phòng, tách người không uống bia, quét ảnh QR ngân hàng và gửi link Zalo.',
    heading: 'Hướng dẫn chia tiền nhóm và tạo mã VietQR',
    summary: 'Quy trình 3 bước chia tiền nhóm công bằng và tối ưu về 1 người nhận duy nhất.',
  },
  {
    path: '/bang-gia',
    title: 'Bảng giá ChiaQR Miễn phí 0đ & ChiaQR Pro 49.000đ trọn đời',
    description:
      'Dùng miễn phí toàn bộ tính năng chia tiền và tạo mã VietQR. Nâng cấp ChiaQR Pro 49.000đ trả một lần để lưu đội không giới hạn và tách VAT.',
    heading: 'Bảng giá ChiaQR minh bạch, không thu phí định kỳ',
    summary: 'Miễn phí 0đ mãi mãi cho chia tiền nhóm và VietQR. ChiaQR Pro 49.000đ trả một lần trọn đời.',
  },
  {
    path: '/chinh-sach',
    title: 'Chính sách bảo mật & Điều khoản sử dụng | ChiaQR',
    description:
      'Thông tin về cơ chế lưu dữ liệu cục bộ trên trình duyệt, bảo mật số tài khoản và điều khoản sử dụng công cụ ChiaQR.',
    heading: 'Chính sách bảo mật và Điều khoản sử dụng',
    summary: 'ChiaQR lưu dữ liệu cục bộ trên trình duyệt và nén vào đường dẫn chia sẻ.',
  },
  {
    path: '/tinh-huong/di-nhau',
    title: 'Chia tiền đi nhậu, lẩu nướng & tách riêng tiền bia | ChiaQR',
    description:
      'Cách chia tiền đi nhậu, ăn lẩu công bằng trên điện thoại. Tách riêng người không uống bia, gom về 1 người nhận duy nhất và tạo mã VietQR tự động.',
    heading: 'Chia tiền đi nhậu công bằng cho cả người uống bia và không uống',
    summary: 'Tách riêng hóa đơn bia, tăng hai karaoke và gom về một tài khoản nhận duy nhất.',
  },
  {
    path: '/tinh-huong/du-lich',
    title: 'Chia tiền du lịch nhóm nhiều ngày minh bạch & tạo VietQR | ChiaQR',
    description:
      'Tổng hợp chi phí du lịch nhóm nhiều người ứng trước: homestay, vé xe, ăn uống. Tự động bù trừ số dư, giảm tối đa lượt chuyển khoản và xuất mã VietQR.',
    heading: 'Chia tiền du lịch nhóm nhiều ngày mà không cần lập file Excel',
    summary: 'Mỗi thành viên tự điền khoản đã ứng và ChiaQR cân đối số dư toàn chuyến đi.',
  },
  {
    path: '/tinh-huong/pickleball',
    title: 'Chia tiền sân Pickleball, cầu lông theo buổi & lưu đội | ChiaQR',
    description:
      'Tính tiền thuê sân Pickleball, cầu lông, tiền bóng và nước uống sau mỗi buổi đánh. Lưu sẵn danh sách đội cố định và gửi mã VietQR vào nhóm chat.',
    heading: 'Chốt tiền sân Pickleball và cầu lông ngay tại sân trong 30 giây',
    summary: 'Lưu sẵn danh sách đội cố định và theo dõi tiến độ chuyển khoản sau mỗi buổi đánh.',
  },
  {
    path: '/tinh-huong/nha-tro',
    title: 'Chia tiền nhà trọ, điện nước, internet hàng tháng | ChiaQR',
    description:
      'Chia tiền phòng trọ, điện nước, internet và đồ dùng chung cuối tháng rõ ràng cho bạn cùng phòng. Tự động bù trừ khoản ứng trước và tạo mã VietQR.',
    heading: 'Chia tiền nhà trọ, điện nước và quỹ phòng cuối tháng rõ ràng',
    summary: 'Gom tiền phòng, điện nước và hóa đơn chung cuối tháng về một bảng đối chiếu minh bạch.',
  },
];

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

for (const route of ROUTES) {
  const canonical = `${ORIGIN}${route.path}`;
  let html = template;

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(route.title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta name="description" content="${escapeHtml(route.description)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/,
    `<meta property="og:title" content="${escapeHtml(route.title)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/,
    `<meta property="og:description" content="${escapeHtml(route.description)}" />`,
  );

  const extraHead = `<link rel="canonical" href="${canonical}" />\n    <meta property="og:url" content="${canonical}" />\n  </head>`;
  html = html.replace('</head>', extraHead);

  const navLinks = ROUTES.map(
    (r) => `<a href="${r.path}">${escapeHtml(r.heading)}</a>`,
  ).join(' ');
  const fallbackBody = `<div id="root"><main style="max-width:720px;margin:48px auto;padding:0 16px;font-family:sans-serif"><h1>${escapeHtml(
    route.heading,
  )}</h1><p>${escapeHtml(route.summary)}</p><nav aria-label="Trang ChiaQR">${navLinks}</nav></main></div>`;
  html = html.replace('<div id="root"></div>', fallbackBody);

  const outFile =
    route.path === '/'
      ? path.join(distDir, 'index.html')
      : path.join(distDir, route.path.slice(1), 'index.html');

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, html, 'utf8');
}

console.log(`Pre-rendered ${ROUTES.length} static SEO routes into dist/.`);
