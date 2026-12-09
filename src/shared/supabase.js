import { createClient } from "@supabase/supabase-js";

// Một project Supabase dùng chung cho mọi module. Bảng của từng module có tiền tố riêng (en_*, ...).
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

// URL API. Bản deploy: cùng domain với web (Worker gộp). Chạy `npm run dev`: để trống = chế độ trình duyệt, AI tắt
// (đặt VITE_API_URL=https://<domain-đã-deploy> trong .env để thử AI khi dev).
export const API = (
  import.meta.env.VITE_API_URL || (import.meta.env.PROD ? window.location.origin : "")
).replace(/\/$/, "");

export function audioSrc(url) {
  if (!url) return null;
  if (/^https?:/.test(url)) return url;
  return API ? `${API}/api/audio/${url}` : null;
}
