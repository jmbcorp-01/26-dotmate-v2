# 닷메이트 매일 유튜브 영상 렌더러 (쇼츠 9:16, 홍보 영상 16:9)
#
# 1) ElevenLabs로 장면마다 대표님 목소리 음성과 글자별 시각을 받고
# 2) 장면 종류(say 말하는 글자 / demo MVP를 누르는 화면 녹화 / image 실제 화면 / big 큰 글자 / list 목록 / compare 비교 / chat 대화)에 맞춰 그린 뒤
# 3) 단어 자막, 장면 전환, 효과음, 말할 때 작아지는 배경음을 더해 mp4와 썸네일을 만듭니다.
# 캐릭터는 입 모양이 어색해 쓰지 않습니다(2027-01-02 대표님 결정).
# 의존성: Pillow, ffmpeg 실행 파일
import glob
import base64
import io
import json
import math
import os
import random
import struct
import subprocess
import urllib.error
import urllib.request
import wave

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

FPS = 30
SR = 44100
INTRO = 0.1
OUTRO = 2.8
TRANS = 8  # 장면 전환 프레임 수
RED = (216, 46, 40)
INK = (17, 17, 20)
WHITE = (255, 255, 255)
PAPER = (250, 250, 251)
TYPES = ("say", "demo", "image", "big", "list", "compare", "chat")
ASSETS = os.environ.get("VIDEO_ASSETS") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")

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


def tts(text, voice):
    """(PCM 바이트, [(낱말, 시작초, 끝초)])"""
    model = voice.get("model") or "eleven_multilingual_v2"
    v3 = model.startswith("eleven_v3")
    body = {"text": text, "model_id": model, "voice_settings": {"stability": 0.5, "similarity_boost": 0.8, "use_speaker_boost": True}}
    if not v3:
        body["voice_settings"].update(style=0.0, speed=float(voice.get("speed") or 1.0))
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice['voiceId']}/with-timestamps?output_format=mp3_44100_128",
        data=json.dumps(body).encode(),
        headers={"xi-api-key": voice["apiKey"], "Content-Type": "application/json"},
    )
    try:
        r = json.load(urllib.request.urlopen(req, timeout=180))
    except urllib.error.HTTPError as e:
        detail = e.read()[:300].decode("utf8", "ignore")
        raise RenderError("voice_quota" if e.code == 429 or "quota" in detail else "voice_key_invalid" if e.code in (401, 403) or "api_key" in detail else "voice_error", f"{e.code} {detail}")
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


