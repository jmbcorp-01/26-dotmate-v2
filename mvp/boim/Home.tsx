import { useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { dayOffset } from "../shared/store";
import type { Ctx } from "./App";
import { OPENINGS, SHOWS, showById, type Genre } from "./data";
import { mdw, minPrice, Photo, range, Tag, ViewDot, won } from "./parts";

const GENRES: ("전체" | Genre)[] = ["전체", "뮤지컬", "연극", "콘서트", "클래식", "무용", "국악"];

export default function Home({ ctx }: { ctx: Ctx }) {
  const [g, setG] = useState<(typeof GENRES)[number]>("전체");
  const feature = showById("lighthouse");
  const today = ctx.tickets.find((t) => new Date(t.date).toDateString() === new Date().toDateString() && t.status === "ready");
  const list = SHOWS.filter((s) => g === "전체" || s.genre === g);

  return (
    <div className="mx-auto max-w-[1240px] px-5 md:px-8">
      {today && (
        <button
          onClick={() => ctx.go("app")}
          className="mt-6 w-full flex items-center gap-4 h-14 px-5 bg-sheet hairline rounded-md text-left text-[15px]"
        >
          <span className="w-2 h-2 rounded-full bg-red" />
          <span className="font-semibold whitespace-nowrap">오늘 {today.time}</span>
          <span className="text-ink-2 truncate">「{showById(today.show).title}」 {today.seats.join(", ")}</span>
          <span className="ml-auto text-ink-2 hidden sm:flex items-center gap-1.5 text-sm">
            입장 QR이 열렸어요 <ArrowRight size={15} />
          </span>
        </button>
      )}

      {/* 대표 공연 + 이번 주 오픈 */}
      <section className="mt-8 grid lg:grid-cols-[1fr_380px] gap-8">
        <button onClick={() => ctx.go(`show/${feature.id}`)} className="group text-left relative overflow-hidden rounded-md bg-ink min-h-[460px]">
          <Photo src={feature.img} className="absolute inset-0 opacity-80 group-hover:scale-[1.02] transition duration-700" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
          <div className="absolute left-0 right-0 bottom-0 p-8 md:p-10 text-white">
            <p className="text-[13px] text-white/70">{feature.sub} · {feature.venue} {feature.hall}</p>
            <h1 className="serif font-black text-[44px] md:text-[76px] leading-[1.02] mt-3">{feature.title}</h1>
            <p className="mt-4 max-w-[460px] text-white/80 leading-relaxed">{feature.note}</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              <span className="num">{range(feature)}</span>
              <span className="text-white/60">3차 티켓 오픈 {mdw(dayOffset(2))} 14:00</span>
              <span className="flex items-center gap-1.5 font-semibold">
                회차·좌석 보기 <ArrowUpRight size={16} />
              </span>
            </div>
          </div>
        </button>

        <aside id="open" className="bg-sheet hairline rounded-md p-6 scroll-mt-24">
          <div className="flex items-baseline justify-between">
            <h2 className="font-semibold text-[17px]">이번 주 티켓 오픈</h2>
            <span className="eyebrow num">{mdw(dayOffset(0))} 기준</span>
          </div>
          <ol className="mt-5">
            {OPENINGS.map((o, i) => {
              const s = showById(o.show);
              const d = dayOffset(o.day);
              return (
                <li key={i} className="grid grid-cols-[52px_1fr] gap-3 py-3.5 border-t rule first:border-t-0">
                  <div className="num leading-tight">
                    <div className="text-[13px] text-ink-3">{mdw(d).split(" ")[1]}</div>
                    <div className="text-[15px] font-semibold">{mdw(d).split(" ")[0]}</div>
                  </div>
                  <button onClick={() => ctx.go(`show/${s.id}`)} className="text-left">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{s.title}</span>
                      {o.kind === "draw" && <span className="text-[11px] font-semibold text-red">추첨</span>}
                    </div>
                    <div className="text-[13px] text-ink-2 mt-0.5 num">
                      {o.time} · {o.label}
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="mt-4 pt-4 border-t rule text-[13px] text-ink-3 leading-relaxed">
            관심 공연을 저장하면 오픈 하루 전과 10분 전에 알려 드려요.
          </p>
        </aside>
      </section>

      {/* 공연 목록 */}
      <section className="mt-20">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b rule pb-4">
          <h2 className="serif font-semibold text-[32px]">지금 예매할 수 있는 공연</h2>
          <div className="flex gap-1 scroll-x">
            {GENRES.map((x) => (
              <button
                key={x}
                onClick={() => setG(x)}
                className={`h-9 px-4 rounded-full text-sm whitespace-nowrap ${g === x ? "bg-ink text-white" : "text-ink-2 hover:bg-line-2"}`}
              >
                {x}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-12">
          {list.map((s) => (
            <button key={s.id} onClick={() => ctx.go(`show/${s.id}`)} className="group text-left rise">
              <div className="aspect-[3/4] overflow-hidden rounded-[4px] bg-line-2">
                <Photo src={s.img} className="group-hover:scale-[1.03] transition duration-500" />
              </div>
              <div className="mt-4 flex gap-1.5">
                {s.mode === "draw" ? <Tag tone="red">추첨 응모</Tag> : <Tag>{s.genre}</Tag>}
                {s.repeatDiscount && <Tag>재관람 할인</Tag>}
              </div>
              <h3 className="serif font-semibold text-[22px] mt-2.5 leading-snug">{s.title}</h3>
              <p className="text-[13px] text-ink-2 mt-1">{s.venue} {s.hall}</p>
              <p className="text-[13px] text-ink-3 mt-0.5 num">{range(s)}</p>
              <p className="text-[13px] mt-2 num">{won(minPrice(s))}부터</p>
            </button>
          ))}
        </div>
      </section>

      {/* 원칙 */}
      <section className="mt-24 grid md:grid-cols-3 border-t border-ink">
        {[
          {
            n: "01",
            t: "좌석은 시야로 먼저 보여요",
            b: "VIP라도 단차 없는 평지 열은 앞사람에 가릴 수 있어요. 좌석마다 무대까지 거리, 앞줄과의 높이 차, 가리는 것을 결제 전에 보여 드려요.",
            x: (
              <div className="flex gap-4 text-[13px] text-ink-2">
                <span className="flex items-center gap-1.5"><ViewDot view="clear" />트인 시야</span>
                <span className="flex items-center gap-1.5"><ViewDot view="partial" />일부 가림</span>
                <span className="flex items-center gap-1.5"><ViewDot view="side" />측면 제한</span>
              </div>
            ),
          },
          {
            n: "02",
            t: "인기 공연은 추첨으로 열어요",
            b: "새벽부터 대기열 앞에 앉아 있지 않아도 돼요. 본인 인증한 한 사람이 한 번 응모하고, 당첨되면 24시간 안에 결제해요.",
          },
          {
            n: "03",
            t: "혼자, 여러 번 보는 관객에게",
            b: "혼자 보러 오는 분이 절반 가까이 돼요. 양옆이 이미 찬 한 자리를 따로 찾아 드리고, 같은 공연을 다시 보면 회차가 쌓일수록 할인돼요.",
          },
        ].map((p) => (
          <div key={p.n} className="py-8 md:pr-10 md:[&:not(:first-child)]:pl-10 md:[&:not(:first-child)]:border-l rule border-b md:border-b-0">
            <div className="num text-[13px] text-ink-3">{p.n}</div>
            <h3 className="font-semibold text-[19px] mt-3">{p.t}</h3>
            <p className="text-[15px] text-ink-2 leading-[1.7] mt-3">{p.b}</p>
            {p.x && <div className="mt-5">{p.x}</div>}
          </div>
        ))}
      </section>
    </div>
  );
}
