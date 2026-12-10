# HANDOFF — Life Coach (dành cho Gemini / dev tiếp theo)

## Tình trạng (09/12/2026)
- **Khung ứng dụng** (`src/App.jsx`, `src/shell/`): chọn hồ sơ (Minh, Nhung) → trang chủ lưới module → mở module.
- **Module English** (`src/modules/english/`): ĐÃ xong. Danh sách bài lọc Track/Role → 3 tab (Đọc & Nghe, Chunks + shadowing + SM-2, Roleplay AI).
- **Database**: Supabase project RIÊNG `english-coach` (ref `osmuejfpaozcgkknndkm`, Singapore; tên project có thể đổi thành Life Coach trong Dashboard). Có `profiles` (dùng chung), `en_lessons`, `en_chunks`, `en_progress`, đã nạp 8 bài, 24 chunks, 2 profile. SQL gốc ở `supabase/migrations/`.
- **Web + API gộp 1 Cloudflare Worker `life-coach`** (`wrangler.toml` ở gốc; code API ở `worker/src/index.js`): phục vụ `dist/` và các route `/api/english/stt` (Whisper), `/api/english/roleplay` (Llama), `/api/audio/<key>` (R2, tuỳ chọn). Deploy tự động từ GitHub (Workers Builds) mỗi lần push `main`.
- **Audio MP3** (`scripts/english_seed_audio.py`): ĐÃ viết, CHƯA chạy. Khi chưa có MP3 app đọc bằng giọng trình duyệt (en-AU/en-GB nếu máy có).

- **Đã deploy:** https://life-coach.minhminhphotography.workers.dev (Cloudflare Workers Builds nối repo này, push `main` là tự deploy).
- Lưu ý model AI: `llama-3.1-8b-instruct` gốc đã bị Cloudflare ngừng (30/05/2026), đang dùng `...-fast`. Model đổi tên/ngừng định kỳ, xem `LLM_MODEL` ở đầu `worker/src/index.js`.

## Quy tắc bắt buộc
1. Project Supabase này KHÔNG liên quan app bán hàng/nhân sự Minbrew (`minbrew-app` là dữ liệu thật của quán — không bao giờ trỏ vào đó).
2. Frontend chỉ dùng khoá **anon/publishable** (`.env`). KHÔNG đưa `service_role` key vào frontend hay commit lên Git.
3. Gemini không cần kết nối Supabase: chỉ sửa code. Đổi DB → viết file SQL vào `supabase/migrations/`, Minh dán vào SQL Editor (hoặc nhờ Claude chạy).
4. Bảng của mỗi module có tiền tố riêng (`en_`, ...). `profiles` là bảng chung — chỉ thêm cột, không đổi/xoá cột hiện có.
5. Thêm/sửa bài English: sửa `seed/english/scenarios.json`, sinh lại `supabase/seed/english.sql` (upsert theo `id` và `(lesson_id, phrase)`), chạy trong SQL Editor.
6. Giao diện tiếng Việt, mobile-first, Tailwind; nội dung English luôn kèm đối chiếu US.

## Cấu trúc
```
src/App.jsx                       khung: profile → Home → module
src/shell/                        ProfilePicker, Home (lưới module)
src/shared/supabase.js            client Supabase, URL Worker (API), audioSrc
src/modules/index.js              ĐĂNG KÝ MODULE (thêm 1 dòng = thêm 1 thẻ trên Home)
src/modules/english/              EnglishModule.jsx, components/, lib/ (sm2, speech, tables)
worker/src/index.js               API chung; route theo module: /api/<module>/...
wrangler.toml                     cấu hình Worker (assets dist/ + binding AI, R2 tuỳ chọn)
scripts/english_seed_audio.py     edge-tts → R2 → ghi audio_url
seed/english/scenarios.json       bài học gốc
supabase/migrations/, supabase/seed/
```

