"use client";

// 메인: 스크롤 패럴랙스 여섯 장면 (구글 nano-banana-parallax 방식).
// - 장면마다 뒤(scene) · 가운데(mid) · 앞(near) 이미지가 서로 다른 속도로 움직입니다.
// - 장면 끝에서 카메라가 그 장면의 빨간 불로 다가가고, 다음 장면이 그 자리에서 원으로 열립니다.
// - 무대는 화면에 고정되고, 장면이 끝나면 페이지와 함께 위로 밀려 올라가 아래 섹션이 이어집니다.
// - 스크립트가 돌 때만(.is-live) 고정 무대가 됩니다. 스크립트가 없거나 '동작 줄이기' 설정이면
//   장면이 한 화면씩 차례로 놓인 보통 페이지로 보입니다. 글은 모두 HTML이라 검색에도 읽힙니다.
// - 첫 화면(표지)에서는 헤더와 떠 있는 버튼을 숨기고(html.px-cover), 스크롤을 시작하면 보입니다.
// - 이미지: Gemini(나노바나나3)로 만든 한 장소의 사진. 멀리(s2·s3·s4·sp)와 가까이(s1·s5) 두 자리에서 길의 상태와 시간만 바뀝니다.
//   새 이미지는 처음부터 만들지 말고 기준 사진을 고쳐 만듭니다. public/story/2027/{장면}-{scene,cut,near}-{1920,2560,3840}.webp
import Link from "next/link";
import { useEffect, useRef } from "react";

type Scene = {
  id: string;
  alt: string;
  layers: ("scene" | "cut" | "mid" | "near")[];
  focusMobile: number;
  dive?: [number, number];
  title?: boolean;
  h: string[];
  p: string;
  // p 아래에 조금 더 밝게 덧붙이는 한 줄 (첫 화면의 후크).
  note?: string;
  pos: "tl" | "tc";
  // 밝은 장면. 글자를 어두운색으로 바꿉니다.
  day?: boolean;
  // 고객이 실제로 하는 말. 누르면 그 상황에 맞는 상담 양식으로 갑니다.
  asks?: { q: string; href: string; to: string }[];
  // 근거: 크몽 바이브코딩 후속 개발 문의 상위 단계(배포·출시, DB·데이터 구조, 버그 수정·안정화, 2026-10-02 발표).
  // 끊긴 길 위에 하나씩 켜지는 말 (장면 속 위치에 맞춰 놓입니다). 누르면 그 상황에 맞는 상담 양식으로 갑니다.
  pins?: { t: string; href: string }[];
  cta?: boolean;
  works?: boolean;
};

export type Work = { slug: string; client: string; title: string; img: string };

const SCENES: Scene[] = [
  {
    id: "s1",
    alt: "저녁, 길이 이어진 불 켜진 가게 안에서 주인이 손님을 맞고 있는 모습",
    layers: ["scene", "cut", "near"],
    focusMobile: 0.62,
    dive: [0.335, 0.79],
    h: ["대표님은 비즈니스에만", "집중하세요."],
    p: "플랫폼 만드는 일은 닷메이트가 돕겠습니다. 먼저 보고 결정하세요.",
    pos: "tl",
    title: true,
  },
  {
    id: "s2",
    alt: "가게 바로 앞에서 길이 끊겨 손님들이 멈춰 서 있고, 몇몇은 발길을 돌리는 모습",
    layers: ["scene", "near"],
    focusMobile: 0.63,
    dive: [0.585, 0.75],
    h: ["AI로 만들었는데,", "여기서 멈추셨나요?"],
    p: "화면은 금방 나왔는데, 출시 앞에서 길이 끊깁니다. 끊긴\u00a0길은 닷메이트가 잇겠습니다.",
    pos: "tl",
    pins: [
      { t: "내 컴퓨터에선 되는데, 출시가 안 돼요", href: "/start/review/" },
      { t: "회원·주문 데이터 연결에서 막혔어요", href: "/start/consult/" },
      { t: "하나를 고치면 다른 데가 고장 나요", href: "/start/review/" },
    ],
  },
  {
    id: "s3",
    alt: "동트기 직전, 끊긴 길 옆으로 붉은 등을 따라 난 지름길을 걸어 가게로 먼저 가 보는 사람",
    layers: ["scene", "near"],
    focusMobile: 0.535,
    dive: [0.482, 0.855],
    h: ["먼저 보고,", "그다음에 정하세요."],
    p: "요구사항을 함께 정리해, 직접 써 볼 수 있는 MVP를 무료로 보여 드립니다. 계약하지 않아도 비용은 없습니다.",
    pos: "tl",
  },
  {
    id: "s4",
    alt: "해가 뜬 아침, 끊겼던 자리가 메워져 가게까지 매끈하게 이어진 길",
    layers: ["scene", "near"],
    focusMobile: 0.63,
    dive: [0.69, 0.615],
    h: ["마음에 들면,", "끝까지 완성합니다."],
    p: "MVP를 만든 팀이 출시와 데이터 연결부터 보안, 운영까지 이어 갑니다.",
    pos: "tl",
    day: true,
  },
  {
    id: "sp",
    alt: "맑은 아침, 같은 길을 따라 저마다 불을 켠 여러 가게",
    layers: ["scene"],
    focusMobile: 0.63,
    dive: [0.69, 0.615],
    h: ["끝까지 완성한", "서비스들입니다."],
    p: "멈춰 있던 MBC 14F도 이어받아 완성하고 2년 6개월을 운영했습니다.",
    pos: "tl",
    day: true,
    works: true,
  },
  {
    id: "s5",
    alt: "환한 낮, 완성된 길을 걸어 손님들이 가게로 향하고 주인이 문 앞에서 맞이하는 모습",
    layers: ["scene", "near"],
    focusMobile: 0.58,
    h: ["이제 손님을", "맞이하세요."],
    p: "요구사항을 보내는 데 3분이면 됩니다. 먼저 보여 드리고, 계약은 그다음입니다.",
    pos: "tl",
    day: true,
    cta: true,
  },
];

