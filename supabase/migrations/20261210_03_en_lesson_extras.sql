-- Thêm bài đọc và ghi chú lỗi người Việt hay mắc cho từng bài (đã áp dụng trên DB thật)
alter table public.en_lessons add column if not exists reading_text text;
alter table public.en_lessons add column if not exists viet_error_note text;
