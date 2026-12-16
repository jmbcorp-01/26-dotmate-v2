import { useEffect, useState } from "react";

// 브라우저에 저장되는 작은 상태 저장소. 처음 방문하면 시드 데이터로 채웁니다.
export function useStored<T>(key: string, seed: () => T): [T, (v: T | ((p: T) => T)) => void, () => void] {
  const full = `dotmate-mvp:${key}`;
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(full);
      if (raw) return JSON.parse(raw) as T;
    } catch {}
    return seed();
  });
  useEffect(() => {
    try {
      localStorage.setItem(full, JSON.stringify(value));
    } catch {}
  }, [full, value]);
  const reset = () => setValue(seed());
  return [value, setValue, reset];
}

export function useHashRoute(defaultRoute: string): [string, (r: string) => void] {
  const read = () => decodeURIComponent(location.hash.replace(/^#\/?/, "")) || defaultRoute;
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => setRoute(read());
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return [route, (r) => (location.hash = "/" + r)];
}

export const won = (n: number) => n.toLocaleString("ko-KR") + "원";
export const num = (n: number) => n.toLocaleString("ko-KR");

// 날짜 도우미: 오늘 기준 상대 날짜 (데이터가 항상 최근처럼 보이도록)
export function dayOffset(d: number, base = new Date()) {
  const x = new Date(base);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() + d);
  return x;
}
export const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const md = (d: Date) => `${d.getMonth() + 1}.${d.getDate()}`;
const W = ["일", "월", "화", "수", "목", "금", "토"];
export const wd = (d: Date) => W[d.getDay()];

// 결정적 난수 (시드 데이터가 매번 같게)
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
