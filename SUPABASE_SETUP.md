# Hướng dẫn kết nối PostgreSQL & Đăng nhập Google/Email (Supabase)

ChiaQR hoạt động theo chế độ **đăng nhập tùy chọn (Guest-first)**: người dùng vẫn chia tiền và quét mã VietQR ngay lập tức không cần tài khoản; khi đăng nhập bằng **Google** hoặc **Email**, hồ sơ ngân hàng, danh sách đội và lịch sử phòng sẽ được đồng bộ lên **PostgreSQL** kèm link chia sẻ ngắn `/p/<mã-phòng>`.

## 1. Tạo dự án Supabase (PostgreSQL miễn phí)
1. Truy cập [supabase.com](https://supabase.com) và tạo một dự án mới.
2. Vào **SQL Editor** -> dán toàn bộ nội dung tệp [20261216120000_init_chiaqr.sql](supabase/migrations/20261216120000_init_chiaqr.sql) và bấm **Run** để tạo 4 bảng (`profiles`, `squads`, `rooms`, `room_contributions`), các trigger và hàm RPC bảo mật.

## 2. Bật Google OAuth & Email Login
1. Vào **Authentication -> Providers**:
   - **Email**: bật **Email** (hỗ trợ cả Magic Link không cần mật khẩu và đăng nhập Email + Mật khẩu).
   - **Google**: bật **Google**, điền `Client ID` và `Client Secret` từ Google Cloud Console.
2. Vào **Authentication -> URL Configuration**:
   - **Site URL**: `http://localhost:5189` (hoặc tên miền thật khi deploy, ví dụ `https://chiaqr.vn`).
   - **Redirect URLs**: thêm `http://localhost:5189/**` và `https://chiaqr.vn/**`.

## 3. Điền biến môi trường vào `.env.local`
Tạo tệp `.env.local` ở thư mục gốc `C:\ChiaTien\.env.local` từ mẫu [.env.example](.env.example):

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

*(Lấy `Project URL` và `anon public key` trong **Project Settings -> API**.)*

Sau khi lưu `.env.local`, khởi động lại `npm run dev` để kích hoạt đăng nhập Google/Email và đồng bộ PostgreSQL.
