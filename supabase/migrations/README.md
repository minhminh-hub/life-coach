Mỗi thay đổi DB = 1 file SQL đặt tên `YYYYMMDD_NN_mo_ta.sql`.
Quy tắc: bảng của module nào dùng tiền tố module đó (`en_`, ...); `profiles` là bảng dùng chung. Luôn bật RLS + GRANT cho bảng mới, dùng `if not exists`.
Cách chạy: dán vào Supabase Dashboard → SQL Editor → Run (hoặc nhờ Claude chạy qua kết nối Supabase).
Nạp dữ liệu bài học: `supabase/seed/english.sql` (sinh từ `seed/english/scenarios.json`, chạy lại nhiều lần vẫn an toàn).
