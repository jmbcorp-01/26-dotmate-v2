import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, BarChart3, CalendarDays, CheckCircle2, Microscope, Monitor, Receipt, ShieldCheck, UserRound } from "lucide-react";
import { dayOffset, md, useHashRoute, useStored, wd, won, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Textarea } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, selectCls, Stat, TD, TH, THead, Toast } from "../shared/ui/layout";
import { Logo } from "../shared/ui/logo";
import semImg from "./img/sem.webp";
import xrdImg from "./img/xrd.webp";
import cfImg from "./img/confocal.webp";
import nmrImg from "./img/nmr.webp";
import { INSTS, LABS, ME, seedBookings, type Booking, type Inst } from "./data";

const TODAY = ymd(new Date());
const parse = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dl = (s: string) => `${md(parse(s))}(${wd(parse(s))})`;
const IMG = { sem: semImg, xrd: xrdImg, confocal: cfImg, nmr: nmrImg };
const IN = Object.fromEntries(INSTS.map((i) => [i.id, i])) as Record<string, Inst>;
const L = Object.fromEntries(LABS.map((l) => [l.id, l]));
const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;
const cost = (b: Pick<Booking, "inst" | "lab" | "len">) => (L[b.lab].external ? IN[b.inst].rateOut : IN[b.inst].rateIn) * b.len;
const live = (b: Booking) => b.status !== "취소";

type Ctx = { bk: Booking[]; setBk: (f: Booking[] | ((p: Booking[]) => Booking[])) => void; go: (r: string) => void };