const SPEED = { scene: 1, cut: 1, mid: 2.2, near: 3.2 } as const;
const src = (id: string, l: string, w: number) => `/story/2027/${id}-${l}-${w}.webp`;

function Layer({ id, l, alt }: { id: string; l: string; alt: string }) {
  return (
    <img
      className="px-layer"
      data-l={l}
      alt={alt}
      src={src(id, l, 1920)}
      srcSet={`${src(id, l, 1920)} 1920w, ${src(id, l, 2560)} 2560w, ${src(id, l, 3840)} 3840w`}
      // 레티나 화면에서는 2560까지만 받아, 스크롤 중 큰 이미지를 다시 그리는 부담을 줄입니다.
      sizes="(min-resolution: 1.5dppx) min(115vw, 1280px), 115vw"
      loading={id === "s1" ? "eager" : "lazy"}
      fetchPriority={id === "s1" && l === "scene" ? "high" : undefined}
    />
  );
}

export default function ParallaxHero({ works = [] }: { works?: Work[] }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const html = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !html.classList.contains("js-motion")) return;

    const stage = root.querySelector<HTMLElement>(".px-stage")!;
    const N = SCENES.length;
    const els = SCENES.map((s) => {
      const el = root.querySelector<HTMLElement>(`#px-${s.id}`)!;
      return {
        s,
        root: el,
        frames: Array.from(el.querySelectorAll<HTMLElement>(".px-frame")),
        layers: Array.from(el.querySelectorAll<HTMLImageElement>(".px-layer")),
        pins: el.querySelector<HTMLElement>(".px-pins"),
        copy: el.querySelector<HTMLElement>(".px-copy")!,
        title: el.querySelector<HTMLElement>(".px-title"),
      };
    });
    const fine = window.matchMedia("(pointer: fine)").matches;
    root.classList.add("is-live");
    // 늦게 보일 장면의 이미지도 미리 받아 둡니다.
    els.forEach((e) => e.layers.forEach((im) => (im.loading = "eager")));

    const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
    const ease = (t: number) => t * t * (3 - 2 * t);
    let W = 0, H = 0, FW = 0, FH = 0, portrait = false;
    let px = 0, py = 0, tx = 0, ty = 0;
    const geo: { FX: number; FY: number }[] = [];
    // 장면마다 쉬는 자리(글이 다 보이는 때). 휠·스와이프 한 번에 다음 쉬는 자리로 넘어갑니다.
    const REST = SCENES.map((_, i) => (i === 0 ? 0 : i === SCENES.length - 1 ? 1 : (i + 0.38) / SCENES.length));

    const layout = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      portrait = W / H < 1;
      FW = Math.max(W, (H * 16) / 9) * 1.12;
      FH = (FW * 9) / 16;
      els.forEach((e, i) => {
        const fx = portrait ? e.s.focusMobile : 0.5;
        const FX = clamp(W / 2 - FW * fx, W - FW, 0);
        const FY = (H - FH) / 2;
        geo[i] = { FX, FY };
        e.frames.forEach((f) => Object.assign(f.style, { width: `${FW}px`, height: `${FH}px`, left: `${FX}px`, top: `${FY}px` }));
        if (e.pins) Object.assign(e.pins.style, { width: `${FW}px`, height: `${FH}px`, left: `${FX}px`, top: `${FY}px` });
        if (e.title) {
          const tw = portrait ? W * 0.62 : FW * 0.34;
          const th = (tw * 226) / 838;
          const cx = portrait ? W * 0.5 : FX + FW * 0.7;
          const bottom = FY + FH * (portrait ? 0.44 : 0.47);
          Object.assign(e.title.style, { width: `${tw}px`, left: `${clamp(cx - tw / 2, 16, W - tw - 16)}px`, top: `${bottom - th}px` });
        }
      });
    };

    const SEG = 1 / N;
    const WIPE = 0.3;
    let raf = 0;
    let running = false;
    let cover = true;
    // 휠 한 칸에 화면이 툭 건너뛰지 않도록, 그려지는 진행값(q)이 실제 스크롤(p)을 부드럽게 따라갑니다.
    let q = -1;
    let last = 0;
    const FOLLOW = fine ? 0.1 : 0.2;
    // 장면 넘김 애니메이션 중에는 스크롤 자체가 이미 부드럽게 움직이므로 따라가기 지연을 끕니다.
    let snapping = false;

    const render = () => {
      raf = 0;
      const r = root.getBoundingClientRect();
      const max = r.height - H;
      const target = max > 0 ? clamp(-r.top / max, 0, 1) : 0;
      const now = performance.now();
      const dt = last ? Math.min(64, now - last) : 16.7;
      last = now;
      if (q < 0) q = target;
      if (snapping) q = target;
      else q += (target - q) * (1 - Math.pow(1 - FOLLOW, dt / 16.7));
      if (Math.abs(target - q) < 0.00005) q = target;
      const p = q;
      // 다섯 장면이 끝나면 무대를 페이지와 함께 위로 밀어 올립니다.
      stage.style.transform = r.bottom < H ? `translate3d(0, ${(r.bottom - H).toFixed(1)}px, 0)` : "";
      tx += (px - tx) * 0.08;
      ty += (py - ty) * 0.08;
      const cur = Math.min(N - 1, Math.floor(p / SEG));
      const curWipe = clamp(((p - cur * SEG) / SEG - (1 - WIPE)) / WIPE, 0, 1);

      els.forEach((e, i) => {
        const t = clamp((p - i * SEG) / SEG, 0, 1);
        const active = i === cur || (i === cur + 1 && curWipe > 0);
        e.root.style.visibility = active ? "visible" : "hidden";
        e.root.setAttribute("aria-hidden", i === cur ? "false" : "true");
        if (!active) return;
        if (i > 0 && i === cur + 1) {
          const [dx, dy] = SCENES[i - 1].dive ?? [0.5, 0.5];
          const g = geo[i - 1];
          const cx = g.FX + FW * dx;
          const cy = g.FY + FH * dy;
          const rad = ease(curWipe) * Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.05;
          e.root.style.clipPath = `circle(${rad.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;
        } else e.root.style.clipPath = "none";

        const wipeT = i < N - 1 ? clamp((t - (1 - WIPE)) / WIPE, 0, 1) : 0;
        const local = ease(clamp(t / (1 - WIPE), 0, 1));
        const dive = ease(wipeT);
        const [dx, dy] = e.s.dive ?? [0.5, 0.5];
        e.frames.forEach((f) => {
          f.style.transformOrigin = `${FW * dx}px ${FH * dy}px`;
          f.style.transform = dive > 0 ? `scale(${(1 + 0.9 * dive).toFixed(4)})` : "";
        });
        e.layers.forEach((im) => {
          const sp = SPEED[im.dataset.l as keyof typeof SPEED];
          const drift = (local - 0.5) * 0.035 * FH * sp;
          const out = im.dataset.l === "near" ? tx * 26 : im.dataset.l === "mid" ? tx * 14 : -tx * 6;
          im.style.transform = `translate3d(${out.toFixed(1)}px, ${(-drift - ty * 4 * sp).toFixed(1)}px, 0) scale(${(1 + 0.04 * local * sp).toFixed(4)})`;
        });
        if (e.title) {
          e.title.style.transform = `translate3d(${(tx * 9).toFixed(1)}px, ${(-local * 0.1 * FH).toFixed(1)}px, 0)`;
          e.title.style.opacity = String(1 - clamp((t - 0.25) / 0.3, 0, 1));
        }
        const inT = i === 0 ? 1 : clamp((t - 0.06) / 0.16, 0, 1);
        const outT = i === N - 1 ? 0 : clamp((t - (e.s.works ? 0.6 : 0.52)) / 0.1, 0, 1);
        const o = Math.min(inT, 1 - outT);
        if (e.pins) {
          e.pins.style.opacity = o.toFixed(3);
          e.pins.classList.toggle("is-on", o > 0.6);
        }
        e.copy.style.opacity = o.toFixed(3);
        e.copy.style.transform = `translate3d(0, ${((1 - inT) * 24 - outT * 24).toFixed(1)}px, 0)`;
        e.copy.style.pointerEvents = o > 0.5 ? "auto" : "none";
      });

      const nowCover = target < 0.01;
      if (nowCover !== cover) {
        cover = nowCover;
        html.classList.toggle("px-cover", cover);
      }
      if (running) raf = requestAnimationFrame(render);
    };

    const start = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(render);
    };
    const stop = () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };
    // 한 번의 휠·스와이프·키 입력으로 다음(또는 이전) 장면의 쉬는 자리까지 부드럽게 넘어갑니다.
    // 넘어가는 동안과 트랙패드의 관성 휠이 남아 있는 동안에는 새 입력을 받지 않습니다.
    // 마지막 장면에서 아래로, 첫 장면에서 위로 가면 보통 스크롤로 돌아가 푸터까지 이어집니다.
    const DURATION = 1100;
    const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let anim = 0;
    let lastWheel = 0;
    let quiet = true;
    const span = () => root.getBoundingClientRect().height - H;
    const top0 = () => window.scrollY + root.getBoundingClientRect().top;
    // 지금 무대 안에 있는지 (장면 범위 안쪽, 양 끝 1px 여유).
    const inside = () => {
      const y = window.scrollY - top0();
      return span() > 0 && y >= -1 && y <= span() + 1;
    };
    const targetIndex = (dir: 1 | -1) => {
      const sp = span();
      const y = window.scrollY - top0();
      if (dir > 0) {
        const i = REST.findIndex((rp) => rp * sp > y + 4);
        return i;
      }
      for (let i = REST.length - 1; i >= 0; i--) if (REST[i] * sp < y - 4) return i;
      return -1;
    };
    const go = (dir: 1 | -1) => {
      const i = targetIndex(dir);
      if (i < 0) return false;
      const from = window.scrollY;
      const to = Math.round(top0() + REST[i] * span());
      const t0 = performance.now();
      snapping = true;
      quiet = false;
      cancelAnimationFrame(anim);
      const step = (now: number) => {
        const k = clamp((now - t0) / DURATION, 0, 1);
        window.scrollTo({ top: from + (to - from) * easeIO(k), behavior: "instant" as ScrollBehavior });
        if (k < 1) anim = requestAnimationFrame(step);
        else {
          snapping = false;
          anim = 0;
        }
      };
      anim = requestAnimationFrame(step);
      return true;
    };
    // 무대 안에서 이 방향으로 입력을 가로챌지: 마지막 장면에서 아래로, 첫 장면에서 위로는 놓아줍니다.
    const capture = (dir: 1 | -1) => inside() && targetIndex(dir) >= 0;

    const onWheel = (ev: WheelEvent) => {
      if (ev.ctrlKey || Math.abs(ev.deltaY) < Math.abs(ev.deltaX)) return;
      const dir = ev.deltaY > 0 ? 1 : -1;
      const now = performance.now();
      const gap = now - lastWheel;
      lastWheel = now;
      if (snapping) {
        ev.preventDefault();
        return;
      }
      // 넘어간 뒤 관성으로 이어지는 휠은, 잠깐 조용해질 때까지 삼킵니다.
      if (!quiet && gap < 200) {
        if (inside()) ev.preventDefault();
        return;
      }
      quiet = true;
      if (Math.abs(ev.deltaY) < 2 || !capture(dir)) return;
      ev.preventDefault();
      go(dir);
    };

    let ty0 = 0;
    let tDir: 0 | 1 | -1 = 0;
    let tHold = false;
    const onTouchStart = (ev: TouchEvent) => {
      ty0 = ev.touches[0].clientY;
      tDir = 0;
      tHold = false;
    };
    const onTouchMove = (ev: TouchEvent) => {
      if (snapping) {
        ev.preventDefault();
        return;
      }
      const dy = ty0 - ev.touches[0].clientY;
      if (!tDir && Math.abs(dy) > 6) {
        tDir = dy > 0 ? 1 : -1;
        tHold = capture(tDir);
      }
      if (tHold) ev.preventDefault();
    };
    const onTouchEnd = (ev: TouchEvent) => {
      if (!tHold || !tDir) return;
      const dy = ty0 - (ev.changedTouches[0]?.clientY ?? ty0);
      if (Math.abs(dy) > 30) go(tDir);
      tHold = false;
    };

    const onKey = (ev: KeyboardEvent) => {
      const el = ev.target as HTMLElement | null;
      if (ev.altKey || ev.ctrlKey || ev.metaKey || (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) || el?.isContentEditable) return;
      const down = ["ArrowDown", "PageDown", " "].includes(ev.key) && !(ev.key === " " && ev.shiftKey);
      const up = ["ArrowUp", "PageUp"].includes(ev.key) || (ev.key === " " && ev.shiftKey);
      if (!down && !up) return;
      const dir = down ? 1 : -1;
      if (snapping) return ev.preventDefault();
      if (!capture(dir)) return;
      ev.preventDefault();
      go(dir);
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKey);
    const io = new IntersectionObserver((en) => en.forEach((x) => (x.isIntersecting ? start() : stop())));
    io.observe(root);
    const onMove = (ev: PointerEvent) => {
      px = ev.clientX / W - 0.5;
      py = ev.clientY / H - 0.5;
    };
    if (fine) window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", layout);
    html.classList.add("px-cover");
    layout();
    render();

    return () => {
      stop();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", layout);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKey);
      cancelAnimationFrame(anim);
      html.classList.remove("px-cover");
      root.classList.remove("is-live");
      stage.removeAttribute("style");
      els.forEach((e) => {
        e.root.removeAttribute("style");
        e.root.removeAttribute("aria-hidden");
        e.frames.forEach((f) => f.removeAttribute("style"));
        e.layers.forEach((im) => im.removeAttribute("style"));
        e.copy.removeAttribute("style");
        e.pins?.removeAttribute("style");
        e.title?.removeAttribute("style");
      });
    };
  }, []);

  return (
    <section ref={ref} className="px" aria-label="24시간 MVP 진행 방식" style={{ ["--px-n" as string]: SCENES.length }}>
      <div className="px-stage">
        {SCENES.map((s, i) => {
          const H = i === 0 ? "h1" : "h2";
          const front = s.layers.filter((l) => l !== "scene");
          return (
            <div key={s.id} id={`px-${s.id}`} className={`px-scene px-${s.pos}${s.works ? " px-pf" : ""}${s.day ? " px-day" : ""}`} style={{ zIndex: i }}>
              <div className="px-frame">
                <Layer id={s.id} l="scene" alt={s.alt} />
                {!s.title && front.map((l) => <Layer key={l} id={s.id} l={l} alt="" />)}
              </div>
              {s.title && (
                <>
                  <div className="px-title" aria-hidden="true">
                    <img src="/logo-white.png" alt="" />
                  </div>
                  <div className="px-frame">
                    {front.map((l) => (
                      <Layer key={l} id={s.id} l={l} alt="" />
                    ))}
                  </div>
                </>
              )}
              <div className="px-copy">
                <H>
                  {s.h.map((line) => (
                    <span key={line} className="px-line">
                      {line}
                    </span>
                  ))}
                </H>
                <p>{s.p}</p>
                {s.note && <p className="px-note">{s.note}</p>}
                {s.asks && (
                  <ul className="px-asks">
                    {s.asks.map((a) => (
                      <li key={a.href}>
                        <Link href={a.href}>
                          <span className="px-ask-q">“{a.q}”</span>
                          <span className="px-ask-to">
                            {a.to} <span aria-hidden="true">→</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                {s.works && works.length > 0 && (
                  <>
                    <ul className="px-works">
                      {works.map((w) => (
                        <li key={w.slug}>
                          <Link href={`/portfolio/${w.slug}/`}>
                            <img src={w.img} alt="" loading="lazy" />
                            <span className="px-work-cl">{w.client}</span>
                            <span className="px-work-t">{w.title}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link href="/portfolio/" className="px-more">
                      포트폴리오 전체 보기 <span aria-hidden="true">→</span>
                    </Link>
                  </>
                )}
                {s.cta && (
                  <div className="px-cta">
                    <Link href="/start/request/" className="btn">
                      요구사항 보내기 <span aria-hidden="true">→</span>
                    </Link>
                    <Link href="/start/" className="btn-ghost">
                      내 상황 이야기하기
                    </Link>
                  </div>
                )}
              </div>
              {s.pins && (
                <ul className="px-pins">
                  {s.pins.map((x, i) => (
                    <li key={x.t} style={{ ["--i" as string]: i }}>
                      <Link href={x.href}>
                        <span className="px-pin-t">{x.t}</span> <span aria-hidden="true">→</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
