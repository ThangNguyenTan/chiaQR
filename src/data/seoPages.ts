export interface SeoRouteMeta {
  path: string;
  title: string;
  description: string;
  heading: string;
  indexable: boolean;
}

export interface UseCasePageData {
  slug: 'di-nhau' | 'du-lich' | 'pickleball' | 'nha-tro';
  path: string;
  badge: string;
  roomTitle: string;
  title: string;
  description: string;
  headline: string;
  subheadline: string;
  painPoints: string[];
  solutions: string[];
  exampleTitle: string;
  exampleRows: Array<{ item: string; payer: string; splitRule: string; amount: string }>;
  faqs: Array<{ q: string; a: string }>;
}

export const USE_CASE_PAGES: UseCasePageData[] = [
  {
    slug: 'di-nhau',
    path: '/tinh-huong/di-nhau',
    badge: 'Ăn uống cuối tuần',
    roomTitle: 'Kèo nhậu cuối tuần',
    title: 'Chia tiền đi nhậu, lẩu nướng & tách riêng tiền bia | ChiaQR',
    description:
      'Cách chia tiền đi nhậu, ăn lẩu công bằng trên điện thoại. Tách riêng người không uống bia, gom về 1 người nhận duy nhất và tạo mã VietQR tự động.',
    headline: 'Chia tiền đi nhậu công bằng cho cả người uống bia và không uống',
    subheadline:
      'Tách riêng hóa đơn bia, tăng hai karaoke và gom toàn bộ về một tài khoản nhận duy nhất chỉ trong 30 giây.',
    painPoints: [
      'Người chỉ uống trà đá hoặc nước ngọt phải chia đều tiền bia thùng với cả bàn.',
      'Một người trả tiền lẩu, người khác trả tiền tăng hai karaoke nên phải chuyển khoản qua lại nhiều lần.',
      'Cuối buổi ai cũng ngà ngà, ngồi cộng bill và gõ số tài khoản rất dễ chuyển nhầm.',
    ],
    solutions: [
      'Gắn riêng danh sách người uống bia cho món bia và giữ đồ ăn chia đều cho cả nhóm.',
      'Thuật toán một người nhận gom tất cả phần thiếu về đúng một đầu mối duy nhất.',
      'Mỗi người mở link Zalo, chạm vào tên mình để quét mã VietQR điền sẵn số tiền chính xác.',
    ],
    exampleTitle: 'Ví dụ chia một kèo nhậu 5 người',
    exampleRows: [
      { item: 'Mồi nhậu và lẩu thái', payer: 'Hùng', splitRule: 'Chia đều 5 người', amount: '1.450.000đ' },
      { item: 'Bia Tiger (3 người uống)', payer: 'Minh', splitRule: 'Chỉ Hùng, Minh, Tuấn', amount: '540.000đ' },
      { item: 'Nước ngọt và trà đá', payer: 'Hùng', splitRule: 'Chỉ Lan và Vy', amount: '90.000đ' },
    ],
    faqs: [
      {
        q: 'Làm sao tách tiền bia riêng trên ChiaQR?',
        a: 'Khi thêm khoản chi bia, bạn chạm vào nút Tách tiền bia hoặc chọn đúng những người có uống trong danh sách tham gia. Những người còn lại tự động tính 0đ cho khoản đó.',
      },
      {
        q: 'Nếu tăng 1 và tăng 2 do hai người khác nhau trả thì sao?',
        a: 'Bạn nhập cả hai khoản vào cùng một phòng. ChiaQR tự bù trừ công nợ giữa hai người ứng tiền và chỉ tạo các lượt chuyển về một đầu mối duy nhất.',
      },
    ],
  },
  {
    slug: 'du-lich',
    path: '/tinh-huong/du-lich',
    badge: 'Đi chơi nhiều ngày',
    roomTitle: 'Du lịch nhóm',
    title: 'Chia tiền du lịch nhóm nhiều ngày minh bạch & tạo VietQR | ChiaQR',
    description:
      'Tổng hợp chi phí du lịch nhóm nhiều người ứng trước: homestay, vé xe, ăn uống. Tự động bù trừ số dư, giảm tối đa lượt chuyển khoản và xuất mã VietQR.',
    headline: 'Chia tiền du lịch nhóm nhiều ngày mà không cần lập file Excel',
    subheadline:
      'Mỗi thành viên tự điền khoản đã ứng từ điện thoại, ChiaQR tự cân đối số dư toàn chuyến đi và tạo mã VietQR.',
    painPoints: [
      'Chuyến đi 3 ngày có hàng chục khoản chi: người đặt phòng, người mua vé xe, người trả bữa tối.',
      'Gửi bảng tính Excel vào nhóm chat khiến mọi người khó xem trên màn hình điện thoại.',
      'Có thành viên về sớm hoặc tham gia ít bữa hơn nhưng chia đều lại thấy bất tiện.',
    ],
    solutions: [
      'Gửi link mời phòng để từng người tự điền khoản đã ứng và ảnh QR ngân hàng của mình.',
      'Hỗ trợ chia theo hệ số 1x hoặc 0.5x cho người tham gia nửa buổi hoặc trẻ em.',
      'Xuất ảnh PNG tổng kết sắc nét gửi thẳng vào nhóm Zalo kèm từng mã VietQR thu gọn.',
    ],
    exampleTitle: 'Ví dụ tổng hợp chuyến đi Đà Lạt',
    exampleRows: [
      { item: 'Homestay 2 đêm', payer: 'Linh', splitRule: 'Chia đều 6 người', amount: '3.600.000đ' },
      { item: 'Xe Limousine khứ hồi', payer: 'Khoa', splitRule: 'Chia đều 6 người', amount: '2.400.000đ' },
      { item: 'Tiệc BBQ tối (1 người ăn ít)', payer: 'Nam', splitRule: 'Hệ số 1x và 0.5x', amount: '1.680.000đ' },
    ],
    faqs: [
      {
        q: 'Bạn bè có tự nhập khoản chi của họ vào phòng được không?',
        a: 'Có. Chủ phòng bấm Mời bạn nhập khoản, gửi link cho bạn bè điền khoản đã ứng rồi nhận lại link phản hồi để gộp thẳng vào bảng tính.',
      },
      {
        q: 'Dữ liệu chuyến đi có bị mất khi đóng trình duyệt không?',
        a: 'Không. Phiên đang làm việc tự động lưu trên trình duyệt của bạn, và bạn có thể lưu vào Lịch sử sự kiện hoặc sao chép đường dẫn để giữ lại.',
      },
    ],
  },
  {
    slug: 'pickleball',
    path: '/tinh-huong/pickleball',
    badge: 'Thể thao định kỳ',
    roomTitle: 'Kèo Pickleball',
    title: 'Chia tiền sân Pickleball, cầu lông theo buổi & lưu đội | ChiaQR',
    description:
      'Tính tiền thuê sân Pickleball, cầu lông, tiền bóng và nước uống sau mỗi buổi đánh. Lưu sẵn danh sách đội cố định và gửi mã VietQR vào nhóm chat.',
    headline: 'Chốt tiền sân Pickleball và cầu lông ngay tại sân trong 30 giây',
    subheadline:
      'Lưu sẵn danh sách thành viên và số tài khoản của đội cố định để mỗi tuần chỉ cần nhập tiền sân là xong.',
    painPoints: [
      'Mỗi tuần đánh sân xong lại phải gõ lại tên 6 đến 8 thành viên và xin lại số tài khoản.',
      'Người đến muộn chỉ đánh nửa buổi hoặc không uống nước nhưng chia ngang dễ gây ngại.',
      'Trưởng nhóm phải nhắn nhắc từng người chuyển khoản sau mỗi buổi tối.',
    ],
    solutions: [
      'Lưu danh sách đội cố định kèm sẵn ngân hàng nhận tiền để tái sử dụng cho mọi buổi sau.',
      'Tách riêng tiền sân, ống cầu hoặc bóng và nước uống theo đúng danh sách tham gia.',
      'Theo dõi tiến độ ai đã chuyển khoản và tạo tin nhắc gọn gàng chỉ những người chưa chuyển.',
    ],
    exampleTitle: 'Ví dụ chia tiền một buổi đánh sân',
    exampleRows: [
      { item: 'Thuê sân 2 giờ', payer: 'Tuấn', splitRule: 'Chia đều 6 người', amount: '480.000đ' },
      { item: 'Bóng thi đấu và nước suối', payer: 'An', splitRule: 'Chia đều 6 người', amount: '150.000đ' },
      { item: 'Gửi xe và trà đá thêm', payer: 'An', splitRule: '3 người ở lại sau', amount: '60.000đ' },
    ],
    faqs: [
      {
        q: 'Tôi có thể lưu danh sách đội đánh hàng tuần không?',
        a: 'Có. Bạn bấm Lưu nhóm ngay trong mục Thành viên. Bản miễn phí lưu được 1 đội tối đa 6 người, bản Pro 49.000đ lưu không giới hạn số đội và số thành viên.',
      },
      {
        q: 'Có theo dõi được ai đã chuyển tiền sân chưa?',
        a: 'Có. Mỗi lượt chuyển khoản đều có nút Đánh dấu đã chuyển cùng thanh tiến độ tổng số tiền đã thu và nút tạo tin nhắc cho những người còn thiếu.',
      },
    ],
  },
  {
    slug: 'nha-tro',
    path: '/tinh-huong/nha-tro',
    badge: 'Sinh hoạt chung',
    roomTitle: 'Tiền nhà tháng này',
    title: 'Chia tiền nhà trọ, điện nước, internet hàng tháng | ChiaQR',
    description:
      'Chia tiền phòng trọ, điện nước, internet và đồ dùng chung cuối tháng rõ ràng cho bạn cùng phòng. Tự động bù trừ khoản ứng trước và tạo mã VietQR.',
    headline: 'Chia tiền nhà trọ, điện nước và quỹ phòng cuối tháng rõ ràng',
    subheadline:
      'Gom tiền phòng, hóa đơn điện nước và các lần mua đồ chung trong tháng về một bảng đối chiếu minh bạch.',
    painPoints: [
      'Một người đóng tiền nhà, người khác đóng tiền internet và mua nước lọc, cuối tháng khó cộng tay.',
      'Hóa đơn điện nước hoặc dịch vụ chung cư cần tách chính xác theo từng người hoặc theo tỷ lệ phòng.',
      'Gửi tin nhắn dài dòng dễ sót khoản đã ứng từ đầu tháng.',
    ],
    solutions: [
      'Liệt kê rõ từng hóa đơn trong tháng và người đã ứng trước.',
      'Hỗ trợ nhập số tiền cụ thể cho từng phòng hoặc chia đều cho toàn bộ thành viên.',
      'Tạo link tổng kết kèm giải thích chi tiết phần của từng người để bạn cùng phòng tự kiểm tra.',
    ],
    exampleTitle: 'Ví dụ chia chi phí phòng trọ 3 người',
    exampleRows: [
      { item: 'Tiền thuê phòng và rác', payer: 'Minh', splitRule: 'Chia đều 3 người', amount: '6.300.000đ' },
      { item: 'Điện nước tháng này', payer: 'Huy', splitRule: 'Chia đều 3 người', amount: '780.000đ' },
      { item: 'Internet và nước uống', payer: 'Khang', splitRule: 'Chia đều 3 người', amount: '330.000đ' },
    ],
    faqs: [
      {
        q: 'Nếu phòng lớn và phòng nhỏ trả tiền thuê khác nhau thì nhập thế nào?',
        a: 'Bạn chọn chế độ Số tiền cụ thể trong mục Cách chia để nhập đúng mức tiền thuê của từng người, còn tiền điện nước vẫn chia đều bình thường.',
      },
      {
        q: 'Mỗi người mở link có xem được chi tiết từng khoản không?',
        a: 'Có. Trong màn hình bạn bè, mỗi người mở mục Vì sao là con số này để xem bảng đối chiếu khoản đã ứng, phần của mình và chênh lệch cuối cùng.',
      },
    ],
  },
];

