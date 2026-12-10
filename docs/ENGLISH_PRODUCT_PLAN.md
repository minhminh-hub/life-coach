# Kế hoạch sản phẩm — module Tiếng Anh (Life Coach)

Cập nhật: 2026-12-10. Người đọc: Minh (chủ sản phẩm), M (Gemini), G (ChatGPT), C (Claude).
Trạng thái: **đề xuất, chờ Minh chốt mục 6 rồi mới làm lại.** Không ai tự ý đổi cấu trúc DB hoặc Worker ngoài kế hoạch này.

## 1. Hiện trạng (đã chạy thật)
- App PWA: React + Vite, chạy trên Cloudflare Worker `life-coach`; dữ liệu ở Supabase project `english-coach`.
- 2 hồ sơ (Minh, Nhung), 20 bài, 84 cụm câu. Tab: Đọc & Nghe, Chunks (ôn cụm câu SM-2 + chấm phát âm), Roleplay (AI).
- Giọng đọc: Workers AI Aura-2, có cache. STT: Whisper. Chat AI: Llama 3.1 8B (bản `-fast`).
- Việc đã sửa 10/12: giọng cũ và mới chồng nhau (nguyên nhân: bấm nghe liên tiếp làm lượt trước tưởng giọng mới lỗi nên tự đọc bằng giọng trình duyệt).

## 2. Các app khác làm gì (bài học cho mình)
| App | Điều họ làm tốt | Mình lấy gì | Mình KHÔNG lấy |
|---|---|---|---|
| Duolingo | Lặp lại ngắt quãng là dự án AI đầu tiên của họ; có bài test xếp lớp thích nghi; mỗi bài tập được gắn nhãn chi tiết để chọn đúng thứ cần ôn | Bài test xếp lớp ngắn; gắn nhãn (chủ đề, vai, cấp độ, lỗi hay gặp) cho mọi cụm câu | Mô hình half-life regression: cần dữ liệu hàng triệu người |
| Anki / FSRS | FSRS (2022) thay SM-2 vì dự đoán trí nhớ chính xác hơn; Anki đã tích hợp từ bản 23.10 | Chuyển từ SM-2 sang FSRS; lưu **nhật ký từng lần ôn** để FSRS học được | Giao diện thẻ khô khan |
| ELSA Speak | Chấm phát âm đến từng âm vị, tô màu chỗ sai; hội thoại ngắn; từ vựng theo nghề | Tô màu đúng/sai (đã có ở mức từ); nội dung theo nghề (cà phê, yoga) | Chấm âm vị tự làm: rất khó; nếu cần thì dùng dịch vụ có sẵn |
| Speak | Học cụm câu → lặp lại thành tiếng → AI tutor chỉnh; Roleplay có nút Retry; từ/cụm AI thấy yếu được đưa vào ôn lại | Vòng "nghe → nói → được chỉnh → nói lại"; tự đưa lỗi vào hàng ôn | Chấm quá dễ dãi (người đánh giá cảnh báo làm người học tưởng mình giỏi) |

Điểm khác biệt của mình mà app lớn không có: nội dung đúng nghề Minh/Nhung, giọng Anh–Úc, hồ sơ gia đình, và Minh tự quyết nội dung. Đừng cạnh tranh ở chỗ họ mạnh (game hóa, 8.000 bài).

## 3. Thiết kế hệ thống (mục tiêu)
### 3.1 Người dùng & quyền
- Giữ chọn hồ sơ (không đăng nhập) cho giai đoạn gia đình. Thêm **PIN 4 số tuỳ chọn** cho mỗi hồ sơ.
- Rủi ro hiện tại: RLS đang cho `anon` đọc/ghi tiến độ; ai có địa chỉ app + khoá công khai đều ghi được. Chấp nhận được cho 2 người, **không** chấp nhận khi mở rộng. Lộ trình: ghi tiến độ qua Worker (kiểm PIN) thay vì ghi thẳng từ trình duyệt.
- Vai: `learner` (Minh, Nhung), `admin` (Minh: xem tiến độ mọi hồ sơ, sửa nội dung).

### 3.2 Dữ liệu (thêm vào, không phá cái đang chạy)
- `en_lessons` (đã có) + `content_version`, `status` (draft/published), `updated_by`.
- `en_chunks` (đã có) giữ làm **cụm câu**; thêm bảng `en_words` cho **từ vựng** (từ, loại từ, nghĩa, ví dụ, lesson_id, tag).
- `en_review_log`: mỗi lần ôn một dòng (profile, item, thời điểm, điểm 1–4, thời gian trả lời). Đây là nguồn để chuyển FSRS và để đánh giá.
- `en_attempts`: mỗi lần nói/roleplay (profile, bài, văn bản nghe được, điểm, từ sai). Không lưu file ghi âm mặc định.
- `en_feedback`: nút 👍/👎 + lý do ngắn trên bài, cụm câu, giọng đọc, câu trả lời AI ("giọng nghe không thật", "câu quá khó", "AI nói sai").
- `app_meta`: phiên bản app, ngày cập nhật, ghi chú thay đổi để hiện "Có bản mới".

