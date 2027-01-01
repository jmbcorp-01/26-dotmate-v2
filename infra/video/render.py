# 닷메이트 매일 유튜브 영상 렌더러 v2 (쇼츠 9:16, 홍보 영상 16:9)
#
# 1) ElevenLabs로 장면마다 음성과 글자별 시각을 받고
# 2) 캐릭터가 말하는 장면만 모아 손짓 클립(assets/clips)에 립싱크(fal LatentSync)를 입힌 뒤
# 3) 장면 종류(talk 캐릭터 / image 화면 / big 큰 글자 / list 쌓이는 목록)에 맞춰 그리고
#    단어 자막, 장면 전환, 효과음, 말할 때 작아지는 배경음을 더해 mp4와 썸네일을 만듭니다.
# 의존성: Pillow, ffmpeg 실행 파일
import base64
import io
import json
import math
import os
import random
import struct
import subprocess
import time
import urllib.error
import urllib.request
import wave

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

FPS = 30
SR = 44100
GAP = 0.16
INTRO = 0.1
OUTRO = 2.8
TRANS = 8  # 장면 전환 프레임 수
RED = (216, 46, 40)
INK = (17, 17, 20)
WHITE = (255, 255, 255)
PAPER = (251, 252, 251)  # 캐릭터 클립 배경과 같은 흰색
TYPES = ("talk", "image", "big", "list")
ASSETS = os.environ.get("VIDEO_ASSETS") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")

# 손짓 클립: 포즈 → 파일 (assets/clips/<kind>/)
CLIPS = {
    "shorts": {"wave": "wave", "explain": "explain", "phone": "phone", "point": "point", "thumbs": "thumbs", "listen": "explain2"},
    "promo": {"wave": "wave", "explain": "explain", "phone": "phone", "point": "explain2", "thumbs": "thumbs", "listen": "listen"},
}
SIZE = {"shorts": (1080, 1920), "promo": (1920, 1080)}


class RenderError(Exception):
    def __init__(self, code, detail=""):
        super().__init__(code)
        self.code = code
        self.detail = detail


def ffmpeg_bin():
    if os.environ.get("FFMPEG"):
        return os.environ["FFMPEG"]
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return "ffmpeg"


def run_ff(args, **kw):
    p = subprocess.run([ffmpeg_bin(), "-y", "-loglevel", "error", *args], capture_output=True, **kw)
    if p.returncode:
        raise RenderError("encode_failed", p.stderr[-300:].decode("utf8", "ignore"))
    return p.stdout


_fonts = {}


def font(weight, size):
    k = (weight, int(size))
    if k not in _fonts:
        _fonts[k] = ImageFont.truetype(os.path.join(ASSETS, f"Pretendard-{weight}.ttf"), int(size))
    return _fonts[k]


_probe = ImageDraw.Draw(Image.new("RGB", (1, 1)))


def width(text, f):
    return _probe.textlength(text, font=f)


def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def ease_out(t):
    return 1 - (1 - clamp(t)) ** 3


def ease_back(t):
    t = clamp(t) - 1
    return 1 + 2.70158 * t**3 + 1.70158 * t**2


# ---------- 음성 ----------


def tts(text, voice, prev_text="", next_text=""):
    """(PCM 바이트, [(낱말, 시작초, 끝초)])"""
    model = voice.get("model") or "eleven_multilingual_v2"
    v3 = model.startswith("eleven_v3")
    body = {"text": text, "model_id": model, "voice_settings": {"stability": 0.5 if v3 else 0.45, "similarity_boost": 0.85, "use_speaker_boost": True}}
    if not v3:
        body["voice_settings"].update(style=0.2, speed=float(voice.get("speed") or 1.0))
        if prev_text:
            body["previous_text"] = prev_text
        if next_text:
            body["next_text"] = next_text
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice['voiceId']}/with-timestamps?output_format=mp3_44100_128",
        data=json.dumps(body).encode(),
        headers={"xi-api-key": voice["apiKey"], "Content-Type": "application/json"},
    )
    try:
        r = json.load(urllib.request.urlopen(req, timeout=90))
    except urllib.error.HTTPError as e:
        detail = e.read()[:300].decode("utf8", "ignore")
        raise RenderError("voice_quota" if e.code == 429 or "quota" in detail else "voice_key_invalid" if e.code in (401, 403) else "voice_error", f"{e.code} {detail}")
    pcm = run_ff(["-i", "pipe:0", "-f", "s16le", "-ac", "1", "-ar", str(SR), "pipe:1"], input=base64.b64decode(r["audio_base64"]))
    al = r.get("alignment") or {}
    words, cur, a, b = [], "", 0.0, 0.0
    for ch, s, e in zip(al.get("characters") or [], al.get("character_start_times_seconds") or [], al.get("character_end_times_seconds") or []):
        if ch.isspace():
            if cur:
                words.append((cur, a, b))
            cur = ""
            continue
        if not cur:
            a = s
        cur += ch
        b = e
    if cur:
        words.append((cur, a, b))
    return pcm, words


