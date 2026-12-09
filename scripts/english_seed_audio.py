"""[english] sinh MP3 bằng edge-tts -> upload R2 -> ghi đường dẫn vào Supabase.

Chạy trên MacBook (cần internet tới Microsoft + Cloudflare + Supabase):
  pip install edge-tts boto3 supabase
  export SUPABASE_URL=...  SUPABASE_SERVICE_ROLE_KEY=...
  export R2_ACCOUNT_ID=... R2_ACCESS_KEY_ID=... R2_SECRET_ACCESS_KEY=...
  python scripts/english_seed_audio.py

Sau khi chạy, app tự dùng MP3 (audio_url / audio_uk_url / audio_au_url) thay cho giọng trình duyệt.
Key lưu trong DB chỉ là tên file (vd lessons/coffee_barista_01.mp3); Worker phát qua /api/audio/<key>.
"""
import asyncio, io, json, os, re
import boto3, edge_tts
from supabase import create_client

BUCKET = "english-coach-audio"
VOICE = {"en-AU": "en-AU-NatashaNeural", "en-GB": "en-GB-SoniaNeural"}
VOICE_MALE = {"en-AU": "en-AU-WilliamNeural", "en-GB": "en-GB-RyanNeural"}

sb = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_ROLE_KEY"])
r2 = boto3.client(
    "s3",
    endpoint_url=f"https://{os.environ['R2_ACCOUNT_ID']}.r2.cloudflarestorage.com",
    aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
    aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
    region_name="auto",
)

def slug(s): return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:60]

async def tts(text, voice):
    buf = bytearray()
    async for c in edge_tts.Communicate(text, voice).stream():
        if c["type"] == "audio": buf += c["data"]
    return bytes(buf)

def upload(key, data):
    r2.upload_fileobj(io.BytesIO(data), BUCKET, key, ExtraArgs={"ContentType": "audio/mpeg"})
    return key

async def main():
    scenarios = json.load(open("seed/english/scenarios.json", encoding="utf-8"))
    for s in scenarios:
        accent = s["accent_focus"]
        # Hội thoại: người nói đầu tiên giọng nữ, người thứ hai giọng nam
        speakers = list(dict.fromkeys(d["speaker"] for d in s["dialogue"]))
        parts = []
        for d in s["dialogue"]:
            voice = VOICE[accent] if speakers.index(d["speaker"]) % 2 == 0 else VOICE_MALE[accent]
            parts.append(await tts(d["text"], voice))
        key = upload(f"lessons/{s['id']}.mp3", b"".join(parts))
        sb.table("en_lessons").update({"audio_url": key}).eq("id", s["id"]).execute()
        print("lesson", s["id"])

        for c in s["key_chunks"]:
            uk = upload(f"chunks/{s['id']}/{slug(c['phrase'])}-uk.mp3", await tts(c["phrase"], VOICE["en-GB"]))
            au = upload(f"chunks/{s['id']}/{slug(c['phrase'])}-au.mp3", await tts(c["phrase"], VOICE["en-AU"]))
            sb.table("en_chunks").update({"audio_uk_url": uk, "audio_au_url": au}) \
              .eq("lesson_id", s["id"]).eq("phrase", c["phrase"]).execute()
            print("  chunk", c["phrase"])

asyncio.run(main())
