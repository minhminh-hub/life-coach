import React, { useRef, useState } from "react";
import { speak, stopSpeaking } from "../lib/speech.js";
import { audioSrc } from "../../../shared/supabase.js";

export default function ReadListen({ lesson }) {
  const [rate, setRate] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState(-1);
  const stopFlag = useRef(false);
  const runId = useRef(0); // mỗi lần bấm nghe cả đoạn là một lượt; lượt cũ tự thoát
  const audioRef = useRef(null);
  const src = audioSrc(lesson.audio_url);
  // Mỗi người nói một giọng: người đầu nữ, người thứ hai nam, ...
  const names = [...new Set(lesson.dialogue.map((d) => d.speaker))];
  const voiceOf = (i) => (names.indexOf(lesson.dialogue[i].speaker) % 2 === 0 ? "f" : "m");

  async function playAll() {
    if (playing) {
      runId.current++;
      stopFlag.current = true;
      stopSpeaking();
      audioRef.current?.pause();
      setPlaying(false);
      setActive(-1);
      return;
    }
    stopFlag.current = false;
    const myRun = ++runId.current;
    setPlaying(true);
    if (src && audioRef.current) {
      audioRef.current.playbackRate = rate;
      audioRef.current.onended = () => setPlaying(false);
      audioRef.current.play();
      return;
    }
    for (let i = 0; i < lesson.dialogue.length; i++) {
      if (stopFlag.current || runId.current !== myRun) return;
      setActive(i);
      await speak(lesson.dialogue[i].text, lesson.accent_focus, rate, voiceOf(i));
    }
    if (runId.current !== myRun) return;
    setActive(-1);
    setPlaying(false);
  }

  async function playLine(i) {
    runId.current++;
    stopFlag.current = true;
    setPlaying(false);
    setActive(i);
    await speak(lesson.dialogue[i].text, lesson.accent_focus, rate, voiceOf(i));
    setActive(-1);
  }

  return (
    <div className="space-y-4 pt-2">
      <p className="text-sm text-stone-600">{lesson.context}</p>

      {lesson.reading_text && (
        <details className="rounded-2xl bg-white border border-stone-200 p-4">
          <summary className="text-sm font-medium cursor-pointer">📖 Bài đọc ngắn</summary>
          <p className="text-sm leading-relaxed mt-2">{lesson.reading_text}</p>
          <button
            onClick={() => { stopFlag.current = true; setPlaying(false); speak(lesson.reading_text, lesson.accent_focus, rate, "f"); }}
            className="mt-3 text-sm text-crema font-medium"
          >
            🔊 Nghe bài đọc
          </button>
        </details>
      )}

      <div className="flex items-center gap-2">
        <button
          onClick={playAll}
          className="flex-1 bg-ink text-cream rounded-xl py-3 font-medium active:opacity-80"
        >
          {playing ? "■ Dừng" : "▶ Nghe cả đoạn"}
        </button>
        {[0.85, 1].map((r) => (
          <button
            key={r}
            onClick={() => setRate(r)}
            className={`px-4 py-3 rounded-xl text-sm border ${
              rate === r ? "bg-amber-100 border-amber-300 text-amber-900" : "bg-white border-stone-200 text-stone-600"
            }`}
          >
            {r}x
          </button>
        ))}
      </div>
      {src && <audio ref={audioRef} src={src} preload="none" />}

      <div className="space-y-2">
        {lesson.dialogue.map((d, i) => (
          <button
            key={i}
            onClick={() => playLine(i)}
            className={`w-full text-left rounded-2xl p-4 border transition ${
              active === i ? "bg-amber-50 border-amber-300" : "bg-white border-stone-200"
            }`}
          >
            <div className="text-xs font-medium text-crema mb-1">{d.speaker}</div>
            <div className="leading-relaxed">{d.text}</div>
          </button>
        ))}
        <p className="text-xs text-stone-400">Chạm vào từng câu để nghe lại riêng câu đó.</p>
      </div>

      {lesson.viet_error_note && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
          <div className="text-xs uppercase tracking-wider text-amber-700 mb-1">Lỗi người Việt hay mắc</div>
          <p className="text-sm leading-relaxed text-amber-950">{lesson.viet_error_note}</p>
        </div>
      )}

      {lesson.us_comparison && (
        <div className="rounded-2xl bg-stone-900 text-stone-100 p-4">
          <div className="text-xs uppercase tracking-wider text-amber-400 mb-1">US vs {lesson.accent_focus === "en-AU" ? "AU" : "UK"}</div>
          <p className="text-sm leading-relaxed">{lesson.us_comparison}</p>
        </div>
      )}
    </div>
  );
}
