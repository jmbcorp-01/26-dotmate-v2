"use client";

// 대표 사례 영상. 소리 없이 자동 반복 재생합니다.
// 정적 HTML에는 muted 속성이 빠질 수 있어(iOS 자동재생 조건) 마운트 후 직접 켭니다.
// '동작 줄이기' 설정 사용자에게는 재생하지 않고 첫 화면(poster)만 보여 줍니다.
import { useEffect, useRef } from "react";

export default function ReelVideo({ src, poster, label }: { src: string; poster: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <video ref={ref} muted loop playsInline preload="metadata" poster={poster} aria-label={label}>
      <source src={src} type="video/mp4" />
    </video>
  );
}
