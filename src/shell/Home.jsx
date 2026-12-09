import React from "react";
import { MODULES } from "../modules/index.js";

export default function Home({ profile, onOpen, onSwitch }) {
  return (
    <div className="h-full flex flex-col max-w-xl mx-auto">
      <header className="px-5 safe-t pb-3 flex items-center justify-between">
        <div>
          <p className="text-xs text-stone-500">Xin chào</p>
          <h1 className="text-xl font-semibold">{profile.display_name}</h1>
        </div>
        <button onClick={onSwitch} className="text-sm text-crema font-medium px-3 py-2 rounded-lg active:bg-stone-100">
          Đổi hồ sơ
        </button>
      </header>
      <main className="flex-1 overflow-y-auto px-5 pb-8 pt-2">
        <p className="text-xs uppercase tracking-[0.2em] text-crema font-medium mb-3">Life Coach</p>
        <div className="grid gap-3">
          {MODULES.map((m) => (
            <button
              key={m.id}
              onClick={() => onOpen(m.id)}
              className="text-left bg-white rounded-2xl border border-stone-200 p-5 shadow-sm active:scale-[0.99] transition flex items-center gap-4"
            >
              <span className="text-3xl">{m.icon}</span>
              <div>
                <div className="font-semibold">{m.name}</div>
                <div className="text-sm text-stone-500">{m.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}
