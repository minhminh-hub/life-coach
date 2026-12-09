// Model Workers AI. Cloudflare ngừng model cũ định kỳ: nếu AI báo "deprecated", chọn model mới tại
// https://developers.cloudflare.com/workers-ai/models/ rồi sửa 2 dòng dưới (bản "-fast" vẫn được giữ).
const LLM_MODEL = "@cf/meta/llama-3.1-8b-instruct-fast";
const STT_MODEL = "@cf/openai/whisper-large-v3-turbo";
const TTS_MODEL = "@cf/deepgram/aura-2-en"; // giọng người thật; $0.03 / 1000 ký tự, nên có cache bên dưới

// Giọng theo accent: f = nữ, m = nam. Đổi tên ở đây nếu muốn giọng khác
// (danh sách: https://developers.cloudflare.com/workers-ai/models/aura-2-en/)
const VOICES = {
  "en-AU": { f: "theia", m: "hyperion" },
  "en-GB": { f: "pandora", m: "draco" },
};
const TTS_MAX_CHARS = 400;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function toBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

function parseJsonLoose(text) {
  text = String(text);
  try { return JSON.parse(text); } catch {}
  const m = text.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch {} }
  return null;
}

export default {
  async fetch(request, env, ctx) {
    try {
      return await handle(request, env, ctx);
    } catch (e) {
      return Response.json({ error: String(e?.message || e) }, { status: 500, headers: cors });
    }
  },
};

async function handle(request, env, ctx) {
  {
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    const url = new URL(request.url);

    // 1) [english] Speech-to-text (chấm phát âm / shadowing)
    if (request.method === "POST" && url.pathname === "/api/english/stt") {
      const buf = await request.arrayBuffer();
      if (!buf.byteLength) return Response.json({ text: "" }, { headers: cors });
      const r = await env.AI.run(STT_MODEL, {
        audio: toBase64(buf),
        language: "en",
      });
      return Response.json({ text: (r.text || "").trim() }, { headers: cors });
    }

    // 1b) Giọng đọc chuẩn (Aura-2). GET để trình duyệt/Cloudflare cache lại: cùng câu + giọng chỉ tính phí 1 lần
    if (request.method === "GET" && url.pathname === "/api/tts") {
      const text = (url.searchParams.get("text") || "").trim().slice(0, TTS_MAX_CHARS);
      const accent = url.searchParams.get("accent") === "en-GB" ? "en-GB" : "en-AU";
      const gender = url.searchParams.get("voice") === "m" ? "m" : "f";
      if (!text) return new Response("Thiếu text", { status: 400, headers: cors });

      const cacheKey = new Request(
        `${url.origin}/api/tts?accent=${accent}&voice=${gender}&text=${encodeURIComponent(text)}`
      );
      const cache = caches.default;
      const hit = await cache.match(cacheKey);
      if (hit) return hit;

      const out = await env.AI.run(TTS_MODEL, {
        text,
        speaker: VOICES[accent][gender],
        encoding: "mp3",
      });
      let body;
      if (out instanceof ReadableStream || out instanceof ArrayBuffer) {
        body = await new Response(out).arrayBuffer();
      } else if (out && typeof out === "object" && out.audio) {
        const bin = atob(out.audio);
        body = Uint8Array.from(bin, (c) => c.charCodeAt(0)).buffer;
      } else {
        throw new Error("TTS trả về định dạng không nhận ra");
      }
      const res = new Response(body, {
        headers: { ...cors, "Content-Type": "audio/mpeg", "Cache-Control": "public, max-age=31536000, immutable" },
      });
      ctx.waitUntil(cache.put(cacheKey, res.clone()));
      return res;
    }

    // 2) [english] AI Roleplay
    if (request.method === "POST" && url.pathname === "/api/english/roleplay") {
      const { role = "everyday", accent = "en-AU", userMessage = "", history = [] } = await request.json();
      const who = accent === "en-GB" ? "British" : "Australian";
      const system = `You are a native ${who} English speaker roleplaying this scenario: ${role}.
Reply naturally, politely and briefly (1-2 sentences) as the other person in the scene, using authentic ${who} phrasing.
Then, if the learner's sentence sounds stiff or textbook, give ONE more natural native phrasing; otherwise repeat their sentence.
Also give a one-line tip in Vietnamese explaining the difference.
Return ONLY valid JSON: {"reply":"...","native_upgrade":"...","tip_vi":"..."}`;

      const ai = await env.AI.run(LLM_MODEL, {
        messages: [
          { role: "system", content: system },
          ...history.slice(-8),
          { role: "user", content: userMessage },
        ],
        max_tokens: 300,
      });
      // Workers AI có thể trả sẵn object (khi model xuất JSON) hoặc chuỗi
      const raw = ai.response ?? "";
      const parsed =
        raw && typeof raw === "object"
          ? raw
          : parseJsonLoose(String(raw)) || { reply: String(raw).trim(), native_upgrade: "", tip_vi: "" };
      return Response.json(
        { reply: parsed.reply || "", native_upgrade: parsed.native_upgrade || "", tip_vi: parsed.tip_vi || "" },
        { headers: cors }
      );
    }

    // 3) Stream MP3 từ R2 (dùng chung các module)
    if (request.method === "GET" && url.pathname.startsWith("/api/audio/")) {
      if (!env.AUDIO_BUCKET) return new Response("R2 chưa được bật", { status: 404, headers: cors });
      const key = decodeURIComponent(url.pathname.replace("/api/audio/", ""));
      const obj = await env.AUDIO_BUCKET.get(key);
      if (!obj) return new Response("Audio not found", { status: 404, headers: cors });
      return new Response(obj.body, {
        headers: { ...cors, "Content-Type": "audio/mpeg", "Cache-Control": "public, max-age=31536000" },
      });
    }

    return new Response("Life Coach API is running", { headers: cors });
  }
}
