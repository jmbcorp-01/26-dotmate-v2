import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Logo } from "../shared/ui/logo";
import { BedDouble, Check, ClipboardList, Copy, Globe, MessageSquareText, Minus, Plus, Wand2, X } from "lucide-react";
import { dayOffset, useHashRoute, useStored, wd, won, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, DateChips, Segmented, Stat, TD, TH, THead, Toast, Wrap } from "../shared/ui/layout";
import hero from "./img/hero.webp";
import room from "./img/room.webp";
import tea from "./img/tea.webp";
import meal from "./img/meal.webp";
import walk from "./img/walk.webp";
import { PROGS, ROOMS, seedBookings, type Booking, type Prog } from "./data";

const IMG = { tea, meal, walk };
type Lang = "ko" | "en";
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dl = (s: string, lang: Lang = "ko") => {
  const d = parse(s);
  return lang === "en" ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", weekday: "short" }) : `${d.getMonth() + 1}월 ${d.getDate()}일(${wd(d)})`;
};
const live = (b: Booking) => b.status === "확정";
const used = (bs: Booking[], prog: string, date: string) => bs.filter((b) => b.prog === prog && b.date === date && live(b)).reduce((a, b) => a + b.people, 0);

const T = {
  ko: { book: "예약하기", programs: "프로그램", schedule: "하루 일정", tag: "산속 작은 절에서 하룻밤", sub: "새벽 예불, 숲길, 한 그릇 공양. 아무것도 하지 않아도 괜찮습니다.", pick: "날짜", people: "인원", left: "자리", full: "마감", who: "함께 오는 사람", name: "대표자 이름", phone: "연락처", email: "이메일", country: "국적", diet: "음식 제한", pay: "결제하고 예약", per: "1인", total: "합계", done: "예약이 확정되었습니다", doneSub: "입재 하루 전에 오시는 길과 준비물을 보내 드립니다.", room: "숙소", roomSub: "온돌방에 요와 이불을 깔고 잡니다. 2·4인실과 개인실, 단체실이 있습니다." },
  en: { book: "Book", programs: "Programs", schedule: "A day here", tag: "A night at a small mountain temple", sub: "Dawn chanting, a forest path, a simple meal. Doing nothing is fine too.", pick: "Date", people: "Guests", left: "left", full: "Full", who: "Traveling as", name: "Lead guest name", phone: "Phone", email: "Email", country: "Country", diet: "Dietary needs", pay: "Pay and book", per: "per person", total: "Total", done: "Your stay is confirmed", doneSub: "We'll email directions and what to bring the day before.", room: "Rooms", roomSub: "You sleep on the heated ondol floor with Korean bedding. Shared, private and group rooms." },
};
const GROUP_EN: Record<Booking["group"], string> = { 혼자: "Solo", "가족·연인": "Family / couple", 친구: "Friends", 단체: "Group" };

export default function App() {
  const [route, go] = useHashRoute("home");
  const [bookings, setBookings, reset] = useStored<Booking[]>("solhyang:bookings:v1", seedBookings);
  const [lang, setLang] = useStored<Lang>("solhyang:lang:v1", () => "ko");
  const [seg, arg] = route.split("/");
  useEffect(() => { window.scrollTo(0, 0); }, [seg]);
  return (
    <>
      <Toast />
      {seg === "admin" ? <Admin tab={arg || "rooms"} bookings={bookings} setBookings={setBookings} reset={() => (reset(), toast("처음 데이터로 되돌렸습니다."))} /> : <Site go={go} lang={lang} setLang={setLang} bookings={bookings} setBookings={setBookings} />}
    </>
  );
}

/* ───────────────────────── 예약 사이트 ───────────────────────── */

