import { useEffect } from "react";
import { useHashRoute, useStored } from "../shared/store";
import { MOLDS, type Mold } from "./data";
import Overview from "./Overview";
import MoldPage from "./MoldPage";
import Defect from "./Defect";

export type Ctx = {
  go: (r: string) => void;
  molds: Mold[];
  setMolds: (v: Mold[] | ((p: Mold[]) => Mold[])) => void;
  reset: () => void;
};

// 기호만 있는 로고: 금형 두 판이 맞물린 모양
export function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg data-logo width={size} height={size} viewBox="0 0 32 32" aria-label="남김">
      <path d="M4 5h11v22H4z" fill="#101415" />
      <path d="M17 5h11v22H17z" fill="#0b6e78" />
      <path d="M11 12h10v8H11z" fill="#eef0f0" />
    </svg>
  );
}

const NAV = [
  { id: "", label: "기록 현황", sub: "누가 무엇을 아는지" },
  { id: "mold", label: "금형 카드", sub: "표준 조건과 이력" },
  { id: "defect", label: "불량 기록", sub: "사진 한 장으로" },
];

export default function App() {
  const [route, go] = useHashRoute("");
  const [molds, setMolds, reset] = useStored<Mold[]>("namgim:molds", () => MOLDS);
  const [seg, arg] = route.split("/");
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [seg, arg]);
  const ctx: Ctx = { go, molds, setMolds, reset };

  return (
    <div className="min-h-screen md:flex">
      <aside className="md:w-[220px] shrink-0 md:h-screen md:sticky top-0 bg-card border-r border-line flex md:flex-col">
        <div className="px-5 h-16 flex items-center gap-2.5 border-b border-line-2">
          <Mark />
          <span className="text-[12px] text-ink-3">사출 1공장</span>
        </div>
        <nav className="flex md:flex-col p-2 gap-0.5 flex-1 overflow-x-auto whitespace-nowrap">
          {NAV.map((n) => {
            const on = seg === n.id;
            return (
              <button key={n.id} onClick={() => go(n.id === "mold" ? "mold/K-112" : n.id)} className={`text-left rounded-lg px-3 py-2.5 ${on ? "bg-teal-soft" : "hover:bg-bg"}`}>
                <div className={`text-[14px] ${on ? "font-semibold text-teal" : "text-ink"}`}>{n.label}</div>
                <div className="hidden md:block text-[11.5px] text-ink-3">{n.sub}</div>
              </button>
            );
          })}
        </nav>
        <div className="hidden md:block p-4 text-[11.5px] text-ink-3 leading-relaxed border-t border-line-2">
          사출기 18대 · 금형 140벌
          <br />
          성형 기사 5명
        </div>
      </aside>
      <main className="flex-1 min-w-0">
        {seg === "mold" ? <MoldPage ctx={ctx} id={arg || "K-112"} /> : seg === "defect" ? <Defect ctx={ctx} /> : <Overview ctx={ctx} />}
      </main>
    </div>
  );
}
