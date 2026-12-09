import React from "react";

const EMOJI = { coffee: "☕", yoga: "🧘", life: "💬" };
const LABEL = { coffee: "Cà phê", yoga: "Yoga", life: "Đời sống" };

export default function ProfilePicker({ profiles, onPick }) {
  return (
    <div className="h-full flex flex-col justify-center px-6 max-w-md mx-auto safe-t safe-b">
      <p className="text-xs uppercase tracking-[0.2em] text-crema font-medium">Life Coach</p>
      <h1 className="text-3xl font-semibold mt-2 leading-tight">Ai đang học hôm nay?</h1>
      <p className="text-stone-500 mt-2 text-sm">Học và rèn luyện mỗi ngày, cho cả nhà.</p>
      <div className="mt-8 space-y-3">
        {profiles.map((p) => (
          <button
            key={p.id}
            onClick={() => onPick(p)}
            className="w-full text-left rounded-2xl bg-white border border-stone-200 p-5 active:scale-[0.99] transition shadow-sm"
          >
            <div className="flex items-center gap-4">
              <span className="text-3xl">{EMOJI[p.track_preference]}</span>
              <div>
                <div className="font-semibold">{p.display_name}</div>
                <div className="text-sm text-stone-500">
                  {LABEL[p.track_preference]} · giọng {p.accent_preference === "en-AU" ? "Úc" : "Anh"}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
