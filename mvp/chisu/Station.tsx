import { useState } from "react";
import { useStored } from "../shared/store";
import { STATES, type State } from "./data";
import type { Ctx } from "./App";
import flange from "./img/flange.webp";
import bracket from "./img/bracket.webp";
import shaft from "./img/shaft.webp";

export const IMG: Record<string, string> = { flange, bracket, shaft };

type Ev = { m: string; s: State; at: string; by: string };
const BTN: State[] = ["run", "setup", "tool", "inspect", "wait", "stop"];

const clock = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export default function Station({ ctx, id }: { ctx: Ctx; id: string }) {
  const m = ctx.machines.find((x) => x.id === id) ?? ctx.machines[0];
  const j = ctx.jobs.find((x) => x.id === m.job);
  const [events, setEvents] = useStored<Ev[]>("chisu:events", () => [
    { m: "M-04", s: "setup", at: "08:31", by: "라흐마트" },
    { m: "M-04", s: "run", at: "09:43", by: "라흐마트" },
    { m: "M-04", s: "inspect", at: "10:41", by: "라흐마트" },
    { m: "M-04", s: "run", at: "10:53", by: "라흐마트" },
    { m: "M-04", s: "tool", at: "12:29", by: "라흐마트" },
    { m: "M-04", s: "run", at: "12:38", by: "라흐마트" },
    { m: "M-04", s: "wait", at: "13:19", by: "라흐마트" },
    { m: "M-04", s: "run", at: "13:33", by: "라흐마트" },
  ]);
  const [bump, setBump] = useState(0);
  const mine = events.filter((e) => e.m === m.id).slice(-6).reverse();
  const mins = m.since + ctx.tick;

  const setState = (s: State) => {
    if (s === m.state) return;
    ctx.setMachines((p) => p.map((x) => (x.id === m.id ? { ...x, state: s, since: -ctx.tick } : x)));
    setEvents((p) => [...p, { m: m.id, s, at: clock(), by: m.op }]);
  };
  const plus = () => {
    if (!j || j.done >= j.qty) return;
    ctx.setJobs((p) => p.map((x) => (x.id === j.id ? { ...x, done: x.done + 1 } : x)));
    setBump((b) => b + 1);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 py-5">
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {ctx.machines.map((x) => (
          <button
            key={x.id}
            onClick={() => ctx.go(`m/${x.id}`)}
            className={`shrink-0 h-8 px-3 rounded-md mono text-[12.5px] flex items-center gap-1.5 ${x.id === m.id ? "bg-fg text-bg font-bold" : "hair text-fg-2"}`}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: STATES[x.state].color }} />
            {x.id}
          </button>
        ))}
      </div>

      <div className="mt-5 grid lg:grid-cols-[1.05fr_1fr] gap-5">
        <section className="bg-panel rounded-2xl hair overflow-hidden">
          <div className="p-6 flex items-start gap-4">
            <div>
              <div className="mono text-[34px] font-bold leading-none">{m.id}</div>
              <div className="mt-1.5 text-[13px] text-fg-3">
                {m.kind} · 작업자 {m.op}
              </div>
            </div>
            <div className="ml-auto text-right">
              <div className="text-[13px] font-semibold" style={{ color: STATES[m.state].color }}>
                {STATES[m.state].label}
              </div>
              <div className="num text-[30px] font-bold leading-tight">
                {String(Math.floor(Math.max(0, mins) / 60)).padStart(2, "0")}:{String(Math.max(0, mins) % 60).padStart(2, "0")}
              </div>
            </div>
          </div>
          {j ? (
            <>
              <div className="grid grid-cols-[180px_1fr] gap-5 px-6">
                <div className="aspect-[4/3] rounded-xl overflow-hidden bg-panel-2 grid place-items-center">
                  {j.part.img ? <img src={IMG[j.part.img]} alt="" className="w-full h-full object-cover" /> : <span className="mono text-fg-3 text-[12px]">{j.part.dwg}</span>}
                </div>
                <div className="min-w-0">
                  <div className="text-[22px] font-bold tight leading-snug">{j.part.name}</div>
                  <dl className="mt-2 grid grid-cols-[64px_1fr] gap-y-1 text-[13px]">
                    <dt className="text-fg-3">도면</dt>
                    <dd className="mono">{j.part.dwg}</dd>
                    <dt className="text-fg-3">소재</dt>
                    <dd className="mono">{j.part.material}</dd>
                    <dt className="text-fg-3">크기</dt>
                    <dd className="mono">{j.part.size}</dd>
                    <dt className="text-fg-3">공정</dt>
                    <dd>
                      {j.op} · <span className="mono">{j.id}</span>
                    </dd>
                  </dl>
                </div>
              </div>
              <div className="m-6 mt-6 rounded-2xl bg-panel-2 p-5 flex items-center gap-5">
                <div>
                  <div className="label">완료 수량</div>
                  <div key={bump} className="num text-[64px] font-bold leading-none mt-1 rise">
                    {j.done}
                    <span className="text-fg-3 text-[28px] font-medium"> / {j.qty}</span>
                  </div>
                  <div className="mt-2 text-[12.5px] text-fg-3 num">
                    개당 실측 {j.actCycle || "-"}분 · 견적 {j.estCycle}분
                  </div>
                </div>
                <button onClick={plus} className="ml-auto w-36 h-36 rounded-2xl bg-fg text-bg text-[40px] font-bold num active:scale-95 transition">
                  +1
                </button>
              </div>
              <div className="mx-6 mb-6">
                <div className="label">이 장비 다음 작업</div>
                <ul className="mt-2 divide-y divide-line-2">
                  {ctx.jobs
                    .filter((x) => x.id !== j.id && x.done < x.qty)
                    .slice(0, 2)
                    .map((x) => (
                      <li key={x.id} className="py-2.5 flex items-center gap-3 text-[13.5px]">
                        <span className="mono text-fg-3 text-[12px] w-24">{x.id}</span>
                        <span className="flex-1 truncate">{x.part.name}</span>
                        <span className="text-fg-3 text-[12px] num">
                          {x.qty}개 · 셋업 {x.estSetup}분
                        </span>
                      </li>
                    ))}
                </ul>
              </div>
            </>
          ) : (
            <div className="px-6 pb-8 text-fg-2 text-[15px]">{m.note ?? "배정된 작업이 없습니다. 사무실에서 다음 작업을 넣으면 여기에 뜹니다."}</div>
          )}
        </section>

        <section>
          <div className="label mb-2">지금 무엇을 하고 있나요? 누르기만 하면 기록됩니다</div>
          <div className="grid grid-cols-2 gap-3">
            {BTN.map((s) => {
              const on = m.state === s;
              const c = STATES[s].color;
              return (
                <button
                  key={s}
                  onClick={() => setState(s)}
                  className="h-[104px] rounded-2xl text-left px-5 transition relative"
                  style={on ? { background: c, color: "#0f1113" } : { boxShadow: `inset 0 0 0 1px #2a2f34`, background: "#171a1d" }}
                >
                  {!on && <span className="absolute left-5 top-5 w-2.5 h-2.5 rounded-full" style={{ background: c }} />}
                  <span className="absolute left-5 bottom-4 text-[22px] font-bold">{STATES[s].label}</span>
                  {on && <span className="absolute right-5 top-4 text-[12px] font-bold">지금</span>}
                </button>
              );
            })}
          </div>

          <div className="mt-5 bg-panel rounded-2xl hair p-5">
            <div className="flex items-center">
              <h3 className="text-[14px] font-semibold">오늘 이 장비 기록</h3>
              <span className="ml-auto text-[11.5px] text-fg-3">퇴근 때 작업일보를 따로 쓰지 않습니다</span>
            </div>
            <ul className="mt-3 space-y-2">
              {mine.map((e, i) => (
                <li key={i} className="flex items-center gap-3 text-[13.5px]">
                  <span className="num text-fg-3 w-12">{e.at}</span>
                  <span className="w-2 h-2 rounded-full" style={{ background: STATES[e.s].color }} />
                  <span>{STATES[e.s].label}</span>
                  <span className="ml-auto text-fg-3 text-[12px]">{e.by}</span>
                </li>
              ))}
              {mine.length === 0 && <li className="text-fg-3 text-[13px]">아직 기록이 없습니다.</li>}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
