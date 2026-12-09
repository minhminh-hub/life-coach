import React, { useEffect, useRef, useState } from "react";
import { API } from "../../../shared/supabase.js";
import { speak, canRecord, startRecording, transcribe } from "../lib/speech.js";

export default function Roleplay({ lesson, profile }) {
  const accent = lesson.accent_focus || profile.accent_preference;
  const [messages, setMessages] = useState([]); // { who: 'me'|'ai', text, upgrade?, tip? }
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");
  const recRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, busy]);

  if (!API)
    return (
      <div className="pt-6 text-sm text-stone-600 space-y-2">
        <p className="font-medium text-ink">AI Roleplay cần Cloudflare Worker.</p>
        <p>Deploy thư mục <code className="bg-stone-100 px-1 rounded">worker/</code>, rồi đặt biến <code className="bg-stone-100 px-1 rounded">VITE_API_URL</code> trong Cloudflare Pages và build lại.</p>
      </div>
    );

  async function send(text) {
    const t = text.trim();
    if (!t || busy) return;
    setError("");
    setInput("");
    const history = messages.map((m) => ({ role: m.who === "me" ? "user" : "assistant", content: m.text }));
    setMessages((m) => [...m, { who: "me", text: t }]);
    setBusy(true);
    try {
      const res = await fetch(`${API}/api/english/roleplay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: `${lesson.role} — ${lesson.context}`, accent, userMessage: t, history }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || `HTTP ${res.status}`);
      setMessages((m) => [...m, { who: "ai", text: d.reply, upgrade: d.native_upgrade, tip: d.tip_vi }]);
      speak(d.reply, accent, 1, "m");
    } catch (e) {
      setError("AI chưa trả lời được, thử lại nhé. (" + (e.message || "lỗi") + ")");
    } finally {
      setBusy(false);
    }
  }

  async function toggleMic() {
    if (recording) return recRef.current?.stop();
    try {
      const rec = await startRecording();
      recRef.current = rec;
      setRecording(true);
      const blob = await rec.done;
      setRecording(false);
      setBusy(true);
      const text = await transcribe(blob);
      setBusy(false);
      if (text) send(text); else setError("Không nghe rõ, thử lại nhé.");
    } catch {
      setRecording(false);
      setBusy(false);
      setError("Chưa dùng được micro.");
    }
  }

  return (
    <div className="flex flex-col h-full pt-2">
      <div className="flex-1 space-y-3 pb-3">
        {!messages.length && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
            Tình huống: {lesson.context}<br />Bạn nói trước nhé — AI sẽ đáp bằng giọng {accent === "en-AU" ? "Úc" : "Anh"} và gợi ý cách nói tự nhiên hơn.
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.who === "me" ? "flex justify-end" : "flex justify-start"}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${m.who === "me" ? "bg-ink text-cream" : "bg-white border border-stone-200"}`}>
              <div>{m.text}</div>
              {m.upgrade && (
                <div className="mt-2 pt-2 border-t border-stone-200 text-sm">
                  <div className="text-xs text-emerald-700 font-medium">Nói tự nhiên hơn</div>
                  <div className="text-stone-800">{m.upgrade}</div>
                  {m.tip && <div className="text-stone-500 mt-1">{m.tip}</div>}
                </div>
              )}
            </div>
          </div>
        ))}
        {busy && <div className="text-sm text-stone-400">…</div>}
        {error && <div className="text-sm text-red-600">{error}</div>}
        <div ref={endRef} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="sticky bottom-0 bg-cream pt-2 flex gap-2">
        {canRecord() && (
          <button type="button" onClick={toggleMic} className={`w-12 rounded-xl ${recording ? "bg-red-600 text-white animate-pulse" : "bg-white border border-stone-200"}`} aria-label="Nói">🎙</button>
        )}
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Gõ câu tiếng Anh…"
          className="flex-1 rounded-xl border border-stone-200 bg-white px-4 py-3 outline-none focus:border-amber-400"
        />
        <button className="px-4 rounded-xl bg-ink text-cream font-medium disabled:opacity-40" disabled={busy || !input.trim()}>Gửi</button>
      </form>
    </div>
  );
}