export default function App() {
  const [route, go] = useHashRoute("");
  const [bk, setBk, reset] = useStored<Booking[]>(`dasom:bk:${TODAY}`, seedBookings);
  const [seg, arg] = route.split("/");
  useEffect(() => { window.scrollTo(0, 0); }, [seg, arg]);
  const admin = seg === "admin";
  return (
    <>
      <Toast />
      {admin ? <Admin tab={arg || "today"} bk={bk} setBk={setBk} go={go} reset={() => (reset(), toast("처음 데이터로 되돌렸습니다."))} /> : <Researcher view={seg || "home"} id={arg} bk={bk} setBk={setBk} go={go} />}
      <nav aria-label="화면 바꾸기" className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-[#1c1530]/95 p-1 whitespace-nowrap shadow-lg backdrop-blur md:right-5 md:left-auto md:translate-x-0">
        {(
          [
            ["", "기기 예약", Microscope],
            ["admin/today", "공동기기원 관리", Monitor],
          ] as const
        ).map(([r, l, Icon]) => (
          <button key={r} onClick={() => go(r)} className={cn("flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold", (r === "") === !admin ? "bg-white text-foreground" : "text-white/75 hover:text-white")}>
            <Icon className="size-3.5" /> {l}
          </button>
        ))}
      </nav>
    </>
  );
}

/* ───────────────────────── 연구자 예약 ───────────────────────── */

function Researcher({ view, id, bk, setBk, go }: Ctx & { view: string; id?: string }) {
  const mine = bk.filter((b) => b.user === ME.name && live(b));
  return (
    <div className="min-h-dvh bg-muted/50 pb-20">
      <header className="border-b bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-5">
          <button onClick={() => go("")} className="cursor-pointer">
            <Logo v="hex" label="다솜대학교 공동기기원" />
          </button>
          <nav className="flex h-full gap-1">
            {[
              ["", "기기"],
              ["my", "내 예약"],
            ].map(([r, l]) => (
              <button key={r} onClick={() => go(r)} className={cn("relative h-full cursor-pointer px-3 text-[14px] font-semibold", (view === "my") === (r === "my") ? "text-foreground after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-primary" : "text-muted-foreground")}>
                {l}
                {r === "my" && <span className="ml-1 text-[12px] text-muted-foreground">{mine.filter((b) => b.date >= TODAY).length}</span>}
              </button>
            ))}
          </nav>
          <span className="ml-auto text-[13px] text-muted-foreground">
            {ME.name} · {L[ME.lab].name}
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 pt-6">{view === "i" && id ? <InstPage it={IN[id]} bk={bk} setBk={setBk} go={go} /> : view === "my" ? <MyBookings mine={mine} setBk={setBk} /> : <InstList bk={bk} go={go} />}</main>
    </div>
  );
}

function freeToday(it: Inst, bk: Booking[]) {
  const now = new Date().getHours();
  const taken = new Set(bk.filter((b) => b.inst === it.id && b.date === TODAY && live(b)).flatMap((b) => Array.from({ length: b.len }, (_, i) => b.start + i)));
  const [a, z] = it.id === "nmr" ? [8, 22] : it.open;
  return Array.from({ length: z - a }, (_, i) => a + i).filter((h) => h > now && !taken.has(h));
}

function InstList({ bk, go }: Pick<Ctx, "bk" | "go">) {
  return (
    <>
      <h1 className="text-[22px] font-bold">기기 예약</h1>
      <p className="mt-1 text-[14px] text-muted-foreground">교육을 마친 기기는 바로 예약됩니다. 처음 쓰는 기기는 담당 연구원 교육 뒤에 열립니다.</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {INSTS.map((it) => {
          const free = freeToday(it, bk);
          const trained = ME.trained.includes(it.id) || !it.needTraining;
          return (
            <button key={it.id} onClick={() => go(`i/${it.id}`)} className="flex cursor-pointer overflow-hidden rounded-[var(--radius)] border bg-white text-left hover:border-primary/40">
              <img src={IMG[it.img]} alt="" className="w-44 shrink-0 object-cover" />
              <div className="min-w-0 flex-1 p-4">
                <p className="text-[15.5px] leading-snug font-bold">{it.name}</p>
                <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                  {it.room} · {it.manager}
                </p>
                <p className="mt-3 text-[13px]">
                  시간당 <b>{won(it.rateIn)}</b> <span className="text-muted-foreground">(교내)</span>
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {trained ? <Badge tone="primary">예약 가능</Badge> : <Badge tone="warn">교육 필요</Badge>}
                  <span className="text-[12.5px] text-muted-foreground">{free.length ? `오늘 ${hh(free[0])}부터 ${free.length}시간 비어 있음` : "오늘 남은 시간 없음"}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </>
  );
}

function InstPage({ it, bk, setBk, go }: { it: Inst } & Ctx) {
  const days = useMemo(() => Array.from({ length: 10 }, (_, i) => dayOffset(i)).filter((d) => d.getDay() !== 0).slice(0, 7).map(ymd), []);
  const [a, z] = it.id === "nmr" ? [8, 22] : it.open;
  const hours = Array.from({ length: z - a }, (_, i) => a + i);
  const trained = ME.trained.includes(it.id) || !it.needTraining;
  const [pick, setPick] = useState<{ date: string; start: number } | null>(null);
  const [len, setLen] = useState(2);
  const [memo, setMemo] = useState("");
  const at = (date: string, h: number) => bk.find((b) => b.inst === it.id && b.date === date && live(b) && h >= b.start && h < b.start + b.len);
  const now = new Date().getHours();
  const fits = pick ? Array.from({ length: len }, (_, i) => pick.start + i).every((h) => h < z && !at(pick.date, h)) : false;
  return (
    <>
      <button onClick={() => go("")} className="mb-4 flex cursor-pointer items-center gap-1 text-[14px] text-muted-foreground">
        <ArrowLeft className="size-4" /> 기기 목록
      </button>
      <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card className="h-fit overflow-hidden">
          <img src={IMG[it.img]} alt="" className="aspect-[4/3] w-full object-cover" />
          <div className="space-y-3 p-4 text-[13.5px]">
            <p className="text-[16px] leading-snug font-bold">{it.name}</p>
            <p className="text-muted-foreground">{it.desc}</p>
            <dl className="grid grid-cols-2 gap-2 border-t pt-3">
              <div>
                <dt className="text-[12px] text-muted-foreground">교내</dt>
                <dd className="font-semibold">{won(it.rateIn)}/시간</dd>
              </div>
              <div>
                <dt className="text-[12px] text-muted-foreground">외부</dt>
                <dd className="font-semibold">{won(it.rateOut)}/시간</dd>
              </div>
              <div>
                <dt className="text-[12px] text-muted-foreground">위치</dt>
                <dd>{it.room}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-muted-foreground">담당</dt>
                <dd>{it.manager}</dd>
              </div>
            </dl>
            {!trained && (
              <div className="rounded-md bg-amber-50 p-3 text-amber-900">
                이 기기는 사용 교육을 마쳐야 예약할 수 있어요.
                <Button size="sm" variant="outline" className="mt-2 w-full" onClick={() => toast(`${it.manager}에게 교육 신청을 보냈습니다. 일정은 메일로 안내됩니다.`)}>
                  <ShieldCheck /> 교육 신청
                </Button>
              </div>
            )}
          </div>
        </Card>
        <Card className="overflow-hidden">
          <CardHead title="예약 현황" sub="빈 칸을 눌러 시작 시간을 고르세요" />
          <div className="overflow-x-auto p-4">
            <table className="w-full min-w-[640px] border-separate border-spacing-[3px] text-[12px]">
              <thead>
                <tr>
                  <th className="w-12" />
                  {days.map((d) => (
                    <th key={d} className={cn("pb-1 font-semibold", d === TODAY ? "text-primary" : "text-muted-foreground")}>
                      {dl(d)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {hours.map((h) => (
                  <tr key={h}>
                    <td className="pr-1 text-right text-[11px] text-muted-foreground num">{hh(h)}</td>
                    {days.map((d) => {
                      const b = at(d, h);
                      const past = d === TODAY && h <= now;
                      const sel = pick && pick.date === d && h >= pick.start && h < pick.start + len;
                      const head = b && b.start === h;
                      return (
                        <td key={d} className="p-0">
                          <button
                            disabled={!!b || past || !trained}
                            onClick={() => setPick({ date: d, start: h })}
                            className={cn(
                              "block h-7 w-full rounded-[4px] px-1.5 text-left text-[11px] leading-7",
                              sel ? (fits ? "bg-primary text-white" : "bg-red-500 text-white") : b ? (b.user === ME.name ? "bg-primary/25 text-primary" : "bg-zinc-200 text-zinc-600") : past ? "bg-muted/60" : "cursor-pointer bg-white ring-1 ring-border hover:bg-primary/10",
                            )}
                          >
                            {head ? (b.user === ME.name ? "내 예약" : L[b.lab].external ? "외부" : b.user) : ""}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
      <Sheet open={!!pick} onOpenChange={(v) => !v && setPick(null)} title="예약">
        {pick && (
          <div className="space-y-4 text-[14px]">
            <p className="rounded-md bg-muted p-3">
              <b>{it.name}</b>
              <br />
              {dl(pick.date)} {hh(pick.start)} ~ {hh(pick.start + len)}
            </p>
            <Field label="사용 시간">
              <div className="flex gap-1.5">
                {[1, 2, 3, 4].map((n) => (
                  <button key={n} onClick={() => setLen(n)} className={cn("h-10 flex-1 cursor-pointer rounded-md border text-[14px]", len === n ? "border-primary bg-primary text-white" : "bg-white")}>
                    {n}시간
                  </button>
                ))}
              </div>
              {!fits && <p className="mt-1 text-[12.5px] text-destructive">뒤 시간에 다른 예약이 있거나 운영 시간을 넘습니다.</p>}
            </Field>
            <Field label="연구비 (과제)">
              <select className={cn(selectCls, "h-10")} defaultValue={L[ME.lab].grant}>
                <option>{L[ME.lab].grant} · {L[ME.lab].pi}</option>
                <option>교내 기본연구비 · {L[ME.lab].pi}</option>
              </select>
            </Field>
            <Field label="메모">
              <Textarea value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="시료 수, 측정 조건, 코팅 필요 여부" className="min-h-16" />
            </Field>
            <p className="flex justify-between border-t pt-3 font-semibold">
              <span>예상 사용료</span>
              <span className="num">{won(it.rateIn * len)}</span>
            </p>
            <Button
              size="lg"
              className="w-full"
              disabled={!fits}
              onClick={() => {
                setBk((p) => [...p, { id: `B${Date.now()}`, inst: it.id, date: pick.date, start: pick.start, len, user: ME.name, lab: ME.lab, status: "확정", memo }]);
                setPick(null);
                setMemo("");
                toast.success("예약을 확정했습니다. 사용 30분 전에 알림을 보내 드려요.");
              }}
            >
              예약 확정
            </Button>
          </div>
        )}
      </Sheet>
    </>
  );
}

function MyBookings({ mine, setBk }: { mine: Booking[]; setBk: Ctx["setBk"] }) {
  const up = mine.filter((b) => b.date >= TODAY).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const past = mine.filter((b) => b.date < TODAY).sort((a, b) => b.date.localeCompare(a.date));
  const month = past.filter((b) => b.date.slice(0, 7) === TODAY.slice(0, 7));
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="space-y-5">
        <Card className="overflow-hidden">
          <CardHead title="다가오는 예약" />
          <ul className="divide-y">
            {up.map((b) => (
              <li key={b.id} className="flex items-center gap-4 px-5 py-3.5">
                <img src={IMG[IN[b.inst].img]} alt="" className="size-12 rounded-md object-cover" />
                <span className="min-w-0 flex-1">
                  <b className="text-[14.5px]">{IN[b.inst].name}</b>
                  <span className="block text-[13px] text-muted-foreground">
                    {dl(b.date)} {hh(b.start)}~{hh(b.start + b.len)} · {IN[b.inst].room}
                  </span>
                </span>
                <span className="text-[13px] num">{won(cost(b))}</span>
                <Button size="sm" variant="outline" onClick={() => (setBk((p) => p.map((x) => (x.id === b.id ? { ...x, status: "취소" } : x))), toast("예약을 취소했습니다."))}>
                  취소
                </Button>
              </li>
            ))}
            {!up.length && <li className="py-10 text-center text-[14px] text-muted-foreground">다가오는 예약이 없습니다.</li>}
          </ul>
        </Card>
        <Card className="overflow-hidden">
          <CardHead title="사용 기록" />
          <table className="w-full text-[14px]">
            <THead>
              <TH>날짜</TH>
              <TH>기기</TH>
              <TH r>시간</TH>
              <TH r>사용료</TH>
            </THead>
            <tbody className="divide-y">
              {past.slice(0, 8).map((b) => (
                <tr key={b.id}>
                  <TD className="text-muted-foreground num">{dl(b.date)}</TD>
                  <TD>{IN[b.inst].name}</TD>
                  <TD r>{b.len}h</TD>
                  <TD r>{won(cost(b))}</TD>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
      <aside className="space-y-4">
        <Stat label="12월 사용료" value={won(month.reduce((a, b) => a + cost(b), 0))} sub={`${L[ME.lab].grant}에서 월말 정산`} />
        <Card className="p-4 text-[13.5px]">
          <p className="font-bold">교육 이수</p>
          <ul className="mt-2 space-y-1.5">
            {INSTS.filter((i) => i.needTraining).map((i) => (
              <li key={i.id} className="flex items-center justify-between">
                <span className="truncate">{i.name.split(" (")[0]}</span>
                {ME.trained.includes(i.id) ? <CheckCircle2 className="size-4 text-primary" /> : <span className="text-[12px] text-muted-foreground">미이수</span>}
              </li>
            ))}
          </ul>
        </Card>
      </aside>
    </div>
  );
}

/* ───────────────────────── 공동기기원 관리 ───────────────────────── */

function Admin({ tab, bk, setBk, reset }: Ctx & { tab: string; reset: () => void }) {
  const wait = bk.filter((b) => b.status === "승인 대기");
  const nav = [
    { id: "today", label: "오늘 일정", icon: CalendarDays },
    { id: "approve", label: "예약 승인", icon: UserRound, badge: wait.length },
    { id: "billing", label: "사용료 정산", icon: Receipt },
    { id: "util", label: "가동률", icon: BarChart3 },
  ];
  const titles: Record<string, string> = { today: `오늘 일정 · ${dl(TODAY)}`, approve: "예약 승인", billing: "12월 사용료 정산", util: "기기 가동률 · 최근 4주" };
  return (
    <AdminShell brand="다솜대학교" logo="hex" sub="공동기기원" nav={nav} active={tab} base="admin/" onReset={reset} title={titles[tab] ?? ""}>
      {tab === "approve" ? <Approve wait={wait} setBk={setBk} /> : tab === "billing" ? <Billing bk={bk} /> : tab === "util" ? <Util bk={bk} /> : <Today bk={bk} />}
    </AdminShell>
  );
}

function Today({ bk }: { bk: Booking[] }) {
  const today = bk.filter((b) => b.date === TODAY && live(b));
  const H0 = 8,
    H1 = 22;
  const now = new Date().getHours() + new Date().getMinutes() / 60;
  const month = bk.filter((b) => b.date.slice(0, 7) === TODAY.slice(0, 7) && b.date <= TODAY && live(b));
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="오늘 예약" value={`${today.length}건`} sub={`${today.reduce((a, b) => a + b.len, 0)}시간`} />
        <Stat label="지금 사용 중" value={`${today.filter((b) => now >= b.start && now < b.start + b.len).length}대`} sub={`${INSTS.length}대 중`} />
        <Stat label="승인 대기" value={`${bk.filter((b) => b.status === "승인 대기").length}건`} alert />
        <Stat label="12월 사용료" value={won(month.reduce((a, b) => a + cost(b), 0))} />
      </div>
      <Card className="overflow-hidden">
        <CardHead title="기기별 오늘 일정" sub="08:00 ~ 22:00" />
        <div className="overflow-x-auto p-5">
          <div className="relative min-w-[760px]">
            <div className="ml-56 flex text-[11px] text-muted-foreground">
              {Array.from({ length: H1 - H0 }, (_, i) => (
                <span key={i} className="flex-1">
                  {H0 + i}
                </span>
              ))}
            </div>
            {INSTS.map((it) => (
              <div key={it.id} className="mt-2 flex items-center">
                <div className="flex w-56 shrink-0 items-center gap-2.5 pr-3">
                  <img src={IMG[it.img]} alt="" className="size-10 rounded-md object-cover" />
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold">{it.name.split(" (")[0]}</p>
                    <p className="text-[11.5px] text-muted-foreground">{it.room.replace("공동기기원 ", "")}</p>
                  </div>
                </div>
                <div className="relative h-12 flex-1 rounded-md bg-muted/70">
                  {it.open[0] > H0 && <div className="absolute inset-y-0 left-0 rounded-l-md bg-[repeating-linear-gradient(45deg,transparent_0_4px,rgba(0,0,0,.05)_4px_8px)]" style={{ width: `${((it.open[0] - H0) / (H1 - H0)) * 100}%` }} />}
                  {it.open[1] < H1 && <div className="absolute inset-y-0 right-0 rounded-r-md bg-[repeating-linear-gradient(45deg,transparent_0_4px,rgba(0,0,0,.05)_4px_8px)]" style={{ width: `${((H1 - it.open[1]) / (H1 - H0)) * 100}%` }} />}
                  {today
                    .filter((b) => b.inst === it.id)
                    .map((b) => (
                      <div key={b.id} title={`${b.user} · ${L[b.lab].name}`} className={cn("absolute top-1 bottom-1 overflow-hidden rounded-[5px] px-2 text-[11.5px] leading-tight", L[b.lab].external ? "bg-amber-500 text-white" : "bg-primary text-white", b.start + b.len <= now && "opacity-50")} style={{ left: `${((b.start - H0) / (H1 - H0)) * 100}%`, width: `calc(${(b.len / (H1 - H0)) * 100}% - 3px)` }}>
                        <b className="block truncate pt-1.5">{b.user}</b>
                        <span className="block truncate opacity-80">{L[b.lab].name}</span>
                      </div>
                    ))}
                </div>
              </div>
            ))}
            {now > H0 && now < H1 && <div className="pointer-events-none absolute top-5 bottom-0 w-px bg-red-500" style={{ left: `calc(14rem + (100% - 14rem) * ${(now - H0) / (H1 - H0)})` }} />}
          </div>
          <div className="mt-4 flex gap-4 text-[12.5px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded-sm bg-primary" /> 교내
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded-sm bg-amber-500" /> 외부 기관
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}

function Approve({ wait, setBk }: { wait: Booking[]; setBk: Ctx["setBk"] }) {
  const set = (id: string, status: Booking["status"]) => setBk((p) => p.map((b) => (b.id === id ? { ...b, status } : b)));
  return (
    <Card className="overflow-hidden">
      <CardHead title="승인 대기" sub="외부 기관과 특수 조건 예약은 담당 연구원 승인 후 확정" />
      <ul className="divide-y">
        {wait
          .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
          .map((b) => (
            <li key={b.id} className="flex items-center gap-4 px-5 py-3.5">
              <img src={IMG[IN[b.inst].img]} alt="" className="size-11 rounded-md object-cover" />
              <span className="min-w-0 flex-1">
                <b className="text-[14.5px]">
                  {b.user} <span className="font-normal text-muted-foreground">· {L[b.lab].name}</span>
                </b>
                <span className="block text-[13px] text-muted-foreground">
                  {IN[b.inst].name.split(" (")[0]} · {dl(b.date)} {hh(b.start)}~{hh(b.start + b.len)}
                  {b.memo && ` · ${b.memo}`}
                </span>
              </span>
              {L[b.lab].external && <Badge tone="warn">외부 {won(cost(b))}</Badge>}
              <Button size="sm" variant="outline" onClick={() => (set(b.id, "취소"), toast("반려하고 신청자에게 알렸습니다."))}>
                반려
              </Button>
              <Button size="sm" onClick={() => (set(b.id, "확정"), toast.success("승인했습니다. 신청자에게 확정 알림이 갑니다."))}>
                승인
              </Button>
            </li>
          ))}
        {!wait.length && <li className="py-10 text-center text-[14px] text-muted-foreground">승인할 예약이 없습니다.</li>}
      </ul>
    </Card>
  );
}

function Billing({ bk }: { bk: Booking[] }) {
  const month = bk.filter((b) => b.date.slice(0, 7) === TODAY.slice(0, 7) && b.status === "사용 완료");
  const rows = LABS.map((l) => {
    const m = month.filter((b) => b.lab === l.id);
    return { l, hours: m.reduce((a, b) => a + b.len, 0), by: INSTS.map((i) => m.filter((b) => b.inst === i.id).reduce((a, b) => a + cost(b), 0)), total: m.reduce((a, b) => a + cost(b), 0) };
  }).sort((a, b) => b.total - a.total);
  return (
    <Card className="overflow-hidden">
      <CardHead title="연구실별 사용료" sub="사용 완료 기준 · 월말 과제별 청구" right={<Button size="sm" variant="outline" onClick={() => toast("12월 청구서 5건을 엑셀로 내려받았습니다.")}>청구서 내려받기</Button>} />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-[14px]">
          <THead>
            <TH>연구실</TH>
            <TH>과제</TH>
            <TH r>시간</TH>
            {INSTS.map((i) => (
              <TH key={i.id} r>
                {i.name.match(/\(([^)]+)\)/)?.[1] ?? i.name}
              </TH>
            ))}
            <TH r>합계</TH>
          </THead>
          <tbody className="divide-y">
            {rows.map((r) => (
              <tr key={r.l.id}>
                <TD>
                  <b>{r.l.name}</b>
                  <span className="block text-[12.5px] text-muted-foreground">
                    {r.l.pi} · {r.l.dept}
                  </span>
                </TD>
                <TD className="text-muted-foreground">{r.l.grant}</TD>
                <TD r>{r.hours}h</TD>
                {r.by.map((v, i) => (
                  <TD key={i} r className="text-muted-foreground">
                    {v ? won(v) : "-"}
                  </TD>
                ))}
                <TD r className="font-semibold">
                  {won(r.total)}
                </TD>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Util({ bk }: { bk: Booking[] }) {
  const days = Array.from({ length: 28 }, (_, i) => dayOffset(-28 + i)).filter((d) => d.getDay() !== 0).map(ymd);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {INSTS.map((it) => {
        const [a, z] = it.id === "nmr" ? [8, 22] : it.open;
        const used = bk.filter((b) => b.inst === it.id && days.includes(b.date) && b.status === "사용 완료").reduce((s, b) => s + b.len, 0);
        const cap = days.length * (z - a);
        const rate = used / cap;
        const perDay = days.map((d) => bk.filter((b) => b.inst === it.id && b.date === d && b.status === "사용 완료").reduce((s, b) => s + b.len, 0) / (z - a));
        return (
          <Card key={it.id} className="p-5">
            <div className="flex items-center gap-3">
              <img src={IMG[it.img]} alt="" className="size-12 rounded-md object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-bold">{it.name}</p>
                <p className="text-[12.5px] text-muted-foreground">
                  사용 {used}시간 / 운영 {cap}시간
                </p>
              </div>
              <b className="text-[24px]">{Math.round(rate * 100)}%</b>
            </div>
            <div className="mt-4 flex h-16 items-end gap-[3px]">
              {perDay.map((v, i) => (
                <span key={i} title={`${dl(days[i])} ${Math.round(v * 100)}%`} className={cn("flex-1 rounded-t-[2px]", v > 0.85 ? "bg-primary" : "bg-primary/40")} style={{ height: `${Math.max(4, v * 100)}%` }} />
              ))}
            </div>
            <p className="mt-2 text-[12px] text-muted-foreground">일별 가동률 · 진한 막대는 85% 이상</p>
          </Card>
        );
      })}
    </div>
  );
}
