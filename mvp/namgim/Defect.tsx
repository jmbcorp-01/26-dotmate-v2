import { useState } from "react";
import { DEFECTS, SAMPLES, person, type Case, type DefectType } from "./data";
import type { Ctx } from "./App";
import sink from "./img/sink.webp";
import short from "./img/short.webp";
import silver from "./img/silver.webp";
import flash from "./img/flash.webp";

const IMG: Record<string, string> = { sink, short, silver, flash };
const PRESSES = [
  { press: "7호기", mold: "K-112" },
  { press: "11호기", mold: "K-102" },
  { press: "5호기", mold: "K-044" },
  { press: "8호기", mold: "K-125" },
];

export default function Defect({ ctx }: { ctx: Ctx }) {
  const [moldId, setMoldId] = useState("K-112");
  const [shot, setShot] = useState<number | null>(null);
  const [reading, setReading] = useState(false);
  const [type, setType] = useState<DefectType | null>(null);
  const [stage, setStage] = useState<"look" | "applied" | "saved" | "asked">("look");
  const m = ctx.molds.find((x) => x.id === moldId)!;
  const base = ctx.molds.find((x) => x.id === "K-112")!;

  const pick = (i: number) => {
    setShot(i);
    setType(null);
    setStage("look");
    setReading(true);
    setTimeout(() => {
      setReading(false);
      setType(SAMPLES[i].guess);
    }, 1100);
  };

  const own = (m.cases ?? []).filter((c) => c.type === type);
  const borrowed = own.length === 0 && m.id !== base.id;
  const list: Case[] = own.length ? own : borrowed ? (base.cases ?? []).filter((c) => c.type === type) : [];
  const solved = list.filter((c) => c.result === "해결");
  const top = solved[0];

  const save = (result: Case["result"]) => {
    if (!type || !top) return;
    const nc: Case = { date: "오늘", type, by: "nguyen", change: top.change, result, minutes: 12 };
    ctx.setMolds((p) => p.map((x) => (x.id === m.id ? { ...x, cases: [nc, ...(x.cases ?? [])] } : x)));
    setStage("saved");
  };

  return (
    <div className="max-w-[1180px] mx-auto px-5 md:px-10 py-8">
      <div className="label">작업자 화면 · 사출기 옆 태블릿</div>
      <h1 className="mt-1 text-[30px] font-bold tight">불량이 나왔을 때</h1>

      <div className="mt-6 flex flex-wrap gap-2">
        {PRESSES.map((p) => {
          const mm = ctx.molds.find((x) => x.id === p.mold)!;
          return (
            <button
              key={p.press}
              onClick={() => {
                setMoldId(p.mold);
                setShot(null);
                setType(null);
                setStage("look");
              }}
              className={`text-left rounded-xl px-4 py-2.5 ${moldId === p.mold ? "bg-ink text-white" : "bg-card hair"}`}
            >
              <div className="text-[14px] font-semibold">{p.press}</div>
              <div className={`text-[11.5px] num ${moldId === p.mold ? "text-white/60" : "text-ink-3"}`}>
                {p.mold} · {mm.name}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid lg:grid-cols-[440px_1fr] gap-6">
        <section className="bg-card hair rounded-2xl p-5">
          <div className="text-[15px] font-semibold">1. 불량품을 찍어 주세요</div>
          <div className="mt-3 aspect-[4/3] rounded-xl overflow-hidden bg-bg relative grid place-items-center">
            {shot == null ? (
              <div className="text-center text-ink-3 text-[13px]">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" className="mx-auto mb-2 text-ink-3">
                  <path d="M4 8h3l2-2.5h6L17 8h3v11H4z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                  <circle cx="12" cy="13" r="3.5" stroke="currentColor" strokeWidth="1.5" />
                </svg>
                아래 사진 중 하나를 고르면 찍은 것으로 봅니다
              </div>
            ) : (
              <>
                <img src={IMG[SAMPLES[shot].img]} alt="" className="w-full h-full object-cover" />
                {reading && (
                  <div className="absolute inset-0 overflow-hidden">
                    <div className="scan absolute inset-x-0 h-1/2 bg-gradient-to-b from-transparent via-[#7fd3da]/35 to-transparent" />
                    <div className="absolute left-3 bottom-3 text-[12px] bg-ink/80 text-white rounded px-2 py-1">사진 읽는 중</div>
                  </div>
                )}
              </>
            )}
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {SAMPLES.map((s, i) => (
              <button key={s.img} onClick={() => pick(i)} className={`aspect-square rounded-lg overflow-hidden ${shot === i ? "ring-2 ring-teal ring-offset-2" : "opacity-80 hover:opacity-100"}`}>
                <img src={IMG[s.img]} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>

          <div className="mt-5 text-[15px] font-semibold">2. 어떤 불량인가요?</div>
          {type && shot != null && !reading && (
            <div className="mt-2 rise text-[12.5px] text-teal">
              사진으로 본 유형은 <b>{DEFECTS[SAMPLES[shot].guess].name}</b>입니다 (확신 {SAMPLES[shot].conf}%). 다르면 바꿔 주세요.
            </div>
          )}
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(Object.keys(DEFECTS) as DefectType[]).map((d) => (
              <button
                key={d}
                onClick={() => {
                  setType(d);
                  setStage("look");
                }}
                disabled={shot == null || reading}
                className={`rounded-lg px-3 py-2 text-left disabled:opacity-40 ${type === d ? "bg-ink text-white" : "bg-bg"}`}
              >
                <div className="text-[13.5px] font-semibold">{DEFECTS[d].name}</div>
                <div className={`text-[11px] ${type === d ? "text-white/60" : "text-ink-3"}`}>{DEFECTS[d].hint}</div>
              </button>
            ))}
          </div>
        </section>

        <section className="bg-card hair rounded-2xl p-6 min-h-[520px]">
          {!type ? (
            <div className="h-full grid place-items-center text-center text-ink-3 text-[14px] leading-relaxed">
              <div>
                사진을 찍고 불량 유형을 고르면
                <br />
                <b className="text-ink">이 금형에서 같은 불량을 잡았던 기록</b>이 여기에 나옵니다.
              </div>
            </div>
          ) : (
            <div className="rise" key={type + moldId}>
              <div className="label num">
                {m.id} · {m.name} · {DEFECTS[type].name}
              </div>
              {top ? (
                <>
                  <h2 className="mt-1.5 text-[22px] font-bold tight leading-snug">
                    {borrowed ? "같은 수지(PP) 금형에서" : "이 금형에서"} {DEFECTS[type].name} 불량을 잡은 기록 {list.length}건 중 {solved.length}건이 해결됐습니다
                  </h2>
                  <div className="mt-5 rounded-2xl bg-teal-soft p-5">
                    <div className="text-[12px] font-semibold text-teal">먼저 해 볼 조정</div>
                    <div className="mt-1.5 text-[20px] font-bold num">{top.change}</div>
                    <div className="mt-1.5 text-[12.5px] text-ink-2">
                      {top.date} {person(top.by).name} 기사가 이렇게 바꿔 {top.minutes}분 만에 양품을 냈습니다.
                      {borrowed && " 이 금형 기록이 아니므로 기사 확인 후 적용하세요."}
                    </div>
                    {stage === "look" && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button onClick={() => setStage("applied")} className="h-10 px-4 rounded-lg bg-teal text-white text-[13.5px] font-semibold">
                          이대로 바꿔 봤어요
                        </button>
                        <button onClick={() => setStage("asked")} className="h-10 px-4 rounded-lg bg-card hair text-[13.5px]">
                          {person(m.knows[0]).name} 기사에게 물어보기
                        </button>
                      </div>
                    )}
                    {stage === "applied" && (
                      <div className="mt-4 rise">
                        <div className="text-[13px] font-medium">바꾼 뒤 10샷, 어떻게 됐나요?</div>
                        <div className="mt-2 flex gap-2">
                          <button onClick={() => save("해결")} className="h-10 px-4 rounded-lg bg-teal text-white text-[13.5px] font-semibold">
                            양품 나옴
                          </button>
                          <button onClick={() => save("일부")} className="h-10 px-4 rounded-lg bg-card hair text-[13.5px]">
                            줄었지만 남음
                          </button>
                          <button onClick={() => save("되돌림")} className="h-10 px-4 rounded-lg bg-card hair text-[13.5px]">
                            그대로라 되돌림
                          </button>
                        </div>
                      </div>
                    )}
                    {stage === "saved" && <div className="mt-4 rise text-[13.5px] font-semibold text-teal">결과가 금형 카드의 불량 대처 기록에 남았습니다. 다음 사람은 이 기록부터 봅니다.</div>}
                    {stage === "asked" && (
                      <div className="mt-4 rise text-[13.5px] text-ink-2">
                        {person(m.knows[0]).name} 기사에게 사진과 함께 알림을 보냈습니다. 답이 오면 이 화면과 금형 카드에 붙습니다.
                      </div>
                    )}
                  </div>

                  <div className="mt-6 text-[13px] font-semibold">근거가 된 기록</div>
                  <ul className="mt-2 divide-y divide-line-2">
                    {list.map((c, i) => (
                      <li key={i} className="py-3 flex gap-3">
                        <span className="text-[12px] text-ink-3 num w-12 shrink-0 pt-0.5">{c.date}</span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-[14px] num">{c.change}</span>
                          <span className="block text-[12px] text-ink-3">
                            {person(c.by).name} · {c.minutes}분 걸림
                          </span>
                        </span>
                        <span className={`text-[12.5px] font-semibold ${c.result === "해결" ? "text-teal" : "text-ink-3"}`}>{c.result}</span>
                      </li>
                    ))}
                  </ul>
                  {m.memo && m.id === "K-112" && (
                    <div className="mt-4 rounded-xl bg-bg p-4 text-[13px] leading-relaxed text-ink-2">
                      <span className="text-ink font-semibold">{person(m.memo.by).name} 기사 메모</span> · "{m.memo.text}"
                    </div>
                  )}
                </>
              ) : (
                <>
                  <h2 className="mt-1.5 text-[22px] font-bold tight leading-snug">이 불량은 이 금형에서 처음입니다</h2>
                  <p className="mt-2 text-[14px] text-ink-2 leading-relaxed">
                    잡은 방법을 남기면 다음부터는 이 화면에 나옵니다. 지금은 {person(m.knows[0]).name} 기사에게 사진을 보내 물어보세요.
                  </p>
                  <button onClick={() => setStage("asked")} className="mt-4 h-10 px-4 rounded-lg bg-teal text-white text-[13.5px] font-semibold">
                    {stage === "asked" ? "알림 보냄" : `${person(m.knows[0]).name} 기사에게 물어보기`}
                  </button>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