export const SEO_ROUTES: SeoRouteMeta[] = [
  {
    path: '/',
    title: 'ChiaQR: Chia tiền nhóm trong 30 giây và tạo mã VietQR tự động',
    description:
      'Gom toàn bộ khoản chi về một người nhận duy nhất, tạo mã VietQR điền sẵn số tiền cho 27 ngân hàng và ví MoMo, ZaloPay rồi gửi thẳng vào nhóm Zalo.',
    heading: 'Chia tiền nhóm trong 30 giây mà không cần tải app',
    indexable: true,
  },
  {
    path: '/tao-phong',
    title: 'Tạo phòng chia tiền mới trong 4 bước | ChiaQR',
    description:
      'Thiết lập phòng chia tiền mới cho nhóm đi chơi, gắn ngân hàng hoặc tải ảnh QR sẵn có và mời bạn bè tự nhập khoản chi.',
    heading: 'Tạo phòng chia tiền mới',
    indexable: true,
  },
  {
    path: '/chia-tien',
    title: 'Bảng tính chia tiền nhóm & Tạo mã VietQR | ChiaQR',
    description:
      'Nhập thành viên, khoản chi và xem ngay phương án chuyển khoản tối ưu một người nhận kèm mã VietQR.',
    heading: 'Bảng tính chia tiền nhóm ChiaQR',
    indexable: true,
  },
  {
    path: '/huong-dan',
    title: 'Hướng dẫn chia tiền nhóm và quét mã VietQR trên Zalo | ChiaQR',
    description:
      'Hướng dẫn chi tiết 3 bước chia tiền nhóm không cần cài app: tạo phòng, tách người không uống bia, quét ảnh QR ngân hàng và gửi link Zalo.',
    heading: 'Hướng dẫn chia tiền nhóm và tạo mã VietQR',
    indexable: true,
  },
  {
    path: '/bang-gia',
    title: 'Bảng giá ChiaQR Miễn phí 0đ & ChiaQR Pro 49.000đ trọn đời',
    description:
      'Dùng miễn phí toàn bộ tính năng chia tiền và tạo mã VietQR. Nâng cấp ChiaQR Pro 49.000đ trả một lần để lưu đội không giới hạn và tách VAT.',
    heading: 'Bảng giá ChiaQR minh bạch, không thu phí định kỳ',
    indexable: true,
  },
  {
    path: '/chinh-sach',
    title: 'Chính sách bảo mật & Điều khoản sử dụng | ChiaQR',
    description:
      'Thông tin về cơ chế lưu dữ liệu cục bộ trên trình duyệt, bảo mật số tài khoản và điều khoản sử dụng công cụ ChiaQR.',
    heading: 'Chính sách bảo mật và Điều khoản sử dụng',
    indexable: true,
  },
  ...USE_CASE_PAGES.map((u) => ({
    path: u.path,
    title: u.title,
    description: u.description,
    heading: u.headline,
    indexable: true,
  })),
];

export function findUseCaseBySlug(slug: string): UseCasePageData | undefined {
  return USE_CASE_PAGES.find((u) => u.slug === slug);
}

export function findSeoRoute(path: string): SeoRouteMeta | undefined {
  return SEO_ROUTES.find((r) => r.path === path);
}
