import { useState } from "react";
import { DEFECTS, MOLDS, person, type Cond } from "./data";
import type { Ctx } from "./App";

const RESIN_OFFSET: Record<string, number> = { PP: 0, "PP (난연)": 0, ABS: 5, PC: 60, POM: -20, "PC+ABS": 35 };
const derive = (resin: string): Cond => {
  const base = MOLDS[0].cond!;
  const o = RESIN_OFFSET[resin] ?? 0;
  return { ...base, barrel: base.barrel.map((t) => t + o), moldFixed: base.moldFixed + Math.round(o / 3), moldMoving: base.moldMoving + Math.round(o / 3) };
};

export default function MoldPage({ ctx, id }: { ctx: Ctx; id: string }) {
  const m = ctx.molds.find((x) => x.id === id) ?? ctx.molds[0];
  const c = m.cond ?? derive(m.resin);
  const changed = new Set((m.changes ?? []).filter((x) => x.result !== "되돌림").map((x) => x.field));
  const [playing, setPlaying] = useState(false);
  const recorded = ctx.molds.filter((x) => x.recorded);

  return (
    <div className="max-w-[1180px] mx-auto px-5 md:px-10 py-8">
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {recorded.map((x) => (
          <button key={x.id} onClick={() => ctx.go(`mold/${x.id}`)} className={`shrink-0 h-8 px-3 rounded-md text-[12.5px] num ${x.id === m.id ? "bg-ink text-white font-semibold" : "bg-card hair text-ink-2"}`}>
            {x.id}
          </button>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-end gap-5">
        <div>
          <div className="label num">
            {m.id} · {m.resin} · {m.cav}캐비티 · {m.press}
          </div>
          <h1 className="mt-1 text-[30px] font-bold tight">{m.name}</h1>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-[12px] text-ink-3 mr-1">조건을 잡을 줄 아는 사람</span>
          {m.knows.map((k) => (
            <span key={k} className="h-8 px-3 rounded-full bg-card hair text-[12.5px] flex items-center">
              {person(k).name}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-6 grid lg:grid-cols-[1fr_340px] gap-6">
        <section className="bg-card hair rounded-2xl p-6">
          <div className="flex items-baseline">
            <h2 className="text-[16px] font-semibold">표준 성형 조건</h2>
            <span className="ml-3 text-[12px] text-ink-3">양품이 나온 마지막 조건 · 12.11 한상철 확정</span>
          </div>

          <div className="mt-5 grid-paper rounded-xl p-5 hair">
            <div className="label mb-3">실린더 온도 (℃) · 호퍼 쪽 → 노즐</div>
            <div className="flex items-stretch h-[74px]">
              <div className="w-10 bg-line rounded-l-md grid place-items-center text-[10.5px] text-ink-3 [writing-mode:vertical-rl]">호퍼</div>
              {c.barrel
                .slice()
                .reverse()
                .map((t, i, arr) => {
                  const z = ["H4", "H3", "H2", "H1", "노즐"][i];
                  const a = 0.25 + ((t - Math.min(...arr)) / Math.max(1, Math.max(...arr) - Math.min(...arr))) * 0.75;
                  const hot = (z === "H1" && changed.has("H1 온도")) || false;
                  return (
                    <div key={z} className={`flex-1 flex flex-col justify-between px-3 py-2 border-l border-white/40 ${i === arr.length - 1 ? "rounded-r-[18px] max-w-[90px]" : ""}`} style={{ background: `rgba(11,110,120,${a})`, color: a > 0.55 ? "#fff" : "#101415" }}>
                      <span className="text-[11px] opacity-80">{z}</span>
                      <span className="text-[22px] font-bold num leading-none">
                        {t}
                        {hot && <span className="ml-1 align-top text-[10px]">●</span>}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-px bg-line-2 rounded-xl overflow-hidden hair">
            <V k="금형 온도 고정측" v={c.moldFixed} u="℃" mark={changed.has("금형 온도(고정)")} />
            <V k="금형 온도 가동측" v={c.moldMoving} u="℃" />
            <V k="1차 사출압" v={c.injP.toLocaleString()} u="kgf/㎠" />
            <V k="사출 속도" v={c.injV} u="%" mark={changed.has("사출 속도")} />
            <V k="보압" v={c.holdP} u="kgf/㎠" mark={changed.has("보압")} />
            <V k="보압 시간" v={c.holdT.toFixed(1)} u="s" />
            <V k="냉각 시간" v={c.cool} u="s" />
            <V k="사이클" v={c.cycle} u="s" />
          </div>
          <div className="mt-3 text-[11.5px] text-ink-3 flex items-center gap-1.5">
            <span className="text-teal">●</span> 최근 3개월 안에 바뀐 값 · 이력은 아래에
          </div>
        </section>

        <aside className="space-y-5">
          {m.memo ? (
            <section className="bg-card hair rounded-2xl p-5">
              <div className="flex items-center gap-3">
                <button onClick={() => setPlaying(!playing)} className="w-10 h-10 rounded-full bg-ink text-white grid place-items-center shrink-0" aria-label="재생">
                  {playing ? (
                    <svg width="12" height="12" viewBox="0 0 12 12">
                      <rect x="1" y="1" width="3.5" height="10" fill="currentColor" />
                      <rect x="7.5" y="1" width="3.5" height="10" fill="currentColor" />
                    </svg>
                  ) : (
                    <svg width="12" height="12" viewBox="0 0 12 12">
                      <path d="M2 1l9 5-9 5z" fill="currentColor" />
                    </svg>
                  )}
                </button>
                <div className="flex-1 flex items-center gap-[3px] h-8">
                  {Array.from({ length: 34 }, (_, i) => (
                    <span key={i} className={`flex-1 rounded-full ${playing && i < 14 ? "bg-teal" : "bg-line"}`} style={{ height: `${20 + Math.abs(Math.sin(i * 1.7)) * 80}%` }} />
                  ))}
                </div>
                <span className="text-[12px] text-ink-3 num">{m.memo.len}</span>
              </div>
              <p className="mt-4 text-[14px] leading-[1.75]">"{m.memo.text}"</p>
              <div className="mt-3 text-[11.5px] text-ink-3">{person(m.memo.by).name} 기사 음성 메모 · 글로 옮김</div>
            </section>
          ) : (
            <section className="bg-card hair rounded-2xl p-5 text-[13px] text-ink-3">아직 기사 메모가 없습니다.</section>
          )}
          <section className="bg-card hair rounded-2xl p-5">
            <h3 className="text-[14px] font-semibold">금형 걸기 전 확인</h3>
            <ul className="mt-3 space-y-2 text-[13px] text-ink-2">
              {["수지 건조 80℃ 3시간 이상", "금형 온조기 45℃ 도달 확인", "첫 10샷은 버리고 11번째부터 검사", "겨울 아침은 금형 10분 더 예열"].map((t) => (
                <li key={t} className="flex gap-2">
                  <span className="w-4 h-4 mt-0.5 rounded hair shrink-0" />
                  {t}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <div className="mt-6 grid md:grid-cols-2 gap-6">
        <section className="bg-card hair rounded-2xl p-6">
          <h2 className="text-[16px] font-semibold">조건 변경 이력</h2>
          {(m.changes ?? []).length === 0 && <div className="mt-4 text-[13px] text-ink-3">변경 이력이 없습니다.</div>}
          <ol className="mt-4 relative border-l border-line ml-1.5 space-y-5">
            {(m.changes ?? []).map((x, i) => (
              <li key={i} className="pl-5 relative">
                <span className={`absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full ${x.result === "되돌림" ? "bg-card hair" : "bg-teal"}`} />
                <div className="flex items-baseline gap-2 text-[12px] text-ink-3 num">
                  {x.date} · {person(x.by).name}
                  <span className={`ml-auto font-semibold ${x.result === "해결" ? "text-teal" : x.result === "되돌림" ? "text-ink-3" : "text-ink-2"}`}>{x.result}</span>
                </div>
                <div className="mt-0.5 text-[14px]">
                  <b>{x.field}</b> <span className="num">{x.from}</span> → <span className="num font-semibold">{x.to}</span>
                </div>
                <div className="text-[13px] text-ink-2">{x.why}</div>
              </li>
            ))}
          </ol>
        </section>
        <section className="bg-card hair rounded-2xl p-6">
          <h2 className="text-[16px] font-semibold">이 금형의 불량 대처 기록</h2>
          <ul className="mt-3 divide-y divide-line-2">
            {(m.cases ?? []).map((x, i) => (
              <li key={i} className="py-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-[12px] font-semibold px-1.5 py-0.5 rounded bg-bg">{DEFECTS[x.type].name}</span>
                  <span className="text-[12px] text-ink-3 num">
                    {x.date} · {person(x.by).name} · {x.minutes}분 걸림
                  </span>
                  <span className={`ml-auto text-[12px] font-semibold ${x.result === "해결" ? "text-teal" : "text-ink-2"}`}>{x.result}</span>
                </div>
                <div className="mt-1 text-[13.5px] num">{x.change}</div>
              </li>
            ))}
            {(m.cases ?? []).length === 0 && <li className="py-3 text-[13px] text-ink-3">아직 기록이 없습니다.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}

function V({ k, v, u, mark }: { k: string; v: string | number; u: string; mark?: boolean }) {
  return (
    <div className="bg-card p-4">
      <div className="label flex items-center gap-1">
        {k}
        {mark && <span className="text-teal">●</span>}
      </div>
      <div className="mt-1.5 text-[24px] font-bold num leading-none">
        {v}
        <span className="text-[12px] font-medium text-ink-3 ml-1">{u}</span>
      </div>
    </div>
  );
}
