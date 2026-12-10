import { API } from "../../../shared/supabase.js";

// ---------- Đọc to (TTS của trình duyệt, dùng khi chưa có file MP3 trên R2) ----------
let voicesCache = [];
function loadVoices() {
  if (!("speechSynthesis" in window)) return [];
  voicesCache = window.speechSynthesis.getVoices();
  return voicesCache;
}
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

function pickVoice(lang) {
  const voices = voicesCache.length ? voicesCache : loadVoices();
  const exact = voices.find((v) => v.lang.replace("_", "-") === lang);
  if (exact) return exact;
  const fallbackGB = lang === "en-AU" ? ["en-GB", "en-NZ"] : ["en-AU"];
  for (const l of fallbackGB) {
    const v = voices.find((x) => x.lang.replace("_", "-") === l);
    if (v) return v;
  }
  return voices.find((v) => v.lang.startsWith("en")) || null;
}

export function hasVoice(lang) {
  const v = pickVoice(lang);
  return !!v && v.lang.replace("_", "-") === lang;
}

let currentAudio = null;
let speakToken = 0; // mỗi lần speak() là một "lượt"; lượt cũ bị huỷ thì không được phát nữa

// Giọng chuẩn từ Worker (Aura-2). Lỗi hoặc chưa có Worker thì trả false để dùng giọng trình duyệt.
function playServerVoice(text, lang, rate, voice, isCurrent) {
  return new Promise((resolve) => {
    if (!API) return resolve(false);
    const q = new URLSearchParams({ text, accent: lang, voice });
    const a = new Audio(`${API}/api/tts?${q}`);
    a.playbackRate = rate; // giữ nguyên cao độ khi chậm lại
    currentAudio = a;
    let started = false;
    a.onplaying = () => (started = true);
    a.onended = () => resolve(true);
    a.onerror = () => resolve(started);
    // Bị lượt mới huỷ (pause) thì play() báo lỗi: coi như xong, KHÔNG được chuyển sang giọng khác
    a.play().catch(() => resolve(!isCurrent()));
  });
}

// voice: "f" (nữ) | "m" (nam)
export async function speak(text, lang = "en-AU", rate = 1, voice = "f") {
  stopSpeaking();
  const my = ++speakToken;
  const ok = await playServerVoice(text, lang, rate, voice, () => my === speakToken);
  // Chỉ dùng giọng trình duyệt khi giọng chuẩn thật sự lỗi và lượt này chưa bị lượt mới / nút dừng huỷ
  if (ok || my !== speakToken) return;
  await browserSpeak(text, lang, rate);
}

function browserSpeak(text, lang, rate) {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = rate;
    const v = pickVoice(lang);
    if (v) u.voice = v;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

export function stopSpeaking() {
  speakToken++; // huỷ mọi lượt đang chờ
  if (currentAudio) {
    currentAudio.onended = currentAudio.onerror = null;
    currentAudio.pause();
    currentAudio = null;
  }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

// ---------- Thu âm + nhận giọng nói ----------
export function canRecord() {
  return !!(navigator.mediaDevices && window.MediaRecorder);
}

export async function startRecording() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const rec = new MediaRecorder(stream);
  const chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((resolve) => {
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      resolve(new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
    };
  });
  rec.start();
  return { stop: () => rec.state !== "inactive" && rec.stop(), done };
}

export async function transcribe(blob) {
  if (!API) throw new Error("NO_API");
  const res = await fetch(`${API}/api/english/stt`, { method: "POST", body: blob });
  if (!res.ok) throw new Error("STT_FAILED");
  const data = await res.json();
  return data.text || "";
}

// Dự phòng khi chưa có Worker: nhận giọng bằng trình duyệt (Safari iOS / Chrome)
export function browserListen(lang = "en-AU") {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  const r = new SR();
  r.lang = lang;
  r.interimResults = false;
  r.maxAlternatives = 1;
  const result = new Promise((resolve, reject) => {
    r.onresult = (e) => resolve(e.results[0][0].transcript);
    r.onerror = (e) => reject(new Error(e.error || "SR_ERROR"));
    r.onend = () => resolve("");
  });
  r.start();
  return { stop: () => r.stop(), result };
}

// ---------- So khớp từ để tô xanh / đỏ ----------
const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, "");

export function scoreWords(target, heard) {
  const heardSet = new Set(heard.split(/\s+/).map(norm).filter(Boolean));
  const words = target.split(/\s+/).map((w) => ({ raw: w, key: norm(w) }));
  const scored = words.map((w) => ({ word: w.raw, ok: !w.key || heardSet.has(w.key) }));
  const considered = words.filter((w) => w.key).length || 1;
  const hit = scored.filter((s, i) => words[i].key && s.ok).length;
  return { words: scored, percent: Math.round((hit / considered) * 100) };
}
