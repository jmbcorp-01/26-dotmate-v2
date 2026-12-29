import { useState } from "react";
import { Check, ShieldCheck } from "lucide-react";
import { dayOffset, useStored } from "../shared/store";
import type { Ctx } from "./App";
import { ME, showById } from "./data";
import { mdw, Photo, won } from "./parts";

type Entry = { no: string; date: number; type: number; count: number; at: string };

const TYPES = [
  { name: "스탠딩", price: 132000, body: "무대 앞 플로어. 입장 번호는 추첨으로 정해져요.", view: "가까이, 서서" },
  { name: "플로어 지정석", price: 154000, body: "평지에 놓은 의자예요. 단차가 없어 앞사람에 가릴 수 있어요.", view: "평지 · 일부 가림 있음" },
  { name: "계단식 지정석", price: 132000, body: "관람석 계단에 있는 고정 좌석. 무대 전체와 조명이 보여요.", view: "단차 있음 · 트인 시야" },
];

export default function DrawPage({ ctx, id }: { ctx: Ctx; id: string }) {
  const s = showById(id);
  const [entry, setEntry] = useStored<Entry | null>("boim:draw", () => null);
  const [date, setDate] = useState(0);
  const [type, setType] = useState(2);
  const [count, setCount] = useState(1);
  const dates = [s.from, s.to];
  const steps = [
    { d: dayOffset(-1), t: "20:00", k: "응모", b: "본인 인증한 한 사람이 한 번" },
    { d: dayOffset(3), t: "23:59", k: "응모 마감", b: "같은 사람·기기의 중복 응모는 자동 제외" },
    { d: dayOffset(6), t: "18:00", k: "결과 발표", b: "앱 알림과 문자로 동시에" },
    { d: dayOffset(7), t: "18:00", k: "결제 마감", b: "발표 후 24시간 안에 결제" },
    { d: dayOffset(8), t: "14:00", k: "추가 추첨", b: "결제하지 않은 자리는 낙첨자 중에서 다시" },
  ];

  return (
    <div>
      <section className="relative bg-ink text-white overflow-hidden">
        <Photo src={s.img} className="absolute inset-0 opacity-45" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/50 to-black/20" />
        <div className="relative mx-auto max-w-[1240px] px-5 md:px-8 py-16 md:py-24">
          <p className="text-[13px] text-white/70">{s.sub}</p>
          <h1 className="serif font-black text-[88px] md:text-[120px] leading-none mt-3">{s.title}</h1>
          <p className="mt-6 max-w-[460px] text-white/80 leading-relaxed text-[17px]">{s.note}</p>
          <p className="mt-8 text-sm num text-white/70">
            {mdw(s.from)} · {mdw(s.to)} · {s.venue} {s.hall} · {s.runtime}분
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1240px] px-5 md:px-8">
        {/* 추첨 일정 */}
        <section className="mt-14">
          <div className="flex items-end justify-between border-b rule pb-4">
            <h2 className="serif font-semibold text-[28px]">선착순 대신 추첨으로 열어요</h2>
            <span className="text-[13px] text-red font-medium">응모 진행 중</span>
          </div>
          <ol className="mt-8 grid grid-cols-2 md:grid-cols-5 gap-y-8">
            {steps.map((st, i) => (
              <li key={st.k} className="relative pr-6">
                <div className="flex items-center">
                  <span className={`w-3 h-3 rounded-full ${i === 0 ? "bg-red" : "bg-sheet border-2 border-ink"}`} />
                  {i < steps.length - 1 && <span className="flex-1 h-px bg-ink ml-2" />}
                </div>
                <p className="mt-4 num text-[13px] text-ink-3">{mdw(st.d)} {st.t}</p>
                <p className="mt-1 font-semibold">{st.k}</p>
                <p className="mt-1 text-[13px] text-ink-2 leading-relaxed">{st.b}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-16 grid lg:grid-cols-[1fr_380px] gap-10 items-start">
          {entry ? (
            <div className="bg-sheet hairline rounded-md p-8 rise">
              <div className="w-11 h-11 rounded-full bg-ink text-white flex items-center justify-center"><Check size={20} /></div>
              <h3 className="serif font-semibold text-[30px] mt-5">응모했어요</h3>
              <dl className="mt-6 grid grid-cols-[96px_1fr] gap-y-2.5 text-[15px]">
                <dt className="text-ink-3">응모 번호</dt><dd className="num font-semibold">{entry.no}</dd>
                <dt className="text-ink-3">회차</dt><dd className="num">{mdw(dates[entry.date])} 18:00</dd>
                <dt className="text-ink-3">좌석 유형</dt><dd>{TYPES[entry.type].name} · {entry.count}매</dd>
                <dt className="text-ink-3">결과 발표</dt><dd className="num">{mdw(dayOffset(6))} 18:00</dd>
              </dl>
              <p className="mt-6 text-[14px] text-ink-2 leading-relaxed">
                응모 내용은 마감 전까지 바꿀 수 있어요. 응모 순서는 당첨 확률과 관계없어요.
              </p>
              <div className="mt-6 flex gap-3">
                <button onClick={() => setEntry(null)} className="h-11 px-5 rounded-full border border-line text-sm">응모 내용 바꾸기</button>
                <button onClick={() => ctx.go("")} className="h-11 px-5 rounded-full bg-ink text-white text-sm">다른 공연 보기</button>
              </div>
            </div>
          ) : (
            <div className="space-y-10">
              <Field n="1" t="회차">
                <div className="grid grid-cols-2 gap-3">
                  {dates.map((d, i) => (
                    <Pick key={i} on={date === i} onClick={() => setDate(i)}>
                      <span className="num font-semibold text-[17px]">{mdw(d)}</span>
                      <span className="num text-[13px] text-ink-3">18:00 · {i === 0 ? "첫 공연" : "마지막 공연"}</span>
                    </Pick>
                  ))}
                </div>
              </Field>
              <Field n="2" t="좌석 유형" hint="같은 가격대라도 보이는 정도가 달라요">
                <div className="grid md:grid-cols-3 gap-3">
                  {TYPES.map((ty, i) => (
                    <Pick key={ty.name} on={type === i} onClick={() => setType(i)}>
                      <span className="font-semibold text-[16px]">{ty.name}</span>
                      <span className="num text-[14px]">{won(ty.price)}</span>
                      <span className="text-[13px] text-ink-2 leading-relaxed mt-2">{ty.body}</span>
                      <span className={`text-[12px] mt-3 font-medium ${i === 1 ? "text-red" : "text-ink-3"}`}>{ty.view}</span>
                    </Pick>
                  ))}
                </div>
              </Field>
              <Field n="3" t="매수">
                <div className="flex gap-3">
                  {[1, 2].map((c) => (
                    <Pick key={c} on={count === c} onClick={() => setCount(c)} small>
                      <span className="font-semibold">{c}매</span>
                    </Pick>
                  ))}
                </div>
                {count === 2 && (
                  <p className="mt-3 text-[13px] text-ink-2 leading-relaxed">
                    함께 가는 분은 당첨 후 앱에서 정가 양도로 받아요. 그분도 본인 인증을 해야 입장 QR이 열려요.
                  </p>
                )}
              </Field>
            </div>
          )}

          <aside className="lg:sticky lg:top-24 bg-sheet hairline rounded-md p-6">
            <div className="flex items-center gap-2 font-semibold"><ShieldCheck size={18} />본인 인증된 응모</div>
            <p className="mt-3 text-[14px] text-ink-2 leading-relaxed">
              {ME.name} 님 이름으로 응모해요. 당첨되면 티켓도 이 이름으로 발권되고, 입장할 때 앱 QR과 이름을 함께 확인해요.
            </p>
            <ul className="mt-5 pt-5 border-t rule space-y-2.5 text-[13px] text-ink-2">
              <li>· 한 사람이 한 번만 응모할 수 있어요</li>
              <li>· 결제 전까지는 비용이 들지 않아요</li>
              <li>· 양도는 앱에서 정가로만, 공연 2일 전까지</li>
              <li>· 웃돈 거래가 확인되면 티켓이 취소돼요</li>
            </ul>
            {!entry && (
              <button
                onClick={() => setEntry({ no: `S-${String(Date.now()).slice(-7)}`, date, type, count, at: new Date().toISOString() })}
                className="mt-6 w-full h-12 rounded-full bg-ink text-white font-medium"
              >
                응모하기
              </button>
            )}
          </aside>
        </section>
      </div>
    </div>
  );
}

function Field({ n, t, hint, children }: { n: string; t: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-baseline gap-3 mb-4">
        <span className="num text-[13px] text-ink-3">{n}</span>
        <h3 className="font-semibold text-[18px]">{t}</h3>
        {hint && <span className="text-[13px] text-ink-3">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function Pick({ on, onClick, children, small }: { on: boolean; onClick: () => void; children: React.ReactNode; small?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`text-left flex flex-col rounded-md border transition ${small ? "h-12 px-6 justify-center" : "p-5"} ${on ? "border-ink bg-sheet shadow-[inset_0_0_0_1px_#141414]" : "border-line bg-sheet/60 hover:border-ink-3"}`}
    >
      {children}
    </button>
  );
}
