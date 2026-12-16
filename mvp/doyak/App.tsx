import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Building2, CalendarClock, CalendarDays, Check, Clock, LayoutDashboard, Megaphone, Search, Users, X } from "lucide-react";
import { dayOffset, md, useHashRoute, useStored, wd, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, DateChips, Segmented, selectCls, Stat, TD, TH, THead, Toast, Wrap } from "../shared/ui/layout";
import { hero, ME, MONTH_QUOTA, OPEN, ROOMS, seedBookings, seedPrograms, slotLabel, SLOTS, TENANTS, UNITS_TOTAL, type Booking, type Program } from "./data";

const tname = (id: string) => TENANTS.find((t) => t.id === id)?.name ?? "";
const dl = (d: Date) => `${d.getMonth() + 1}월 ${d.getDate()}일(${wd(d)})`;
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const hours = (b: Booking) => (b.end - b.start) / 2;
const nowSlot = () => {
  const n = new Date();
  return (n.getHours() - OPEN) * 2 + (n.getMinutes() >= 30 ? 1 : 0);
};
const live = (b: Booking) => b.status === "확정" || b.status === "승인 대기";

export default function App() {
  const [route, go] = useHashRoute("book");
  const [bookings, setBookings, r1] = useStored<Booking[]>("doyak:bookings:v3", seedBookings);
  const [programs, setPrograms, r2] = useStored<Program[]>("doyak:programs:v3", seedPrograms);
  const [seg, arg] = route.split("/");
  useEffect(() => window.scrollTo(0, 0), [seg, arg]);
  return (
    <>
      <Toast />
      {seg === "admin" ? (
        <Admin tab={arg || "home"} bookings={bookings} setBookings={setBookings} programs={programs} reset={() => (r1(), r2(), toast("처음 데이터로 되돌렸습니다."))} />
      ) : (
        <Portal seg={seg} go={go} bookings={bookings} setBookings={setBookings} programs={programs} setPrograms={setPrograms} />
      )}
    </>
  );
}

/* ───────────────────────── 입주사 포털 ───────────────────────── */

type PortalProps = {
  seg: string;
  go: (r: string) => void;
  bookings: Booking[];
  setBookings: (f: Booking[] | ((p: Booking[]) => Booking[])) => void;
  programs: Program[];
  setPrograms: (f: Program[] | ((p: Program[]) => Program[])) => void;
};

