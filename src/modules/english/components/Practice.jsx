import React, { useState } from "react";
import ReadListen from "./ReadListen.jsx";
import Chunks from "./Chunks.jsx";
import Roleplay from "./Roleplay.jsx";
import { stopSpeaking } from "../lib/speech.js";

const TABS = [
  { id: "read", label: "Đọc & Nghe" },
  { id: "chunks", label: "Chunks" },
  { id: "roleplay", label: "Roleplay" },
];

export default function Practice({ lesson, profile, onBack }) {
  const [tab, setTab] = useState("read");

  return (
    <div className="h-full flex flex-col max-w-xl mx-auto">
      <header className="px-4 safe-t pb-2 flex items-center gap-2">
        <button onClick={() => { stopSpeaking(); onBack(); }} className="p-2 -ml-2 text-xl" aria-label="Quay lại">←</button>
        <div className="min-w-0">
          <div className="text-xs text-stone-500">{lesson.role} · {lesson.level}</div>
          <h1 className="font-semibold leading-tight truncate">{lesson.title_vi}</h1>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 pb-4">
        {tab === "read" && <ReadListen lesson={lesson} />}
        {tab === "chunks" && <Chunks lesson={lesson} profile={profile} />}
        {tab === "roleplay" && <Roleplay lesson={lesson} profile={profile} />}
      </main>

      <nav className="grid grid-cols-3 border-t border-stone-200 bg-white safe-b pt-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => { stopSpeaking(); setTab(t.id); }}
            className={`py-3 text-sm font-medium ${tab === t.id ? "text-crema" : "text-stone-400"}`}
          >
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
