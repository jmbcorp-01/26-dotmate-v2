import { Fragment, useMemo, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import type { Ctx } from "./App";
import { perfsOf, showById, VISITS, type Grade } from "./data";
import { md, Photo, range, Tag, won } from "./parts";
import DrawPage from "./DrawPage";

const W = ["일", "월", "화", "수", "목", "금", "토"];

export function repeatInfo(showId: string) {
  const seen = VISITS.filter((v) => v.show === showId).length;
  const rate = seen >= 2 ? 0.15 : seen === 1 ? 0.1 : 0;
  return { seen, rate };
}

export default function ShowPage({ ctx, id }: { ctx: Ctx; id: string }) {
  const s = showById(id);
  if (!s) return null;
  if (s.mode === "draw") return <DrawPage ctx={ctx} id={id} />;
  return <OpenShow ctx={ctx} id={id} />;
}

function OpenShow({ ctx, id }: { ctx: Ctx; id: string }) {
  const s = showById(id);
  const perfs = useMemo(() => perfsOf(s), [s]);
  const days = useMemo(() => [...new Map(perfs.map((p) => [p.date.toDateString(), p.date])).values()], [perfs]);
  const [day, setDay] = useState(days[0]?.toDateString());
  const [actor, setActor] = useState<string | null>(null);
  const { seen, rate } = repeatInfo(s.id);
  const seenCombos = new Set(VISITS.filter((v) => v.show === s.id).map((v) => (v.cast ?? []).join("·")));
  const dayPerfs = perfs.filter((p) => p.date.toDateString() === day);
  const roles = s.roles ?? [];
  const combos = roles.length === 2 ? roles[0].actors.flatMap((a) => roles[1].actors.map((b) => [a, b])) : [];

  return (
    <div className="mx-auto max-w-[1240px] px-5 md:px-8">
      <section className="pt-10 grid md:grid-cols-[minmax(0,420px)_1fr] gap-10 lg:gap-16">
        <div className="aspect-[4/5] rounded-[4px] overflow-hidden bg-line-2">
          <Photo src={s.img} />
        </div>
        <div className="flex flex-col">
          <p className="text-[14px] text-ink-2">{s.sub}</p>
          <h1 className="serif font-black text-[52px] md:text-[64px] leading-[1.05] mt-2">{s.title}</h1>
          <p className="mt-5 text-[17px] leading-[1.7] text-ink-2 max-w-[520px]">{s.note}</p>

          <dl className="mt-8 grid grid-cols-[88px_1fr] gap-y-3 text-[15px] border-t rule pt-6">
            <dt className="text-ink-3">공연장</dt>
            <dd>{s.venue} {s.hall} <span className="text-ink-3 num">· {s.seats.toLocaleString()}석</span></dd>
            <dt className="text-ink-3">기간</dt>
            <dd className="num">{range(s)}</dd>
            <dt className="text-ink-3">시간</dt>
            <dd className="num">{s.runtime}분 (인터미션 20분 포함) · {s.age}</dd>
            <dt className="text-ink-3">가격</dt>
            <dd className="num flex flex-wrap gap-x-5 gap-y-1">
              {(Object.entries(s.prices) as [Grade, number][]).map(([g, p]) => (
                <span key={g}>
                  <span className="text-ink-3 mr-1.5">{g}석</span>
                  {won(p)}
                </span>
              ))}
            </dd>
          </dl>

          {s.repeatDiscount && (
            <div className="mt-6 flex items-center gap-4 p-4 rounded-md bg-sheet hairline">
              <div className="num serif font-black text-[34px] leading-none w-14 text-center">{seen + 1}<span className="text-[15px] font-semibold">회</span></div>
              <div className="text-[14px] leading-relaxed">
                <p className="font-semibold">이번이 {seen + 1}번째 관람이에요</p>
                <p className="text-ink-2">관람 기록 {seen}회가 확인돼 재관람 할인 {Math.round(rate * 100)}%가 결제할 때 자동으로 들어가요.</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 캐스팅 보드 */}
      {combos.length > 0 && (
        <section className="mt-20">
          <div className="flex items-end justify-between border-b rule pb-4">
            <h2 className="serif font-semibold text-[28px]">캐스팅</h2>
            <p className="text-[13px] text-ink-3">배우를 고르면 그 배우가 나오는 날만 표시돼요</p>
          </div>
          <div className="mt-6 grid lg:grid-cols-[1fr_360px] gap-10">
            <div className="grid sm:grid-cols-2 gap-8">
              {roles.map((ro) => (
                <div key={ro.role}>
                  <p className="eyebrow">{ro.role} 역</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {ro.actors.map((a) => (
                      <button
                        key={a}
                        onClick={() => setActor(actor === a ? null : a)}
                        className={`h-11 px-4 rounded-full text-[15px] border transition ${actor === a ? "bg-ink text-white border-ink" : "border-line bg-sheet hover:border-ink-3"}`}
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div>
              <p className="eyebrow">내가 본 캐스팅 조합 {seenCombos.size}/{combos.length}</p>
              <div className="mt-3 grid grid-cols-[auto_repeat(2,1fr)] text-[13px] border-t border-l rule">
                <div className="border-r border-b rule p-2" />
                {roles[1].actors.map((b) => (
                  <div key={b} className="border-r border-b rule p-2 text-center text-ink-2">{b}</div>
                ))}
                {roles[0].actors.map((a) => (
                  <Fragment key={a}>
                    <div className="border-r border-b rule p-2 pr-3 text-ink-2">{a}</div>
                    {roles[1].actors.map((b) => {
                      const k = `${a}·${b}`;
                      const done = seenCombos.has(k);
                      return (
                        <div key={k} className={`border-r border-b rule h-10 flex items-center justify-center ${done ? "bg-ink text-white" : ""}`}>
                          {done ? <Check size={15} /> : <span className="text-ink-3">—</span>}
                        </div>
                      );
                    })}
                  </Fragment>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 회차 */}
      <section className="mt-20">
        <div className="flex items-end justify-between border-b rule pb-4">
          <h2 className="serif font-semibold text-[28px]">회차 선택</h2>
          {actor && (
            <button onClick={() => setActor(null)} className="text-[13px] text-ink-2 underline underline-offset-4">
              {actor} 필터 해제
            </button>
          )}
        </div>
        <div className="mt-5 flex gap-2 scroll-x pb-1">
          {days.map((d) => {
            const k = d.toDateString();
            const has = !actor || perfs.some((p) => p.date.toDateString() === k && p.cast.includes(actor));
            const sel = day === k;
            return (
              <button
                key={k}
                disabled={!has}
                onClick={() => setDay(k)}
                className={`shrink-0 w-[60px] h-[72px] rounded-md flex flex-col items-center justify-center num border transition
                  ${sel ? "bg-ink text-white border-ink" : has ? "bg-sheet border-line hover:border-ink-3" : "border-transparent text-ink-3/50"}`}
              >
                <span className={`text-[12px] ${sel ? "text-white/60" : d.getDay() === 0 ? "text-red" : "text-ink-3"}`}>{W[d.getDay()]}</span>
                <span className="text-[19px] font-semibold mt-0.5">{d.getDate()}</span>
                <span className={`text-[10px] ${sel ? "text-white/50" : "text-ink-3"}`}>{d.getMonth() + 1}월</span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 border-t rule">
          {dayPerfs.map((p) => {
            const dim = actor && !p.cast.includes(actor);
            const combo = p.cast.join("·");
            return (
              <div key={p.id} className={`grid grid-cols-[80px_1fr_auto] md:grid-cols-[110px_1fr_160px_auto] items-center gap-4 py-5 border-b rule ${dim ? "opacity-35" : ""}`}>
                <div className="num">
                  <div className="text-[22px] font-semibold">{p.time}</div>
                  <div className="text-[12px] text-ink-3">{md(p.date)}</div>
                </div>
                <div className="text-[15px]">
                  {roles.map((ro, i) => (
                    <span key={ro.role} className="mr-4">
                      <span className="text-ink-3 mr-1.5">{ro.role}</span>
                      <span className={actor === p.cast[i] ? "font-semibold underline underline-offset-4 decoration-red" : ""}>{p.cast[i]}</span>
                    </span>
                  ))}
                  {seenCombos.has(combo) ? <Tag>본 조합</Tag> : combos.length > 0 && <Tag tone="red">처음 보는 조합</Tag>}
                </div>
                <div className="hidden md:block text-[13px] text-ink-2 num">{p.left === 0 ? "매진" : `잔여 ${p.left}석`}</div>
                <button
                  disabled={p.left === 0}
                  onClick={() => ctx.go(`seats/${p.id}`)}
                  className="h-11 px-5 rounded-full bg-ink text-white text-sm font-medium flex items-center gap-1.5 disabled:bg-line disabled:text-ink-3"
                >
                  {p.left === 0 ? "취소표 알림" : "좌석 고르기"} {p.left > 0 && <ArrowRight size={15} />}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