function Portal(p: PortalProps) {
  const nav = [
    ["book", "공간 예약"],
    ["programs", "프로그램"],
    ["companies", "입주사"],
    ["mine", "우리 회사"],
  ];
  const seg = nav.some(([id]) => id === p.seg) ? p.seg : "book";
  return (
    <div className="min-h-dvh bg-[#fafaf9]">
      <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur">
        <Wrap className="flex h-16 items-center gap-6">
          <button onClick={() => p.go("book")} className="flex cursor-pointer items-center gap-2">
            <span className="grid size-8 place-items-center rounded-[9px] bg-primary">
              <svg viewBox="0 0 20 20" className="size-4 fill-white">
                <path d="M3 15 10 4l7 11h-4l-3-5-3 5z" />
              </svg>
            </span>
            <b className="text-[16px]">도약스테이션</b>
          </button>
          <nav className="hidden gap-1 md:flex">
            {nav.map(([id, l]) => (
              <button key={id} onClick={() => p.go(id)} className={cn("cursor-pointer rounded-lg px-3 py-1.5 text-[14px] font-semibold", seg === id ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}>
                {l}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2.5">
            <span className="hidden text-right leading-tight sm:block">
              <b className="block text-[13px]">{ME.name}</b>
              <span className="text-[12px] text-muted-foreground">{ME.unit}</span>
            </span>
            <span className="grid size-9 place-items-center rounded-full bg-[#1c1917] text-[13px] font-bold text-white">{ME.name[0]}</span>
          </div>
        </Wrap>
        <Wrap className="scroll-x flex gap-1 pb-2 md:hidden">
          {nav.map(([id, l]) => (
            <button key={id} onClick={() => p.go(id)} className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold", seg === id ? "bg-foreground text-white" : "bg-muted text-muted-foreground")}>
              {l}
            </button>
          ))}
        </Wrap>
      </header>
      {seg === "programs" ? <Programs {...p} /> : seg === "companies" ? <Companies /> : seg === "mine" ? <Mine {...p} /> : <Book {...p} />}
      <footer className="mt-20 border-t bg-white py-8 text-[13px] text-muted-foreground">
        <Wrap className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <b className="text-foreground">도약스테이션</b>
          <span>평일 09:00–22:00 · 토 10:00–18:00</span>
          <span>매니저 데스크 3층 입구</span>
          <button onClick={() => p.go("admin")} className="ml-auto cursor-pointer hover:text-foreground">
            매니저 화면
          </button>
        </Wrap>
      </footer>
    </div>
  );
}

function useMonthHours(bookings: Booking[], tid: string) {
  const ym = ymd(new Date()).slice(0, 7);
  return bookings.filter((b) => b.tid === tid && live(b) && b.date.startsWith(ym)).reduce((s, b) => s + hours(b), 0);
}

function Book({ bookings, setBookings }: PortalProps) {
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => dayOffset(i)).filter((d) => d.getDay() !== 0), []);
  const [date, setDate] = useState(ymd(days[0]));
  const [pick, setPick] = useState<{ room: string; start: number } | null>(null);
  const used = useMonthHours(bookings, ME.id);
  const today = date === ymd(new Date());
  const cut = today ? nowSlot() : -1;
  const dayB = bookings.filter((b) => b.date === date && b.status !== "반려");
  return (
    <>
      <section className="relative overflow-hidden bg-[#1c1917] text-white">
        <img src={hero} alt="" className="absolute inset-0 size-full object-cover opacity-35" />
        <Wrap className="relative flex flex-wrap items-end justify-between gap-6 py-10">
          <div>
            <p className="text-[14px] text-white/70">{ME.name}님, 안녕하세요</p>
            <h1 className="mt-1 text-[30px] font-bold">공간 예약</h1>
          </div>
          <div className="w-full max-w-xs rounded-xl bg-white/10 p-4 backdrop-blur">
            <div className="flex justify-between text-[13px]">
              <span className="text-white/75">이번 달 회의실 사용</span>
              <b className="tabular-nums">
                {used} / {MONTH_QUOTA}시간
              </b>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (used / MONTH_QUOTA) * 100)}%` }} />
            </div>
          </div>
        </Wrap>
      </section>
      <Wrap className="pt-6">
        <DateChips days={days} value={date} onChange={setDate} />
        <Card className="mt-5 overflow-hidden">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b px-5 py-3 text-[13px] text-muted-foreground">
            <b className="text-[15px] text-foreground">{dl(parse(date))}</b>
            <span className="flex items-center gap-1.5">
              <i className="size-3 rounded-[3px] border bg-white" /> 예약 가능
            </span>
            <span className="flex items-center gap-1.5">
              <i className="size-3 rounded-[3px] bg-[#e7e5e4]" /> 다른 팀
            </span>
            <span className="flex items-center gap-1.5">
              <i className="size-3 rounded-[3px] bg-primary" /> 우리 회사
            </span>
            <span className="ml-auto">빈칸을 누르면 그 시간부터 예약합니다</span>
          </div>
          <div className="overflow-x-auto">
            <div className="min-w-[1080px]">
              <div className="grid grid-cols-[150px_minmax(0,1fr)] border-b bg-muted/60">
                <span />
                <div className="grid" style={{ gridTemplateColumns: `repeat(${SLOTS / 2}, minmax(0,1fr))` }}>
                  {Array.from({ length: SLOTS / 2 }, (_, h) => (
                    <span key={h} className="border-l py-2 pl-1.5 text-[11px] text-muted-foreground tabular-nums">
                      {OPEN + h}
                    </span>
                  ))}
                </div>
              </div>
              {ROOMS.map((rm) => {
                const rb = dayB.filter((b) => b.room === rm.id);
                return (
                  <div key={rm.id} className="grid grid-cols-[150px_minmax(0,1fr)] border-b last:border-b-0">
                    <div className="flex items-center gap-2.5 px-3 py-2">
                      <img src={rm.img} alt="" className="size-10 rounded-md object-cover" />
                      <div className="leading-tight">
                        <p className="text-[14px] font-semibold">{rm.name}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {rm.seats}인{rm.approval && " · 승인제"}
                        </p>
                      </div>
                    </div>
                    <div className="relative h-14">
                      <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${SLOTS}, minmax(0,1fr))` }}>
                        {Array.from({ length: SLOTS }, (_, s) => {
                          const taken = rb.some((b) => s >= b.start && s < b.end);
                          const past = s <= cut;
                          return (
                            <button
                              key={s}
                              disabled={taken || past}
                              onClick={() => setPick({ room: rm.id, start: s })}
                              aria-label={`${rm.name} ${slotLabel(s)}`}
                              className={cn("border-l", s % 2 ? "border-dashed border-border/70" : "border-border", past ? "bg-[repeating-linear-gradient(135deg,#f5f5f4_0_4px,#fff_4px_8px)]" : !taken && "cursor-pointer hover:bg-primary/10")}
                            />
                          );
                        })}
                      </div>
                      {rb.map((b) => {
                        const mine = b.tid === ME.id;
                        return (
                          <div
                            key={b.id}
                            className={cn("pointer-events-none absolute top-1.5 bottom-1.5 overflow-hidden rounded-md px-2 py-1 text-[11px] leading-tight", mine ? "bg-primary text-white" : "bg-[#e7e5e4] text-foreground/75")}
                            style={{ left: `calc(${(b.start / SLOTS) * 100}% + 2px)`, width: `calc(${((b.end - b.start) / SLOTS) * 100}% - 4px)` }}
                          >
                            <b className="block truncate">{mine ? b.title : tname(b.tid)}</b>
                            <span className="opacity-80">
                              {slotLabel(b.start)}–{slotLabel(b.end)}
                              {b.status === "승인 대기" && " · 승인 대기"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ROOMS.map((rm) => (
            <Card key={rm.id} className="overflow-hidden">
              <img src={rm.img} alt="" className="aspect-[16/9] w-full object-cover" />
              <div className="p-4">
                <p className="font-semibold">{rm.name}</p>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  {rm.floor} · {rm.seats}인 · {rm.gear}
                </p>
                {rm.approval && <p className="mt-2 text-[12px] text-primary">매니저 승인 후 확정됩니다</p>}
              </div>
            </Card>
          ))}
        </div>
      </Wrap>
      <BookSheet pick={pick} date={date} close={() => setPick(null)} bookings={bookings} setBookings={setBookings} used={used} />
    </>
  );
}

function BookSheet({ pick, date, close, bookings, setBookings, used }: { pick: { room: string; start: number } | null; date: string; close: () => void; bookings: Booking[]; setBookings: PortalProps["setBookings"]; used: number }) {
  const [len, setLen] = useState("2");
  const [title, setTitle] = useState("");
  const [people, setPeople] = useState("3");
  useEffect(() => {
    if (pick) (setLen("2"), setTitle(""));
  }, [pick]);
  if (!pick) return <Sheet open={false} onOpenChange={close} title="" children={null} />;
  const rm = ROOMS.find((r) => r.id === pick.room)!;
  const end = Math.min(SLOTS, pick.start + Number(len));
  const clash = bookings.find((b) => b.room === pick.room && b.date === date && live(b) && b.start < end && pick.start < b.end);
  const over = used + (end - pick.start) / 2 > MONTH_QUOTA;
  const tooMany = Number(people) > rm.seats;
  return (
    <Sheet open onOpenChange={(v) => !v && close()} title={`${rm.name} 예약`}>
      <div className="flex items-center gap-3 rounded-lg bg-muted p-3 text-[14px]">
        <CalendarClock className="size-5 text-primary" />
        <div>
          <b>{dl(parse(date))}</b>
          <p className="text-muted-foreground tabular-nums">
            {slotLabel(pick.start)} – {slotLabel(end)} ({(end - pick.start) / 2}시간)
          </p>
        </div>
      </div>
      <div className="mt-4 space-y-4">
        <div>
          <p className="mb-1.5 text-[13px] font-medium">사용 시간</p>
          <Segmented value={len} onChange={setLen} options={["1", "2", "3", "4", "6"].map((v) => ({ v, label: Number(v) / 2 + "시간" }))} />
        </div>
        <Field label="회의 이름" hint="다른 입주사에게는 회사 이름만 보입니다.">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="예: 투자사 미팅" />
        </Field>
        <Field label="인원">
          <select value={people} onChange={(e) => setPeople(e.target.value)} className={cn(selectCls, "w-full")}>
            {Array.from({ length: Math.max(rm.seats, 8) }, (_, i) => (
              <option key={i} value={i + 1}>
                {i + 1}명
              </option>
            ))}
          </select>
        </Field>
        {clash && (
          <p className="rounded-lg bg-red-50 px-3 py-2.5 text-[13px] text-red-700">
            {slotLabel(clash.start)}–{slotLabel(clash.end)}에 {tname(clash.tid)} 예약이 있어 겹칩니다. 시간을 줄여 주세요.
          </p>
        )}
        {!clash && over && <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-[13px] text-amber-800">이번 달 {MONTH_QUOTA}시간을 넘습니다. 남은 시간은 {MONTH_QUOTA - used}시간입니다.</p>}
        {tooMany && <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-[13px] text-amber-800">{rm.name}은 {rm.seats}명까지 들어갑니다.</p>}
        <Button
          size="lg"
          className="w-full"
          disabled={!!clash || over || tooMany}
          onClick={() => {
            setBookings((bs) => [...bs, { id: "b" + Date.now(), room: rm.id, date, start: pick.start, end, tid: ME.id, title: title || "회의", people: Number(people), status: rm.approval ? "승인 대기" : "확정" }]);
            toast.success(rm.approval ? "예약을 신청했습니다. 매니저가 승인하면 알려 드립니다." : `${rm.name} ${slotLabel(pick.start)} 예약이 확정되었습니다.`);
            close();
          }}
        >
          {rm.approval ? "승인 요청" : "예약하기"}
        </Button>
      </div>
    </Sheet>
  );
}

const KIND_TONE = { 특강: "neutral", 멘토링: "primary", IR: "solid", 네트워킹: "neutral" } as const;

function Programs({ programs, setPrograms }: PortalProps) {
  return (
    <Wrap className="pt-10">
      <h1 className="text-[28px] font-bold">프로그램</h1>
      <p className="mt-1 text-[15px] text-muted-foreground">입주사는 모두 무료입니다. 정원이 차면 대기로 받습니다.</p>
      <div className="mt-8 space-y-3">
        {programs.map((pr) => {
          const d = dayOffset(pr.d);
          const joined = pr.joined.includes(ME.id);
          const full = pr.joined.length >= pr.cap;
          return (
            <Card key={pr.id} className="grid gap-4 p-5 sm:grid-cols-[84px_minmax(0,1fr)_auto] sm:items-center">
              <div className="flex items-baseline gap-2 sm:block">
                <p className="text-[26px] leading-none font-bold tabular-nums">{md(d)}</p>
                <p className="text-[13px] text-muted-foreground sm:mt-1">{wd(d)}요일</p>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={KIND_TONE[pr.kind]}>{pr.kind}</Badge>
                  <h3 className="text-[17px] font-semibold">{pr.title}</h3>
                </div>
                <p className="mt-1.5 text-[14px] text-foreground/75">{pr.desc}</p>
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="size-3.5" />
                    {pr.time}
                  </span>
                  <span>{pr.room}</span>
                  <span>{pr.host}</span>
                </p>
              </div>
              <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                <span className="text-[13px] text-muted-foreground tabular-nums">
                  {pr.joined.length} / {pr.cap}명
                </span>
                <Button
                  variant={joined ? "outline" : "default"}
                  onClick={() => {
                    setPrograms((ps) => ps.map((x) => (x.id === pr.id ? { ...x, joined: joined ? x.joined.filter((t) => t !== ME.id) : [...x.joined, ME.id] } : x)));
                    toast.success(joined ? "신청을 취소했습니다." : full ? "대기로 신청했습니다. 자리가 나면 알려 드립니다." : `${pr.title} 신청했습니다.`);
                  }}
                >
                  {joined ? "신청 취소" : full ? "대기 신청" : "신청하기"}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </Wrap>
  );
}

function Companies() {
  const [q, setQ] = useState("");
  const [f, setF] = useState("전체");
  const fields = ["전체", ...Array.from(new Set(TENANTS.map((t) => t.field)))];
  const list = TENANTS.filter((t) => (f === "전체" || t.field === f) && (!q || t.name.includes(q) || t.one.includes(q)));
  return (
    <Wrap className="pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold">입주사</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">
            {TENANTS.length}개 팀이 함께 일하고 있습니다. 협업 제안은 매니저를 통해 연결해 드립니다.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="회사, 하는 일" className="pl-9" />
        </div>
      </div>
      <div className="scroll-x mt-6 flex gap-1.5">
        {fields.map((x) => (
          <button key={x} onClick={() => setF(x)} className={cn("shrink-0 cursor-pointer rounded-full border px-3 py-1.5 text-[13px]", f === x ? "border-foreground bg-foreground text-white" : "bg-white text-muted-foreground hover:text-foreground")}>
            {x}
          </button>
        ))}
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((t) => (
          <Card key={t.id} className="p-5">
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted text-[16px] font-bold">{t.name[0]}</span>
              <div className="min-w-0">
                <p className="font-semibold">
                  {t.name}
                  {t.id === ME.id && <span className="ml-1.5 text-[12px] font-normal text-primary">우리 회사</span>}
                </p>
                <p className="text-[13px] text-muted-foreground">
                  {t.field} · {t.members}명 · {t.unit}
                </p>
              </div>
            </div>
            <p className="mt-3 text-[14px]">{t.one}</p>
            <Button
              size="sm"
              variant="outline"
              className="mt-4"
              onClick={() => toast.success(`${t.name} 대표 ${t.ceo}님께 연결 요청을 전달했습니다.`)}
              disabled={t.id === ME.id}
            >
              연결 요청
            </Button>
          </Card>
        ))}
      </div>
    </Wrap>
  );
}

function Mine({ bookings, setBookings, programs }: PortalProps) {
  const used = useMonthHours(bookings, ME.id);
  const today = ymd(new Date());
  const mine = bookings.filter((b) => b.tid === ME.id).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const up = mine.filter((b) => b.date >= today && b.status !== "반려");
  const past = mine.filter((b) => b.date < today).reverse();
  const myPrograms = programs.filter((p) => p.joined.includes(ME.id));
  const daysLeft = ME.end;
  return (
    <Wrap className="pt-10">
      <h1 className="text-[28px] font-bold">{ME.name}</h1>
      <p className="mt-1 text-[15px] text-muted-foreground">
        {ME.unit} · {ME.members}명 · {ME.stage}단계 보육
      </p>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="이번 달 회의실" value={`${used}시간`} sub={`남은 ${Math.max(0, MONTH_QUOTA - used)}시간`} />
        <Stat label="다가오는 예약" value={`${up.length}건`} />
        <Stat label="신청한 프로그램" value={`${myPrograms.length}개`} />
        <Stat label="입주 계약" value={`D-${daysLeft}`} sub={`${dl(dayOffset(daysLeft))} 종료`} alert={daysLeft < 30} />
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <CardHead title="다가오는 예약" />
          <ul className="mt-3 divide-y">
            {up.length === 0 && <li className="py-6 text-center text-[14px] text-muted-foreground">예약이 없습니다.</li>}
            {up.map((b) => (
              <li key={b.id} className="flex items-center gap-3 py-3">
                <div className="flex-1">
                  <p className="text-[14px] font-semibold">
                    {b.title} <span className="font-normal text-muted-foreground">· {ROOMS.find((r) => r.id === b.room)!.name}</span>
                  </p>
                  <p className="text-[13px] text-muted-foreground tabular-nums">
                    {dl(parse(b.date))} {slotLabel(b.start)}–{slotLabel(b.end)}
                  </p>
                </div>
                {b.status === "승인 대기" && <Badge tone="warn">승인 대기</Badge>}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setBookings((bs) => bs.filter((x) => x.id !== b.id));
                    toast("예약을 취소했습니다.");
                  }}
                >
                  취소
                </Button>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <CardHead title="지난 사용 기록" />
          <ul className="mt-3 divide-y">
            {past.slice(0, 6).map((b) => (
              <li key={b.id} className="flex justify-between py-3 text-[14px]">
                <span>
                  {b.title} · {ROOMS.find((r) => r.id === b.room)!.name}
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {md(parse(b.date))} · {hours(b)}시간
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </Wrap>
  );
}

/* ───────────────────────── 매니저 ───────────────────────── */

type AdminProps = { tab: string; bookings: Booking[]; setBookings: PortalProps["setBookings"]; programs: Program[]; reset: () => void };

function Admin(p: AdminProps) {
  const pending = p.bookings.filter((b) => b.status === "승인 대기").length;
  const nav = [
    { id: "home", label: "오늘", icon: LayoutDashboard },
    { id: "bookings", label: "예약 승인", icon: CalendarDays, badge: pending },
    { id: "tenants", label: "입주사", icon: Building2 },
    { id: "programs", label: "프로그램", icon: Megaphone },
  ];
  const titles: Record<string, string> = { home: "오늘", bookings: "예약 승인", tenants: "입주사", programs: "프로그램" };
  return (
    <AdminShell brand="도약스테이션" sub="센터 운영" nav={nav} active={p.tab} base="admin" onReset={p.reset} title={titles[p.tab] ?? ""} actions={<Button size="sm" variant="outline" onClick={() => (location.hash = "/book")}>입주사 화면</Button>}>
      {p.tab === "bookings" ? <Approvals {...p} /> : p.tab === "tenants" ? <Tenants {...p} /> : p.tab === "programs" ? <AdminPrograms {...p} /> : <Today {...p} />}
    </AdminShell>
  );
}

function Today({ bookings, setBookings, programs }: AdminProps) {
  const today = ymd(new Date());
  const tb = bookings.filter((b) => b.date === today && b.status !== "반려").sort((a, b) => a.start - b.start);
  const ns = nowSlot();
  const week = Array.from({ length: 7 }, (_, i) => dayOffset(i - 6)).filter((d) => d.getDay() !== 0);
  const util = ROOMS.map((rm) => {
    const h = bookings.filter((b) => b.room === rm.id && live(b) && week.some((d) => ymd(d) === b.date)).reduce((s, b) => s + hours(b), 0);
    return { rm, h, rate: h / (week.length * (SLOTS / 2)) };
  });
  const noshow = bookings.filter((b) => b.status === "노쇼").length;
  const ending = TENANTS.filter((t) => t.end <= 30).length;
  const nextProgram = programs[0];
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="입주 호실" value={`${TENANTS.length} / ${UNITS_TOTAL}`} sub={`빈 호실 ${UNITS_TOTAL - TENANTS.length}개`} />
        <Stat label="오늘 예약" value={`${tb.length}건`} sub={`지금 사용 중 ${tb.filter((b) => b.start <= ns && ns < b.end).length}곳`} />
        <Stat label="30일 안 계약 종료" value={`${ending}팀`} sub="연장 상담 필요" alert={ending > 0} />
        <Stat label="최근 2주 노쇼" value={`${noshow}건`} />
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card className="p-5">
          <CardHead title="오늘 예약" sub={dl(new Date())} />
          <ul className="mt-3 divide-y">
            {tb.length === 0 && <li className="py-8 text-center text-[14px] text-muted-foreground">오늘은 예약이 없습니다.</li>}
            {tb.map((b) => {
              const now = b.start <= ns && ns < b.end;
              const done = b.end <= ns;
              return (
                <li key={b.id} className={cn("flex items-center gap-3 py-3", done && "opacity-50")}>
                  <span className="w-24 text-[13px] text-muted-foreground tabular-nums">
                    {slotLabel(b.start)}–{slotLabel(b.end)}
                  </span>
                  <div className="flex-1">
                    <p className="text-[14px] font-semibold">{tname(b.tid)}</p>
                    <p className="text-[12px] text-muted-foreground">
                      {ROOMS.find((r) => r.id === b.room)!.name} · {b.people}명
                    </p>
                  </div>
                  {now && <Badge tone="primary">사용 중</Badge>}
                  {b.status === "승인 대기" && <Badge tone="warn">승인 대기</Badge>}
                  {b.status === "노쇼" && <Badge tone="danger">노쇼</Badge>}
                  {!done && b.status === "확정" && b.start <= ns && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setBookings((bs) => bs.map((x) => (x.id === b.id ? { ...x, status: "노쇼" } : x)));
                        toast(`${tname(b.tid)} 예약을 노쇼로 처리하고 회의실을 풀었습니다.`);
                      }}
                    >
                      노쇼
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
        <div className="space-y-5">
          <Card className="p-5">
            <CardHead title="이번 주 공간 가동률" />
            <div className="mt-4 space-y-3">
              {util.map(({ rm, h, rate }) => (
                <div key={rm.id}>
                  <div className="flex justify-between text-[13px]">
                    <span>{rm.name}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {h}시간 · {Math.round(rate * 100)}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, rate * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <CardHead title="다음 프로그램" />
            <p className="mt-3 font-semibold">{nextProgram.title}</p>
            <p className="text-[13px] text-muted-foreground">
              {dl(dayOffset(nextProgram.d))} {nextProgram.time} · 신청 {nextProgram.joined.length}/{nextProgram.cap}
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Approvals({ bookings, setBookings }: AdminProps) {
  const [f, setF] = useState<"pending" | "all">("pending");
  const today = ymd(new Date());
  const list = bookings.filter((b) => b.date >= today && (f === "all" ? ROOMS.find((r) => r.id === b.room)!.approval : b.status === "승인 대기")).sort((a, b) => (a.date + String(a.start).padStart(2, "0")).localeCompare(b.date + String(b.start).padStart(2, "0")));
  const decide = (b: Booking, ok: boolean) => {
    setBookings((bs) => bs.map((x) => (x.id === b.id ? { ...x, status: ok ? "확정" : "반려" } : x)));
    toast.success(`${tname(b.tid)} ${ROOMS.find((r) => r.id === b.room)!.name} 예약을 ${ok ? "승인" : "반려"}하고 알림을 보냈습니다.`);
  };
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-3 p-4">
        <Segmented
          value={f}
          onChange={setF}
          options={[
            { v: "pending", label: `승인 대기 ${bookings.filter((b) => b.status === "승인 대기").length}` },
            { v: "all", label: "세미나실·스튜디오 전체" },
          ]}
        />
        <span className="ml-auto hidden text-[13px] text-muted-foreground sm:block">회의실 A·B는 바로 확정되고, 세미나실과 스튜디오만 승인합니다.</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-[14px]">
          <THead>
            <TH>날짜</TH>
            <TH>시간</TH>
            <TH>공간</TH>
            <TH>입주사</TH>
            <TH>용도</TH>
            <TH r>인원</TH>
            <TH>처리</TH>
          </THead>
          <tbody>
            {list.length === 0 && (
              <tr>
                <TD colSpan={7} className="py-10 text-center text-muted-foreground">
                  승인할 예약이 없습니다.
                </TD>
              </tr>
            )}
            {list.map((b) => (
              <tr key={b.id} className="border-t">
                <TD className="tabular-nums">{dl(parse(b.date))}</TD>
                <TD className="tabular-nums">
                  {slotLabel(b.start)}–{slotLabel(b.end)}
                </TD>
                <TD>{ROOMS.find((r) => r.id === b.room)!.name}</TD>
                <TD className="font-medium">{tname(b.tid)}</TD>
                <TD className="text-muted-foreground">{b.title}</TD>
                <TD r className="tabular-nums">
                  {b.people}
                </TD>
                <TD>
                  {b.status === "승인 대기" ? (
                    <div className="flex gap-1">
                      <Button size="sm" onClick={() => decide(b, true)}>
                        <Check /> 승인
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => decide(b, false)}>
                        <X /> 반려
                      </Button>
                    </div>
                  ) : (
                    <Badge tone={b.status === "확정" ? "primary" : b.status === "반려" ? "danger" : "neutral"}>{b.status}</Badge>
                  )}
                </TD>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Tenants({ bookings }: AdminProps) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"end" | "use">("end");
  const ym = ymd(new Date()).slice(0, 7);
  const rows = TENANTS.map((t) => ({
    t,
    h: bookings.filter((b) => b.tid === t.id && live(b) && b.date.startsWith(ym)).reduce((s, b) => s + hours(b), 0),
    ns: bookings.filter((b) => b.tid === t.id && b.status === "노쇼").length,
  }))
    .filter((r) => !q || r.t.name.includes(q) || r.t.ceo.includes(q))
    .sort((a, b) => (sort === "end" ? a.t.end - b.t.end : b.h - a.h));
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 p-4">
        <Segmented
          value={sort}
          onChange={setSort}
          options={[
            { v: "end", label: "계약 종료 순" },
            { v: "use", label: "이용 많은 순" },
          ]}
        />
        <div className="relative ml-auto w-full sm:w-56">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="회사, 대표" className="pl-9" />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-[14px]">
          <THead>
            <TH>입주사</TH>
            <TH>대표</TH>
            <TH>호실</TH>
            <TH>단계</TH>
            <TH r>인원</TH>
            <TH>이번 달 회의실</TH>
            <TH r>노쇼</TH>
            <TH>계약 종료</TH>
          </THead>
          <tbody>
            {rows.map(({ t, h, ns }) => (
              <tr key={t.id} className="border-t">
                <TD>
                  <p className="font-medium">{t.name}</p>
                  <p className="text-[12px] text-muted-foreground">{t.field}</p>
                </TD>
                <TD>{t.ceo}</TD>
                <TD className="text-muted-foreground">{t.unit}</TD>
                <TD>{t.stage}</TD>
                <TD r className="tabular-nums">
                  {t.members}
                </TD>
                <TD className="w-44">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full", h > MONTH_QUOTA ? "bg-red-500" : "bg-primary")} style={{ width: `${Math.min(100, (h / MONTH_QUOTA) * 100)}%` }} />
                    </div>
                    <span className="w-11 text-right text-[13px] tabular-nums">{h}h</span>
                  </div>
                </TD>
                <TD r className="tabular-nums">
                  {ns || "—"}
                </TD>
                <TD>
                  {t.end <= 30 ? (
                    <Button size="sm" variant="outline" onClick={() => toast.success(`${t.name}에 연장 상담 안내를 보냈습니다.`)}>
                      D-{t.end} · 연장 안내
                    </Button>
                  ) : (
                    <span className="text-muted-foreground tabular-nums">{md(dayOffset(t.end))}</span>
                  )}
                </TD>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function AdminPrograms({ programs }: AdminProps) {
  const [open, setOpen] = useState<Program | null>(null);
  return (
    <>
      <div className="grid gap-3 md:grid-cols-2">
        {programs.map((pr) => (
          <Card key={pr.id} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge tone={KIND_TONE[pr.kind]}>{pr.kind}</Badge>
                <p className="mt-2 text-[16px] font-semibold">{pr.title}</p>
                <p className="text-[13px] text-muted-foreground">
                  {dl(dayOffset(pr.d))} {pr.time} · {pr.room}
                </p>
              </div>
              <span className="text-[22px] font-bold tabular-nums">
                {pr.joined.length}
                <span className="text-[14px] font-normal text-muted-foreground">/{pr.cap}</span>
              </span>
            </div>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (pr.joined.length / pr.cap) * 100)}%` }} />
            </div>
            <div className="mt-4 flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setOpen(pr)}>
                <Users /> 신청자 보기
              </Button>
              <Button size="sm" variant="ghost" onClick={() => toast.success(`신청자 ${pr.joined.length}팀에 하루 전 안내를 예약했습니다.`)}>
                안내 보내기
              </Button>
            </div>
          </Card>
        ))}
      </div>
      <Sheet open={!!open} onOpenChange={(v) => !v && setOpen(null)} title={open?.title ?? ""}>
        <ul className="divide-y">
          {open?.joined.map((id, i) => {
            const t = TENANTS.find((x) => x.id === id)!;
            return (
              <li key={id} className="flex items-center justify-between py-2.5 text-[14px]">
                <span>
                  <span className="mr-2 text-muted-foreground tabular-nums">{i + 1}</span>
                  <b>{t.name}</b> · {t.ceo}
                </span>
                <span className="text-muted-foreground">{t.unit}</span>
              </li>
            );
          })}
        </ul>
      </Sheet>
    </>
  );
}