## Thêm module mới (ví dụ `fitness`)
1. Viết migration `supabase/migrations/YYYYMMDD_NN_fitness.sql` với bảng `fit_*` (RLS + GRANT).
2. Tạo `src/modules/fitness/FitnessModule.jsx` nhận `{ profile, onExit }`.
3. Thêm 1 mục vào `src/modules/index.js` (id, name, desc, icon, `lazy(() => import(...))`).
4. Nếu cần AI/âm thanh: thêm route `/api/fitness/...` trong `worker/src/index.js`.

## Cấu hình & triển khai
- Khoá Supabase publishable (công khai) nằm trong `.env.production` (đã commit) và `.env.example` (copy thành `.env` để dev). Không cần đặt biến trong Cloudflare.
- Bản deploy: API cùng domain với web nên không cần `VITE_API_URL`. Khi `npm run dev`, để trống = chế độ trình duyệt (Roleplay tắt); muốn thử AI khi dev thì đặt `VITE_API_URL` = domain đã deploy.
- Cloudflare Workers Builds: build `npm run build`, deploy `npx wrangler deploy`, thư mục gốc `/`. Push `main` là tự deploy.
- R2 (tuỳ chọn, để phát MP3 chuẩn): bật R2 trong Dashboard, tạo bucket `english-coach-audio`, bỏ comment khối `[[r2_buckets]]` trong `wrangler.toml`, rồi chạy `scripts/english_seed_audio.py` trên MacBook.

## Việc nên làm tiếp (module English)
1. Thêm 10–20 bài mới cho từng track (đặc biệt Yoga và vai Coffee còn thiếu: Cashier, Consultant).
2. Màn hình "Ôn hôm nay": gom chunk `next_review_at <= now()` của profile xuyên mọi bài.
3. Chấm phát âm chịu lỗi nhỏ (Levenshtein) thay vì khớp tuyệt đối.
4. Nguồn mở rộng (Common Voice en-AU, BBC 6 Minute English, ABC/SBS) → chuyển thành scenarios.json cùng định dạng.

## Prompt mẫu cho Gemini
> Đọc HANDOFF.md và toàn bộ repo. Làm tiếp việc số 1 trong "Việc nên làm tiếp". Chỉ sửa code trong repo; nếu cần đổi database thì viết file SQL trong supabase/migrations/ theo quy tắc trong HANDOFF.md, không giả định bạn có quyền truy cập Supabase. Giữ nguyên phong cách UI hiện tại.

## Giọng đọc chuẩn (TTS)
- Worker `GET /api/tts?text=&accent=en-AU|en-GB&voice=f|m` dùng `@cf/deepgram/aura-2-en` (MP3), cache bằng `caches.default` nên mỗi câu chỉ tính phí 1 lần (~$0.03/1000 ký tự; tối đa 800 ký tự/lần).
- Giọng: AU = theia (nữ) / hyperion (nam); UK = pandora (nữ) / draco (nam). Đổi trong `VOICES` ở `worker/src/index.js`.
- App (`speech.js` → `speak()`) gọi giọng này trước, lỗi thì tự quay về giọng trình duyệt. Không cần R2 hay script edge-tts nữa.

## Bài học nạp thêm (12 bài, 60 cụm từ)
- Nguồn: `seed/english/lessons_rich_12.json` (do Gemini soạn). Đã nạp vào Supabase bằng `supabase/seed/english_rich_12.sql` (chạy lại an toàn). Tổng hiện tại: 20 bài.
- Cột mới `reading_text`, `viet_error_note` trong `en_lessons` (migration `20261210_03`), app hiển thị ở tab Đọc & Nghe.
- KHÔNG chạy `seed_audio_and_db.py` của Gemini: nó ghi vào bảng cũ `lessons`/`chunks` và cần R2. Muốn thêm bài mới: sửa file JSON rồi tạo file SQL tương tự `english_rich_12.sql`.

## Kế hoạch sản phẩm (đọc trước khi làm tiếp)
Xem `docs/ENGLISH_PRODUCT_PLAN.md`: nghiên cứu các app khác, thiết kế hệ thống, lộ trình P0–P5, phân vai Minh / M (Gemini) / G (ChatGPT) / C (Claude). Chờ Minh chốt mục 6 trước khi đổi cấu trúc.
