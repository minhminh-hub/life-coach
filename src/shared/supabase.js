import { createClient } from "@supabase/supabase-js";

// Một project Supabase dùng chung cho mọi module. Bảng của từng module có tiền tố riêng (en_*, ...).
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

// URL Cloudflare Worker (bỏ trống = module dùng chế độ trình duyệt, tính năng AI tắt)
export const API = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export function audioSrc(url) {
  if (!url) return null;
  if (/^https?:/.test(url)) return url;
  return API ? `${API}/api/audio/${url}` : null;
}
