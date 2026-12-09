import React, { useEffect, useRef, useState } from "react";
import { supabase } from "../../../shared/supabase.js";
import { T } from "../lib/tables.js";
import { nextSchedule } from "../lib/sm2.js";
import {
  speak, canRecord, startRecording, transcribe, browserListen, scoreWords,
} from "../lib/speech.js";
import { API } from "../../../shared/supabase.js";

const RATINGS = [
  { q: 1, label: "Quên", cls: "bg-red-50 text-red-700 border-red-200" },
  { q: 3, label: "Khó", cls: "bg-orange-50 text-orange-700 border-orange-200" },
  { q: 4, label: "Được", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { q: 5, label: "Dễ", cls: "bg-sky-50 text-sky-700 border-sky-200" },
];

function ChunkCard({ chunk, progress, profile, accent, onRated }) {
  const [shadow, setShadow] = useState(null); // { words, percent, heard }
  const [state, setState] = useState("idle"); // idle | recording | scoring
  const [msg, setMsg] = useState("");
  const [revealed, setRevealed] = useState(false);
  const recRef = useRef(null);

  const due = !progress || new Date(progress.next_review_at) <= new Date();

  async function toggleMic() {
    setMsg("");
    if (state === "recording") {
      recRef.current?.stop();
      return;
    }
    try {
      if (API && canRecord()) {
        const rec = await startRecording();
        recRef.current = rec;
        setState("recording");
        const blob = await rec.done;
        setState("scoring");
        const heard = await transcribe(blob);
        setShadow({ ...scoreWords(chunk.phrase, heard), heard });
      } else {
        const sr = browserListen(accent);
        if (!sr) {
          setMsg("Thiết bị này chưa hỗ trợ thu âm. Hãy cấu hình VITE_API_URL.");
          return;
        }
        recRef.current = sr;
        setState("recording");
        const heard = await sr.result;
        setState("scoring");
        setShadow({ ...scoreWords(chunk.phrase, heard), heard });
      }
    } catch (e) {
      setMsg(e.message === "NOT_ALLOWED" || e.name === "NotAllowedError" ? "Chưa cấp quyền micro." : "Không chấm được, thử lại nhé.");
    } finally {
      setState("idle");
    }
  }

  async function rate(q) {
    const sched = nextSchedule(progress, q);
    const row = { profile_id: profile.id, chunk_id: chunk.id, ...sched };
    const { error } = await supabase.from(T.progress).upsert(row, { onConflict: "profile_id,chunk_id" });
    if (error) setMsg("Lưu tiến độ lỗi: " + error.message);
    else { onRated(row); setRevealed(false); }
  }

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="text-lg font-semibold leading-snug">
          {shadow ? (
            shadow.words.map((w, i) => (
              <span key={i} className={w.ok ? "text-emerald-600" : "text-red-500"}>{w.word} </span>
            ))
          ) : chunk.phrase}
        </div>
        {progress && (
          <span className={`shrink-0 text-[11px] px-2 py-0.5 rounded-full ${due ? "bg-amber-100 text-amber-800" : "bg-stone-100 text-stone-500"}`}>
            {due ? "Đến hạn" : `${progress.interval_days}d`}
          </span>
        )}
      </div>

      <div className="text-stone-700">{chunk.meaning_vi}</div>
      {chunk.native_tip && <div className="text-sm text-stone-500 bg-stone-50 rounded-xl p-3">💡 {chunk.native_tip}</div>}

      <div className="flex gap-2">
        <button onClick={() => speak(chunk.phrase, "en-GB", 0.9)} className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm active:bg-stone-100">🔊 UK</button>
        <button onClick={() => speak(chunk.phrase, "en-AU", 0.9)} className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm active:bg-stone-100">🔊 AU</button>
        <button
          onClick={toggleMic}
          disabled={state === "scoring"}
          className={`flex-[1.4] py-2.5 rounded-xl text-sm font-medium transition ${
            state === "recording" ? "bg-red-600 text-white animate-pulse" : "bg-ink text-cream"
          }`}
        >
          {state === "recording" ? "■ Dừng" : state === "scoring" ? "Đang chấm…" : "🎙 Đọc theo"}
        </button>
      </div>

      {shadow && (
        <div className="text-sm">
          <span className="font-semibold">{shadow.percent}%</span>
          <span className="text-stone-500"> · nghe được: “{shadow.heard || "…"}”</span>
        </div>
      )}
      {msg && <div className="text-sm text-red-600">{msg}</div>}

      {!revealed ? (
        <button onClick={() => setRevealed(true)} className="w-full text-sm text-crema font-medium py-1">
          Chấm độ nhớ →
        </button>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {RATINGS.map((r) => (
            <button key={r.q} onClick={() => rate(r.q)} className={`py-2 rounded-xl border text-sm font-medium ${r.cls}`}>
              {r.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Chunks({ lesson, profile }) {
  const [chunks, setChunks] = useState([]);
  const [progress, setProgress] = useState({});
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      const c = await supabase.from(T.chunks).select("*").eq("lesson_id", lesson.id).order("phrase");
      if (c.error) return setError(c.error.message);
      setChunks(c.data);
      const ids = c.data.map((x) => x.id);
      if (!ids.length) return;
      const p = await supabase.from(T.progress).select("*").eq("profile_id", profile.id).in("chunk_id", ids);
      if (!p.error) setProgress(Object.fromEntries(p.data.map((r) => [r.chunk_id, r])));
    })();
  }, [lesson.id, profile.id]);

  if (error) return <p className="text-red-600 text-sm pt-4">{error}</p>;

  return (
    <div className="space-y-3 pt-2">
      {chunks.map((c) => (
        <ChunkCard
          key={c.id}
          chunk={c}
          progress={progress[c.id]}
          profile={profile}
          accent={lesson.accent_focus}
          onRated={(row) => setProgress((s) => ({ ...s, [c.id]: row }))}
        />
      ))}
    </div>
  );
}
