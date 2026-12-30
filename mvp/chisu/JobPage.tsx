import { RATE, STATES, TODAY_SEGMENTS, type State } from "./data";
import { dueLabel, overPct } from "./Board";
import { IMG } from "./Station";
import type { Ctx } from "./App";

const won = (n: number) => Math.round(n).toLocaleString("ko-KR") + "원";

export default function JobPage({ ctx, id }: { ctx: Ctx; id: string }) {
  const j = ctx.jobs.find((x) => x.id === id) ?? ctx.jobs[0];
  const segs: { s: State; m: number }[] =
    TODAY_SEGMENTS[j.id] ?? [
      { s: "setup", m: j.actSetup },
      { s: "run", m: Math.round(j.done * (j.actCycle || j.estCycle) * 0.6) },
      { s: "inspect", m: 10 },
      { s: "run", m: Math.round(j.done * (j.actCycle || j.estCycle) * 0.4) },
    ];
  const total = segs.reduce((a, b) => a + b.m, 0);
  const sum = (s: State) => segs.filter((x) => x.s === s).reduce((a, b) => a + b.m, 0);
  const cyc = j.actCycle || j.estCycle;
  const estMin = j.estSetup + j.estCycle * j.qty;
  const actMin = j.actSetup + cyc * j.qty;
  const o = overPct(j);

  return (
    <div className="max-w-[1180px] mx-auto px-5 py-7">
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {ctx.jobs.map((x) => (
          <button key={x.id} onClick={() => ctx.go(`job/${x.id}`)} className={`shrink-0 h-8 px-3 rounded-md mono text-[12px] ${x.id === j.id ? "bg-fg text-bg font-bold" : "hair text-fg-2"}`}>
            {x.id}
          </button>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-start gap-6">
        {j.part.img && <img src={IMG[j.part.img]} alt="" className="w-[150px] aspect-[4/3] object-cover rounded-xl" />}
        <div className="flex-1 min-w-[260px]">
          <div className="mono text-[12.5px] text-fg-3">
            {j.id} · {j.customer} · 납기 {dueLabel(j.due)}
          </div>
          <h1 className="mt-1 text-[30px] font-bold tight">{j.part.name}</h1>
          <div className="mt-1 text-[13.5px] text-fg-2 mono">
            {j.part.dwg} · {j.part.material} · {j.part.size} · {j.op}
          </div>
        </div>
        <div className="text-right">
          <div className="label">견적 대비 전체 시간</div>
          <div className={`num text-[44px] font-bold leading-none mt-1 ${o > 15 ? "text-orange" : ""}`}>
            {o > 0 ? "+" : ""}
            {o}%
          </div>
        </div>
      </div>

      <section className="mt-7 bg-panel rounded-2xl hair p-6">
        <div className="flex items-baseline">
          <h2 className="text-[15px] font-semibold">오늘 이 작업의 흐름</h2>
          <span className="ml-3 text-[12px] text-fg-3">장비 태블릿에서 누른 상태 그대로 · 08:31부터 {Math.floor(total / 60)}시간 {total % 60}분</span>
        </div>
        <div className="mt-4 flex h-12 rounded-lg overflow-hidden gap-[2px]">
          {segs.map((g, i) => (
            <div key={i} title={`${STATES[g.s].label} ${g.m}분`} className="relative" style={{ flex: g.m, background: STATES[g.s].color }}>
              {g.m / total > 0.07 && <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[11.5px] font-bold text-[#0f1113]">{STATES[g.s].short} {g.m}분</span>}
            </div>
          ))}
        </div>
        <div className="mt-5 grid grid-cols-2 md:grid-cols-5 gap-3">
          {(["run", "setup", "inspect", "tool", "wait"] as State[]).map((s) => (
            <div key={s} className="rounded-xl bg-panel-2 p-3.5">
              <div className="flex items-center gap-1.5 text-[12px] text-fg-2">
                <span className="w-2 h-2 rounded-sm" style={{ background: STATES[s].color }} />
                {STATES[s].label}
              </div>
              <div className="mt-1 num text-[22px] font-bold">
                {sum(s)}
                <span className="text-[13px] text-fg-3 font-medium">분</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-5 grid md:grid-cols-2 gap-5">
        <section className="bg-panel rounded-2xl hair p-6">
          <h2 className="text-[15px] font-semibold">견적 때 잡은 시간과 실제</h2>
          <table className="mt-4 w-full text-[14px]">
            <thead className="text-fg-3 text-[12px] text-left">
              <tr className="border-b border-line">
                <th className="py-2 font-medium" />
                <th className="font-medium text-right">견적</th>
                <th className="font-medium text-right">실측</th>
                <th className="font-medium text-right">차이</th>
              </tr>
            </thead>
            <tbody className="num">
              <Row k="셋업" a={j.estSetup} b={j.actSetup} u="분" />
              <Row k="개당 가공" a={j.estCycle} b={cyc} u="분" d={1} />
              <Row k={`전체 (${j.qty}개)`} a={estMin} b={actMin} u="분" bold />
            </tbody>
          </table>
          <p className="mt-4 text-[12.5px] text-fg-3 leading-relaxed">실측 개당 시간은 가공 중으로 누른 시간을 완료 수량으로 나눈 값입니다. 검사·공구 교환·자재 대기는 따로 셉니다.</p>
        </section>

        <section className="bg-panel rounded-2xl hair p-6">
          <h2 className="text-[15px] font-semibold">가공비로 보면</h2>
          <div className="mt-1 text-[12px] text-fg-3 num">장비 시간당 {won(RATE)} 기준</div>
          <div className="mt-5 space-y-4">
            <Bar k="견적 때 생각한 가공비" v={(estMin / 60) * RATE} max={(Math.max(estMin, actMin) / 60) * RATE} c="#6d747b" />
            <Bar k="실제로 드는 가공비" v={(actMin / 60) * RATE} max={(Math.max(estMin, actMin) / 60) * RATE} c={o > 15 ? "#ff6a2b" : "#a7adb3"} />
          </div>
          <div className="mt-5 rounded-xl bg-panel-2 p-4 text-[13.5px] leading-relaxed">
            이 작업은 개당 <b className="num text-orange">{won((((actMin - estMin) / 60) * RATE) / j.qty)}</b>을 덜 받고 있는 셈입니다. 같은 고객의 다음 주문 견적에 이 실측이 기본값으로 들어갑니다.
          </div>
          <button onClick={() => ctx.go("quote")} className="mt-4 h-10 px-4 rounded-lg bg-orange text-[#1a0d06] text-[13.5px] font-bold">
            비슷한 작업으로 견적 내 보기
          </button>
        </section>
      </div>
    </div>
  );
}

function Row({ k, a, b, u, d = 0, bold }: { k: string; a: number; b: number; u: string; d?: number; bold?: boolean }) {
  const diff = Math.round((b / a - 1) * 100);
  return (
    <tr className={`border-b border-line-2 ${bold ? "font-bold" : ""}`}>
      <td className="py-3 font-sans">{k}</td>
      <td className="text-right text-fg-2">
        {a.toFixed(d)}
        {u}
      </td>
      <td className="text-right">
        {b.toFixed(d)}
        {u}
      </td>
      <td className={`text-right ${diff > 15 ? "text-orange" : "text-fg-2"}`}>
        {diff > 0 ? "+" : ""}
        {diff}%
      </td>
    </tr>
  );
}

function Bar({ k, v, max, c }: { k: string; v: number; max: number; c: string }) {
  return (
    <div>
      <div className="flex text-[13px]">
        <span className="text-fg-2">{k}</span>
        <span className="ml-auto num font-bold">{won(v)}</span>
      </div>
      <div className="mt-1.5 h-2.5 rounded-full bg-line overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${(v / max) * 100}%`, background: c }} />
      </div>
    </div>
  );
}
