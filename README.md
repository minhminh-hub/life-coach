# Life Coach

App PWA gia đình (React + Vite + Tailwind, Supabase, Cloudflare Workers/R2). Mỗi mảng là một **module** cắm vào khung chung. Web và API chạy chung trên một Cloudflare Worker.

| Module | Thư mục | Bảng Supabase |
|---|---|---|
| Tiếng Anh (Anh–Úc thực dụng: Coffee / Yoga / Life) | `src/modules/english` | `en_*` |

```bash
cp .env.example .env
npm install
npm run dev
```
Kiến trúc, quy tắc, cách thêm module và việc tiếp theo: xem **HANDOFF.md**.