def silence(sec):
    return b"\x00\x00" * int(sec * SR)


# ---------- 립싱크 ----------


def lipsync(video_path, audio_path, key, out_path):
    """말하는 클립에 음성에 맞는 입 모양을 입힙니다. 실패하면 RenderError."""

    def uri(p, m):
        with open(p, "rb") as f:
            return f"data:{m};base64,{base64.b64encode(f.read()).decode()}"

    H = {"Authorization": f"Key {key}", "Content-Type": "application/json"}

    def call(url, body=None):
        return json.load(urllib.request.urlopen(urllib.request.Request(url, json.dumps(body).encode() if body else None, H), timeout=90))

    try:
        r = call("https://queue.fal.run/fal-ai/latentsync", {"video_url": uri(video_path, "video/mp4"), "audio_url": uri(audio_path, "audio/mpeg")})
        t0 = time.time()
        while True:
            time.sleep(5)
            if call(r["status_url"])["status"] == "COMPLETED":
                break
            if time.time() - t0 > 480:
                raise RenderError("lipsync_timeout")
        urllib.request.urlretrieve(call(r["response_url"])["video"]["url"], out_path)
    except urllib.error.HTTPError as e:
        raise RenderError("lipsync_key_invalid" if e.code in (401, 403) else "lipsync_failed", f"{e.code} {e.read()[:200]!r}")
    except (urllib.error.URLError, KeyError, TimeoutError) as e:
        raise RenderError("lipsync_failed", str(e)[:200])


class FrameReader:
    """영상에서 프레임을 차례로 꺼냅니다. 끝나면 마지막 프레임을 계속 돌려줍니다."""

    def __init__(self, path, W, H):
        self.size = (W, H)
        self.p = subprocess.Popen(
            [ffmpeg_bin(), "-loglevel", "error", "-i", path, "-vf", f"fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H},curves=all='0/0 0.6/0.6 0.84/0.86 0.92/0.985 1/0.985'", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
            stdout=subprocess.PIPE,
        )
        self.last = Image.new("RGB", self.size, PAPER)

    def next(self):
        n = self.size[0] * self.size[1] * 3
        b = self.p.stdout.read(n)
        if len(b) == n:
            self.last = Image.frombytes("RGB", self.size, b)
        return self.last

    def close(self):
        self.p.stdout.close()
        self.p.kill()
        self.p.wait()


# ---------- 그리기 도구 ----------


def wrap(text, f, max_w, max_lines=3):
    lines = []
    for para in str(text).split("\n"):
        cur = ""
        for word in para.split():
            cand = f"{cur} {word}".strip()
            if width(cand, f) <= max_w or not cur:
                cur = cand
            else:
                lines.append(cur)
                cur = word
        if cur:
            lines.append(cur)
    return lines[:max_lines]


def fit(text, weight, size, max_w, max_lines, min_size=40):
    """상자에 들어갈 때까지 글자 크기를 줄입니다."""
    while True:
        f = font(weight, size)
        lines = wrap(text, f, max_w, 99)
        if (len(lines) <= max_lines and all(width(x, f) <= max_w for x in lines)) or size <= min_size:
            return f, lines[:max_lines]
        size -= 6


def rounded(im, r):
    m = Image.new("L", (im.width * 2, im.height * 2), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, m.width - 1, m.height - 1), r * 2, fill=255)
    out = im.convert("RGBA")
    out.putalpha(m.resize(im.size, Image.LANCZOS))
    return out


def paste_c(fr, im, cx, cy, scale=1.0, alpha=1.0, angle=0.0):
    """가운데 기준으로 붙이기 (크기·투명도·기울기)"""
    if scale <= 0.02 or alpha <= 0.01:
        return
    if abs(scale - 1) > 0.004:
        im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.BILINEAR)
    if abs(angle) > 0.05:
        im = im.rotate(angle, Image.BICUBIC, expand=True)
    mask = im.getchannel("A")
    if alpha < 0.99:
        mask = mask.point(lambda v: int(v * alpha))
    fr.paste(im, (round(cx - im.width / 2), round(cy - im.height / 2)), mask)