### 3.3 Chức năng theo yêu cầu của Minh
1. **Từ vựng**: thẻ từ + ví dụ trong ngữ cảnh nghề; ôn bằng FSRS.
2. **Cụm câu**: đã có; thêm cờ "khó" tự động khi sai 2 lần.
3. **Hội thoại**: kịch bản có sẵn (đã có) + Roleplay AI; thêm nút Retry và đưa lỗi vào hàng ôn.
4. **Đánh giá người dùng**: trang tuần: số lần ôn, tỉ lệ nhớ, từ/cụm yếu nhất, ước lượng cấp CEFR (A2→B2) dựa trên log. Có bài test xếp lớp 5 phút lúc đầu.
5. **Phiên bản cập nhật**: PWA đã tự cập nhật; thêm banner "Bản mới: …" và trang "Có gì mới" đọc từ `app_meta`.
6. **AI**: (a) Roleplay [đã có]; (b) nhận xét câu người học nói: ngữ pháp, độ tự nhiên, gợi ý câu bản xứ; (c) AI gợi ý bài tập mỗi ngày dựa trên log; (d) soạn bài mới theo khuôn JSON.

### 3.4 Về chất lượng AI
Llama 3.1 8B là mô hình nhỏ; Roleplay dùng được nhưng nhận xét ngữ pháp sẽ có lúc sai. Danh mục Workers AI hiện có mô hình mới hơn (ví dụ Qwen3, GLM-4.7-flash, Kimi). **C sẽ thử so sánh 3 mô hình trên cùng 20 câu mẫu trước khi chọn**, không chọn theo tên.

## 4. Lộ trình
| Giai đoạn | Nội dung | Ai chính |
|---|---|---|
| P0 | Ổn định: giọng, bài mới (xong) | C |
| P1 | `en_review_log`, `en_words`, chuyển FSRS, thẻ từ vựng | C làm DB+logic; M viết 100 từ đầu |
| P2 | Test xếp lớp, trang đánh giá tuần, `en_feedback` | C; G kiểm tra câu hỏi test |
| P3 | `app_meta`, banner cập nhật, trang admin xem tiến độ | C |
| P4 | AI v2: nhận xét câu nói, bài tập hằng ngày, so sánh mô hình | C; G chấm chất lượng |
| P5 | PIN + ghi tiến độ qua Worker | C |

## 5. Phân vai (theo quy ước Minbrew: G = ChatGPT, M = Gemini, C = Claude)
- **Minh**: chủ sản phẩm. Chốt ưu tiên, thử trên điện thoại, nói "giọng này nghe thật/không".
- **C (Claude)**: kiến trúc, Supabase (migration, seed), Worker và AI, deploy, kiểm tra chạy thật. Là người duy nhất ghi vào DB và đẩy `main`.
- **M (Gemini)**: soạn nội dung theo khuôn JSON (bài, từ vựng, kịch bản), đề xuất giao diện. Không chạy script ghi DB.
- **G (ChatGPT)**: soát nội dung (tiếng Anh Anh–Úc có tự nhiên không, giải thích tiếng Việt có đúng không), viết bộ câu kiểm tra cho AI, đóng vai người học thử.

Quy tắc phối hợp:
1. Một nguồn sự thật: repo GitHub `life-coach`. Việc giao nhau ghi trong `docs/TASKS.md` (C tạo khi Minh chốt kế hoạch; nếu Minh muốn dùng Bàn điều phối hiện có thì C chỉ ghi liên kết).
2. Nội dung đi vào qua file JSON đặt trong `seed/english/`, đúng khuôn (xem `lessons_rich_12.json`). C kiểm khuôn, nạp DB, báo lại số bài/cụm đã nạp.
3. Không ai chạy script ghi DB của người khác (ví dụ `seed_audio_and_db.py` ghi nhầm bảng cũ).
4. Mỗi thay đổi lớn: C ghi vào `HANDOFF.md` để M và G đọc.

## 6. Cần Minh chốt
1. Thứ tự ưu tiên: từ vựng + FSRS trước (P1) hay đánh giá tiến độ trước (P2)?
2. Có muốn PIN cho từng hồ sơ ngay, hay để sau?
3. Có dùng Bàn điều phối hiện có để giao việc cho M, G không, hay dùng `docs/TASKS.md` trong repo?
4. Chi phí AI chấp nhận được mỗi tháng (Workers AI tính phí khi vượt gói miễn phí; giọng đọc ~$0.03/1.000 ký tự)?
5. Đánh giá: Minh muốn xem điểm của Nhung không, hay mỗi người chỉ xem của mình?

## Nguồn tham khảo
- Duolingo, "How we learn how you learn" (half-life regression): https://blog.duolingo.com/how-we-learn-how-you-learn
- Settles & Meeder 2016, ACL: https://preview.aclanthology.org/fix_video/P16-1174.pdf
- VentureBeat 2020, "How Duolingo uses AI in every part of its app": https://venturebeat.com/2020/08/18/how-duolingo-uses-ai-in-every-part-of-its-app/
- Anki FAQ, SM-2 và FSRS: https://faqs.ankiweb.net/what-spaced-repetition-algorithm
- Wikipedia, Anki (FSRS từ bản 23.10): https://en.wikipedia.org/wiki/Anki
- ELSA Speak (Dell, Harvard D3): https://www.dell.com/nl-be/perspectives/ai-app-helps-non-native-english-speakers-ace-pronunciation/ ; https://makeheadway.com/blog/elsa-speak-review/
- Speak (Languatalk, HelloTalk, Headway reviews): https://languatalk.com/blog/speak-app-review/ ; https://www.hellotalk.com/en/blog/speak-review ; https://makeheadway.com/blog/speak-app-review/
