import { lazy } from "react";

// Đăng ký module: thêm 1 dòng ở đây để module mới xuất hiện trên trang chủ.
// Mỗi module nhận props { profile, onExit } và tự quản lý bảng Supabase có tiền tố riêng.
export const MODULES = [
  {
    id: "english",
    name: "Tiếng Anh",
    desc: "Nghe – nói thực dụng, giọng Anh–Úc",
    icon: "🗣️",
    component: lazy(() => import("./english/EnglishModule.jsx")),
  },
];