def text_img(text, f, color, stroke=0, stroke_color=INK):
    w = int(width(text, f)) + stroke * 2 + 12
    im = Image.new("RGBA", (w, int(f.size * 1.3) + stroke * 2), (*color, 0))
    ImageDraw.Draw(im).text((stroke + 6, stroke + f.size * 0.04), text, font=f, fill=color, stroke_width=stroke, stroke_fill=stroke_color)
    return im


def zoom(im, z, cx=0.5, cy=0.5):
    """(cx, cy)를 중심으로 확대"""
    if z <= 1.001:
        return im
    W, H = im.size
    w, h = W / z, H / z
    x = clamp(cx * W - w / 2, 0, W - w)
    y = clamp(cy * H - h / 2, 0, H - h)
    return im.resize((W, H), Image.BILINEAR, box=(x, y, x + w, y + h))


def fetch_image(url):
    if not isinstance(url, str) or not url.startswith("https://"):
        return None
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "dotmate-video/1.0"})
        im = Image.open(io.BytesIO(urllib.request.urlopen(req, timeout=20).read(12_000_000)))
        im.load()
        return im.convert("RGB")
    except Exception as e:
        print("image fetch failed", url[:120], type(e).__name__)
        return None


def cover(im, w, h, top=False):
    s = max(w / im.width, h / im.height)
    r = im.resize((max(w, round(im.width * s)), max(h, round(im.height * s))), Image.LANCZOS)
    x, y = (r.width - w) // 2, 0 if top else (r.height - h) // 2
    return r.crop((x, y, x + w, y + h))


# ---------- 효과음 (직접 합성) ----------


def sfx(kind):
    rnd = random.Random(5)
    out = []
    if kind == "whoosh":
        n, lp = int(0.34 * SR), 0.0
        for i in range(n):
            t = i / n
            k = 0.02 + 0.22 * math.sin(math.pi * t) ** 2
            lp += k * (rnd.uniform(-1, 1) - lp)
            out.append(lp * math.sin(math.pi * t) ** 2 * 0.55)
    else:  # pop
        n, ph = int(0.09 * SR), 0.0
        for i in range(n):
            t = i / n
            ph += 2 * math.pi * (420 + 520 * t) / SR
            out.append(math.sin(ph) * (1 - t) ** 2 * min(1, i / 60) * 0.3)
    return out


# ---------- 장면 ----------


