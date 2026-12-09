import React, { useMemo, useState } from "react";

const TABS = [
  { id: "all", label: "Tất cả" },
  { id: "coffee", label: "☕ Coffee" },
  { id: "yoga", label: "🧘 Yoga" },
  { id: "life", label: "💬 Life" },
];

export default function LessonList({ lessons, profile, onOpen, onExit }) {
  const [track, setTrack] = useState(profile.track_preference);
  const [role, setRole] = useState("all");

  const roles = useMemo(
    () => [...new Set(lessons.filter((l) => track === "all" || l.track === track).map((l) => l.role))],
    [lessons, track]
  );
  const shown = lessons.filter(
    (l) => (track === "all" || l.track === track) && (role === "all" || l.role === role)
  );

  return (
    <div className="h-full flex flex-col max-w-xl mx-auto">
      <header className="px-5 safe-t pb-3 flex items-center justify-between">
        <div>
          <p className="text-xs text-stone-500">Xin chào</p>
          <h1 className="text-xl font-semibold">{profile.display_name}</h1>
        </div>
        <button onClick={onExit} className="text-sm text-crema font-medium px-3 py-2 rounded-lg active:bg-stone-100">
          ← Trang chủ
        </button>
      </header>

      <div className="px-5 flex gap-2 overflow-x-auto pb-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => { setTrack(t.id); setRole("all"); }}
            className={`shrink-0 px-4 py-2 rounded-full text-sm border transition ${
              track === t.id ? "bg-ink text-cream border-ink" : "bg-white border-stone-200 text-stone-600"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {roles.length > 1 && (
        <div className="px-5 flex gap-2 overflow-x-auto pb-2">
          {["all", ...roles].map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs border ${
                role === r ? "bg-amber-100 border-amber-300 text-amber-900" : "bg-transparent border-stone-200 text-stone-500"
              }`}
            >
              {r === "all" ? "Mọi vai trò" : r}
            </button>
          ))}
        </div>
      )}

      <main className="flex-1 overflow-y-auto px-5 pb-8 pt-2 space-y-3">
        {shown.map((l) => (
          <button
            key={l.id}
            onClick={() => onOpen(l)}
            className="w-full text-left bg-white rounded-2xl border border-stone-200 p-4 shadow-sm active:scale-[0.99] transition"
          >
            <div className="flex items-center gap-2 text-xs text-stone-500">
              <span className="px-2 py-0.5 rounded bg-stone-100">{l.level}</span>
              <span>{l.role}</span>
              <span className="ml-auto font-medium text-crema">{l.accent_focus === "en-AU" ? "AU" : "UK"}</span>
            </div>
            <div className="font-semibold mt-2 leading-snug">{l.title_vi}</div>
            <div className="text-sm text-stone-500 mt-1 line-clamp-2">{l.context}</div>
          </button>
        ))}
        {!shown.length && <p className="text-center text-stone-400 py-12">Chưa có bài trong mục này.</p>}
      </main>
    </div>
  );
}
