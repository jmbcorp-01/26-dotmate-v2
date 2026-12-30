import { STATES, type Job, type State } from "./data";
import type { Ctx } from "./App";

export const overPct = (j: Job) => {
  const est = j.estSetup + j.estCycle * j.qty;
  const act = j.actSetup + (j.actCycle || j.estCycle) * j.qty;
  return Math.round((act / est - 1) * 100);
};
export const leftHours = (j: Job) => ((j.qty - j.done) * (j.actCycle || j.estCycle)) / 60;
export const dueLabel = (d: number) => (d === 0 ? "오늘" : d === 1 ? "내일" : `D-${d}`);

export default function Board({ ctx }: { ctx: Ctx }) {
  const job = (id?: string) => ctx.jobs.find((j) => j.id === id);
  const count = (s: State) => ctx.machines.filter((m) => m.state === s).length;
  const order: State[] = ["run", "setup", "tool", "inspect", "wait", "stop", "idle"];
  const risks = ctx.jobs
    .filter((j) => j.due <= 3)
    .map((j) => ({ j, need: leftHours(j), have: 3 + j.due * 8 }))
    .sort((a, b) => b.need / b.have - a.need / a.have);

  return (
    <div className="max-w-[1400px] mx-auto px-5 py-6">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <div className="label">지금 가동</div>
          <div className="mt-1 text-[44px] font-bold num leading-none">
            {count("run")}
            <span className="text-fg-3 text-[24px]"> / {ctx.machines.length}</span>
          </div>
        </div>
        <div className="flex-1 min-w-[300px]">
          <div className="flex h-3 rounded-full overflow-hidden gap-[2px]">
            {order.map((s) =>
              count(s) ? <div key={s} style={{ flex: count(s), background: STATES[s].color }} /> : null,
            )}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-fg-2">
            {order.map((s) => (
              <span key={s} className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm" style={{ background: STATES[s].color }} />
                {STATES[s].label} <b className="num text-fg">{count(s)}</b>
              </span>
            ))}
          </div>
        </div>
        <button onClick={ctx.reset} className="h-9 px-3.5 rounded-lg hair text-[12.5px] text-fg-2">
          처음 상태로
        </button>
      </div>

      <div className="mt-6 grid xl:grid-cols-[1fr_340px] gap-5">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ctx.machines.map((m) => {
            const j = job(m.job);
            const st = STATES[m.state];
            const mins = m.since + ctx.tick;
            const pct = j ? (j.done / j.qty) * 100 : 0;
            const ov = j && j.actCycle ? Math.round((j.actCycle / j.estCycle - 1) * 100) : null;
            return (
              <button key={m.id} onClick={() => ctx.go(`m/${m.id}`)} className="text-left bg-panel rounded-xl hair p-4 hover:bg-panel-2 transition relative overflow-hidden">
                <span className="absolute left-0 top-0 bottom-0 w-1" style={{ background: st.color }} />
                <div className="flex items-center gap-2">
                  <span className="mono text-[15px] font-bold">{m.id}</span>
                  <span className="text-[12px] text-fg-3">{m.kind}</span>
                  <span className="ml-auto text-[12.5px] font-semibold flex items-center gap-1.5" style={{ color: st.color }}>
                    {m.state === "run" && <span className="w-1.5 h-1.5 rounded-full blink" style={{ background: st.color }} />}
                    {st.label}
                    <span className="num text-fg-3 font-normal">{mins >= 60 ? `${Math.floor(mins / 60)}시간 ${mins % 60}분` : `${mins}분`}</span>
                  </span>
                </div>
                {j ? (
                  <>
                    <div className="mt-3 text-[15px] font-semibold truncate">{j.part.name}</div>
                    <div className="text-[12px] text-fg-3 truncate mono">
                      {j.id} · {j.op}
                    </div>
                    <div className="mt-3 flex items-end gap-3">
                      <div className="num text-[22px] font-bold leading-none">
                        {j.done}
                        <span className="text-fg-3 text-[14px] font-medium"> / {j.qty}</span>
                      </div>
                      {ov != null && (
                        <div className={`ml-auto text-[12px] num ${ov > 10 ? "text-orange font-semibold" : "text-fg-3"}`}>
                          사이클 {ov > 0 ? "+" : ""}
                          {ov}% <span className="text-fg-3 font-normal">견적 대비</span>
                        </div>
                      )}
                    </div>
                    <div className="mt-2 h-1 rounded-full bg-line overflow-hidden">
                      <div className="h-full bg-fg-2" style={{ width: `${pct}%` }} />
                    </div>
                  </>
                ) : (
                  <div className="mt-3 text-[13.5px] text-fg-2 min-h-[74px]">{m.note ?? "배정된 작업 없음"}</div>
                )}
                {j && m.note && <div className="mt-2 text-[12px] text-orange">{m.note}</div>}
                <div className="mt-3 text-[11.5px] text-fg-3">작업자 {m.op}</div>
              </button>
            );
          })}
        </div>

        <aside className="space-y-4">
          <section className="bg-panel rounded-xl hair p-5">
            <div className="flex items-baseline">
              <h2 className="text-[15px] font-semibold">납기 위험</h2>
              <span className="ml-2 text-[12px] text-fg-3">남은 가공시간 기준</span>
            </div>
            <ul className="mt-3 space-y-3">
              {risks.map(({ j, need, have }) => (
                <li key={j.id}>
                  <button onClick={() => ctx.go(`job/${j.id}`)} className="w-full text-left">
                    <div className="flex items-baseline gap-2">
                      <span className={`text-[12px] font-bold num ${need / have > 0.85 ? "text-red" : need / have > 0.5 ? "text-orange" : "text-fg-2"}`}>{dueLabel(j.due)}</span>
                      <span className="text-[14px] font-medium truncate">{j.part.name}</span>
                      <span className="ml-auto text-[12px] text-fg-3 shrink-0">{j.customer}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-line overflow-hidden">
                      <div className={`h-full ${need / have > 0.85 ? "bg-red" : need / have > 0.5 ? "bg-orange" : "bg-fg-3"}`} style={{ width: `${Math.min(100, (need / have) * 100)}%` }} />
                    </div>
                    <div className="mt-1 text-[11.5px] text-fg-3 num">
                      남은 가공 {need.toFixed(1)}시간 · 쓸 수 있는 시간 {have}시간
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-panel rounded-xl hair p-5">
            <h2 className="text-[15px] font-semibold">견적보다 오래 걸리는 작업</h2>
            <p className="mt-1 text-[12px] text-fg-3 leading-relaxed">셋업과 가공 실측을 견적 때 잡은 시간과 비교합니다.</p>
            <ul className="mt-3 divide-y divide-line-2">
              {ctx.jobs
                .filter((j) => j.actCycle)
                .map((j) => ({ j, o: overPct(j) }))
                .sort((a, b) => b.o - a.o)
                .slice(0, 5)
                .map(({ j, o }) => (
                  <li key={j.id}>
                    <button onClick={() => ctx.go(`job/${j.id}`)} className="w-full py-2.5 flex items-center gap-3 text-left">
                      <span className="flex-1 min-w-0">
                        <span className="block text-[13.5px] truncate">{j.part.name}</span>
                        <span className="block text-[11.5px] text-fg-3 mono">{j.id}</span>
                      </span>
                      <span className={`num text-[15px] font-bold ${o > 15 ? "text-orange" : "text-fg-2"}`}>
                        {o > 0 ? "+" : ""}
                        {o}%
                      </span>
                    </button>
                  </li>
                ))}
            </ul>
            <button onClick={() => ctx.go("quote")} className="mt-3 w-full h-10 rounded-lg bg-orange text-[#1a0d06] text-[13.5px] font-bold">
              다음 견적에 반영하기
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
}