class Scene:
    """장면 하나: draw(local_sec, base_frame)로 자막 없는 화면을 돌려줍니다."""

    def __init__(self, r, s, idx, start, end, words):
        self.r, self.s, self.idx = r, s, idx
        self.start, self.end = start, end
        self.dur = end - start
        self.words = words  # 전체 시각 기준 [(낱말, a, b)]
        self.img = fetch_image(s.get("image")) if s.get("type") == "image" else None
        t = s.get("type")
        items = [str(x).strip() for x in s.get("items") or [] if str(x).strip()][:4]
        if t == "image" and self.img is None:
            t = "big"
        if t == "list" and len(items) < 2:
            t = "big"
        self.type = t if t in TYPES else "talk"
        self.items = items
        self.cap = str(s.get("cap") or "").strip()
        self.pops = []  # 효과음 낼 시각(장면 기준)
        getattr(self, f"_prep_{self.type}")()

    # 캐릭터: 손짓 클립 + 머리 위(가로는 왼쪽) 핵심 문구. 장면마다 카메라 거리를 바꿉니다.
    def _prep_talk(self):
        r = self.r
        self.close = self.idx % 2 == 1
        box = 900 if r.v else 860
        f, lines = fit(self.cap, "ExtraBold", 128 if r.v else 124, box, 2 if r.v else 3) if self.cap else (None, [])
        self.lines = [text_img(x, f, RED if i == len(lines) - 1 else INK) for i, x in enumerate(lines)]
        self.pops = [0.12 + i * 0.16 for i in range(len(lines))]

    def _draw_talk(self, t, face):
        r = self.r
        k = clamp(t / max(self.dur, 0.1))
        if r.v:
            z = (1.3 if self.close else 1.0) + 0.05 * k
            fr = zoom(face, z, 0.5, 0.78).copy()
            y = 250 if not self.close else 210
            cx = r.W / 2
        else:
            fr = zoom(face, (1.14 if self.close else 1.0) + 0.04 * k, 0.72, 0.5).copy()
            y = 400 - len(self.lines) * 60
            cx = None
        for i, im in enumerate(self.lines):
            e = ease_back((t - self.pops[i]) / 0.26)
            a = clamp((t - self.pops[i]) / 0.1)
            x = cx if cx is not None else 130 + im.width / 2
            paste_c(fr, im, x, y + i * im.height * 0.98 + 40 * (1 - e), 0.7 + 0.3 * e, a)
        return fr

    # 실제 화면: 흐린 배경 위 브라우저 창, 기울어져 들어와 천천히 훑습니다.
    def _prep_image(self):
        r, im = self.r, self.img
        bg = cover(im, r.W // 8, r.H // 8).filter(ImageFilter.GaussianBlur(7)).resize((r.W, r.H), Image.BICUBIC)
        self.bg = Image.blend(ImageEnhance.Color(bg).enhance(1.2), Image.new("RGB", bg.size, (12, 13, 18)), 0.62)
        cw, max_h = (980, 860) if r.v else (1180, 740)
        bar = 54
        full_h = round(im.height * cw / im.width)
        self.pan = max(0, min(full_h, int(max_h * 2.2)) - max_h)
        view_h = min(full_h, max_h)
        self.shot = im.resize((cw, full_h), Image.LANCZOS)
        self.view = (cw, view_h, bar)
        top = Image.new("RGB", (cw, bar), (238, 240, 243))
        d = ImageDraw.Draw(top)
        for i, c in enumerate([(255, 95, 87), (254, 188, 46), (40, 200, 64)]):
            d.ellipse((26 + i * 32, 18, 44 + i * 32, 36), fill=c)
        self.bar = top
        f, lines = fit(self.cap, "ExtraBold", 108 if r.v else 76, 940 if r.v else 1500, 2 if r.v else 1) if self.cap else (None, [])
        self.lines = [text_img(x, f, WHITE) for x in lines]
        self.pops = [0.2] if lines else []

    def _draw_image(self, t, face):
        r = self.r
        k = clamp(t / max(self.dur, 0.1))
        fr = zoom(self.bg, 1.02 + 0.06 * k).copy()
        cw, vh, bar = self.view
        y0 = round(self.pan * (k * k * (3 - 2 * k)))
        win = Image.new("RGB", (cw, vh + bar))
        win.paste(self.bar, (0, 0))
        win.paste(self.shot.crop((0, y0, cw, y0 + vh)), (0, bar))
        e = ease_back(t / 0.42)
        cy = (r.H * 0.45 if r.v else r.H * 0.5) + 180 * (1 - e)
        paste_c(fr, rounded(win, 26), r.W / 2, cy, 0.82 + 0.18 * e + 0.035 * k, clamp(t / 0.12), 3.5 * (1 - e))
        for i, im in enumerate(self.lines):
            ee = ease_back((t - 0.2 - i * 0.12) / 0.28)
            paste_c(fr, im, r.W / 2, (250 if r.v else 84) + i * im.height, 0.75 + 0.25 * ee, clamp((t - 0.2 - i * 0.12) / 0.1))
        return fr

    # 큰 글자: 진한 바탕에 낱말이 하나씩 꽂힙니다.
    def _prep_big(self):
        r = self.r
        dark = self.idx % 2 == 0
        self.color = INK if dark else RED
        f, lines = fit(self.cap or self.s["say"][:18], "ExtraBold", 200 if r.v else 190, r.W * (0.86 if r.v else 0.8), 4 if r.v else 2, 70)
        lh = f.size * 1.2
        y = (r.H * 0.4 if r.v else r.H * 0.44) - lh * (len(lines) - 1) / 2
        self.parts = []
        n = sum(len(x.split()) for x in lines)
        step = min(0.24, self.dur * 0.45 / max(n, 1))
        i = 0
        for ln in lines:
            x = (r.W - width(ln, f)) / 2
            for w in ln.split():
                ww = width(w, f)
                last = i == n - 1
                self.parts.append((text_img(w, f, (255, 92, 84) if last and dark else WHITE), x + ww / 2, y, i * step))
                self.pops.append(i * step)
                x += ww + width(" ", f)
                i += 1
            y += lh

    def _draw_big(self, t, face):
        r = self.r
        fr = Image.new("RGB", (r.W, r.H), self.color)
        d = ImageDraw.Draw(fr)
        rad = r.H * (0.34 + 0.05 * math.sin(t * 1.4))
        tone = tuple(min(255, int(c + 16)) for c in self.color)
        cx, cy = r.W * 0.86, r.H * 0.16
        d.ellipse((cx - rad, cy - rad, cx + rad, cy + rad), fill=tone)
        drift = 1 + 0.03 * clamp(t / max(self.dur, 0.1))
        for im, x, y, at in self.parts:
            k = (t - at) / 0.2
            if k <= 0:
                continue
            e = ease_out(k)
            paste_c(fr, im, r.W / 2 + (x - r.W / 2) * drift, r.H / 2 + (y - r.H / 2) * drift, (1.7 - 0.7 * e) * drift, clamp(k * 1.6))
        return fr

    # 목록: 말하는 동안 항목이 하나씩 쌓입니다.
    def _prep_list(self):
        r = self.r
        w, h = (920, 168) if r.v else (1120, 128)
        self.card = (w, h)
        f, lines = fit(self.cap, "ExtraBold", 104 if r.v else 84, w, 2 if r.v else 1) if self.cap else (None, [])
        self.lines = [text_img(x, f, INK) for x in lines]
        self.rows = []
        n = len(self.items)
        for i, it in enumerate(self.items):
            pad = 40
            im = Image.new("RGBA", (w + pad * 2, h + pad * 2), (30, 34, 44, 0))
            sh = Image.new("L", im.size, 0)
            ImageDraw.Draw(sh).rounded_rectangle((pad, pad + 10, pad + w, pad + h + 10), 34, fill=46)
            im.putalpha(sh.filter(ImageFilter.GaussianBlur(14)))
            card = rounded(Image.new("RGB", (w, h), WHITE), 34)
            d = ImageDraw.Draw(card)
            d.ellipse((34, h / 2 - 40, 114, h / 2 + 40), fill=RED)
            nf = font("ExtraBold", 46)
            d.text((74, h / 2), str(i + 1), font=nf, fill=WHITE, anchor="mm")
            tf, tl = fit(it, "Bold", 62 if r.v else 54, w - 190, 1, 34)
            d.text((150, h / 2), tl[0] if tl else "", font=tf, fill=INK, anchor="lm")
            im.alpha_composite(card, (pad, pad))
            at = self._say_time(it) if i else 0.25
            prev = self.rows[-1][1] if self.rows else 0
            at = at if at is not None and prev < at < self.dur - 0.3 else 0.25 + i * (self.dur * 0.75) / n
            self.rows.append((im, at))
        self.pops = [a for _, a in self.rows]

    def _say_time(self, item):
        """항목의 첫 낱말이 나오는 시각"""
        key = item.split()[0][:2]
        for w, a, _ in self.words:
            if w.startswith(key):
                return max(0.0, a - self.start - 0.08)
        return None

    def _draw_list(self, t, face):
        r = self.r
        fr = Image.new("RGB", (r.W, r.H), (243, 244, 246))
        w, h = self.card
        step = h + 30
        top = (r.H * 0.43 if r.v else r.H * 0.5) - step * (len(self.rows) - 1) / 2 + (0 if r.v else 30)
        ty = top - h / 2 - 120 - (len(self.lines) - 1) * (self.lines[0].height if self.lines else 0)
        for i, im in enumerate(self.lines):
            e = ease_out(t / 0.3)
            paste_c(fr, im, r.W / 2, ty + i * im.height - 30 * (1 - e), 1, clamp(t / 0.15))
        for i, (im, at) in enumerate(self.rows):
            e = ease_back((t - at) / 0.34)
            if t >= at:
                paste_c(fr, im, r.W / 2 - 260 * (1 - e), top + i * step, 1, clamp((t - at) / 0.1))
        return fr

    def draw(self, t, face):
        return getattr(self, f"_draw_{self.type}")(t, face)


# ---------- 렌더러 ----------


class Renderer:
    def __init__(self, kind):
        self.kind = kind if kind in SIZE else "shorts"
        self.W, self.H = SIZE[self.kind]
        self.v = self.kind == "shorts"
        self.cap_cache = {}
        logo = Image.open(os.path.join(ASSETS, "logo.png")).convert("RGBA")
        self.logo = logo

    # 단어 자막: 짧은 구절로 묶고, 지금 말하는 낱말에 빨간 상자
    def phrases(self, words):
        limit = 13 if self.v else 24
        out, cur = [], []
        for w in words:
            if cur and (sum(len(x[0]) + 1 for x in cur) + len(w[0]) > limit or cur[-1][0][-1] in ".?!,…"):
                out.append(cur)
                cur = []
            cur.append(w)
        if cur:
            out.append(cur)
        # 낱말 하나만 남은 구절은 앞 구절에서 하나 가져옵니다
        for a, b in zip(out, out[1:]):
            if len(b) == 1 and len(a) >= 3 and a[-1][0][-1] not in ".?!,…" and len(a[-1][0]) + len(b[0][0]) < limit:
                b.insert(0, a.pop())
        return out

    def caption(self, pi, phrase, active, on_red=False):
        k = (pi, active, on_red)
        if k in self.cap_cache:
            return self.cap_cache[k]
        size = 78 if self.v else 58
        words = [w[0].rstrip(".,") or w[0] for w in phrase]
        f = font("ExtraBold", size)
        while sum(width(w, f) for w in words) + (len(words) - 1) * size * 0.3 > self.W * 0.86 and size > 40:
            size -= 4
            f = font("ExtraBold", size)
        gap = size * 0.3
        tw = sum(width(w, f) for w in words) + gap * (len(words) - 1)
        pad = 34
        im = Image.new("RGBA", (int(tw) + pad * 2, int(size * 1.6) + 20), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        cy = im.height / 2
        x = pad
        for i, w in enumerate(words):
            ww = width(w, f)
            if i == active:
                d.rounded_rectangle((x - 16, cy - size * 0.68, x + ww + 16, cy + size * 0.68), 18, fill=INK if on_red else RED)
                d.text((x, cy), w, font=f, fill=WHITE, anchor="lm")
            else:
                d.text((x, cy), w, font=f, fill=WHITE, anchor="lm", stroke_width=9, stroke_fill=INK)
            x += ww + gap
        self.cap_cache[k] = im
        return im

    def draw_caption(self, fr, tt, phrases, on_red=False):
        for pi, ph in enumerate(phrases):
            end = ph[-1][2] + 0.12
            if pi + 1 < len(phrases):
                end = min(max(end, phrases[pi + 1][0][1] if phrases[pi + 1][0][1] - end < 0.3 else end), phrases[pi + 1][0][1])
            if ph[0][1] - 0.03 <= tt < end:
                active = max([i for i, w in enumerate(ph) if w[1] - 0.04 <= tt] or [0])
                e = ease_back((tt - ph[0][1] + 0.03) / 0.14)
                paste_c(fr, self.caption(pi, ph, active, on_red), self.W / 2, self.H * (0.735 if self.v else 0.885), 0.82 + 0.18 * e)
                return

    def end_frame(self, t):
        fr = Image.new("RGB", (self.W, self.H), PAPER)
        cy = self.H * (0.36 if self.v else 0.33)
        lw = 620 if self.v else 560
        logo = self.logo.resize((lw, round(self.logo.height * lw / self.logo.width)), Image.LANCZOS)
        e = ease_back(t / 0.35)
        paste_c(fr, logo, self.W / 2, cy, 0.7 + 0.3 * e, clamp(t / 0.1))
        line = text_img("먼저 보고, 그다음에 정하세요.", font("ExtraBold", 72 if self.v else 64), INK)
        e2 = ease_out((t - 0.25) / 0.3)
        paste_c(fr, line, self.W / 2, cy + 190 + 30 * (1 - e2), 1, clamp((t - 0.25) / 0.2))
        # 주소창에 dotmate.co.kr이 쳐집니다
        bw, bh = (760, 124) if self.v else (700, 108)
        bar = rounded(Image.new("RGB", (bw, bh), WHITE), bh // 2)
        d = ImageDraw.Draw(bar)
        d.rounded_rectangle((2, 2, bw - 3, bh - 3), bh // 2, outline=INK, width=5)
        url = "dotmate.co.kr"
        n = int(clamp((t - 0.55) / 0.75) * len(url))
        caret = "|" if int(t * 3) % 2 == 0 else ""
        d.text((56, bh / 2), url[:n] + caret, font=font("Bold", 56), fill=INK, anchor="lm")
        d.ellipse((bw - bh + 14, 14, bw - 14, bh - 14), fill=RED)
        d.text((bw - bh / 2, bh / 2), "→", font=font("Bold", 46), fill=WHITE, anchor="mm")
        paste_c(fr, bar, self.W / 2, cy + 350, 1, clamp((t - 0.45) / 0.2))
        sub = text_img("계약 전 무료 MVP 점검 신청은 설명란에서", font("Bold", 44), (96, 100, 108))
        paste_c(fr, sub, self.W / 2, cy + 480, 1, clamp((t - 1.2) / 0.25))
        return fr

    def transition(self, a, b, k, style):
        e = k * k * (3 - 2 * k)
        W, H = self.W, self.H
        if style == 0:  # 옆으로 밀기
            fr = Image.new("RGB", (W, H))
            fr.paste(a, (round(-W * e), 0))
            fr.paste(b, (round(W * (1 - e)), 0))
            speed = math.sin(math.pi * k)
            if speed > 0.3:  # 움직임 흐림
                fr = fr.resize((max(8, int(W / (1 + 40 * speed))), H), Image.BOX).resize((W, H), Image.BILINEAR)
            return fr
        if style == 1:  # 확대하며 넘어가기
            return Image.blend(zoom(a, 1 + 0.8 * e), zoom(b, 1.5 - 0.5 * e), e)
        fr = Image.new("RGB", (W, H))  # 위로 밀기
        fr.paste(a, (0, round(-H * e)))
        fr.paste(b, (0, round(H * (1 - e))))
        return fr

    def talking_video(self, scenes, pcm, fal_key, workdir):
        """말하는 장면 구간만 이어 붙여 립싱크. 반환: 영상 경로(장면 순서대로 프레임이 이어짐)"""
        talk = [s for s in scenes if s.type == "talk"]
        if not talk:
            return None, False
        parts, audio = [], []
        for i, s in enumerate(talk):
            n = round(s.end * FPS) - round(s.start * FPS) + (TRANS if i >= 0 else 0)
            name = CLIPS[self.kind].get(s.s.get("pose"), "explain")
            src = os.path.join(ASSETS, "clips", self.kind, f"{name}.mp4")
            out = os.path.join(workdir, f"t{i}.mp4")
            # 앞으로-뒤로 반복해 이음매 없이 길이를 맞춥니다
            run_ff(["-i", src, "-filter_complex", f"[0:v]fps={FPS},scale={self.W}:{self.H}:force_original_aspect_ratio=increase,crop={self.W}:{self.H},split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1,loop=-1:size=900,trim=end_frame={n},setpts=N/{FPS}/TB[v]", "-map", "[v]", "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-pix_fmt", "yuv420p", out])
            parts.append(out)
            a = round(s.start * FPS) * SR // FPS * 2
            seg = pcm[a : a + n * SR // FPS * 2]
            audio.append(seg + b"\x00" * (n * SR // FPS * 2 - len(seg)))
        lst = os.path.join(workdir, "t.txt")
        with open(lst, "w") as f:
            f.writelines(f"file '{os.path.abspath(p)}'\n" for p in parts)
        base = os.path.join(workdir, "talk.mp4")
        run_ff(["-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", base])
        mp3 = os.path.join(workdir, "talk.mp3")
        run_ff(["-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0", "-b:a", "128k", mp3], input=b"".join(audio))
        if not fal_key:
            raise RenderError("lipsync_key_missing")
        synced = os.path.join(workdir, "talk-sync.mp4")
        lipsync(base, mp3, fal_key, synced)
        return synced, True

    def mix(self, pcm, scenes, end_start, total, workdir):
        """음성 + 효과음 → voice.wav / fx.wav"""
        n = int(total * SR)
        buf = [0.0] * n

        def add(samples, at, gain=1.0):
            p = int(at * SR)
            for i, v in enumerate(samples):
                if 0 <= p + i < n:
                    buf[p + i] += v * gain

        wh, pop = sfx("whoosh"), sfx("pop")
        for s in scenes[1:]:
            add(wh, s.start - 0.17, 0.9)
        add(wh, end_start - 0.17, 0.9)
        for s in scenes:
            for p in s.pops:
                add(pop, s.start + p, 0.55)
        fx = os.path.join(workdir, "fx.wav")
        vo = os.path.join(workdir, "voice.wav")
        for path, data in ((fx, struct.pack(f"<{n}h", *(int(max(-1, min(1, v)) * 32000) for v in buf))), (vo, pcm)):
            with wave.open(path, "wb") as w:
                w.setnchannels(1)
                w.setsampwidth(2)
                w.setframerate(SR)
                w.writeframes(data)
        return vo, fx

    def render(self, job, workdir):
        src = [s for s in job["scenes"] if str(s.get("say", "")).strip()]
        if not src:
            raise RenderError("no_scenes")
        # 1) 음성
        pcm, scenes, t, chars = [silence(INTRO)], [], INTRO, 0
        for i, s in enumerate(src):
            say = s["say"].strip()
            chars += len(say)
            p, words = tts(say, job["voice"], src[i - 1]["say"] if i else "", src[i + 1]["say"] if i + 1 < len(src) else "")
            d = len(p) / 2 / SR
            st = 0.0 if i == 0 else t - GAP / 2
            scenes.append(Scene(self, s, i, st, t + d + GAP / 2, [(w, t + a, t + b) for w, a, b in words]))
            pcm += [p, silence(GAP)]
            t += d + GAP
        end_start, total = scenes[-1].end, scenes[-1].end + OUTRO
        pcm = b"".join(pcm) + silence(OUTRO)
        # 2) 립싱크
        talk_path, synced = self.talking_video(scenes, pcm, job.get("falKey"), workdir)
        reader = FrameReader(talk_path, self.W, self.H) if talk_path else None
        vo, fx = self.mix(pcm, scenes, end_start, total, workdir)
        phrases = [p for s in scenes for p in self.phrases(s.words)]
        # 3) 프레임
        out = os.path.join(workdir, f"{self.kind}.mp4")
        proc = subprocess.Popen(
            [
                ffmpeg_bin(), "-y", "-loglevel", "error",
                "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{self.W}x{self.H}", "-r", str(FPS), "-i", "-",
                "-i", vo, "-i", fx, "-stream_loop", "-1", "-i", os.path.join(ASSETS, "bgm.mp3"),
                "-filter_complex",
                # 말할 때 배경음이 자동으로 작아집니다(사이드체인)
                f"[1:a]loudnorm=I=-15:TP=-1.5,aresample={SR},asplit[v1][v2];[3:a]volume=0.3,afade=t=out:st={total - 1.6:.2f}:d=1.6[m];[m][v2]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=350[md];[v1][md][2:a]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95[a]",
                "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
                "-c:a", "aac", "-b:a", "192k", "-t", f"{total:.2f}", out,
            ],
            stdin=subprocess.PIPE,
        )
        cur, prev_tail, face_left = 0, None, 0
        face = Image.new("RGB", (self.W, self.H), PAPER)
        thumb_face = None
        n_total, n_end = int(total * FPS), round(end_start * FPS)
        bounds = [round(s.start * FPS) for s in scenes] + [n_end]
        last = None
        try:
            for fi in range(n_total):
                tt = fi / FPS
                ending = fi >= n_end
                at = n_end if ending else bounds[cur]
                if not ending and cur + 1 < len(scenes) and fi >= bounds[cur + 1]:
                    if scenes[cur].type == "talk" and reader:  # 여유로 붙인 프레임 버리기
                        for _ in range(TRANS):
                            reader.next()
                    cur += 1
                    at = bounds[cur]
                    prev_tail = last
                if ending and fi == n_end:
                    prev_tail = last
                if ending:
                    clean = self.end_frame((fi - n_end) / FPS)
                else:
                    sc = scenes[cur]
                    if sc.type == "talk" and reader:
                        face = reader.next()
                        if thumb_face is None and tt > sc.start + 0.6:
                            thumb_face = face
                    clean = sc.draw((fi - at) / FPS, face)
                k = (fi - at + 1) / TRANS
                fr = clean
                if prev_tail is not None and k < 1:
                    fr = self.transition(prev_tail, clean, k, (cur + (1 if ending else 0)) % 3)
                last = clean
                if not ending:
                    fr = fr.copy() if fr is clean else fr
                    self.draw_caption(fr, tt, phrases, scenes[cur].type == "big" and scenes[cur].color == RED)
                proc.stdin.write(fr.tobytes())
            proc.stdin.close()
        except BrokenPipeError:
            pass
        if reader:
            reader.close()
        if proc.wait():
            raise RenderError("encode_failed")
        thumb = os.path.join(workdir, f"{self.kind}-thumb.jpg")
        self.thumbnail(job, scenes, thumb_face).save(thumb, "JPEG", quality=90)
        return {"video": out, "thumb": thumb, "seconds": round(total, 1), "chars": chars, "lipsync": synced, "talkSec": round(sum(s.dur for s in scenes if s.type == "talk"), 1)}

    def thumbnail(self, job, scenes, face):
        W, H = (1080, 1920) if self.v else (1280, 720)
        base = (face or Image.new("RGB", (self.W, self.H), PAPER)).resize((W, H), Image.LANCZOS)
        d = ImageDraw.Draw(base)
        text = job.get("thumb") or job.get("hook") or ""
        f, lines = fit(text, "ExtraBold", 150 if self.v else 128, W * 0.86 if self.v else 640, 3, 60)
        y = 220 if self.v else (H - len(lines) * f.size * 1.35) / 2
        for i, ln in enumerate(lines):
            w = width(ln, f)
            x = (W - w) / 2 if self.v else 64
            hot = i == len(lines) - 1
            if hot:
                d.rounded_rectangle((x - 22, y - 4, x + w + 22, y + f.size * 1.24), 22, fill=RED)
            d.text((x, y), ln, font=f, fill=WHITE if hot else INK)
            y += f.size * 1.35
        return base
