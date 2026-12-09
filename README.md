# 💪 Gym Tracker

Ứng dụng web theo dõi buổi tập gym - tự host, chạy bằng Docker, dữ liệu lưu local trên server của bạn.

## ✨ Tính năng

- 📚 **Thư viện bài tập** - 70+ bài tập tiếng Việt theo nhóm cơ (Ngực, Lưng, Chân, Vai, Tay, Bụng, Cardio)
- 🏋️ **Log workout** - Ghi sets / reps / weight, tự tính volume
- ⏱️ **Đồng hồ nghỉ** - Bộ đếm thời gian giữa set, có âm thanh + rung khi hết giờ
- 📋 **Templates** - Push / Pull / Legs, Upper / Lower, Full Body... + tự tạo template riêng
- 📊 **Thống kê & PR** - Biểu đồ volume 30 ngày, top Personal Records, e1RM
- 📅 **Lịch tập** - Xem lịch theo tháng, hiển thị nhóm cơ tập từng ngày
- ⚖️ **Body metrics** - Theo dõi cân nặng, body fat, số đo cơ thể + biểu đồ tiến triển
- 🍽️ **Dinh dưỡng** - Ghi món ăn, theo dõi calo, macro và lượng nước. Nhập tay hoặc dùng AI để ước tính từ tên món hay ảnh.
- 👥 **Hai hồ sơ** - Chuyển Admin 1 và Admin 2 ở đầu trang. Admin 2 có thể dùng các bài trong thư viện của Admin 1 để tạo mẫu và ghi buổi tập. Mỗi hồ sơ có mẫu buổi tập, lịch sử tập và nhật ký dinh dưỡng riêng.
- 🔥 **Streak** - Đếm chuỗi ngày tập liên tiếp
- 📱 **Mobile-first** - Tối ưu cho điện thoại, có thể cài như app (PWA)
- 🌙 **Dark mode** - Giao diện tối hiện đại

## 🚀 Chạy bằng Docker (cách dễ nhất)

> 📖 **Deploy lên server đã có Docker?** Xem hướng dẫn chi tiết ở [DEPLOY.md](./DEPLOY.md)

### Yêu cầu

- Docker + Docker Compose

### Khởi động

```bash
docker compose up -d --build
```

App chạy tại `http://localhost:3000`. Lần đầu chạy sẽ tự động:
- Tạo database PostgreSQL trong volume `pg_data`
- Tạo dữ liệu mẫu cho Admin 1 gồm thư viện bài tập và 6 mẫu tập

Khi nâng cấp, ứng dụng tự gán dữ liệu cũ cho Admin 1. Nếu chạy app trực tiếp bằng Node.js, dùng `npm run db:push` để áp dụng cùng bản cập nhật schema.

### Đổi port

Tạo file `.env` cùng thư mục `docker-compose.yml`:

```env
PORT=8080
TZ=Asia/Ho_Chi_Minh
```

### Backup dữ liệu

Dùng `pg_dump` để sao lưu dữ liệu PostgreSQL:

```bash
docker compose exec -T postgres pg_dump -U admin -d gymdb_db > gym-backup.sql
```

Để kiểm tra bản sao lưu, khôi phục vào một database trống:

```bash
docker compose exec -T postgres createdb -U admin gym_restore
docker compose exec -T postgres psql -U admin -d gym_restore < gym-backup.sql
```

### Xem logs

```bash
docker compose logs -f gym-tracker
```

### Dừng / khởi động lại

```bash
docker compose stop      # dừng
docker compose start     # chạy lại
docker compose down      # xoá container (volume vẫn giữ data)
docker compose down -v   # XOÁ TẤT CẢ data (cẩn thận!)
```

## 💻 Chạy local (development)

### Yêu cầu

- Node.js 22+
- npm 10+

### Cài đặt

```bash
npm install
cp .env.example .env
npm run db:push       # tạo database
npm run db:seed       # seed bài tập + template
npm run dev
```

App chạy tại `http://localhost:3000`.

Trỏ `DATABASE_URL` tới PostgreSQL đang chạy. Nếu PostgreSQL chạy trong Docker trên WSL và Windows không truy cập được `localhost:5434`, lấy IP hiện tại bằng `wsl hostname -I` rồi cập nhật host trong `.env`.

Để dùng AI dinh dưỡng, đặt `GROQ_API_KEY` trong `.env`. Model mặc định là `qwen/qwen3.8-27b`. Bạn luôn có thể nhập món và các chỉ số bằng tay.

### Scripts

| Lệnh | Mô tả |
|---|---|
| `npm run dev` | Dev server (hot reload) |
| `npm run build` | Build production |
| `npm start` | Chạy production build |
| `npm run db:push` | Tạo / đồng bộ schema |
| `npm run db:seed` | Seed dữ liệu mẫu |
| `npm run db:studio` | Mở Prisma Studio (xem DB) |

## 🛠️ Tech stack

- **Next.js 15** (App Router, Server Actions)
- **TypeScript** + **Tailwind CSS**
- **Prisma ORM** + **PostgreSQL**
- **Recharts** - biểu đồ
- **Lucide Icons**

## 📂 Cấu trúc

```
src/
├── app/
│   ├── actions/         # Server actions (workout, exercise, body, template)
│   ├── workout/[id]/    # Trang tập đang diễn ra (log sets + rest timer)
│   ├── exercises/       # Thư viện bài tập
│   ├── templates/       # Quản lý template
│   ├── stats/           # Thống kê + PR
│   ├── body/            # Body metrics
│   ├── calendar/        # Lịch tập
│   └── page.tsx         # Trang chủ
├── components/          # React components
└── lib/                 # Prisma client + utils
prisma/
├── schema.prisma        # Database schema
└── seed.ts              # Dữ liệu mẫu (bài tập + templates)
```

## 📱 Cài như app trên điện thoại

1. Mở app trên trình duyệt mobile (Chrome/Safari)
2. Bấm menu trình duyệt → "Add to Home Screen" / "Cài vào màn hình chính"
3. Mở app từ icon trên màn hình - hoạt động như native app

## 🔐 Lưu ý bảo mật

Hai hồ sơ sử dụng chung quyền truy cập ứng dụng và chuyển được bằng nút trên giao diện. Khi deploy public:

- Đặt sau **reverse proxy** (Nginx, Caddy, Traefik) với HTTP Basic Auth
- Hoặc dùng **Cloudflare Tunnel + Access** để chỉ mình bạn truy cập
- Hoặc deploy trong mạng nội bộ / VPN (Tailscale, WireGuard)

## 📄 License

MIT - Tự do sử dụng cho cá nhân và thương mại.
