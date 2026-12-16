"use client";

import { useEffect, useRef, useState } from "react";

// MVP 화면 슬라이더: 한 장씩 크게, 좌우 버튼·밀기·키보드(←→)로 넘기고, 아래 작은 화면을 누르면 그 장으로 갑니다.
export default function ScreenSlider({ screens }: { screens: { src: string; alt: string }[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const n = screens.length;

  const go = (k: number) => {
    const t = track.current;
    if (!t) return;
    const to = Math.max(0, Math.min(n - 1, k));
    t.scrollTo({ left: to * t.clientWidth, behavior: "smooth" });
  };

  useEffect(() => {
    const t = track.current;
    if (!t) return;
    const on = () => setI(Math.round(t.scrollLeft / Math.max(1, t.clientWidth)));
    t.addEventListener("scroll", on, { passive: true });
    return () => t.removeEventListener("scroll", on);
  }, []);

  if (n === 1)
    return (
      <figure className="shot-one rv">
        <img src={screens[0].src} alt={screens[0].alt} loading="lazy" />
        <figcaption>{screens[0].alt}</figcaption>
      </figure>
    );

  return (
    <div className="shots rv" role="region" aria-roledescription="슬라이드" aria-label="MVP 화면">
      <div
        className="shots-track"
        ref={track}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") (e.preventDefault(), go(i + 1));
          if (e.key === "ArrowLeft") (e.preventDefault(), go(i - 1));
        }}
      >
        {screens.map((s, k) => (
          <figure key={s.src} className="shots-slide" aria-label={`${k + 1} / ${n}`}>
            <img src={s.src} alt={s.alt} loading={k ? "lazy" : undefined} draggable={false} />
          </figure>
        ))}
      </div>
      <button type="button" className="shots-nav prev" onClick={() => go(i - 1)} disabled={i === 0} aria-label="이전 화면">
        ‹
      </button>
      <button type="button" className="shots-nav next" onClick={() => go(i + 1)} disabled={i === n - 1} aria-label="다음 화면">
        ›
      </button>
      <div className="shots-foot">
        <span className="shots-cap">{screens[i]?.alt}</span>
        <span className="shots-count">
          {i + 1} / {n}
        </span>
      </div>
      <div className="shots-thumbs">
        {screens.map((s, k) => (
          <button key={s.src} type="button" aria-label={`${k + 1}번째 화면: ${s.alt}`} aria-current={k === i || undefined} onClick={() => go(k)}>
            <img src={s.src} alt="" loading="lazy" />
          </button>
        ))}
      </div>
    </div>
  );
}
