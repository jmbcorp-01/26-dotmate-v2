import { useEffect, useState } from "react";
import { useHashRoute, useStored } from "../shared/store";
import { JOBS, MACHINES, type Job, type Machine } from "./data";
import Board from "./Board";
import Station from "./Station";
import JobPage from "./JobPage";
import Quote from "./Quote";

export type Ctx = {
  go: (r: string) => void;
  machines: Machine[];
  setMachines: (v: Machine[] | ((p: Machine[]) => Machine[])) => void;
  jobs: Job[];
  setJobs: (v: Job[] | ((p: Job[]) => Job[])) => void;
  tick: number; // 화면을 연 뒤 지난 분
  reset: () => void;
};

// 기호만 있는 로고: 공차 표시(±)를 닮은 두 줄과 점
export function Mark({ size = 22 }: { size?: number }) {
  return (
    <svg data-logo width={size} height={size} viewBox="0 0 32 32" aria-label="치수">
      <rect x="4" y="9" width="24" height="3.4" rx="1.7" fill="#eceeef" />
      <rect x="4" y="19.6" width="15" height="3.4" rx="1.7" fill="#eceeef" />
      <circle cx="25" cy="21.3" r="3.2" fill="#ff6a2b" />
    </svg>
  );
}

const NAV = [
  { id: "", label: "현장판" },
  { id: "m", label: "장비 태블릿" },
  { id: "job", label: "작업 기록" },
  { id: "quote", label: "견적 근거" },
];

export default function App() {
  const [route, go] = useHashRoute("");
  const [machines, setMachines, resetM] = useStored<Machine[]>("chisu:machines", () => MACHINES);
  const [jobs, setJobs, resetJ] = useStored<Job[]>("chisu:jobs", () => JOBS);
  const [t0] = useState(Date.now());
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick(Math.floor((Date.now() - t0) / 60000)), 15000);
    return () => clearInterval(id);
  }, [t0]);
  const [seg, arg] = route.split("/");
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [seg]);
  const ctx: Ctx = { go, machines, setMachines, jobs, setJobs, tick, reset: () => (resetM(), resetJ()) };

  return (
    <div className="min-h-screen flex flex-col">
      <nav className="h-12 border-b border-line flex items-center px-5 gap-1 text-[13.5px] overflow-x-auto whitespace-nowrap sticky top-0 z-30 bg-bg/95 backdrop-blur">
        <span className="mr-4">
          <Mark />
        </span>
        {NAV.map((n) => (
          <button key={n.id} onClick={() => go(n.id === "m" ? "m/M-04" : n.id === "job" ? "job/WO-1230-04" : n.id)} className={`px-3 h-8 rounded-md ${seg === n.id ? "bg-panel-2 text-fg font-semibold" : "text-fg-2 hover:text-fg"}`}>
            {n.label}
          </button>
        ))}
        <span className="ml-auto hidden md:flex items-center gap-2 text-fg-3 text-[12.5px]">
          <span className="w-1.5 h-1.5 rounded-full bg-green blink" /> 가공 1동 · 장비 12대
        </span>
      </nav>
      <main className="flex-1">
        {seg === "m" ? <Station ctx={ctx} id={arg || "M-04"} /> : seg === "job" ? <JobPage ctx={ctx} id={arg || "WO-1230-04"} /> : seg === "quote" ? <Quote ctx={ctx} /> : <Board ctx={ctx} />}
      </main>
    </div>
  );
}
