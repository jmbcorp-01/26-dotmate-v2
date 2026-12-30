import { useEffect } from "react";
import { useHashRoute, useStored, ymd } from "../shared/store";
import { seedChecks, type Check } from "./data";
import Floor from "./Floor";
import Admin from "./Admin";
import Log from "./Log";
import Insight from "./Insight";

export type Ctx = {
  go: (r: string) => void;
  checks: Check[];
  setChecks: (v: Check[] | ((p: Check[]) => Check[])) => void;
  reset: () => void;
};

// 기호만 있는 로고: 시계 바늘이 정각에 닿는 모양 (제때)
export function Mark({ size = 26, light = false }: { size?: number; light?: boolean }) {
  return (
    <svg data-logo width={size} height={size} viewBox="0 0 32 32" aria-label="제때">
      <circle cx="16" cy="16" r="13" fill="none" stroke={light ? "#fff" : "#15171a"} strokeWidth="3.2" />
      <path d="M16 8v8l5.5 3.2" fill="none" stroke="#12704a" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const VIEWS = [
  { id: "", label: "현장 태블릿" },
  { id: "admin", label: "오늘 현황" },
  { id: "log", label: "법정 일지" },
  { id: "insight", label: "기록 분석" },
];

export default function App() {
  const [route, go] = useHashRoute("");
  const [checks, setChecks, reset] = useStored<Check[]>(`jetae:checks:${ymd(new Date())}`, seedChecks);
  const [seg] = route.split("/");
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [seg]);
  const ctx: Ctx = { go, checks, setChecks, reset };

  return (
    <div className="min-h-screen flex flex-col">
      <nav className="no-print h-11 bg-[#15171a] text-white/70 text-[13px] flex items-center px-4 gap-1 overflow-x-auto whitespace-nowrap sticky top-0 z-30">
        <span className="mr-3 flex items-center">
          <Mark size={20} light />
        </span>
        {VIEWS.map((v) => (
          <button
            key={v.id}
            onClick={() => go(v.id)}
            className={`px-3 h-7 rounded-md ${seg === v.id ? "bg-white/12 text-white font-semibold" : "hover:text-white"}`}
          >
            {v.label}
          </button>
        ))}
        <span className="ml-auto hidden md:block text-white/40">반찬 제조 · 작업장 1층</span>
      </nav>
      <div className="flex-1">
        {seg === "admin" ? <Admin ctx={ctx} /> : seg === "log" ? <Log ctx={ctx} /> : seg === "insight" ? <Insight ctx={ctx} /> : <Floor ctx={ctx} />}
      </div>
    </div>
  );
}
