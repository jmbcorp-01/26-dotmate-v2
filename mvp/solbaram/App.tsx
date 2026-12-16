import { useEffect, useMemo, useState } from "react";
import { Toaster, toast } from "sonner";
import {
  ArrowLeft,
  BedDouble,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  LogOut,
  MapPin,
  Printer,
  RotateCcw,
  Search,
  Sprout,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import { dayOffset, md, num, useHashRoute, useStored, wd, won, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input, Separator, Stepper } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import hero from "./img/hero.webp";
import { GALLERY, INCLUDES, ROOM_PHOTO, STEPS } from "./content";
import { PROGRAMS, ROOMS, roomPrice, roomTaken, seedBookings, usedSeats, type Booking, type Program } from "./data";

type NewBooking = Omit<Booking, "id" | "status" | "createdAt">;
const dOf = (s: string) => new Date(s + "T00:00:00");
const dayLabel = (s: string) => `${md(dOf(s))}(${wd(dOf(s))})`;
const itemName = (b: Booking) => (b.kind === "체험" ? PROGRAMS.find((p) => p.id === b.item)?.name : ROOMS.find((r) => r.id === b.item)?.name) ?? b.item;
const when = (b: Booking) => (b.kind === "체험" ? `${dayLabel(b.date)} ${b.time}` : `${dayLabel(b.date)} 입실 · ${b.nights}박`);
const leftOn = (list: Booking[], p: Program, date: string) => p.times.reduce((a, t) => a + Math.max(0, p.seats - usedSeats(list, p.id, date, t)), 0);

export default function App() {
  const [route, go] = useHashRoute("home");
  const [list, setList, reset] = useStored<Booking[]>("solbaram:bookings:v3", seedBookings);
  const [seg, a1, a2] = route.split("/");
  useEffect(() => window.scrollTo(0, 0), [seg, a1]);
  const add = (b: NewBooking) => {
    const id = `S${2000 + list.length + Math.floor(Math.random() * 90)}`;
    setList((p) => [...p, { ...b, id, status: "대기", createdAt: ymd(dayOffset(0)) }]);
    go(`done/${id}`);
  };

  return (
    <>
      <Toaster position="top-center" richColors toastOptions={{ style: { fontFamily: "inherit" } }} />
      {seg === "admin" ? (
        <Admin list={list} setList={setList} reset={reset} />
      ) : (
        <div className="min-h-dvh pb-20 md:pb-0">
          <SiteHeader seg={seg} />
          {seg === "home" && <Home go={go} list={list} />}
          {seg === "p" && <ProgramPage key={a1} p={PROGRAMS.find((x) => x.id === a1) ?? PROGRAMS[0]} initDate={a2} list={list} add={add} go={go} />}
          {seg === "stay" && <Stay list={list} add={add} />}
          {seg === "check" && <CheckPage list={list} setList={setList} go={go} />}
          {seg === "done" && <Done b={list.find((x) => x.id === a1)} go={go} />}
          <SiteFooter />
          <MobileTabs seg={seg} />
        </div>
      )}
    </>
  );
}

/* ---------------- 공통 ---------------- */
function SiteHeader({ seg }: { seg: string }) {
  const item = (href: string, label: string, on: boolean) => (
    <a href={href} className={cn("rounded-full px-3.5 py-2 text-[15px] font-semibold transition-colors", on ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}>
      {label}
    </a>
  );
  return (
    <header className="sticky top-0 z-40 border-b bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <a href="#/home" className="flex items-center gap-2">
          <Sprout className="size-5 text-primary" aria-hidden />
          <span className="font-display text-xl font-bold tracking-tight">솔바람마을</span>
        </a>
        <nav className="hidden items-center gap-1 md:flex">
          {item("#/home", "체험", seg === "home" || seg === "p")}
          {item("#/stay", "숙박", seg === "stay")}
          {item("#/check", "예약 확인", seg === "check" || seg === "done")}
        </nav>
        <Button asChild size="sm" className="md:hidden" variant="outline">
          <a href="#/check">예약 확인</a>
        </Button>
      </div>
    </header>
  );
}

function MobileTabs({ seg }: { seg: string }) {
  const t = (href: string, label: string, Icon: typeof Sprout, on: boolean) => (
    <a href={href} className={cn("flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-semibold", on ? "text-primary" : "text-muted-foreground")}>
      <Icon className="size-5" aria-hidden />
      {label}
    </a>
  );
  if (seg === "p") return null;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      {t("#/home", "체험", Sprout, seg === "home")}
      {t("#/stay", "숙박", BedDouble, seg === "stay")}
      {t("#/check", "예약 확인", CalendarDays, seg === "check" || seg === "done")}
    </nav>
  );
}

function SiteFooter() {
  return (
    <footer className="mt-24 border-t bg-muted/50">
      <div className="mx-auto grid max-w-6xl gap-6 px-5 py-10 text-sm text-muted-foreground md:grid-cols-[1fr_auto]">
        <div className="space-y-1.5">
          <p className="font-display text-base font-bold text-foreground">솔바람마을 농촌체험휴양마을</p>
          <p>예약 문의는 사무장이 평일·주말 오전 9시부터 오후 6시까지 받습니다.</p>
          <p>체험 요금은 당일 현장에서 카드·현금으로 냅니다.</p>
        </div>
        <a href="#/admin" className="self-end text-xs underline-offset-4 hover:underline">
          사무장 관리
        </a>
      </div>
    </footer>
  );
}

const Wrap = ({ children, className }: { children: React.ReactNode; className?: string }) => <div className={cn("mx-auto max-w-6xl px-5", className)}>{children}</div>;
const H2 = ({ children, sub }: { children: React.ReactNode; sub?: string }) => (
  <div className="mb-5">
    <h2 className="text-[22px] font-bold tracking-tight">{children}</h2>
    {sub && <p className="mt-1 text-[15px] text-muted-foreground">{sub}</p>}
  </div>
);

/* ---------------- 홈 ---------------- */
function Home({ go, list }: { go: (r: string) => void; list: Booking[] }) {
  const week = Array.from({ length: 7 }, (_, i) => dayOffset(i + 1));
  const [pid, setPid] = useState(PROGRAMS[0].id);
  const p = PROGRAMS.find((x) => x.id === pid)!;
  const openDays = Array.from({ length: 21 }, (_, i) => dayOffset(i + 1)).filter((d) => p.days.includes(d.getDay()));
  const [date, setDate] = useState("");
  const month = dayOffset(0).getMonth() + 1;

  return (
    <main>
      <Wrap className="pt-5">
        <section className="relative overflow-hidden rounded-[22px]">
          <img src={hero} alt="겨울 아침 솔바람마을 전경" className="h-[420px] w-full object-cover md:h-[480px]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 pb-14 text-white md:p-10 md:pb-16">
            <p className="mb-2 text-sm font-semibold text-white/80">{month}월 제철 체험</p>
            <h1 className="max-w-xl text-[30px] font-bold leading-[1.25] tracking-tight md:text-[42px]">하우스 딸기가 익고, 처마 밑에 메주를 겁니다</h1>
          </div>
        </section>

        <Card className="relative z-10 mx-auto -mt-8 grid max-w-4xl gap-3 p-3 shadow-[0_12px_40px_-12px_rgba(0,0,0,.18)] md:grid-cols-[1.3fr_1fr_auto] md:items-end md:p-4">
          <Field label="체험">
            <select value={pid} onChange={(e) => (setPid(e.target.value), setDate(""))} className="h-11 w-full rounded-[12px] border border-input bg-card px-3 text-[15px] outline-none focus-visible:border-ring">
              {PROGRAMS.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="날짜">
            <select value={date} onChange={(e) => setDate(e.target.value)} className="h-11 w-full rounded-[12px] border border-input bg-card px-3 text-[15px] outline-none focus-visible:border-ring">
              <option value="">운영일 중 선택</option>
              {openDays.map((d) => {
                const left = leftOn(list, p, ymd(d));
                return (
                  <option key={ymd(d)} value={ymd(d)} disabled={!left}>
                    {md(d)}({wd(d)}) {left ? `· ${left}석` : "· 마감"}
                  </option>
                );
              })}
            </select>
          </Field>
          <Button size="lg" onClick={() => go(`p/${pid}${date ? "/" + date : ""}`)}>
            <Search /> 시간 보기
          </Button>
        </Card>
      </Wrap>

      <Wrap className="mt-16">
        <H2 sub="체험 네 가지 모두 마을 주민이 직접 진행합니다.">체험 프로그램</H2>
        <div className="grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
          {PROGRAMS.map((x) => {
            const next = Array.from({ length: 7 }, (_, i) => dayOffset(i + 1)).find((d) => x.days.includes(d.getDay()) && leftOn(list, x, ymd(d)) > 0);
            const soon = x.id === "meju";
            return (
              <a key={x.id} href={`#/p/${x.id}`} className="group block">
                <div className="relative overflow-hidden rounded-[16px]">
                  <img src={GALLERY[x.id][0]} alt="" className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  {soon && (
                    <Badge tone="solid" className="absolute top-3 left-3 bg-white text-foreground shadow-sm">
                      12월까지만
                    </Badge>
                  )}
                </div>
                <div className="mt-3 space-y-1">
                  <h3 className="text-[17px] font-bold">{x.name}</h3>
                  <p className="flex items-center gap-3 text-[13px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3.5" />
                      {x.minutes}분
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="size-3.5" />
                      {x.season}
                    </span>
                  </p>
                  <p className="pt-0.5 text-[15px]">
                    <b>{won(x.price)}</b> <span className="text-muted-foreground">/ 어른</span>
                  </p>
                  <p className="text-[13px] font-medium text-primary">{next ? `가장 빠른 날 ${md(next)}(${wd(next)})` : "이번 주 마감"}</p>
                </div>
              </a>
            );
          })}
        </div>
      </Wrap>

      <Wrap className="mt-20">
        <H2 sub="날짜별로 체험 전체에 남은 자리입니다.">이번 주 예약 현황</H2>
        <div className="scroll-x -mx-5 flex gap-2.5 overflow-x-auto px-5 md:mx-0 md:grid md:grid-cols-7 md:px-0">
          {week.map((d) => {
            const ds = ymd(d);
            const open = PROGRAMS.filter((x) => x.days.includes(d.getDay()));
            const left = open.reduce((s, x) => s + leftOn(list, x, ds), 0);
            const total = open.reduce((s, x) => s + x.seats * x.times.length, 0);
            const ratio = total ? 1 - left / total : 0;
            return (
              <Card key={ds} className={cn("min-w-[118px] p-4", !open.length && "bg-muted/60")}>
                <p className={cn("text-[13px] font-semibold", d.getDay() === 0 ? "text-accent" : "text-muted-foreground")}>
                  {md(d)} {wd(d)}
                </p>
                {open.length ? (
                  <>
                    <p className="mt-2 text-[22px] font-bold tabular-nums">
                      {left}
                      <span className="ml-0.5 text-sm font-medium text-muted-foreground">석</span>
                    </p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full", ratio > 0.8 ? "bg-accent" : "bg-primary")} style={{ width: `${Math.round(ratio * 100)}%` }} />
                    </div>
                    <p className="mt-2 truncate text-xs text-muted-foreground">{open.map((x) => x.short).join(", ")}</p>
                  </>
                ) : (
                  <p className="mt-2 text-[15px] font-semibold text-muted-foreground">쉬는 날</p>
                )}
              </Card>
            );
          })}
        </div>
      </Wrap>

      <Wrap className="mt-20">
        <div className="flex items-end justify-between">
          <H2 sub="체험 전날 들어오면 아침 일찍 하우스에 갈 수 있어요.">하룻밤 묵어 가기</H2>
          <a href="#/stay" className="mb-5 hidden items-center gap-0.5 text-sm font-semibold text-primary md:inline-flex">
            숙박 예약 <ChevronRight className="size-4" />
          </a>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {ROOMS.map((r) => (
            <a key={r.id} href="#/stay" className="group block">
              <img src={ROOM_PHOTO[r.id]} alt="" className="aspect-[3/2] w-full rounded-[16px] object-cover" />
              <div className="mt-3 flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-[17px] font-bold">{r.name}</h3>
                  <p className="text-[13px] text-muted-foreground">
                    {r.people} · {r.note}
                  </p>
                </div>
                <p className="text-right text-[15px]">
                  <b>{won(r.price)}</b>
                  <span className="block text-xs text-muted-foreground">1박, 주중</span>
                </p>
              </div>
            </a>
          ))}
        </div>
      </Wrap>

      <Wrap className="mt-20">
        <H2>이용 안내</H2>
        <dl className="grid gap-x-10 gap-y-6 border-t pt-6 text-[15px] sm:grid-cols-2">
          {[
            [MapPin, "모이는 곳", "체험은 모두 마을회관 앞에서 시작합니다. 주차는 회관 옆 공터를 쓰세요."],
            [CreditCard, "결제", "예약은 신청만 하고, 요금은 체험 당일 현장에서 냅니다."],
            [UsersRound, "단체 예약", "15명이 넘는 학교·기관 단체는 신청 시 단체명을 적어 주시면 사무장이 일정을 따로 맞춰 드립니다."],
            [RotateCcw, "취소", "체험 전날까지는 예약 확인 화면에서 직접 취소할 수 있습니다."],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof MapPin;
            return (
              <div key={t as string} className="flex gap-3.5">
                <I className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                <div>
                  <dt className="font-bold">{t as string}</dt>
                  <dd className="mt-1 text-muted-foreground">{d as string}</dd>
                </div>
              </div>
            );
          })}
        </dl>
      </Wrap>
    </main>
  );
}

/* ---------------- 체험 상세 + 예약 ---------------- */
function ProgramPage({ p, initDate, list, add, go }: { p: Program; initDate?: string; list: Booking[]; add: (b: NewBooking) => void; go: (r: string) => void }) {
  const days = Array.from({ length: 21 }, (_, i) => dayOffset(i + 1)).filter((d) => p.days.includes(d.getDay()));
  const firstOpen = days.find((d) => leftOn(list, p, ymd(d)) > 0) ?? days[0];
  const [date, setDate] = useState(initDate && days.some((d) => ymd(d) === initDate) ? initDate : ymd(firstOpen));
  const [time, setTime] = useState("");
  const [adults, setAdults] = useState(2);
  const [kids, setKids] = useState(1);
  const [sheet, setSheet] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [memo, setMemo] = useState("");
  const [err, setErr] = useState("");
  const total = adults * p.price + kids * p.kidPrice;
  const left = (t: string) => p.seats - usedSeats(list, p.id, date, t);
  const [g1, g2] = GALLERY[p.id];

  const openSheet = () => {
    if (!time) return toast.error("시간을 먼저 골라 주세요.");
    if (adults + kids > left(time)) return toast.error(`이 시간은 ${left(time)}명까지 예약할 수 있어요.`);
    setErr("");
    setSheet(true);
  };

  const booking = (
    <Card className="p-5 shadow-[0_10px_40px_-16px_rgba(0,0,0,.2)] md:p-6">
      <p className="text-[15px]">
        <b className="text-[22px] tracking-tight">{won(p.price)}</b> <span className="text-muted-foreground">/ 어른</span>
      </p>
      <p className="text-[13px] text-muted-foreground">어린이 {won(p.kidPrice)} · 현장 결제</p>

      <p className="mt-6 mb-2.5 text-sm font-bold">날짜</p>
      <div className="scroll-x -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="radiogroup" aria-label="날짜">
        {days.map((d) => {
          const ds = ymd(d);
          const l = leftOn(list, p, ds);
          const on = date === ds;
          return (
            <button
              key={ds}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={!l}
              onClick={() => (setDate(ds), setTime(""))}
              className={cn(
                "flex w-[60px] shrink-0 cursor-pointer flex-col items-center rounded-[12px] border py-2 transition-colors disabled:cursor-not-allowed disabled:opacity-35",
                on ? "border-primary bg-primary text-white" : "hover:border-foreground/30",
              )}
            >
              <span className={cn("text-[11px] font-semibold", on ? "text-white/80" : d.getDay() === 0 ? "text-accent" : "text-muted-foreground")}>{wd(d)}</span>
              <span className="text-[15px] font-bold tabular-nums">{md(d)}</span>
              <span className={cn("text-[10px]", on ? "text-white/80" : "text-muted-foreground")}>{l ? `${l}석` : "마감"}</span>
            </button>
          );
        })}
      </div>

      <p className="mt-5 mb-2.5 text-sm font-bold">시간</p>
      <div className="grid gap-2">
        {p.times.map((t) => {
          const l = left(t);
          const on = time === t;
          return (
            <button
              key={t}
              type="button"
              disabled={l <= 0}
              onClick={() => setTime(t)}
              className={cn(
                "flex cursor-pointer items-center justify-between rounded-[12px] border px-4 py-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                on ? "border-primary ring-1 ring-primary" : "hover:border-foreground/30",
              )}
            >
              <span className="flex items-center gap-2.5">
                <span className={cn("grid size-5 place-items-center rounded-full border", on ? "border-primary bg-primary text-white" : "border-input")}>{on && <Check className="size-3" strokeWidth={3} />}</span>
                <b className="text-[15px] tabular-nums">{t}</b>
              </span>
              <span className={cn("text-[13px] font-medium", l <= 0 ? "text-muted-foreground" : l <= 6 ? "text-accent" : "text-muted-foreground")}>{l <= 0 ? "마감" : l <= 6 ? `${l}자리 남음` : `${l}석 남음`}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 divide-y rounded-[12px] border">
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <p className="text-[15px] font-semibold">어른</p>
            <p className="text-xs text-muted-foreground">중학생 이상</p>
          </div>
          <Stepper label="어른" value={adults} onChange={setAdults} min={1} max={30} />
        </div>
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <p className="text-[15px] font-semibold">어린이</p>
            <p className="text-xs text-muted-foreground">36개월 ~ 초등학생</p>
          </div>
          <Stepper label="어린이" value={kids} onChange={setKids} max={30} />
        </div>
      </div>

      <div className="mt-5 space-y-1.5 text-[15px]">
        <div className="flex justify-between text-muted-foreground">
          <span>
            어른 {won(p.price)} × {adults}
          </span>
          <span className="tabular-nums">{won(adults * p.price)}</span>
        </div>
        {kids > 0 && (
          <div className="flex justify-between text-muted-foreground">
            <span>
              어린이 {won(p.kidPrice)} × {kids}
            </span>
            <span className="tabular-nums">{won(kids * p.kidPrice)}</span>
          </div>
        )}
        <Separator className="my-3" />
        <div className="flex justify-between font-bold">
          <span>합계</span>
          <span className="tabular-nums">{won(total)}</span>
        </div>
      </div>
      <Button size="lg" className="mt-5 w-full" onClick={openSheet}>
        예약 신청
      </Button>
      <p className="mt-3 text-center text-xs text-muted-foreground">신청 후 사무장이 확인하면 문자로 확정 안내를 보내 드려요.</p>
    </Card>
  );

  return (
    <main>
      <Wrap className="pt-5">
        <button onClick={() => go("home")} className="mb-4 inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> 체험 목록
        </button>
        <h1 className="text-[28px] font-bold tracking-tight md:text-[34px]">{p.name}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-4" /> {p.minutes}분
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-4" /> {p.place}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-4" /> 회차당 {p.seats}명
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4" /> {p.season}
          </span>
        </p>
        <div className="mt-5 grid gap-2 overflow-hidden rounded-[20px] md:grid-cols-[2fr_1fr]">
          <img src={g1} alt="" className="h-[260px] w-full object-cover md:h-[420px]" />
          <img src={g2} alt="" className="hidden h-[420px] w-full object-cover md:block" />
        </div>
      </Wrap>

      <Wrap className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-12 md:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-12">
          <section>
            <h2 className="text-xl font-bold">체험 소개</h2>
            <p className="mt-3 text-[16px] leading-[1.75] text-foreground/85">{p.desc}</p>
          </section>
          <section>
            <h2 className="text-xl font-bold">진행 순서</h2>
            <ol className="mt-5 space-y-0">
              {STEPS[p.id].map((s, i, arr) => (
                <li key={s.t} className="relative flex gap-4 pb-6 last:pb-0">
                  {i < arr.length - 1 && <span className="absolute top-8 bottom-0 left-[13px] w-px bg-border" aria-hidden />}
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-[13px] font-bold text-white">{i + 1}</span>
                  <div className="pt-0.5">
                    <p className="font-bold">{s.t}</p>
                    <p className="mt-0.5 text-[15px] text-muted-foreground">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <section className="grid gap-8 sm:grid-cols-2">
            <div>
              <h2 className="text-xl font-bold">포함 사항</h2>
              <ul className="mt-3 space-y-2 text-[15px]">
                {INCLUDES[p.id].map((x) => (
                  <li key={x} className="flex items-center gap-2">
                    <Check className="size-4 text-primary" strokeWidth={2.5} /> {x}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-xl font-bold">준비물</h2>
              <p className="mt-3 text-[15px] text-muted-foreground">{p.bring}</p>
            </div>
          </section>
          <section className="rounded-[16px] bg-muted/70 p-5 text-sm leading-relaxed text-muted-foreground">
            <p className="font-bold text-foreground">취소 안내</p>
            <p className="mt-1">체험 전날까지 예약 확인 화면에서 직접 취소할 수 있습니다. 당일 취소는 사무장에게 연락해 주세요. 비가 와도 하우스·실내 체험은 그대로 진행합니다.</p>
          </section>
          <div id="book" className="md:hidden">
            {booking}
          </div>
        </div>
        <aside className="hidden md:block">
          <div className="sticky top-24">{booking}</div>
        </aside>
      </Wrap>

      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between border-t bg-white px-5 py-3 pb-[calc(12px+env(safe-area-inset-bottom))] md:hidden">
        <p className="text-sm">
          <b className="text-base">{won(total)}</b>
          <span className="block text-xs text-muted-foreground">{time ? `${dayLabel(date)} ${time}` : "시간을 골라 주세요"}</span>
        </p>
        <Button size="lg" onClick={() => (time ? openSheet() : document.getElementById("book")?.scrollIntoView({ behavior: "smooth" }))}>
          {time ? "예약 신청" : "날짜·시간 고르기"}
        </Button>
      </div>

      <Sheet open={sheet} onOpenChange={setSheet} title="예약자 정보">
        <div className="mb-5 flex gap-3 rounded-[12px] bg-muted/70 p-3">
          <img src={g1} alt="" className="size-14 rounded-[10px] object-cover" />
          <div className="text-sm">
            <p className="font-bold">{p.name}</p>
            <p className="text-muted-foreground">
              {dayLabel(date)} {time} · 어른 {adults}, 어린이 {kids}
            </p>
            <p className="font-semibold">{won(total)}</p>
          </div>
        </div>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim().length < 2) return setErr("예약자 이름을 적어 주세요.");
            if (phone.replace(/\D/g, "").length < 10) return setErr("문자를 받을 휴대폰 번호를 적어 주세요.");
            add({ kind: "체험", item: p.id, date, time, adults, kids, name: name.trim(), phone, memo, amount: total });
            toast.success("예약 신청을 보냈어요.");
          }}
        >
          <Field label="이름">
            <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="홍길동" />
          </Field>
          <Field label="휴대폰 번호" hint="확정 문자를 이 번호로 보내 드려요.">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="010-0000-0000" />
          </Field>
          <Field label="단체명·요청 사항 (선택)">
            <Input value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="예: ○○초 3학년, 딸기 알레르기 1명" />
          </Field>
          {err && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {err}
            </p>
          )}
          <Button size="lg" className="mt-1 w-full">
            {won(total)} 예약 신청
          </Button>
        </form>
      </Sheet>
    </main>
  );
}

/* ---------------- 숙박 ---------------- */
function Stay({ list, add }: { list: Booking[]; add: (b: NewBooking) => void }) {
  const days = Array.from({ length: 21 }, (_, i) => dayOffset(i + 1));
  const [date, setDate] = useState(ymd(days[0]));
  const [nights, setNights] = useState(1);
  const [room, setRoom] = useState("");
  const [people, setPeople] = useState(2);
  const [sheet, setSheet] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [err, setErr] = useState("");
  const r = ROOMS.find((x) => x.id === room);
  const out = dayOffset(nights, dOf(date));

  return (
    <main>
      <Wrap className="pt-8">
        <h1 className="text-[28px] font-bold tracking-tight">숙박 예약</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">입실 오후 3시 · 퇴실 오전 11시 · 금·토요일 밤은 주말 요금</p>
      </Wrap>
      <Wrap className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-10 md:grid-cols-[minmax(0,1fr)_360px]">
        <div>
          <p className="mb-2.5 text-sm font-bold">들어오는 날</p>
          <div className="scroll-x flex gap-2 overflow-x-auto pb-1">
            {days.map((d) => {
              const on = date === ymd(d);
              const free = ROOMS.filter((x) => !roomTaken(list, x.id, ymd(d), 1)).length;
              return (
                <button
                  key={ymd(d)}
                  type="button"
                  onClick={() => (setDate(ymd(d)), setRoom(""))}
                  className={cn("flex w-[60px] shrink-0 cursor-pointer flex-col items-center rounded-[12px] border py-2 transition-colors", on ? "border-primary bg-primary text-white" : "hover:border-foreground/30")}
                >
                  <span className={cn("text-[11px] font-semibold", on ? "text-white/80" : d.getDay() === 0 ? "text-accent" : "text-muted-foreground")}>{wd(d)}</span>
                  <span className="text-[15px] font-bold tabular-nums">{md(d)}</span>
                  <span className={cn("text-[10px]", on ? "text-white/80" : "text-muted-foreground")}>{free ? `빈 방 ${free}` : "만실"}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap gap-4">
            <div className="flex flex-1 items-center justify-between rounded-[12px] border px-4 py-3">
              <span className="text-[15px] font-semibold">몇 박</span>
              <Stepper label="몇 박" value={nights} onChange={(n) => (setNights(n), setRoom(""))} min={1} max={3} />
            </div>
            <div className="flex flex-1 items-center justify-between rounded-[12px] border px-4 py-3">
              <span className="text-[15px] font-semibold">인원</span>
              <Stepper label="인원" value={people} onChange={setPeople} min={1} max={12} />
            </div>
          </div>

          <p className="mt-8 mb-3 text-sm font-bold">객실</p>
          <div className="grid gap-4">
            {ROOMS.map((x) => {
              const taken = roomTaken(list, x.id, date, nights);
              const small = people > x.maxPeople;
              const on = room === x.id;
              return (
                <button
                  key={x.id}
                  type="button"
                  disabled={taken || small}
                  onClick={() => setRoom(x.id)}
                  className={cn(
                    "grid cursor-pointer grid-cols-[120px_1fr] gap-4 rounded-[16px] border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45 sm:grid-cols-[180px_1fr]",
                    on ? "border-primary ring-1 ring-primary" : "hover:border-foreground/30",
                  )}
                >
                  <img src={ROOM_PHOTO[x.id]} alt="" className="aspect-[4/3] w-full rounded-[10px] object-cover" />
                  <div className="flex flex-col py-1">
                    <div className="flex items-start justify-between gap-2">
                      <b className="text-[17px]">{x.name}</b>
                      {taken ? <Badge>예약 마감</Badge> : small ? <Badge>최대 {x.maxPeople}명</Badge> : on && <Badge tone="primary">선택됨</Badge>}
                    </div>
                    <p className="mt-1 text-[13px] text-muted-foreground">
                      {x.people} · {x.note}
                    </p>
                    <p className="mt-auto pt-2 text-[15px]">
                      <b>{won(roomPrice(x, date, nights))}</b> <span className="text-[13px] text-muted-foreground">/ {nights}박</span>
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <aside>
          <Card className="sticky top-24 p-5 shadow-[0_10px_40px_-16px_rgba(0,0,0,.2)]">
            <p className="text-sm font-bold">예약 내용</p>
            <dl className="mt-3 grid grid-cols-[72px_1fr] gap-y-2 text-[15px]">
              <dt className="text-muted-foreground">입실</dt>
              <dd>{dayLabel(date)} 오후 3시</dd>
              <dt className="text-muted-foreground">퇴실</dt>
              <dd>{dayLabel(ymd(out))} 오전 11시</dd>
              <dt className="text-muted-foreground">객실</dt>
              <dd>{r ? r.name : <span className="text-muted-foreground">골라 주세요</span>}</dd>
              <dt className="text-muted-foreground">인원</dt>
              <dd>{people}명</dd>
            </dl>
            <Separator className="my-4" />
            <div className="flex justify-between font-bold">
              <span>합계</span>
              <span className="tabular-nums">{r ? won(roomPrice(r, date, nights)) : "-"}</span>
            </div>
            <Button size="lg" className="mt-5 w-full" disabled={!r} onClick={() => (setErr(""), setSheet(true))}>
              예약 신청
            </Button>
          </Card>
        </aside>
      </Wrap>

      <Sheet open={sheet} onOpenChange={setSheet} title="예약자 정보">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!r) return;
            if (name.trim().length < 2 || phone.replace(/\D/g, "").length < 10) return setErr("이름과 휴대폰 번호를 적어 주세요.");
            add({ kind: "숙박", item: r.id, date, nights, adults: people, kids: 0, name: name.trim(), phone, amount: roomPrice(r, date, nights) });
            toast.success("숙박 예약 신청을 보냈어요.");
          }}
        >
          <p className="text-sm text-muted-foreground">
            {r?.name} · {dayLabel(date)} 입실 {nights}박 · {people}명
          </p>
          <Field label="이름">
            <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="홍길동" />
          </Field>
          <Field label="휴대폰 번호">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="010-0000-0000" />
          </Field>
          {err && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {err}
            </p>
          )}
          <Button size="lg" className="w-full">
            {r ? won(roomPrice(r, date, nights)) : ""} 예약 신청
          </Button>
        </form>
      </Sheet>
    </main>
  );
}

/* ---------------- 신청 완료 / 예약 확인 ---------------- */
function StatusBadge({ s }: { s: Booking["status"] }) {
  return s === "확정" ? <Badge tone="primary">확정</Badge> : s === "대기" ? <Badge tone="warn">확인 중</Badge> : <Badge>취소</Badge>;
}

function Summary({ b }: { b: Booking }) {
  const photo = b.kind === "체험" ? GALLERY[b.item]?.[0] : ROOM_PHOTO[b.item];
  return (
    <div className="flex gap-4">
      <img src={photo} alt="" className="size-20 shrink-0 rounded-[12px] object-cover" />
      <div className="min-w-0 flex-1 text-[15px]">
        <div className="flex items-center gap-2">
          <b className="truncate">{itemName(b)}</b>
          <StatusBadge s={b.status} />
        </div>
        <p className="mt-0.5 text-muted-foreground">{when(b)}</p>
        <p className="text-muted-foreground">
          {b.kind === "체험" ? `어른 ${b.adults} · 어린이 ${b.kids}` : `${b.adults}명`} · {won(b.amount)}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">예약 번호 {b.id}</p>
      </div>
    </div>
  );
}

function Done({ b, go }: { b?: Booking; go: (r: string) => void }) {
  if (!b)
    return (
      <Wrap className="py-24 text-center">
        <p className="text-muted-foreground">예약을 찾을 수 없어요.</p>
        <Button className="mt-4" onClick={() => go("check")}>
          예약 확인으로 가기
        </Button>
      </Wrap>
    );
  return (
    <Wrap className="max-w-lg py-16">
      <div className="text-center">
        <CheckCircle2 className="mx-auto size-14 text-primary" strokeWidth={1.6} />
        <h1 className="mt-4 text-2xl font-bold tracking-tight">예약 신청을 받았어요</h1>
        <p className="mt-2 text-[15px] text-muted-foreground">
          사무장이 확인한 뒤 <b className="text-foreground">{b.phone}</b>로 확정 문자를 보내 드립니다. 보통 반나절 안에 연락드려요.
        </p>
      </div>
      <Card className="mt-8 p-5">
        <Summary b={b} />
      </Card>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button variant="outline" size="lg" onClick={() => go("check")}>
          예약 확인
        </Button>
        <Button size="lg" onClick={() => go("home")}>
          다른 체험 보기
        </Button>
      </div>
    </Wrap>
  );
}

function CheckPage({ list, setList, go }: { list: Booking[]; setList: (f: (p: Booking[]) => Booking[]) => void; go: (r: string) => void }) {
  const [phone, setPhone] = useState("");
  const [q, setQ] = useState("");
  const [cancel, setCancel] = useState<Booking | null>(null);
  const mine = q ? list.filter((b) => b.phone.replace(/\D/g, "").endsWith(q) && b.date >= ymd(dayOffset(0))).sort((a, b) => a.date.localeCompare(b.date)) : [];
  return (
    <Wrap className="max-w-lg py-12">
      <h1 className="text-[28px] font-bold tracking-tight">예약 확인</h1>
      <p className="mt-1 text-[15px] text-muted-foreground">예약할 때 적은 휴대폰 번호 뒤 4자리로 찾습니다.</p>
      <form
        className="mt-6 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const v = phone.replace(/\D/g, "");
          if (v.length !== 4) return toast.error("번호 뒤 4자리를 적어 주세요.");
          setQ(v);
        }}
      >
        <Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="numeric" maxLength={4} placeholder="뒤 4자리" aria-label="휴대폰 번호 뒤 4자리" className="h-12 text-lg tracking-[0.2em]" />
        <Button size="lg" className="h-12 shrink-0">
          찾기
        </Button>
      </form>
      {q && (
        <div className="mt-8 space-y-3">
          <p className="text-sm text-muted-foreground">다가오는 예약 {mine.length}건</p>
          {!mine.length && (
            <Card className="p-8 text-center">
              <p className="text-[15px] text-muted-foreground">{q}로 끝나는 번호의 예약이 없어요.</p>
              <Button className="mt-4" variant="outline" onClick={() => go("home")}>
                체험 둘러보기
              </Button>
            </Card>
          )}
          {mine.map((b) => (
            <Card key={b.id} className="p-4">
              <Summary b={b} />
              {b.status !== "취소" && (
                <div className="mt-3 flex justify-end border-t pt-3">
                  <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setCancel(b)}>
                    예약 취소
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
      <Sheet open={!!cancel} onOpenChange={(v) => !v && setCancel(null)} title="예약을 취소할까요?">
        {cancel && (
          <>
            <p className="text-[15px] text-muted-foreground">
              {itemName(cancel)} · {when(cancel)} 예약을 취소합니다. 취소한 자리는 다른 분이 예약할 수 있게 열립니다.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Button variant="outline" size="lg" onClick={() => setCancel(null)}>
                돌아가기
              </Button>
              <Button
                variant="destructive"
                size="lg"
                onClick={() => {
                  setList((p) => p.map((x) => (x.id === cancel.id ? { ...x, status: "취소" } : x)));
                  setCancel(null);
                  toast("예약을 취소했어요.");
                }}
              >
                예약 취소
              </Button>
            </div>
          </>
        )}
      </Sheet>
    </Wrap>
  );
}

/* ---------------- 사무장 관리 ---------------- */
function Admin({ list, setList, reset }: { list: Booking[]; setList: (f: (p: Booking[]) => Booking[]) => void; reset: () => void }) {
  const days = Array.from({ length: 14 }, (_, i) => dayOffset(i));
  const [date, setDate] = useState(ymd(days[0]));
  const [tab, setTab] = useState<"pending" | "roster">("pending");
  const today = ymd(dayOffset(0));
  const pending = list.filter((b) => b.status === "대기" && b.date >= today).sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""));
  const dayList = useMemo(() => list.filter((b) => b.date === date && b.status !== "취소"), [list, date]);
  const set = (id: string, status: Booking["status"]) => setList((p) => p.map((x) => (x.id === id ? { ...x, status } : x)));
  const msg = (b: Booking) => `[솔바람마을] ${b.name}님, ${when(b)} ${itemName(b)} 예약이 확정되었습니다. 인원 ${b.adults + b.kids}명, 요금 ${won(b.amount)}(현장 결제). 마을회관 앞으로 10분 전까지 와 주세요.`;
  const people = dayList.reduce((s, b) => s + b.adults + b.kids, 0);
  const todayPeople = list.filter((b) => b.date === today && b.status === "확정").reduce((s, b) => s + b.adults + b.kids, 0);
  const weekAmount = list.filter((b) => b.status === "확정" && b.date >= today && b.date <= ymd(dayOffset(6))).reduce((s, b) => s + b.amount, 0);

  const nav = (k: typeof tab, label: string, n?: number) => (
    <button
      onClick={() => setTab(k)}
      className={cn("flex w-full cursor-pointer items-center justify-between rounded-[10px] px-3 py-2.5 text-left text-[15px] font-semibold", tab === k ? "bg-white/12 text-white" : "text-white/65 hover:text-white")}
    >
      {label}
      {!!n && <span className="rounded-full bg-accent px-2 text-xs leading-5 text-white">{n}</span>}
    </button>
  );

  return (
    <div className="min-h-dvh bg-[#f5f5f2] md:grid md:grid-cols-[232px_1fr]">
      <aside className="no-print flex flex-col bg-primary p-4 text-white md:min-h-dvh">
        <div className="flex items-center gap-2 px-2 py-2">
          <Sprout className="size-5" />
          <b className="font-display text-lg">솔바람마을</b>
        </div>
        <p className="px-2 text-xs text-white/60">예약 관리</p>
        <nav className="mt-6 flex gap-1 md:block md:space-y-1">
          {nav("pending", "새 예약 확인", pending.length)}
          {nav("roster", "날짜별 명단")}
        </nav>
        <div className="mt-auto hidden space-y-1 pt-8 md:block">
          <a href="#/home" className="flex items-center gap-2 rounded-[10px] px-3 py-2 text-sm text-white/65 hover:text-white">
            <LogOut className="size-4" /> 손님 화면 보기
          </a>
          <button onClick={() => (reset(), toast("처음 데이터로 되돌렸어요."))} className="flex w-full cursor-pointer items-center gap-2 rounded-[10px] px-3 py-2 text-left text-sm text-white/65 hover:text-white">
            <RotateCcw className="size-4" /> 데이터 초기화
          </button>
        </div>
      </aside>

      <main className="p-5 md:p-8">
        <div className="no-print mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">
              {dayLabel(today)} · 오늘 확정 손님 {num(todayPeople)}명 · 이번 주 확정 매출 {won(weekAmount)}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">{tab === "pending" ? "새 예약 확인" : "날짜별 명단"}</h1>
          </div>
        </div>

        {tab === "pending" && (
          <Card className="overflow-hidden">
            {pending.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-[15px]">
                  <thead className="bg-muted/60 text-left text-[13px] text-muted-foreground">
                    <tr>
                      <th className="px-5 py-3 font-semibold">예약자</th>
                      <th className="px-3 py-3 font-semibold">체험·객실</th>
                      <th className="px-3 py-3 font-semibold">일시</th>
                      <th className="px-3 py-3 text-right font-semibold">인원</th>
                      <th className="px-3 py-3 text-right font-semibold">금액</th>
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {pending.slice(0, 15).map((b) => (
                      <tr key={b.id} className="hover:bg-muted/30">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold">{b.name}</p>
                          <p className="text-[13px] text-muted-foreground">{b.phone}</p>
                        </td>
                        <td className="px-3 py-3.5">
                          <p>{itemName(b)}</p>
                          {b.memo && <p className="text-[13px] text-accent">{b.memo}</p>}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap tabular-nums">{when(b)}</td>
                        <td className="px-3 py-3.5 text-right tabular-nums">{b.adults + b.kids}명</td>
                        <td className="px-3 py-3.5 text-right tabular-nums">{won(b.amount)}</td>
                        <td className="px-5 py-3.5">
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="outline" onClick={() => (set(b.id, "취소"), toast(`${b.name}님 예약을 거절했어요.`))}>
                              <X /> 거절
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => {
                                set(b.id, "확정");
                                navigator.clipboard?.writeText(msg(b)).catch(() => {});
                                toast.success(`${b.name}님 예약을 확정했어요`, { description: "안내 문자를 복사했어요. 문자 앱에 붙여 넣어 보내세요.", icon: <Copy className="size-4" /> });
                              }}
                            >
                              <Check /> 확정
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-16 text-center">
                <CheckCircle2 className="mx-auto size-10 text-primary" strokeWidth={1.6} />
                <p className="mt-3 font-semibold">새로 들어온 예약을 모두 확인했어요</p>
                <p className="mt-1 text-sm text-muted-foreground">손님이 예약을 신청하면 여기에 나타납니다.</p>
              </div>
            )}
          </Card>
        )}

        {tab === "roster" && (
          <>
            <div className="no-print scroll-x mb-5 flex gap-1.5 overflow-x-auto">
              {days.map((d) => {
                const on = date === ymd(d);
                return (
                  <button
                    key={ymd(d)}
                    onClick={() => setDate(ymd(d))}
                    className={cn("shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-semibold tabular-nums", on ? "border-foreground bg-foreground text-white" : "bg-white hover:border-foreground/30")}
                  >
                    {md(d)} {wd(d)}
                  </button>
                );
              })}
            </div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">
                {dayLabel(date)} 명단 · 총 {num(people)}명
              </h2>
              <Button variant="outline" size="sm" className="no-print" onClick={() => print()}>
                <Printer /> 명단 인쇄
              </Button>
            </div>
            <div className="grid gap-4 xl:grid-cols-2">
              {PROGRAMS.filter((p) => p.days.includes(dOf(date).getDay())).flatMap((p) =>
                p.times.map((t) => {
                  const rows = dayList.filter((b) => b.kind === "체험" && b.item === p.id && b.time === t);
                  const used = rows.reduce((s, b) => s + b.adults + b.kids, 0);
                  return (
                    <Card key={p.id + t} className="overflow-hidden">
                      <div className="flex items-center gap-3 border-b px-5 py-3.5">
                        <b className="tabular-nums">{t}</b>
                        <span className="font-semibold">{p.name}</span>
                        <span className="ml-auto text-sm tabular-nums text-muted-foreground">
                          {used}/{p.seats}명
                        </span>
                        <span className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                          <span className={cn("block h-full rounded-full", used / p.seats > 0.8 ? "bg-accent" : "bg-primary")} style={{ width: `${(used / p.seats) * 100}%` }} />
                        </span>
                      </div>
                      {rows.length ? (
                        <table className="w-full text-sm">
                          <tbody className="divide-y">
                            {rows.map((b) => (
                              <tr key={b.id}>
                                <td className="px-5 py-2.5 font-semibold">{b.name}</td>
                                <td className="px-2 py-2.5 text-muted-foreground tabular-nums">
                                  어른 {b.adults} · 어린이 {b.kids}
                                </td>
                                <td className="px-2 py-2.5 text-muted-foreground tabular-nums">{b.phone}</td>
                                <td className="px-5 py-2.5 text-right">{b.memo ? <span className="text-accent">{b.memo}</span> : <StatusBadge s={b.status} />}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      ) : (
                        <p className="px-5 py-4 text-sm text-muted-foreground">아직 예약이 없습니다.</p>
                      )}
                    </Card>
                  );
                }),
              )}
              <Card className="overflow-hidden">
                <div className="flex items-center gap-3 border-b px-5 py-3.5">
                  <BedDouble className="size-4" />
                  <span className="font-semibold">숙박</span>
                </div>
                <table className="w-full text-sm">
                  <tbody className="divide-y">
                    {ROOMS.map((r) => {
                      const b = list.find((x) => x.kind === "숙박" && x.item === r.id && x.status !== "취소" && roomTaken([x], r.id, date, 1));
                      return (
                        <tr key={r.id}>
                          <td className="px-5 py-2.5 font-semibold">{r.name}</td>
                          <td className="px-2 py-2.5">{b ? `${b.name} · ${b.adults}명` : <span className="text-muted-foreground">빈 방</span>}</td>
                          <td className="px-2 py-2.5 text-muted-foreground tabular-nums">{b?.phone ?? ""}</td>
                          <td className="px-5 py-2.5 text-right">{b && <StatusBadge s={b.status} />}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </Card>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