function Site({ go, lang, setLang, bookings, setBookings }: { go: (r: string) => void; lang: Lang; setLang: (l: Lang) => void; bookings: Booking[]; setBookings: (f: (p: Booking[]) => Booking[]) => void }) {
  const t = T[lang];
  const [prog, setProg] = useState("rest");
  const p = PROGS.find((x) => x.id === prog)!;
  const days = useMemo(() => Array.from({ length: 28 }, (_, i) => dayOffset(i + 1)).filter((d) => p.days.includes(d.getDay())), [p]);
  const [date, setDate] = useState("");
  const [people, setPeople] = useState(2);
  const [group, setGroup] = useState<Booking["group"]>("가족·연인");
  const [form, setForm] = useState(false);
  const [done, setDone] = useState<Booking | null>(null);
  useEffect(() => {
    const first = days.find((d) => used(bookings, p.id, ymd(d)) + people <= p.cap);
    setDate(first ? ymd(first) : ymd(days[0]));
  }, [prog]); // eslint-disable-line
  const left = date ? p.cap - used(bookings, p.id, date) : 0;
  const sched = lang === "ko"
    ? [["14:00", "입재, 절 둘러보기"], ["17:30", "저녁 공양"], ["18:30", "저녁 예불"], ["19:30", "스님과 차담"], ["21:00", "잠자리"], ["04:00", "새벽 예불"], ["06:00", "아침 공양"], ["07:00", "숲길 걷기"], ["11:00", "회향"]]
    : [["14:00", "Check-in, temple tour"], ["17:30", "Dinner"], ["18:30", "Evening chanting"], ["19:30", "Tea with a monk"], ["21:00", "Lights out"], ["04:00", "Dawn chanting"], ["06:00", "Breakfast"], ["07:00", "Forest walk"], ["11:00", "Check-out"]];
  return (
    <div className="min-h-dvh">
      <header className="absolute inset-x-0 top-0 z-30">
        <Wrap className="flex h-16 items-center gap-4 text-white">
          <button onClick={() => go("home")} className="cursor-pointer">
            <Logo v="roof" label={lang === "ko" ? "솔향사 템플스테이" : "Solhyangsa Templestay"} className="size-9 text-white" />
          </button>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={() => setLang(lang === "ko" ? "en" : "ko")} className="flex cursor-pointer items-center gap-1.5 rounded-full border border-white/40 px-3 py-1.5 text-[13px] font-semibold hover:bg-white/10">
              <Globe className="size-3.5" /> {lang === "ko" ? "English" : "한국어"}
            </button>
            <Button size="sm" className="bg-white text-primary hover:bg-white/90" onClick={() => document.getElementById("book")?.scrollIntoView({ behavior: "smooth" })}>
              {t.book}
            </Button>
          </div>
        </Wrap>
      </header>
      <section className="relative">
        <img src={hero} alt="" className="h-[86vh] min-h-[520px] w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/10 to-black/55" />
        <Wrap className="absolute inset-x-0 bottom-0 pb-14 text-white">
          <h1 className="max-w-2xl text-[36px] leading-tight font-bold sm:text-[54px]">{t.tag}</h1>
          <p className="mt-4 max-w-lg text-[16px] text-white/85">{t.sub}</p>
        </Wrap>
      </section>

      <Wrap className="pt-16">
        <h2 className="text-[24px] font-bold">{t.programs}</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {PROGS.map((x) => (
            <button key={x.id} onClick={() => (setProg(x.id), document.getElementById("book")?.scrollIntoView({ behavior: "smooth" }))} className={cn("cursor-pointer overflow-hidden rounded-xl border bg-card text-left transition-shadow hover:shadow-md", prog === x.id && "ring-2 ring-primary")}>
              <img src={IMG[x.img]} alt="" className="aspect-[4/3] w-full object-cover" />
              <div className="p-5">
                <p className="text-[18px] font-bold">{lang === "ko" ? x.ko : x.en}</p>
                <p className="mt-1.5 text-[14px] leading-relaxed text-foreground/75">{lang === "ko" ? x.koDesc : x.enDesc}</p>
                <p className="mt-4 text-[15px] font-semibold">
                  {won(x.price)} <span className="text-[13px] font-normal text-muted-foreground">/ {t.per}</span>
                </p>
              </div>
            </button>
          ))}
        </div>
      </Wrap>

      <Wrap className="grid gap-10 pt-20 lg:grid-cols-[minmax(0,1fr)_420px]" id="book">
        <div>
          <h2 className="text-[24px] font-bold">{t.schedule}</h2>
          <ol className="mt-6 border-l border-primary/30 pl-6">
            {sched.map(([h, s], i) => (
              <li key={i} className={cn("relative pb-5", i === 5 && "mt-3 border-t border-dashed pt-5")}>
                <span className="absolute top-1.5 -left-[29px] size-2.5 rounded-full bg-primary" />
                <span className="inline-block w-16 font-semibold tabular-nums">{h}</span>
                <span className="text-foreground/80">{s}</span>
              </li>
            ))}
          </ol>
          <div className="mt-6 grid gap-5 sm:grid-cols-[200px_minmax(0,1fr)]">
            <img src={room} alt="" className="aspect-[4/3] w-full rounded-lg object-cover" />
            <div>
              <p className="font-bold">{t.room}</p>
              <p className="mt-1 text-[14px] leading-relaxed text-foreground/75">{t.roomSub}</p>
            </div>
          </div>
        </div>
        <Card className="h-fit p-6 lg:sticky lg:top-6">
          <Segmented value={prog} onChange={setProg} options={PROGS.map((x) => ({ v: x.id, label: lang === "ko" ? x.ko.split(" ")[0] : x.en.split(" ·")[0] }))} />
          <p className="mt-5 mb-2 text-[13px] font-medium">{t.pick}</p>
          <DateChips days={days} value={date} onChange={setDate} disabled={(d) => used(bookings, p.id, ymd(d)) + 1 > p.cap} sub={(d) => { const l = p.cap - used(bookings, p.id, ymd(d)); return l <= 0 ? t.full : `${l}${lang === "ko" ? "자리" : " " + t.left}`; }} />
          <div className="mt-5 flex items-center justify-between rounded-lg border px-4 py-2.5">
            <span className="text-[14px]">{t.people}</span>
            <div className="flex items-center gap-3">
              <button aria-label="-" disabled={people <= 1} onClick={() => setPeople(people - 1)} className="grid size-8 cursor-pointer place-items-center rounded-full border disabled:opacity-30">
                <Minus className="size-3.5" />
              </button>
              <span className="w-5 text-center tabular-nums">{people}</span>
              <button aria-label="+" disabled={people >= Math.min(12, left)} onClick={() => setPeople(people + 1)} className="grid size-8 cursor-pointer place-items-center rounded-full border disabled:opacity-30">
                <Plus className="size-3.5" />
              </button>
            </div>
          </div>
          <div className="mt-5 flex items-end justify-between border-t pt-4">
            <span className="text-[14px] text-muted-foreground">
              {won(p.price)} × {people}
            </span>
            <b className="text-[22px] tabular-nums">{won(p.price * people)}</b>
          </div>
          <Button size="lg" className="mt-4 w-full" disabled={left < people} onClick={() => setForm(true)}>
            {t.book}
          </Button>
          <p className="mt-2 text-center text-[12px] text-muted-foreground">{lang === "ko" ? "입재 3일 전까지 전액 환불" : "Full refund up to 3 days before"}</p>
        </Card>
      </Wrap>
      <footer className="mt-24 border-t py-10 text-[13px] text-muted-foreground">
        <Wrap className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <b className="text-foreground">{lang === "ko" ? "솔향사 템플스테이" : "Solhyangsa Templestay"}</b>
          <span>{lang === "ko" ? "템플스테이 사무실 09:00–18:00" : "Office 9 a.m.–6 p.m. (KST)"}</span>
          <button onClick={() => go("admin")} className="ml-auto cursor-pointer hover:text-foreground">
            {lang === "ko" ? "사무실 화면" : "Staff"}
          </button>
        </Wrap>
      </footer>

      <Sheet open={form} onOpenChange={setForm} title={`${lang === "ko" ? p.ko : p.en} · ${date ? dl(date, lang) : ""}`}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const b: Booking = { id: "B" + (5000 + Math.floor(Math.random() * 900)), prog: p.id, date, name: String(f.get("name")), country: String(f.get("country") || (lang === "ko" ? "한국" : "")), people, group, gender: group === "가족·연인" ? "혼성" : (String(f.get("gender")) as "여" | "남"), phone: String(f.get("phone")), diet: String(f.get("diet") || "") || undefined, status: "확정" };
            setBookings((bs) => [...bs, b]);
            setForm(false);
            setDone(b);
          }}
          className="space-y-4"
        >
          <div>
            <p className="mb-1.5 text-[13px] font-medium">{t.who}</p>
            <Segmented value={group} onChange={setGroup} options={(["혼자", "가족·연인", "친구", "단체"] as const).map((v) => ({ v, label: lang === "ko" ? v : GROUP_EN[v] }))} />
          </div>
          {group !== "가족·연인" && (
            <div className="flex gap-4 text-[14px]">
              {[
                ["여", lang === "ko" ? "여성" : "Women"],
                ["남", lang === "ko" ? "남성" : "Men"],
              ].map(([v, l]) => (
                <label key={v} className="flex items-center gap-1.5">
                  <input type="radio" name="gender" value={v} defaultChecked={v === "여"} className="accent-[var(--primary)]" /> {l}
                </label>
              ))}
              <span className="text-[12px] text-muted-foreground">{lang === "ko" ? "방 배정에 씁니다" : "for room assignment"}</span>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t.name}>
              <Input name="name" required />
            </Field>
            <Field label={t.phone}>
              <Input name="phone" required inputMode="tel" />
            </Field>
          </div>
          {lang === "en" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t.email}>
                <Input name="email" type="email" required />
              </Field>
              <Field label={t.country}>
                <Input name="country" required />
              </Field>
            </div>
          )}
          <Field label={t.diet}>
            <Input name="diet" placeholder={lang === "ko" ? "예: 견과류 알레르기" : "e.g. nut allergy, no garlic"} />
          </Field>
          <Button type="submit" size="lg" className="w-full">
            {t.pay} · {won(p.price * people)}
          </Button>
        </form>
      </Sheet>
      <Sheet open={!!done} onOpenChange={(v) => !v && setDone(null)} title={t.done}>
        {done && (
          <div className="text-[15px]">
            <div className="rounded-lg bg-muted p-4">
              <p className="font-semibold">
                {lang === "ko" ? p.ko : p.en} · {dl(done.date, lang)}
              </p>
              <p className="text-muted-foreground">
                {done.name} · {done.people}
                {lang === "ko" ? "명" : " guests"} · {done.id}
              </p>
            </div>
            <p className="mt-4 text-foreground/80">{t.doneSub}</p>
            <Button className="mt-5 w-full" onClick={() => setDone(null)}>
              OK
            </Button>
          </div>
        )}
      </Sheet>
    </div>
  );
}