def read_all(says, voice):
    """대본 전체를 한 번에 읽어 장면으로 나눕니다. 장면마다 따로 읽으면 억양이 매번 새로 시작해 뚝뚝 끊깁니다."""
    pcm, words = tts(" ".join(" ".join(x.split()) for x in says), voice)
    counts = [len(x.split()) for x in says]
    if len(words) != sum(counts):
        raise RenderError("voice_error", f"alignment {len(words)} != {sum(counts)}")
    # 너무 긴 쉼만 줄입니다(0.5초 넘으면 0.42초로). 말소리는 건드리지 않습니다.
    keep, shift, out, pos = [], 0.0, [], 0
    for i, (w, a, b) in enumerate(words):
        if i:
            prev = words[i - 1][2]
            if a - prev > 0.5:
                mid, drop = (a + prev) / 2, a - prev - 0.42
                keep.append((pos, int((mid - drop / 2) * SR)))
                pos = int((mid + drop / 2) * SR)
                shift += drop
        out.append((w, a - shift, b - shift))
    keep.append((pos, len(pcm) // 2))
    parts, k = [], 0
    for n in counts:
        parts.append(out[k:k + n])
        k += n
    return b"".join(pcm[a * 2:b * 2] for a, b in keep), parts


def silence(sec):
    return b"\x00\x00" * int(sec * SR)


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
        self.demo = os.path.join(ASSETS, "demo", f"{s.get('demo')}.mp4") if t == "demo" and str(s.get("demo") or "").isalnum() else None
        items = [str(x).strip() for x in s.get("items") or [] if str(x).strip()][:4]
        if (t == "image" and self.img is None) or (t == "demo" and not (self.demo and os.path.exists(self.demo))):
            t = "big"
        if t in ("list", "compare", "chat") and len(items) < 2:
            t = "big"
        self.type = t if t in TYPES and (t != "say" or words) else "big"
        self.items = items
        self.cap = str(s.get("cap") or "").strip()
        self.pops = []  # 효과음 낼 시각(장면 기준)
        getattr(self, f"_prep_{self.type}")()

    # 말하는 글자: 말소리에 맞춰 낱말이 하나씩 크게 나타납니다. cap에 있는 낱말은 빨간색.
    def _prep_say(self):
        r = self.r
        self.dark = self.idx % 2 == 0
        keys = {k.strip(".,?!")[:2] for k in self.cap.split() if len(k.strip(".,?!")) >= 2}
        blocks, cur = [], []
        for w in self.words:
            cur.append(w)
            n = sum(len(x[0]) for x in cur)
            if n >= (20 if r.v else 26) or (w[0][-1] in ".?!" and n >= 6) or (w[0][-1] == "," and n >= 9):
                blocks.append(cur)
                cur = []
        if cur:
            if blocks and sum(len(x[0]) for x in cur) < 6:
                blocks[-1] += cur
            else:
                blocks.append(cur)
        self.blocks = []
        for b in blocks:
            f, lines = fit(" ".join(w[0] for w in b), "ExtraBold", 168 if r.v else 150, r.W * 0.84, 5 if r.v else 3, 70)
            lh = f.size * 1.24
            y = r.H * (0.46 if r.v else 0.5) - lh * (len(lines) - 1) / 2
            out, i = [], 0
            for ln in lines:
                x = r.W * 0.08 if r.v else (r.W - width(ln, f)) / 2
                for t in ln.split():
                    hot = t[:2] in keys
                    color = (255, 92, 84) if hot and self.dark else RED if hot else WHITE if self.dark else INK
                    out.append((text_img(t, f, color), x + width(t, f) / 2, y, b[i][1] - self.start - 0.05, hot))
                    x += width(t + " ", f)
                    i += 1
                y += lh
            self.blocks.append((b[0][1] - self.start - 0.05, out))
        self.pops = [a for _, o in self.blocks for _, _, _, a, hot in o if hot][:3]

    def _draw_say(self, t):
        r = self.r
        fr = r.paper(self.dark, t)
        cur = [b for b in self.blocks if b[0] <= t] or self.blocks[:1]
        for im, x, y, at, hot in cur[-1][1]:
            k = (t - at) / 0.2
            if k > 0:
                e = ease_back(k)
                paste_c(fr, im, x, y + 46 * (1 - e), (1.25 if hot else 0.9) + ((-0.25 if hot else 0.1) * e), clamp(k * 2))
        return fr

    # 비교: 위(왼쪽)는 흔한 방식, 아래(오른쪽)는 닷메이트 방식
    def _prep_compare(self):
        r = self.r
        w, h = (940, 430) if r.v else (820, 520)
        f, lines = fit(self.cap, "ExtraBold", 104 if r.v else 84, r.W * 0.86, 1) if self.cap else (None, [])
        self.lines = [text_img(x, f, INK) for x in lines]
        self.cards = []
        for i, it in enumerate(self.items[:2]):
            good = i == 1
            card = Image.new("RGB", (w, h), RED if good else (226, 228, 233))
            d = ImageDraw.Draw(card)
            cx, cy = w / 2, 120
            fg = WHITE if good else (120, 125, 135)
            d.ellipse((cx - 52, cy - 52, cx + 52, cy + 52), outline=fg, width=9)
            if good:
                d.line([(cx - 24, cy + 2), (cx - 6, cy + 20), (cx + 26, cy - 18)], fill=fg, width=11, joint="curve")
            else:
                d.line([(cx - 20, cy - 20), (cx + 20, cy + 20)], fill=fg, width=11)
                d.line([(cx + 20, cy - 20), (cx - 20, cy + 20)], fill=fg, width=11)
            tf, tl = fit(it, "ExtraBold", 92, w - 90, 2, 48)
            y = 200 + (h - 230 - len(tl) * tf.size * 1.2) / 2
            for ln in tl:
                d.text((cx, y), ln, font=tf, fill=WHITE if good else (70, 74, 84), anchor="ma")
                y += tf.size * 1.2
            at = self._say_time(it)
            self.cards.append((rounded(card, 44), at if at is not None and at < self.dur - 0.5 and (i == 0 or at > self.cards[0][1] + 0.4) else (0.2 if i == 0 else self.dur * 0.5)))
        self.pops = [a for _, a in self.cards]

    def _draw_compare(self, t):
        r = self.r
        fr = r.paper(False, t)
        for im in self.lines:
            paste_c(fr, im, r.W / 2, r.H * 0.15, 1, clamp(t / 0.15))
        pos = [(r.W / 2, r.H * 0.335), (r.W / 2, r.H * 0.58)] if r.v else [(r.W * 0.275, r.H * 0.5), (r.W * 0.725, r.H * 0.5)]
        for i, ((im, at), (x, y)) in enumerate(zip(self.cards, pos)):
            if t < at:
                continue
            e = ease_back((t - at) / 0.36)
            fade = 0.55 if i == 0 and t > self.cards[1][1] + 0.2 else 1.0
            paste_c(fr, im, x + (-1 if i == 0 else 1) * 300 * (1 - e), y, 1 if i == 0 else 0.9 + 0.13 * e, fade * clamp((t - at) / 0.1))
        return fr

    # 대화: 질문과 답이 말풍선으로 오갑니다(실제 고객 대화가 아니라 "예시"라고 표시)
    def _prep_chat(self):
        r = self.r
        self.bub = []
        y = r.H * (0.2 if r.v else 0.17)
        n = len(self.items)
        for i, it in enumerate(self.items):
            mine = i % 2 == 0  # 고객이 먼저 묻고 외주사가 답합니다
            f, lines = fit(it, "Bold", 70 if r.v else 54, 720 if r.v else 900, 3, 40)
            lh = f.size * 1.34
            w = int(max(width(x, f) for x in lines)) + 96
            h = int(lh * len(lines)) + 64
            im = rounded(Image.new("RGB", (w, h), RED if mine else WHITE), 44)
            d = ImageDraw.Draw(im)
            for j, ln in enumerate(lines):
                d.text((48, 32 + j * lh), ln, font=f, fill=WHITE if mine else INK)
            x = r.W - (80 if r.v else 360) - w / 2 if mine else (80 if r.v else 360) + w / 2
            self.bub.append([im, x, y + h / 2, 0.1 + i * self.dur * 0.8 / n, mine])
            y += h + 36
        top = r.H * (0.2 if r.v else 0.17)
        self.shift = max(0, (r.H * (0.42 if r.v else 0.47)) - (top + y - 36) / 2)  # 화면 가운데로
        for b in self.bub:
            b[2] += self.shift
        self.tag = text_img("예시 대화", font("Bold", 36), (130, 135, 146))
        self.pops = [b[3] for b in self.bub]

    def _draw_chat(self, t):
        r = self.r
        fr = Image.new("RGB", (r.W, r.H), (229, 232, 238))
        paste_c(fr, self.tag, r.W / 2, r.H * (0.15 if r.v else 0.09) + self.shift)
        for im, x, y, at, mine in self.bub:
            if t >= at:
                e = ease_back((t - at) / 0.3)
                paste_c(fr, im, x + (60 if mine else -60) * (1 - e), y + 40 * (1 - e), 0.7 + 0.3 * e, clamp((t - at) / 0.08))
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

    def _draw_image(self, t):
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

    # MVP를 실제로 누르는 화면 녹화: 카메라가 누르는 곳을 따라가며 당겨 줍니다.
    def _prep_demo(self):
        r = self.r
        with open(self.demo[:-4] + ".json") as fp:
            m = json.load(fp)
        self.phone = m["phone"]
        if self.phone:
            self.view = (510, 1020) if r.v else (400, 800)
            fw = self.view[0]
        else:
            self.view = (980, 940) if r.v else (1140, 712)
            fw = max(self.view[0], math.ceil(self.view[1] * 1.6))
        self.full = (fw, max(self.view[1], round(fw * (2 if self.phone else 0.625))))
        # 장면보다 녹화가 길면 조금 빠르게(1.6배까지), 마지막에 누른 결과는 꼭 보이게 앞을 잘라 냅니다
        need = self.dur + 0.3
        self.speed = clamp(m["sec"] / need, 1, 1.6)
        skip = 0.0
        if m["clicks"]:
            skip = clamp(m["clicks"][-1][0] + 1.8 - need * self.speed, 0, m["clicks"][-1][0] - 0.9)
        self.clicks = [((t - skip) / self.speed, x, y) for t, x, y in m["clicks"] if t > skip]
        self.proc = subprocess.Popen(
            [ffmpeg_bin(), "-loglevel", "error", "-ss", f"{skip:.2f}", "-i", self.demo, "-an", "-vf", f"setpts=PTS/{self.speed:.3f},fps={FPS},scale={self.full[0]}:{self.full[1]}:flags=bicubic", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
            stdout=subprocess.PIPE,
        )
        self.n = 0
        self.cam = None
        self._next()
        # 바탕: 어두운 먹색에 붉은 빛이 은은하게 번집니다
        w8, h8 = r.W // 8, r.H // 8
        bg = Image.new("RGB", (w8, h8), (22, 22, 28))
        d = ImageDraw.Draw(bg)
        left = self.idx % 2 == 0
        d.ellipse((w8 * (-0.35 if left else 0.55), h8 * 0.62, w8 * (0.5 if left else 1.4), h8 * 1.25), fill=(124, 30, 30))
        d.ellipse((w8 * (0.6 if left else -0.4), -h8 * 0.3, w8 * (1.3 if left else 0.3), h8 * 0.25), fill=(52, 56, 78))
        self.bg = bg.filter(ImageFilter.GaussianBlur(w8 * 0.16 if r.v else h8 * 0.2)).resize((r.W, r.H), Image.BICUBIC)
        side = self.phone and not r.v  # 가로 영상의 휴대폰 화면: 글자는 왼쪽, 휴대폰은 오른쪽
        f, lines = fit(self.cap, "ExtraBold", 100 if r.v else 112 if side else 72, 940 if r.v else 860 if side else 1500, 1 if r.v or not side else 3) if self.cap else (None, [])
        self.lines = [text_img(x, f, WHITE) for x in lines]
        self.side = side
        self.tag = text_img("닷메이트가 만든 MVP 화면", font("Bold", 34 if r.v else 28), (196, 200, 210))
        self.pops = [t for t, _, _ in self.clicks if t < self.dur]

    def _next(self):
        w, h = self.full
        b = self.proc.stdout.read(w * h * 3) if self.proc else b""
        if len(b) == w * h * 3:
            self.pic = Image.frombuffer("RGB", (w, h), b, "raw", "RGB", 0, 1)
            self.n += 1
        elif self.proc:
            self.proc.stdout.close()
            self.proc.wait()
            self.proc = None
            if not self.n:
                raise RenderError("encode_failed", "demo clip")

    def close(self):
        if getattr(self, "proc", None):
            self.proc.kill()
            self.proc.stdout.close()
            self.proc.wait()
            self.proc = None

    def _draw_demo(self, t):
        r = self.r
        while self.proc and self.n < t * FPS + 1:
            self._next()
        vw, vh = self.view
        # 카메라 목표: 누르기 직전부터 1초 뒤까지 그 자리를 당겨 보고, 평소엔 전체를 봅니다
        tx, ty, tz = 0.5 if self.phone else 0.42, 0.45, 1.0
        for at, x, y in self.clicks:
            if at - 0.75 <= t <= at + 0.55:
                tx, ty, tz = x, y, 1.03 if self.phone else 1.22
        if self.cam is None:
            self.cam = [tx, ty, 1.0]
        for i, v in enumerate((tx, ty, tz)):
            self.cam[i] += (v - self.cam[i]) * 0.085
        cx, cy, z = self.cam
        fw, fh = self.full
        w, h = vw / z, vh / z
        x, y = clamp(cx * fw - w / 2, 0, fw - w), clamp(cy * fh - h / 2, 0, fh - h)
        shot = self.pic.resize((vw, vh), Image.BILINEAR, box=(x, y, x + w, y + h))
        if self.phone:
            pad = 16
            win = Image.new("RGB", (vw + pad * 2, vh + pad * 2), (10, 10, 12))
            inner = rounded(shot, 44)
            win.paste(inner, (pad, pad), inner)
            win = rounded(win, 58)
        else:
            bar = 50
            win = Image.new("RGB", (vw, vh + bar), (238, 240, 243))
            d = ImageDraw.Draw(win)
            for i, c in enumerate([(255, 95, 87), (254, 188, 46), (40, 200, 64)]):
                d.ellipse((24 + i * 30, 16, 42 + i * 30, 34), fill=c)
            win.paste(shot, (0, bar))
            win = rounded(win, 24)
        e = ease_back(t / 0.42)
        fr = zoom(self.bg, 1.02 + 0.05 * clamp(t / max(self.dur, 0.1))).copy()
        if r.v:
            px, py = r.W / 2, r.H * 0.44
        elif self.side:
            px, py = r.W * 0.74, r.H * 0.455
        else:
            px, py = r.W / 2, r.H * 0.478
        paste_c(fr, win, px, py + 150 * (1 - e), 0.84 + 0.16 * e, clamp(t / 0.12), 2.5 * (1 - e))
        for i, im in enumerate(self.lines):
            ee = ease_back((t - 0.15 - i * 0.1) / 0.28)
            if self.side:
                lx, ly = r.W * 0.07 + im.width / 2, r.H * 0.42 + (i - (len(self.lines) - 1) / 2) * im.height
            else:
                lx, ly = r.W / 2, (py - win.height / 2 - (82 if r.v else 58))
            paste_c(fr, im, lx, ly, 0.75 + 0.25 * ee, clamp((t - 0.15 - i * 0.1) / 0.1))
        if r.v:
            paste_c(fr, self.tag, r.W / 2, py + win.height / 2 + 36, 1, clamp((t - 0.4) / 0.3))
        elif self.side:
            paste_c(fr, self.tag, r.W * 0.07 + self.tag.width / 2, r.H * 0.42 + len(self.lines) * (self.lines[0].height if self.lines else 0) / 2 + 40, 1, clamp((t - 0.4) / 0.3))
        else:
            paste_c(fr, text_img("닷메이트가 만든 MVP", font("Medium", 24), (110, 116, 128)), px, py - win.height / 2 + 27, 1, clamp((t - 0.45) / 0.2))
        return fr

    def thumb_shot(self):
        """썸네일에 쓸 화면 한 장"""
        if self.type == "demo" and not self.phone:
            return Image.open(io.BytesIO(run_ff(["-ss", "0.5", "-i", self.demo, "-frames:v", "1", "-f", "image2pipe", "-c:v", "png", "pipe:1"]))).convert("RGB")
        return self.img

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

    def _draw_big(self, t):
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
            self.rows.append((im, self._say_time(it)))
        # 말에 맞춰 쌓되, 한 항목만 오래 떠 있거나 순서가 어긋나면 고르게 나눕니다
        ts = [a for _, a in self.rows]
        if None in ts or ts[0] > 1.6 or ts[-1] > self.dur - 0.5 or any(not 0.25 < b - a < 2.4 for a, b in zip(ts, ts[1:])):
            ts = [0.3 + i * self.dur * 0.62 / n for i in range(n)]
        self.rows = [(im, a) for (im, _), a in zip(self.rows, ts)]
        self.pops = [a for _, a in self.rows]

    def _say_time(self, item):
        """항목의 첫 낱말이 나오는 시각"""
        key = item.split()[0][:2]
        for w, a, _ in self.words:
            if w.startswith(key):
                return max(0.0, a - self.start - 0.08)
        return None

    def _draw_list(self, t):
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

    def draw(self, t):
        return getattr(self, f"_draw_{self.type}")(t)


# ---------- 렌더러 ----------


class Renderer:
    def __init__(self, kind):
        self.kind = kind if kind in SIZE else "shorts"
        self.W, self.H = SIZE[self.kind]
        self.v = self.kind == "shorts"
        self.cap_cache = {}
        logo = Image.open(os.path.join(ASSETS, "logo.png")).convert("RGBA")
        self.logo = logo
        self.sheets = {}

    def paper(self, dark, t):
        """말하는 글자·비교 장면 바탕: 천천히 흐르는 점 무늬와 작은 로고"""
        if dark not in self.sheets:
            pitch = 72
            im = Image.new("RGB", (self.W + pitch, self.H + pitch), INK if dark else PAPER)
            d = ImageDraw.Draw(im)
            dot = (44, 45, 52) if dark else (226, 228, 232)
            for y in range(pitch // 2, im.height, pitch):
                for x in range(pitch // 2, im.width, pitch):
                    d.ellipse((x - 4, y - 4, x + 4, y + 4), fill=dot)
            self.sheets[dark] = im
        if dark and self.wall() is not None:
            o = int(min(t * 22, 300))
            return self.sheets["wall"].crop((0, o, self.W, o + self.H))
        o = int(t * 14) % 72
        fr = self.sheets[dark].crop((o, o, o + self.W, o + self.H))
        if not dark:
            lg = self.logo.resize((round(self.logo.width * 46 / self.logo.height), 46), Image.LANCZOS)
            fr.paste(lg, (round(self.W * 0.08) if self.v else 70, 150 if self.v else 60), lg)
        return fr

    def wall(self):
        """말하는 글자 장면 바탕: 우리가 만든 MVP 화면들을 기울여 어둡게 깔고 천천히 올립니다"""
        if "wall" not in self.sheets:
            self.sheets["wall"] = None
            shots = []
            for f in sorted(glob.glob(os.path.join(ASSETS, "demo", "*.mp4"))):
                with open(f[:-4] + ".json") as fp:
                    if json.load(fp)["phone"]:
                        continue
                shots.append(Image.open(io.BytesIO(run_ff(["-ss", "0.4", "-i", f, "-frames:v", "1", "-f", "image2pipe", "-c:v", "png", "pipe:1"]))).convert("RGB"))
            if len(shots) >= 6:
                W, H = self.W, self.H + 300
                side = int(math.hypot(W, H)) + 40
                cw, gap = (620, 30)
                ch = round(cw * 0.625)
                big = Image.new("RGB", (side, side), (16, 16, 20))
                k = 0
                for c, x in enumerate(range(0, side, cw + gap)):
                    for y in range(-(c % 2) * ch // 2, side, ch + gap):
                        th = rounded(shots[k % len(shots)].resize((cw, ch), Image.LANCZOS), 20)
                        big.paste(th, (x, y), th)
                        k += 1
                    k += 2  # 옆 칸과 같은 화면이 나란히 오지 않게
                big = big.rotate(9, Image.BICUBIC)
                x, y = (side - W) // 2, (side - H) // 2
                big = ImageEnhance.Color(big.crop((x, y, x + W, y + H)).filter(ImageFilter.GaussianBlur(2.2))).enhance(0.75)
                self.sheets["wall"] = Image.blend(big, Image.new("RGB", big.size, (13, 13, 17)), 0.8)
        return self.sheets["wall"]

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

    def draw_caption(self, fr, tt, phrases, on_red=False, low=False):
        for pi, ph in enumerate(phrases):
            end = ph[-1][2] + 0.12
            if pi + 1 < len(phrases):
                end = min(max(end, phrases[pi + 1][0][1] if phrases[pi + 1][0][1] - end < 0.3 else end), phrases[pi + 1][0][1])
            if ph[0][1] - 0.03 <= tt < end:
                active = max([i for i, w in enumerate(ph) if w[1] - 0.04 <= tt] or [0])
                e = ease_back((tt - ph[0][1] + 0.03) / 0.14)
                paste_c(fr, self.caption(pi, ph, active, on_red), self.W / 2, self.H * ((0.778 if low else 0.735) if self.v else 0.905 if low else 0.885), 0.82 + 0.18 * e)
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

    def music(self, job, scenes, total):
        """장면의 mood에 맞춰 배경 음악 구간을 나눕니다: [(파일, 시작, 끝)]. 파일이 없으면 음악 없이 갑니다."""
        segs = []
        for sc, s in zip(scenes, job["_src"]):
            mood = str(s.get("mood") or "calm")
            if segs and (segs[-1][0] == mood or sc.start - segs[-1][1] < 6 or total - sc.start < 6):
                continue  # 너무 짧게 바뀌면 어수선하므로 앞 음악을 이어 갑니다
            segs.append((mood, sc.start))
        seed = sum(map(ord, job.get("hook") or ""))
        out = []
        for i, (mood, st) in enumerate(segs):
            files = sorted(glob.glob(os.path.join(ASSETS, "music", f"{mood}-*.mp3"))) or sorted(glob.glob(os.path.join(ASSETS, "music", "calm-*.mp3")))
            if files:
                out.append((files[seed % len(files)], st, segs[i + 1][1] if i + 1 < len(segs) else total))
        return out

    def render(self, job, workdir):
        src = [s for s in job["scenes"] if str(s.get("say", "")).strip()]
        if not src:
            raise RenderError("no_scenes")
        job = {**job, "_src": src}
        # 1) 음성
        voice, parts = read_all([s["say"] for s in src], job["voice"])
        chars = sum(len(s["say"]) for s in src)
        scenes, st = [], 0.0
        for i, (s, ws) in enumerate(zip(src, parts)):
            en = (ws[-1][2] + parts[i + 1][0][1]) / 2 if i + 1 < len(src) else len(voice) / 2 / SR
            scenes.append(Scene(self, s, i, st, INTRO + en, [(w, INTRO + a, INTRO + b) for w, a, b in ws]))
            st = INTRO + en
        end_start, total = scenes[-1].end, scenes[-1].end + OUTRO
        pcm = silence(INTRO) + voice + silence(OUTRO)
        vo, fx = self.mix(pcm, scenes, end_start, total, workdir)
        # 말하는 글자 장면은 화면 글자가 곧 자막입니다
        phrases = [p for s in scenes if s.type != "say" for p in self.phrases(s.words)]
        inputs, chains = [], []
        for i, (path, a, b) in enumerate(self.music(job, scenes, total)):
            inputs += ["-stream_loop", "-1", "-i", path]
            last = b >= total
            ln = b - a + (0 if last else 0.5)  # 다음 음악과 0.5초 겹치며 바뀝니다
            fo = 1.6 if last else 0.9
            chains.append(f"[{i + 3}:a]atrim=0:{ln:.2f},asetpts=PTS-STARTPTS,aresample={SR},aformat=channel_layouts=stereo,afade=t=in:d=0.35,afade=t=out:st={ln - fo:.2f}:d={fo},adelay={int(a * 1000)}:all=1[m{i}]")
        k = len(chains)
        voice_fx = f"[1:a]loudnorm=I=-15:TP=-1.5,aresample={SR}"
        if k:
            # 말할 때 배경음이 자동으로 작아집니다(사이드체인)
            graph = ";".join([f"{voice_fx},asplit[v1][v2]", *chains, "".join(f"[m{i}]" for i in range(k)) + f"amix=inputs={k}:duration=longest:normalize=0,volume=0.3[m]",
                "[m][v2]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=350[md]", "[v1][md][2:a]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95[a]"])
        else:
            graph = f"{voice_fx}[v1];[v1][2:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]"
        # 2) 프레임
        out = os.path.join(workdir, f"{self.kind}.mp4")
        proc = subprocess.Popen(
            [
                ffmpeg_bin(), "-y", "-loglevel", "error",
                "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{self.W}x{self.H}", "-r", str(FPS), "-i", "-",
                "-i", vo, "-i", fx, *inputs,
                "-filter_complex",
                graph,
                "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
                "-c:a", "aac", "-b:a", "192k", "-t", f"{total:.2f}", out,
            ],
            stdin=subprocess.PIPE,
        )
        cur, prev_tail = 0, None
        n_total, n_end = int(total * FPS), round(end_start * FPS)
        bounds = [round(s.start * FPS) for s in scenes] + [n_end]
        last = None
        try:
            for fi in range(n_total):
                tt = fi / FPS
                ending = fi >= n_end
                at = n_end if ending else bounds[cur]
                if not ending and cur + 1 < len(scenes) and fi >= bounds[cur + 1]:
                    cur += 1
                    at = bounds[cur]
                    prev_tail = last
                if ending and fi == n_end:
                    prev_tail = last
                if ending:
                    clean = self.end_frame((fi - n_end) / FPS)
                else:
                    sc = scenes[cur]
                    clean = sc.draw((fi - at) / FPS)
                k = (fi - at + 1) / TRANS
                fr = clean
                if prev_tail is not None and k < 1:
                    fr = self.transition(prev_tail, clean, k, (cur + (1 if ending else 0)) % 3)
                last = clean
                if not ending:
                    fr = fr.copy() if fr is clean else fr
                    self.draw_caption(fr, tt, phrases, scenes[cur].type == "big" and scenes[cur].color == RED, scenes[cur].type == "demo")
                proc.stdin.write(fr.tobytes())
            proc.stdin.close()
        except BrokenPipeError:
            pass
        finally:
            for s in scenes:
                s.close()
        if proc.wait():
            raise RenderError("encode_failed")
        thumb = os.path.join(workdir, f"{self.kind}-thumb.jpg")
        self.thumbnail(job, scenes).save(thumb, "JPEG", quality=90)
        return {"video": out, "thumb": thumb, "seconds": round(total, 1), "chars": chars}

    def thumbnail(self, job, scenes):
        W, H = (1080, 1920) if self.v else (1280, 720)
        img = next((im for im in (s.thumb_shot() for s in scenes) if im is not None), None)
        base = Image.new("RGB", (W, H), INK)
        if img is not None:  # 오른쪽(세로는 아래)에 기울인 실제 화면
            shot = cover(img, *((860, 620) if self.v else (700, 470)), top=True)
            x, y = (W * 0.5, H * 0.72) if self.v else (W * 0.82, H * 0.56)
            paste_c(base, rounded(shot, 28), x, y, 1, 1, -6)
        d = ImageDraw.Draw(base)
        text = job.get("thumb") or job.get("hook") or ""
        f, lines = fit(text, "ExtraBold", 170 if self.v else 150, W * 0.86 if self.v else (760 if img is not None else 1120), 3, 60)
        y = 260 if self.v else (H - len(lines) * f.size * 1.35) / 2
        for i, ln in enumerate(lines):
            w, x = width(ln, f), W * 0.06
            hot = i == len(lines) - 1
            if hot:
                d.rounded_rectangle((x - 20, y - 2, x + w + 22, y + f.size * 1.24), 20, fill=RED)
            d.text((x, y), ln, font=f, fill=WHITE, stroke_width=0 if hot else 10, stroke_fill=INK)
            y += f.size * 1.35
        return base
