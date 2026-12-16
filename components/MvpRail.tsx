"use client";

// MVP 사례 상세의 단계 막대. 화면을 내리면 위에 붙어 따라오고, 지금 읽는 단계에 빨간 점이 켜집니다.
import { useEffect, useRef, useState } from "react";

export default function MvpRail({ stages }: { stages: { id: string; label: string }[] }) {
  const [on, setOn] = useState(stages[0]?.id);
  const box = useRef<HTMLDivElement>(null);
  // 휴대폰처럼 막대가 좁으면 지금 단계가 보이게 가로로만 옮깁니다
  useEffect(() => {
    const b = box.current;
    const a = b?.querySelector<HTMLElement>("[aria-current]");
    if (b && a && b.scrollWidth > b.clientWidth) b.scrollTo({ left: a.offsetLeft - 24, behavior: "smooth" });
  }, [on]);
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) if (e.isIntersecting) setOn(e.target.id.replace(/^mvp-/, ""));
      },
      { rootMargin: "-35% 0px -60% 0px" },
    );
    for (const s of stages) {
      const el = document.getElementById(`mvp-${s.id}`);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [stages]);
  return (
    <nav className="mvp-rail" aria-label="MVP 개발 단계">
      <div className="wrap" ref={box}>
        {stages.map((s) => (
          <a key={s.id} href={`#mvp-${s.id}`} aria-current={on === s.id ? "step" : undefined}>
            <i aria-hidden="true" />
            {s.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
