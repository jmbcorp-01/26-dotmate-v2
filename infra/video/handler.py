# Lambda dotmate-video: 관리자 "유튜브" 메뉴의 영상 한 편을 만듭니다.
# dotmate-sales-api가 {"key": {"pk": "YTV", "sk": "2027-01-05#shorts"}}로 비동기 호출합니다.
# 1) DynamoDB에서 대본(장면)과 음성 설정(SETTINGS/youtube)을 읽고
# 2) render.py로 mp4·썸네일을 만들어 홈페이지 버킷 uploads/yt/<임의 폴더>/ 에 올린 뒤
# 3) 같은 항목을 status=ready(실패면 failed)로 바꿉니다. 비밀 값은 호출 내용에 싣지 않습니다.
import os
import secrets
import tempfile
import time
import traceback

import boto3

from render import Renderer, RenderError

TABLE = os.environ.get("TABLE_NAME", "dotmate-sales")
BUCKET = os.environ.get("MEDIA_BUCKET", "dotmate-co-kr-web")
BASE = os.environ.get("MEDIA_BASE", "https://dotmate.co.kr")
db = boto3.resource("dynamodb").Table(TABLE)
s3 = boto3.client("s3")


def now():
    return time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime())


def handler(event, context=None):
    key = event.get("key") or {}
    if key.get("pk") != "YTV" or not key.get("sk"):
        return {"ok": False, "error": "bad_key"}
    item = db.get_item(Key=key).get("Item")
    if not item:
        return {"ok": False, "error": "not_found"}
    st = db.get_item(Key={"pk": "SETTINGS", "sk": "youtube"}).get("Item") or {}
    rev = item.get("rev")

    def save(**fields):
        cur = db.get_item(Key=key).get("Item") or {}
        if cur.get("rev") != rev:  # 그사이 대본을 다시 만들었으면 이 결과는 버립니다
            print("stale render skipped", key, rev, cur.get("rev"))
            return
        cur.update(fields)
        cur["updatedAt"] = now()
        db.put_item(Item=cur)

    script = item.get("script") or {}
    voice = {
        "apiKey": st.get("elevenKey") or os.environ.get("ELEVENLABS_API_KEY", ""),
        "voiceId": st.get("voiceId") or "",
        "model": st.get("voiceModel") or "eleven_multilingual_v2",
        "speed": float(st.get("voiceSpeed") or 1.08),
    }
    if not voice["apiKey"] or not voice["voiceId"]:
        save(status="failed", error="voice_missing")
        return {"ok": False, "error": "voice_missing"}
    job = {
        "kind": item.get("kind"),
        "hook": script.get("hook") or script.get("title"),
        "thumb": script.get("thumb"),
        "scenes": script.get("scenes") or [],
        "voice": voice,
        "falKey": st.get("falKey") or "",
    }
    t0 = time.time()
    try:
        with tempfile.TemporaryDirectory() as tmp:
            out = Renderer(job["kind"]).render(job, tmp)
            folder = f"uploads/yt/{key['sk'][:10]}-{secrets.token_hex(6)}/"
            urls = {}
            for name, path, ctype in [("video", out["video"], "video/mp4"), ("thumb", out["thumb"], "image/jpeg")]:
                k = folder + os.path.basename(path)
                s3.upload_file(path, BUCKET, k, ExtraArgs={"ContentType": ctype, "CacheControl": "public, max-age=31536000, immutable"})
                urls[name] = f"{BASE}/{k}"
        save(
            status="ready",
            error=None,
            video={"url": urls["video"], "thumb": urls["thumb"], "seconds": str(out["seconds"]), "chars": out["chars"], "talkSec": str(out["talkSec"]), "renderSec": round(time.time() - t0)},
        )
        return {"ok": True, **urls}
    except RenderError as e:
        print("render error", e.code, e.detail)
        save(status="failed", error=e.code)
        return {"ok": False, "error": e.code}
    except Exception:
        traceback.print_exc()
        save(status="failed", error="render_failed")
        return {"ok": False, "error": "render_failed"}
