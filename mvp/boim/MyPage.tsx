import { ArrowUpRight } from "lucide-react";
import type { Ctx } from "./App";
import { showById } from "./data";
import { mdw, Photo, Tag, won } from "./parts";
import { RecordBody, TodayTicket } from "./MobileApp";

export default function MyPage({ ctx }: { ctx: Ctx }) {
  const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();
  const today = ctx.tickets.filter((t) => isToday(t.date) && t.status === "ready");
  const rest = ctx.tickets.filter((t) => !isToday(t.date)).sort((a, b) => +new Date(a.date) - +new Date(b.date));
  return (
    <div className="mx-auto max-w-[1240px] px-5 md:px-8 pt-10">
      <div className="flex items-end justify-between border-b rule pb-4">
        <h1 className="serif font-semibold text-[36px]">내 티켓</h1>
        <button onClick={() => ctx.go("app")} className="text-[14px] text-ink-2 flex items-center gap-1">앱에서 열기 <ArrowUpRight size={15} /></button>
      </div>
      <div className="mt-8 grid lg:grid-cols-[360px_1fr_360px] gap-8 items-start">
        <div>{today.length ? today.map((t) => <TodayTicket key={t.id} t={t} />) : <p className="text-ink-3">오늘 관람하는 공연이 없어요.</p>}</div>
        <div>
          <p className="eyebrow mb-3">다가오는 관람</p>
          <ul className="border-t rule">
            {rest.map((t) => {
              const s = showById(t.show);
              return (
                <li key={t.id} className="grid grid-cols-[64px_1fr_auto] gap-4 py-4 border-b rule">
                  <div className="aspect-[3/4] rounded-[3px] overflow-hidden"><Photo src={s.img} /></div>
                  <div className="text-[14px]">
                    <p className="serif font-semibold text-[19px]">{s.title}</p>
                    <p className="text-ink-2 num mt-0.5">{mdw(new Date(t.date))} {t.time} · {s.venue} {s.hall}</p>
                    <p className="text-ink-3 num">{t.seats.join(", ")}{t.cast?.length ? ` · ${t.cast.join(", ")}` : ""}</p>
                  </div>
                  <div className="text-right text-[13px] space-y-1.5">
                    <p className="num">{won(t.price)}</p>
                    {t.status === "transfer" ? <Tag tone="red">{t.transferTo} 님 양도 대기</Tag> : <Tag>QR 공연 3시간 전</Tag>}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-3">관람 기록</p>
          <RecordBody />
        </div>
      </div>
    </div>
  );
}