/* ───────────────────────── 사무실 ───────────────────────── */

type AdminProps = { tab: string; bookings: Booking[]; setBookings: (f: Booking[] | ((p: Booking[]) => Booking[])) => void; reset: () => void };

function Admin(p: AdminProps) {
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => dayOffset(i)), []);
  const [date, setDate] = useState(ymd(days[0]));
  const night = p.bookings.filter((b) => b.date === date && live(b) && PROGS.find((x) => x.id === b.prog)!.nights > 0);
  const nav = [
    { id: "rooms", label: "방 배정", icon: BedDouble, badge: night.filter((b) => !b.room).length },
    { id: "list", label: "참가자 명단", icon: ClipboardList },
  ];
  return (
    <AdminShell brand="솔향사" logo="roof" sub="템플스테이 사무실" nav={nav} active={p.tab} base="admin" onReset={p.reset} title={p.tab === "list" ? "참가자 명단" : "방 배정"} actions={<Button size="sm" variant="outline" onClick={() => (location.hash = "/home")}>예약 사이트</Button>}>
      <DateChips
        days={days}
        value={date}
        onChange={setDate}
        sub={(d) => {
          const n = p.bookings.filter((b) => b.date === ymd(d) && live(b)).reduce((a, b) => a + b.people, 0);
          return n ? `${n}명` : "—";
        }}
      />
      <div className="mt-5">{p.tab === "list" ? <List {...p} date={date} /> : <Rooms {...p} date={date} night={night} />}</div>
    </AdminShell>
  );
}

