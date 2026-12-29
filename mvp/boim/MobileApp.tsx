import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, ChevronRight, Repeat2, ShieldCheck, Ticket as TicketIcon, UserRound, Send } from "lucide-react";
import { rng } from "../shared/store";
import type { Ctx } from "./App";
import { ME, PAST_YEAR, showById, VISITS, type Ticket } from "./data";
import { Logo, md, mdw, Photo, won } from "./parts";

const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

// ─── 30초마다 바뀌는 입장 QR ─────────────────────────
export function LiveQR({ seed, size = 196 }: { seed: string; size?: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const win = Math.floor(now / 30000);
  const left = 30 - Math.floor((now / 1000) % 30);
  const N = 25;
  const cells = useMemo(() => {
    const r = rng([...seed].reduce((a, c) => a * 33 + c.charCodeAt(0), win));
    const out: [number, number][] = [];
    const finder = (x: number, y: number) => (x < 8 && y < 8) || (x >= N - 8 && y < 8) || (x < 8 && y >= N - 8);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!finder(x, y) && r() < 0.48) out.push([x, y]);
    return out;
  }, [seed, win]);
  const F = ({ x, y }: { x: number; y: number }) => (
    <g transform={`translate(${x} ${y})`}>
      <rect width="7" height="7" fill="#141414" />
      <rect x="1" y="1" width="5" height="5" fill="#fff" />
      <rect x="2" y="2" width="3" height="3" fill="#141414" />
    </g>
  );
  return (
    <div className="flex flex-col items-center">
      <div className="bg-white p-3 rounded-md">
        <svg width={size} height={size} viewBox={`0 0 ${N} ${N}`} shapeRendering="crispEdges">
          {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#141414" />)}
          <F x={0} y={0} />
          <F x={N - 7} y={0} />
          <F x={0} y={N - 7} />
        </svg>
      </div>
      <div className="mt-3 w-[180px] h-[3px] bg-white/15 rounded overflow-hidden">
        <div key={win} className="h-full bg-white origin-left" style={{ animation: `drain 30s linear both`, animationDelay: `-${30 - left}s` }} />
      </div>
      <p className="mt-2 text-[12px] text-white/60 num">{left}초 뒤 새 코드 · 캡처한 화면으로는 입장할 수 없어요</p>
    </div>
  );
}

export function TodayTicket({ t }: { t: Ticket }) {
  const s = showById(t.show);
  return (
    <div className="rounded-[14px] bg-ink text-white overflow-hidden">
      <div className="relative h-36">
        <Photo src={s.img} className="absolute inset-0 opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink to-transparent" />
        <div className="absolute left-5 bottom-3">
          <p className="text-[12px] text-white/70">오늘 {t.time} · {s.venue} {s.hall}</p>
          <p className="serif font-semibold text-[26px] leading-tight">{s.title}</p>
        </div>
      </div>
      <div className="px-5 pt-4 pb-6">
        <div className="flex justify-between text-[13px] text-white/60"><span>좌석</span><span>예매번호</span></div>
        <div className="flex justify-between text-[16px] font-semibold num mt-0.5"><span>{t.seats.join(", ")}</span><span>{t.id}</span></div>
        <div className="my-5 border-t border-dashed border-white/20" />
        <LiveQR seed={t.id} />
        <div className="mt-5 flex items-center justify-center gap-1.5 text-[13px] text-white/80">
          <ShieldCheck size={15} /> {t.holder} · 본인 확인된 티켓
        </div>
      </div>
    </div>
  );
}

function TicketsTab({ ctx }: { ctx: Ctx }) {
  const today = ctx.tickets.filter((t) => isToday(t.date) && t.status === "ready");
  const rest = ctx.tickets.filter((t) => !isToday(t.date)).sort((a, b) => +new Date(a.date) - +new Date(b.date));
  return (
    <div className="px-5 pb-6 space-y-6">
      {today.map((t) => <TodayTicket key={t.id} t={t} />)}
      <div>
        <p className="text-[13px] text-ink-3 mb-2">다가오는 관람</p>
        <ul className="bg-sheet rounded-[12px] hairline divide-y divide-line">
          {rest.map((t) => {
            const s = showById(t.show);
            return (
              <li key={t.id} className="flex gap-3 p-3.5">
                <div className="w-12 h-16 rounded-[3px] overflow-hidden shrink-0"><Photo src={s.img} /></div>
                <div className="min-w-0 flex-1 text-[13px]">
                  <p className="font-semibold text-[15px] truncate">{s.title}</p>
                  <p className="text-ink-2 num">{mdw(new Date(t.date))} {t.time}</p>
                  <p className="text-ink-3 truncate num">{t.seats.join(", ")}</p>
                </div>
                <div className="text-[12px] text-right self-center">
                  {t.status === "transfer" ? (
                    <span className="text-red font-medium">{t.transferTo} 님<br />수락 대기</span>
                  ) : (
                    <span className="text-ink-3">QR은 공연<br />3시간 전</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

export function RecordBody({ compact = false }: { compact?: boolean }) {
  const [rated, setRated] = useState<string | null>(null);
  const last = VISITS[VISITS.length - 1];
  const lh = VISITS.filter((v) => v.show === "lighthouse");
  return (
    <div className="space-y-5">
      <div className="bg-sheet rounded-[12px] hairline p-4">
        <p className="text-[13px] text-ink-3">{md(last.date)} 「{showById(last.show).title}」 · {last.seat}</p>
        <p className="font-semibold mt-1">그날 자리, 잘 보였나요?</p>
        {rated ? (
          <p className="mt-3 text-[13px] text-ink-2 flex items-center gap-1.5 rise"><Check size={15} />“{rated}”로 남겼어요. 이 좌석을 고르는 다음 관객에게 보여요.</p>
        ) : (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {["잘 보였어요", "조금 가렸어요", "많이 가렸어요"].map((x) => (
              <button key={x} onClick={() => setRated(x)} className="h-10 rounded-[8px] border border-line text-[13px] hover:border-ink">{x}</button>
            ))}
          </div>
        )}
      </div>

      <div className={`grid grid-cols-3 ${compact ? "" : "gap-px bg-line rounded-[12px] overflow-hidden hairline"}`}>
        {[
          ["올해 관람", PAST_YEAR.total],
          ["혼자 본 공연", PAST_YEAR.alone],
          ["다시 본 회차", PAST_YEAR.repeat],
        ].map(([k, v]) => (
          <div key={k} className="bg-sheet p-4">
            <p className="text-[12px] text-ink-3">{k}</p>
            <p className="serif font-black text-[30px] num leading-none mt-2">{v}<span className="text-[13px] font-semibold ml-0.5">회</span></p>
          </div>
        ))}
      </div>

      <div className="bg-sheet rounded-[12px] hairline p-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-14 rounded-[3px] overflow-hidden"><Photo src={showById("lighthouse").img} /></div>
          <div className="flex-1">
            <p className="font-semibold">등대지기의 밤</p>
            <p className="text-[13px] text-ink-2">{lh.length}회 관람 · 다음 관람 15% 할인</p>
          </div>
          <Repeat2 size={18} className="text-ink-3" />
        </div>
        <ol className="mt-4 space-y-0">
          {lh.map((v, i) => (
            <li key={i} className="grid grid-cols-[22px_1fr_auto] gap-2 py-2 border-t rule text-[13px]">
              <span className="num text-ink-3">{i + 1}</span>
              <span>{v.cast?.join(" · ")}</span>
              <span className="num text-ink-3">{md(v.date)}</span>
            </li>
          ))}
          <li className="grid grid-cols-[22px_1fr_auto] gap-2 py-2 border-t rule text-[13px] text-red">
            <span className="num">4</span>
            <span>박진오 · 정하람 <span className="text-ink-3">처음 보는 조합</span></span>
            <span className="num">예매함</span>
          </li>
        </ol>
      </div>
    </div>
  );
}

function TransferTab({ ctx }: { ctx: Ctx }) {
  const can = ctx.tickets.filter((t) => t.status === "ready" && !isToday(t.date));
  const [sel, setSel] = useState<string | null>(null);
  const [to, setTo] = useState("");
  const t = ctx.tickets.find((x) => x.id === sel);
  const send = () => {
    ctx.setTickets((all) => all.map((x) => (x.id === sel ? { ...x, status: "transfer", transferTo: (to.trim()[0] || "받") + "*" + (to.trim().slice(-1) || "님") } : x)));
    setSel(null);
    setTo("");
  };
  if (t) {
    const s = showById(t.show);
    return (
      <div className="px-5 space-y-5 rise">
        <button onClick={() => setSel(null)} className="flex items-center gap-1 text-[14px] text-ink-2"><ArrowLeft size={16} />티켓 고르기</button>
        <div className="bg-sheet rounded-[12px] hairline p-4">
          <p className="serif font-semibold text-[20px]">{s.title}</p>
          <p className="text-[13px] text-ink-2 num">{mdw(new Date(t.date))} {t.time} · {t.seats.join(", ")}</p>
        </div>
        <label className="block">
          <span className="text-[13px] text-ink-3">받는 분 이름</span>
          <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="이름" className="mt-1.5 w-full h-12 px-4 rounded-[10px] bg-sheet hairline outline-none focus:shadow-[inset_0_0_0_1.5px_#141414]" />
        </label>
        <label className="block">
          <span className="text-[13px] text-ink-3">받는 분 휴대폰</span>
          <input placeholder="010-0000-0000" className="mt-1.5 w-full h-12 px-4 rounded-[10px] bg-sheet hairline outline-none focus:shadow-[inset_0_0_0_1.5px_#141414] num" />
        </label>
        <div className="rounded-[12px] bg-line-2 p-4 text-[14px]">
          <div className="flex justify-between"><span className="text-ink-2">양도 가격</span><span className="font-semibold num">{won(t.price)}</span></div>
          <p className="text-[12px] text-ink-3 mt-1">산 가격 그대로예요. 가격은 바꿀 수 없고, 받는 분이 결제하면 내 결제는 자동 취소돼요.</p>
        </div>
        <button disabled={!to.trim()} onClick={send} className="w-full h-13 py-3.5 rounded-full bg-ink text-white font-medium disabled:bg-line disabled:text-ink-3">양도 요청 보내기</button>
      </div>
    );
  }
  return (
    <div className="px-5 space-y-5">
      <div className="rounded-[12px] bg-sheet hairline p-4 text-[14px] leading-relaxed">
        <p className="font-semibold">정가로만, 이름을 바꿔서</p>
        <p className="text-ink-2 mt-1">받는 분이 본인 인증을 하면 티켓 이름이 그분으로 바뀌고 입장 QR도 그분 앱에서 열려요. 공연 2일 전까지 보낼 수 있어요.</p>
      </div>
      <ul className="bg-sheet rounded-[12px] hairline divide-y divide-line">
        {ctx.tickets.filter((x) => x.status === "transfer").map((x) => (
          <li key={x.id} className="p-4 text-[14px] flex items-center gap-3">
            <Send size={16} className="text-red" />
            <div className="flex-1">
              <p className="font-semibold">{showById(x.show).title}</p>
              <p className="text-[13px] text-ink-2">{x.transferTo} 님에게 보냄 · 수락 대기</p>
            </div>
            <span className="text-[13px] num">{won(x.price)}</span>
          </li>
        ))}
        {can.map((x) => (
          <li key={x.id}>
            <button onClick={() => setSel(x.id)} className="w-full p-4 text-left text-[14px] flex items-center gap-3">
              <TicketIcon size={16} className="text-ink-3" />
              <div className="flex-1">
                <p className="font-semibold">{showById(x.show).title}</p>
                <p className="text-[13px] text-ink-2 num">{mdw(new Date(x.date))} · {x.seats.join(", ")}</p>
              </div>
              <ChevronRight size={16} className="text-ink-3" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const TABS = [
  { id: "", label: "티켓", icon: TicketIcon, title: "오늘의 티켓" },
  { id: "record", label: "관람 기록", icon: Repeat2, title: "관람 기록" },
  { id: "transfer", label: "양도", icon: Send, title: "정가 양도" },
];

export function Phone({ ctx, tab }: { ctx: Ctx; tab: string }) {
  const cur = TABS.find((t) => t.id === (tab ?? "")) ?? TABS[0];
  return (
    <div className="relative flex flex-col h-full bg-paper">
      <div className="px-5 pt-4 pb-4 flex items-center">
        <div>
          <p className="text-[12px] text-ink-3 num">{mdw(new Date())}</p>
          <p className="text-[22px] font-bold tight">{cur.title}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Logo size={24} />
          <span className="w-8 h-8 rounded-full bg-line-2 flex items-center justify-center"><UserRound size={16} className="text-ink-2" /></span>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto pb-24">
        {cur.id === "" && <TicketsTab ctx={ctx} />}
        {cur.id === "record" && <div className="px-5"><RecordBody /></div>}
        {cur.id === "transfer" && <TransferTab ctx={ctx} />}
      </div>
      <nav className="absolute left-0 right-0 bottom-0 h-[74px] pb-4 bg-paper/95 backdrop-blur border-t rule grid grid-cols-3">
        {TABS.map((t) => {
          const on = t.id === cur.id;
          const I = t.icon;
          return (
            <button key={t.id} onClick={() => ctx.go(`app${t.id ? "/" + t.id : ""}`)} className={`flex flex-col items-center justify-center gap-1 text-[11px] ${on ? "text-ink font-semibold" : "text-ink-3"}`}>
              <I size={21} strokeWidth={on ? 2.1 : 1.7} />
              {t.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default function MobileApp({ ctx, tab }: { ctx: Ctx; tab: string }) {
  const [narrow, setNarrow] = useState(() => innerWidth < 640);
  useEffect(() => {
    const on = () => setNarrow(innerWidth < 640);
    addEventListener("resize", on);
    return () => removeEventListener("resize", on);
  }, []);
  if (narrow) return <div className="h-[100dvh]"><Phone ctx={ctx} tab={tab} /></div>;
  return (
    <div className="min-h-screen bg-[#e7e4dd] flex items-center justify-center gap-16 p-10">
      <div className="max-w-[280px] hidden lg:block">
        <button onClick={() => ctx.go("")} className="flex items-center gap-2 text-[14px] text-ink-2"><ArrowLeft size={16} />웹으로</button>
        <h1 className="serif font-semibold text-[34px] leading-tight mt-8">공연 당일은<br />앱으로</h1>
        <ul className="mt-8 space-y-4 text-[14px] text-ink-2 leading-relaxed">
          <li><b className="text-ink font-semibold">티켓</b> · 30초마다 바뀌는 입장 QR, 이름이 확인된 티켓</li>
          <li><b className="text-ink font-semibold">관람 기록</b> · 다시 본 회차와 캐스팅 조합, 그날 자리의 시야 평가</li>
          <li><b className="text-ink font-semibold">양도</b> · 산 가격 그대로, 받는 사람 이름으로</li>
        </ul>
      </div>
      <div className="w-[390px] h-[844px] rounded-[54px] bg-ink p-[11px] shadow-[0_30px_80px_-20px_rgba(0,0,0,.35)]">
        <div className="relative w-full h-full rounded-[44px] overflow-hidden bg-paper">
          <div className="h-[44px] flex items-center justify-between px-8 text-[14px] font-semibold num">
            <span>{new Date().getHours()}:{String(new Date().getMinutes()).padStart(2, "0")}</span>
            <span className="absolute left-1/2 -translate-x-1/2 top-[10px] w-[110px] h-[30px] rounded-full bg-ink" />
            <span className="flex gap-1 items-center"><span className="w-5 h-2.5 rounded-[3px] border border-ink" /></span>
          </div>
          <div className="h-[calc(100%-44px)]"><Phone ctx={ctx} tab={tab} /></div>
        </div>
      </div>
    </div>
  );
}
