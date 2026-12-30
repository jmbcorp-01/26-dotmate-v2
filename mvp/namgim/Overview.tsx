import { useStored } from "../shared/store";
import { PEOPLE, TOTAL } from "./data";
import type { Ctx } from "./App";

export default function Overview({ ctx }: { ctx: Ctx }) {
  const [planned, setPlanned] = useStored<string[]>("namgim:planned", () => []);
  const rec = ctx.molds.filter((m) => m.recorded);
  const unrec = ctx.molds.filter((m) => !m.recorded);
  const avg = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length));
  const recTrial = avg(rec.map((m) => m.trial));
  const unrecTrial = avg(unrec.map((m) => m.trial));
  const hanOnly = ctx.molds.filter((m) => !m.recorded && m.knows.length === 1 && m.knows[0] === "han").sort((a, b) => b.trial - a.trial);
  const rows = ctx.molds.slice().sort((a, b) => Number(a.recorded) - Number(b.recorded) || a.knows.length - b.knows.length || b.trial - a.trial);
  const toggle = (id: string) => setPlanned(planned.includes(id) ? planned.filter((x) => x !== id) : [...planned, id]);

  return (
    <div className="max-w-[1180px] mx-auto px-5 md:px-10 py-9">
      <div className="label">금형별 성형 조건 · 기록 현황</div>
      <h1 className="mt-1.5 text-[32px] font-bold tight leading-tight">
        금형 140벌 중 23벌은
        <br />
        조건을 한 사람만 압니다.
      </h1>

      <div className="mt-7 grid grid-cols-2 md:grid-cols-4 border border-line rounded-2xl bg-card overflow-hidden">
        <Big k="표준 조건 기록" v={`${TOTAL.recorded}벌`} sub={`${Math.round((TOTAL.recorded / TOTAL.molds) * 100)}% · 140벌 중`} />
        <Big k="한 사람만 아는 금형" v={`${TOTAL.onlyOne}벌`} sub="그 사람이 없으면 조건부터 다시" red />
        <Big k="시사출 평균 · 기록된 금형" v={`${recTrial}분`} sub="금형 교체 후 양품까지" />
        <Big k="시사출 평균 · 기록 안 된 금형" v={`${unrecTrial}분`} sub={`기록된 금형의 ${(unrecTrial / recTrial).toFixed(1)}배`} red />
      </div>

        <div className="mt-6 grid md:grid-cols-2 gap-5">
          <section className="bg-ink text-white rounded-2xl p-6">
            <div className="text-[12px] text-white/55">한상철 기사 · 경력 31년 · 2027년 6월 정년</div>
            <div className="mt-3 text-[22px] font-bold tight leading-snug">
              혼자만 조건을 아는 금형 <span className="text-[#7fd3da]">{TOTAL.hanOnly}벌</span>
            </div>
            <p className="mt-2 text-[13px] text-white/70 leading-relaxed">
              일주일에 두 벌씩, 그 금형을 거는 날 옆에서 조건을 받아 적으면 9주면 끝납니다. 따로 시간을 내지 않고 실제 교체 때 기록합니다.
            </p>
            <div className="mt-4 text-[11.5px] text-white/50">이번 주 기록할 금형 · 시사출이 오래 걸리는 순</div>
            <ul className="mt-2 space-y-1.5">
              {hanOnly.slice(0, 4).map((m) => {
                const on = planned.includes(m.id);
                return (
                  <li key={m.id} className="flex items-center gap-3 rounded-lg bg-white/7 px-3 py-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] truncate">{m.name}</span>
                      <span className="block text-[11.5px] text-white/50 num">
                        {m.id} · 시사출 {m.trial}분
                      </span>
                    </span>
                    <button onClick={() => toggle(m.id)} className={`h-8 px-3 rounded-md text-[12.5px] font-semibold shrink-0 ${on ? "bg-[#7fd3da] text-ink" : "bg-white/12 text-white"}`}>
                      {on ? "이번 주 ✓" : "일정 잡기"}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="bg-card hair rounded-2xl p-6">
            <h2 className="text-[15px] font-semibold">기록은 이렇게 쌓입니다</h2>
            <ol className="mt-3 space-y-3 text-[13px] text-ink-2 leading-relaxed">
              <li>
                <b className="text-ink">1. 조건표 사진 한 장.</b> 사출기 화면을 찍으면 숫자를 읽어 금형 카드에 채웁니다. 기사는 맞는지만 봅니다.
              </li>
              <li>
                <b className="text-ink">2. 왜 바꿨는지 한마디.</b> 조건을 바꿀 때 말로 남기면 글로 바뀌어 이력에 붙습니다.
              </li>
              <li>
                <b className="text-ink">3. 불량은 사진으로.</b> 작업자가 불량을 찍으면 그 금형에서 같은 불량을 잡았던 기록을 꺼내 줍니다.
              </li>
            </ol>
            <button onClick={() => ctx.go("defect")} className="mt-4 h-10 px-4 rounded-lg bg-teal text-white text-[13.5px] font-semibold">
              불량 기록 열어 보기
            </button>
          </section>
        </div>

      <div className="mt-6">
        <section className="bg-card hair rounded-2xl overflow-hidden">
          <div className="px-6 pt-5 pb-3 flex items-baseline">
            <h2 className="text-[16px] font-semibold">누가 어떤 금형의 조건을 잡을 수 있나</h2>
            <span className="ml-auto text-[12px] text-ink-3">기록 안 된 금형부터</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-[13.5px]">
              <thead>
                <tr className="text-ink-3 text-[11.5px] border-y border-line-2 bg-bg/60">
                  <th className="text-left font-medium py-2 pl-6">금형</th>
                  {PEOPLE.map((p) => (
                    <th key={p.id} className="font-medium w-16 text-center">
                      {p.name}
                      <div className="text-[10.5px] font-normal">{p.years}년</div>
                    </th>
                  ))}
                  <th className="font-medium text-center w-20">조건 기록</th>
                  <th className="font-medium text-right w-20 pr-6">시사출</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.id} onClick={() => m.recorded && ctx.go(`mold/${m.id}`)} className={`border-b border-line-2 ${m.recorded ? "cursor-pointer hover:bg-bg/60" : ""}`}>
                    <td className="py-2.5 pl-6">
                      <div className="font-medium">{m.name}</div>
                      <div className="text-[11.5px] text-ink-3 num">
                        {m.id} · {m.resin} · {m.press}
                      </div>
                    </td>
                    {PEOPLE.map((p) => (
                      <td key={p.id} className="text-center">
                        {m.knows.includes(p.id) && <span className={`inline-block w-3 h-3 rounded-full ${m.knows.length === 1 ? "bg-red" : "bg-ink"}`} />}
                      </td>
                    ))}
                    <td className="text-center">{m.recorded ? <span className="text-teal font-semibold text-[12.5px]">기록됨</span> : <span className="text-ink-3 text-[12.5px]">없음</span>}</td>
                    <td className={`text-right pr-6 num ${m.trial > 60 ? "text-red font-semibold" : ""}`}>{m.trial}분</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-6 py-3 text-[11.5px] text-ink-3 flex gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red" /> 혼자만 아는 금형
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-ink" /> 여럿이 아는 금형
            </span>
            <span className="ml-auto">140벌 중 10벌 표시</span>
          </div>
        </section>

      </div>
    </div>
  );
}

function Big({ k, v, sub, red }: { k: string; v: string; sub: string; red?: boolean }) {
  return (
    <div className="p-5 border-r border-b md:border-b-0 border-line-2 last:border-r-0">
      <div className="label">{k}</div>
      <div className={`mt-2 text-[30px] font-bold num tight leading-none ${red ? "text-red" : ""}`}>{v}</div>
      <div className="mt-2 text-[12px] text-ink-3">{sub}</div>
    </div>
  );
}