function fits(bs: Booking[], b: Booking, roomId: string) {
  const r = ROOMS.find((x) => x.id === roomId)!;
  const inRoom = bs.filter((x) => x.room === roomId && x.id !== b.id);
  const n = inRoom.reduce((a, x) => a + x.people, 0);
  if (n + b.people > r.cap) return "자리가 모자랍니다";
  if (inRoom.length && (b.gender === "혼성" || inRoom.some((x) => x.gender !== b.gender))) return "다른 일행과 성별이 달라 같은 방을 쓸 수 없습니다";
  return null;
}

function Rooms({ bookings, setBookings, date, night }: AdminProps & { date: string; night: Booking[] }) {
  const [sel, setSel] = useState<string | null>(null);
  const waiting = night.filter((b) => !b.room).sort((a, b) => b.people - a.people);
  const assign = (bid: string, rid?: string) => setBookings((bs) => bs.map((x) => (x.id === bid ? { ...x, room: rid } : x)));
  const auto = () => {
    let cur = [...night];
    let n = 0;
    const order = cur.filter((b) => !b.room).sort((a, b) => b.people - a.people);
    for (const b of order) {
      const cands = ROOMS.filter((r) => r.cap >= b.people && !fits(cur, b, r.id))
        .map((r) => ({ r, free: r.cap - cur.filter((x) => x.room === r.id).reduce((a, x) => a + x.people, 0) }))
        .sort((a, c) => a.free - b.people - (c.free - b.people) || a.r.cap - c.r.cap);
      const pick = cands[0];
      if (pick) {
        cur = cur.map((x) => (x.id === b.id ? { ...x, room: pick.r.id } : x));
        n++;
      }
    }
    const map = new Map(cur.map((x) => [x.id, x.room]));
    setBookings((bs) => bs.map((x) => (map.has(x.id) ? { ...x, room: map.get(x.id) } : x)));
    toast.success(n === order.length ? `${n}팀을 모두 배정했습니다.` : `${n}팀을 배정했습니다. ${order.length - n}팀은 직접 정해 주세요.`);
  };
  const total = night.reduce((a, b) => a + b.people, 0);
  const beds = ROOMS.reduce((a, r) => a + r.cap, 0);
  const selB = night.find((b) => b.id === sel);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={`${dl(date)} 숙박`} value={`${total}명`} sub={`${night.length}팀`} />
        <Stat label="침상" value={`${total} / ${beds}`} sub={`${Math.round((total / beds) * 100)}% 사용`} />
        <Stat label="배정 전" value={`${waiting.length}팀`} alert={waiting.length > 0} />
        <Stat label="외국인" value={`${night.filter((b) => b.country !== "한국").reduce((a, b) => a + b.people, 0)}명`} sub="영문 안내 필요" />
      </div>
      <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card className="h-fit p-4">
          <div className="mb-3 flex items-center justify-between">
            <b className="text-[15px]">배정 전 {waiting.length}팀</b>
            <Button size="sm" onClick={auto} disabled={!waiting.length}>
              <Wand2 /> 자동 배정
            </Button>
          </div>
          {waiting.length === 0 && <p className="rounded-md bg-muted p-4 text-center text-[13px] text-muted-foreground">모두 배정했습니다.</p>}
          <ul className="space-y-2">
            {waiting.map((b) => (
              <li key={b.id}>
                <GuestChip b={b} on={sel === b.id} onClick={() => setSel(sel === b.id ? null : b.id)} />
              </li>
            ))}
          </ul>
          {selB && !selB.room && <p className="mt-3 text-[12px] text-primary">{selB.name} 일행을 넣을 방을 오른쪽에서 누르세요.</p>}
        </Card>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {ROOMS.map((r) => {
            const inRoom = night.filter((b) => b.room === r.id);
            const n = inRoom.reduce((a, b) => a + b.people, 0);
            const why = selB ? fits(night, selB, r.id) : null;
            const can = selB && !selB.room && !why;
            return (
              <Card
                key={r.id}
                onClick={() => {
                  if (!selB || selB.room) return;
                  if (why) return toast.error(why);
                  assign(selB.id, r.id);
                  setSel(null);
                }}
                className={cn("p-4 transition-colors", selB && !selB.room && (can ? "cursor-pointer ring-2 ring-primary/60 hover:bg-primary/5" : "opacity-50"))}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{r.name}</p>
                    <p className="text-[12px] text-muted-foreground">{r.kind}</p>
                  </div>
                  <span className="text-[13px] tabular-nums">
                    {n}/{r.cap}
                  </span>
                </div>
                <div className="mt-2 flex gap-1">
                  {Array.from({ length: r.cap }, (_, i) => (
                    <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < n ? "bg-primary" : "bg-muted")} />
                  ))}
                </div>
                <ul className="mt-3 space-y-1.5">
                  {inRoom.map((b) => (
                    <li key={b.id} className="flex items-center gap-2 rounded-md bg-muted px-2.5 py-1.5 text-[13px]">
                      <span className="flex-1 truncate">
                        {b.name} · {b.people}명 <span className="text-muted-foreground">{b.gender}</span>
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          assign(b.id, undefined);
                        }}
                        aria-label="배정 취소"
                        className="cursor-pointer text-muted-foreground hover:text-foreground"
                      >
                        <X className="size-3.5" />
                      </button>
                    </li>
                  ))}
                  {inRoom.length === 0 && <li className="text-[12px] text-muted-foreground">비어 있음</li>}
                </ul>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function GuestChip({ b, on, onClick }: { b: Booking; on: boolean; onClick: () => void }) {
  const p = PROGS.find((x) => x.id === b.prog)!;
  return (
    <button onClick={onClick} className={cn("w-full cursor-pointer rounded-lg border p-3 text-left", on ? "border-primary bg-primary/5" : "hover:border-foreground/30")}>
      <div className="flex items-center justify-between">
        <b className="text-[14px]">{b.name}</b>
        <span className="text-[13px] tabular-nums">{b.people}명</span>
      </div>
      <p className="mt-0.5 text-[12px] text-muted-foreground">
        {p.ko.split(" ")[0]} · {b.group} · {b.gender}
        {b.country !== "한국" && ` · ${b.country}`}
      </p>
    </button>
  );
}

function List({ bookings, setBookings, date }: AdminProps & { date: string }) {
  const [lang, setLang] = useState<Lang>("ko");
  const [msg, setMsg] = useState(false);
  const list = bookings.filter((b) => b.date === date).sort((a, b) => a.prog.localeCompare(b.prog));
  const liveList = list.filter(live);
  const diet = liveList.filter((b) => b.diet);
  const text =
    lang === "ko"
      ? `[솔향사 템플스테이] ${dl(date)} 입재 안내\n오후 2시까지 종무소 앞으로 와 주세요. 수련복은 절에서 드립니다.\n준비물: 세면도구, 편한 양말, 개인 물병\n주차: 일주문 옆 주차장 (무료)\n문의 033-000-0000`
      : `[Solhyangsa Templestay] Check-in on ${dl(date, "en")}\nPlease arrive at the temple office by 2 p.m. Temple clothes are provided.\nBring: toiletries, socks, a water bottle.\nFrom Seoul: express bus to the town terminal, then taxi (15 min).\nQuestions: +82 33-000-0000`;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="참가자" value={`${liveList.reduce((a, b) => a + b.people, 0)}명`} sub={`${liveList.length}팀`} />
        <Stat label="음식 제한" value={`${diet.length}팀`} sub={diet.map((b) => b.diet).filter((v, i, a) => a.indexOf(v) === i).join(", ") || "없음"} />
        <Stat label="외국인" value={`${liveList.filter((b) => b.country !== "한국").length}팀`} />
        <Card className="flex items-center justify-center p-4">
          <Button className="w-full" onClick={() => setMsg(true)}>
            <MessageSquareText /> 입재 안내 보내기
          </Button>
        </Card>
      </div>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-[14px]">
            <THead>
              <TH>예약번호</TH>
              <TH>프로그램</TH>
              <TH>대표자</TH>
              <TH>국적</TH>
              <TH r>인원</TH>
              <TH>구성</TH>
              <TH>방</TH>
              <TH>음식</TH>
              <TH />
            </THead>
            <tbody>
              {list.map((b) => (
                <tr key={b.id} className={cn("border-t", !live(b) && "text-muted-foreground line-through")}>
                  <TD className="tabular-nums">{b.id}</TD>
                  <TD>{PROGS.find((x) => x.id === b.prog)!.ko}</TD>
                  <TD className="font-medium">{b.name}</TD>
                  <TD>{b.country}</TD>
                  <TD r className="tabular-nums">
                    {b.people}
                  </TD>
                  <TD className="text-muted-foreground">
                    {b.group} · {b.gender}
                  </TD>
                  <TD>{b.room ? ROOMS.find((r) => r.id === b.room)!.name : PROGS.find((x) => x.id === b.prog)!.nights ? <Badge tone="warn">배정 전</Badge> : "—"}</TD>
                  <TD>{b.diet ? <Badge tone="danger">{b.diet}</Badge> : ""}</TD>
                  <TD r>
                    {live(b) && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setBookings((bs) => bs.map((x) => (x.id === b.id ? { ...x, status: "취소", room: undefined } : x)));
                          toast(`${b.name} 예약을 취소하고 환불을 요청했습니다.`);
                        }}
                      >
                        취소
                      </Button>
                    )}
                  </TD>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Sheet open={msg} onOpenChange={setMsg} title="입재 안내 문자">
        <Segmented
          value={lang}
          onChange={setLang}
          options={[
            { v: "ko", label: `한국어 ${liveList.filter((b) => b.country === "한국").length}팀` },
            { v: "en", label: `English ${liveList.filter((b) => b.country !== "한국").length}팀` },
          ]}
        />
        <pre className="mt-4 rounded-lg bg-muted p-4 font-sans text-[14px] leading-relaxed whitespace-pre-wrap">{text}</pre>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            onClick={() => {
              navigator.clipboard?.writeText(text);
              toast("복사했습니다.");
            }}
          >
            <Copy /> 복사
          </Button>
          <Button
            onClick={() => {
              setMsg(false);
              toast.success(`${liveList.filter((b) => (lang === "ko" ? b.country === "한국" : b.country !== "한국")).length}팀에 보냈습니다.`);
            }}
          >
            <Check /> 보내기
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

