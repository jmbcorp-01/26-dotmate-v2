import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Award, BarChart3, CalendarDays, Check, ChevronRight, Download, Home, LayoutGrid, MapPin, Plus, QrCode, ScanLine, Search, Smartphone, UserCheck, Users } from "lucide-react";
import { dayOffset, md, num, useHashRoute, useStored, wd, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, selectCls, Stat, TD, TH, THead, Toast } from "../shared/ui/layout";
import { Logo } from "../shared/ui/logo";
import { COMPS, DEPTS, KINDS, ME, PG, PREV, PROGRAMS, SCHOLAR, seedApplies, type Apply, type Comp, type Program } from "./data";

const TODAY = ymd(new Date());
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dl = (s: string) => `${md(parse(s))}(${wd(parse(s))})`;
const dday = (s: string) => Math.round((parse(s).getTime() - dayOffset(0).getTime()) / 864e5);

type Ctx = { applies: Apply[]; setApplies: (f: Apply[] | ((p: Apply[]) => Apply[])) => void; go: (r: string) => void };

export default function App() {
  const [route, go] = useHashRoute("");
  const [applies, setApplies, r1] = useStored<Apply[]>(`gaon:applies:${TODAY}`, seedApplies);
  const [seg, arg] = route.split("/");
  useEffect(() => { window.scrollTo(0, 0); }, [seg, arg]);
  const admin = seg === "admin";
  const c: Ctx = { applies, setApplies, go };
  return (
    <>
      <Toast />
      {admin ? <Admin tab={arg || "programs"} {...c} reset={() => (r1(), toast("처음 데이터로 되돌렸습니다."))} /> : <Student tab={seg || "home"} {...c} />}
      <nav aria-label="화면 바꾸기" className={cn("fixed left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-[#0e1730]/95 p-1 whitespace-nowrap shadow-lg backdrop-blur md:right-5 md:left-auto md:translate-x-0", admin ? "bottom-4" : "bottom-[84px] md:bottom-4")}>
        {(
          [
            ["", "학생 앱", Smartphone],
            ["admin/programs", "운영자 화면", LayoutGrid],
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

/* ───────────────────────── 학생 앱 ───────────────────────── */

function myStats(applies: Apply[]) {
  const mine = applies.filter((a) => a.sid === ME.no);
  const done = mine.filter((a) => a.att && PG[a.pid].date <= TODAY);
  const score: Record<Comp, number> = Object.fromEntries(COMPS.map((c) => [c, 0])) as Record<Comp, number>;
  let pts = 0;
  for (const p of PREV) {
    pts += p.pts;
    p.comps.forEach((c) => (score[c] += p.pts / p.comps.length));
  }
  for (const a of done) {
    const p = PG[a.pid];
    pts += p.pts;
    p.comps.forEach((c) => (score[c] += p.pts / p.comps.length));
  }
  return { mine, done, score, pts, termPts: done.reduce((s, a) => s + PG[a.pid].pts, 0) };
}

function Student({ tab, applies, setApplies, go }: Ctx & { tab: string }) {
  const st = myStats(applies);
  const [open, setOpen] = useState<Program | null>(null);
  const [qr, setQr] = useState<Program | null>(null);
  const count = (pid: string) => applies.filter((a) => a.pid === pid).length;
  const applied = (pid: string) => st.mine.some((a) => a.pid === pid);
  const apply = (p: Program) => {
    if (applied(p.id)) {
      setApplies((x) => x.filter((a) => !(a.pid === p.id && a.sid === ME.no)));
      toast("신청을 취소했습니다.");
    } else {
      setApplies((x) => [...x, { pid: p.id, sid: ME.no, name: ME.name, dept: ME.dept, year: ME.year, att: false }]);
      toast.success(`${p.title} 신청 완료. 당일 QR로 출석하면 ${p.pts}점이 쌓여요.`);
    }
    setOpen(null);
  };
  return (
    <div className="min-h-dvh bg-[#e9ecf3] md:grid md:place-items-center md:py-8">
      <div className="relative mx-auto flex h-dvh w-full max-w-[420px] flex-col overflow-hidden bg-[#f6f7fa] md:h-[820px] md:rounded-[36px] md:border md:border-black/10 md:shadow-2xl">
        <main className="min-h-0 flex-1 overflow-y-auto pb-6">
          {tab === "programs" ? (
            <Programs applies={applies} count={count} applied={applied} onOpen={setOpen} />
          ) : tab === "me" ? (
            <MyActivity st={st} onQr={setQr} onOpen={setOpen} />
          ) : (
            <HomeTab st={st} count={count} applied={applied} onOpen={setOpen} onQr={setQr} go={go} />
          )}
        </main>
        <nav className="grid grid-cols-3 border-t bg-white">
          {(
            [
              ["home", "홈", Home],
              ["programs", "프로그램", Search],
              ["me", "내 활동", Award],
            ] as const
          ).map(([id, l, Icon]) => (
            <button key={id} onClick={() => go(id === "home" ? "" : id)} className={cn("flex cursor-pointer flex-col items-center gap-1 py-2.5 text-[11.5px] font-semibold", tab === id ? "text-primary" : "text-muted-foreground")}>
              <Icon className="size-5" /> {l}
            </button>
          ))}
        </nav>

        <Sheet open={!!open} onOpenChange={(v) => !v && setOpen(null)} title={open?.kind ?? ""}>
          {open && <ProgramDetail p={open} n={count(open.id)} applied={applied(open.id)} onApply={() => apply(open)} />}
        </Sheet>
        <Sheet open={!!qr} onOpenChange={(v) => !v && setQr(null)} title="출석 QR">
          {qr && <QrBody p={qr} />}
        </Sheet>
      </div>
    </div>
  );
}

function HomeTab({ st, count, applied, onOpen, onQr, go }: { st: ReturnType<typeof myStats>; count: (pid: string) => number; applied: (pid: string) => boolean; onOpen: (p: Program) => void; onQr: (p: Program) => void; go: (r: string) => void }) {
  const upcoming = st.mine
    .map((a) => PG[a.pid])
    .filter((p) => p.date >= TODAY)
    .sort((a, b) => a.date.localeCompare(b.date));
  const recOf = (c: Comp) => PROGRAMS.filter((p) => p.date >= TODAY && !applied(p.id) && count(p.id) < p.cap && p.comps.includes(c));
  const order = [...COMPS].sort((a, b) => st.score[a] - st.score[b]);
  const weak = order.find((c) => recOf(c).length) ?? order[0];
  const rec = recOf(weak);
  const left = Math.max(0, SCHOLAR - st.pts);
  return (
    <div>
      <header className="bg-primary px-5 pt-6 pb-16 text-white">
        <div className="flex items-center justify-between">
          <Logo v="spark" label="가온대학교" className="size-7 text-white" />
          <span className="text-[12px] text-white/70">2026학년도 2학기</span>
        </div>
        <p className="mt-5 text-[14px] text-white/75">
          {ME.dept} {ME.year}학년
        </p>
        <p className="text-[21px] font-bold">{ME.name}님의 비교과 마일리지</p>
      </header>
      <div className="-mt-11 space-y-3 px-4">
        <Card className="p-5 shadow-sm">
          <div className="flex items-end justify-between">
            <p className="text-[34px] leading-none font-bold tabular-nums">
              {num(st.pts)}
              <span className="ml-1 text-[16px] font-semibold text-muted-foreground">점</span>
            </p>
            <span className="text-[13px] text-muted-foreground">이번 학기 +{st.termPts}점</span>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (st.pts / SCHOLAR) * 100)}%` }} />
          </div>
          <p className="mt-2 text-[13px] text-muted-foreground">{left > 0 ? `비교과 우수 장학금 기준(${SCHOLAR}점)까지 ${left}점 남았어요` : `비교과 우수 장학금 신청 기준(${SCHOLAR}점)을 넘었어요`}</p>
        </Card>

        {upcoming[0] && (
          <Card className="p-4">
            <p className="text-[12.5px] font-semibold text-primary">{upcoming[0].date === TODAY ? "오늘" : `D-${dday(upcoming[0].date)}`} 참여 예정</p>
            <p className="mt-1 text-[15px] font-bold">{upcoming[0].title}</p>
            <p className="mt-0.5 flex items-center gap-1 text-[13px] text-muted-foreground">
              <MapPin className="size-3.5" /> {upcoming[0].time.split(" ")[0]} · {upcoming[0].place}
            </p>
            {upcoming[0].date === TODAY && (
              <Button className="mt-3 w-full" onClick={() => onQr(upcoming[0])}>
                <QrCode /> 출석 QR 열기
              </Button>
            )}
          </Card>
        )}

        <div className="flex items-baseline justify-between px-1 pt-2">
          <h2 className="text-[16px] font-bold">{weak} 역량을 채워 볼까요</h2>
          <button onClick={() => go("programs")} className="cursor-pointer text-[13px] text-muted-foreground">
            전체 보기
          </button>
        </div>
        {rec.slice(0, 3).map((p) => (
          <ProgramCard key={p.id} p={p} n={count(p.id)} applied={applied(p.id)} onClick={() => onOpen(p)} />
        ))}
        {!rec.length && <p className="px-1 text-[13px] text-muted-foreground">지금 모집 중인 {weak} 프로그램은 모두 신청했어요.</p>}
      </div>
    </div>
  );
}

function ProgramCard({ p, n, applied, onClick }: { p: Program; n: number; applied: boolean; onClick: () => void }) {
  const full = n >= p.cap;
  return (
    <Card className="flex cursor-pointer gap-3 p-3" onClick={onClick}>
      <img src={p.img} alt="" className="size-[72px] shrink-0 rounded-[10px] object-cover" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="text-[12px] font-semibold text-primary">{p.kind}</span>
          <span className="text-[12px] text-muted-foreground">· {p.host}</span>
        </div>
        <p className="line-clamp-2 text-[14.5px] leading-snug font-semibold">{p.title}</p>
        <div className="mt-1 flex items-center gap-2 text-[12.5px] text-muted-foreground">
          <span className="tabular-nums">{dl(p.date)}</span>
          <span className="font-semibold text-foreground">+{p.pts}점</span>
          {applied ? <Badge tone="primary">신청함</Badge> : full ? <Badge>마감</Badge> : <span className="tabular-nums">{n}/{p.cap}명</span>}
        </div>
      </div>
    </Card>
  );
}

function Programs({ count, applied, onOpen }: { applies: Apply[]; count: (pid: string) => number; applied: (pid: string) => boolean; onOpen: (p: Program) => void }) {
  const [comp, setComp] = useState<Comp | "전체">("전체");
  const [q, setQ] = useState("");
  const list = PROGRAMS.filter((p) => p.date >= TODAY && (comp === "전체" || p.comps.includes(comp)) && (!q || p.title.includes(q))).sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className="space-y-3 px-4 pt-5">
      <h1 className="px-1 text-[20px] font-bold">프로그램</h1>
      <label className="flex h-11 items-center gap-2 rounded-[12px] border bg-white px-3">
        <Search className="size-4 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="프로그램 이름 검색" className="flex-1 bg-transparent text-[15px] outline-none" />
      </label>
      <div className="scroll-x -mx-4 flex gap-1.5 overflow-x-auto px-4">
        {(["전체", ...COMPS] as const).map((c) => (
          <button key={c} onClick={() => setComp(c)} className={cn("shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-[13px] font-semibold", comp === c ? "bg-primary text-white" : "bg-white text-foreground/75")}>
            {c}
          </button>
        ))}
      </div>
      {list.map((p) => (
        <ProgramCard key={p.id} p={p} n={count(p.id)} applied={applied(p.id)} onClick={() => onOpen(p)} />
      ))}
      {!list.length && <p className="py-10 text-center text-[14px] text-muted-foreground">조건에 맞는 프로그램이 없어요.</p>}
    </div>
  );
}

function ProgramDetail({ p, n, applied, onApply }: { p: Program; n: number; applied: boolean; onApply: () => void }) {
  const past = p.date < TODAY;
  return (
    <div>
      <img src={p.img} alt="" className="aspect-[16/9] w-full rounded-[12px] object-cover" />
      <h3 className="mt-4 text-[18px] leading-snug font-bold">{p.title}</h3>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {p.comps.map((c) => (
          <Badge key={c} tone="primary">
            {c}
          </Badge>
        ))}
        <Badge tone="solid">+{p.pts}점</Badge>
      </div>
      <dl className="mt-4 space-y-2 text-[14px]">
        {[
          ["일시", `${dl(p.date)} ${p.time}`],
          ["장소", p.place],
          ["주관", p.host],
          ["정원", `${p.cap}명 (신청 ${n}명)`],
        ].map(([k, v]) => (
          <div key={k} className="flex gap-3">
            <dt className="w-10 shrink-0 text-muted-foreground">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {p.desc && <p className="mt-4 text-[14px] leading-relaxed text-foreground/80">{p.desc}</p>}
      {!past && (
        <Button size="lg" variant={applied ? "outline" : "default"} className="mt-5 w-full" disabled={!applied && n >= p.cap} onClick={onApply}>
          {applied ? "신청 취소" : n >= p.cap ? "정원이 찼어요" : "신청하기"}
        </Button>
      )}
    </div>
  );
}

// 학번 + 프로그램으로 만든 고정 패턴 (실제 서비스에서는 1분마다 바뀌는 토큰)
function QrBody({ p }: { p: Program }) {
  const [tick, setTick] = useState(59);
  useEffect(() => {
    const t = setInterval(() => setTick((x) => (x <= 1 ? 59 : x - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  const cells = useMemo(() => {
    let s = [...(ME.no + p.id)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
    return Array.from({ length: 21 * 21 }, () => ((s = (s * 1103515245 + 12345) >>> 0), s % 3 === 0));
  }, [p.id]);
  const finder = (x: number, y: number) => {
    const inF = (fx: number, fy: number) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7;
    const f = inF(0, 0) ? [0, 0] : inF(14, 0) ? [14, 0] : inF(0, 14) ? [0, 14] : null;
    if (!f) return null;
    const dx = x - f[0], dy = y - f[1];
    return dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4);
  };
  return (
    <div className="text-center">
      <p className="text-[15px] font-bold">{p.title}</p>
      <p className="text-[13px] text-muted-foreground">
        {ME.name} · {ME.no}
      </p>
      <div className="mx-auto mt-4 w-[220px] rounded-[14px] border bg-white p-3">
        <svg viewBox="0 0 21 21" className="w-full" shapeRendering="crispEdges">
          {cells.map((on, i) => {
            const x = i % 21, y = Math.floor(i / 21);
            const f = finder(x, y);
            const fill = f === null ? on : f;
            return fill ? <rect key={i} x={x} y={y} width="1" height="1" fill="#0e1730" /> : null;
          })}
        </svg>
      </div>
      <p className="mt-3 text-[13px] text-muted-foreground tabular-nums">{tick}초 뒤 새 코드로 바뀝니다 · 화면 캡처는 인정되지 않아요</p>
    </div>
  );
}

function Radar({ score }: { score: Record<Comp, number> }) {
  const max = Math.max(60, ...Object.values(score));
  const pt = (i: number, r: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / COMPS.length;
    return [100 + Math.cos(a) * r, 100 + Math.sin(a) * r];
  };
  const poly = COMPS.map((c, i) => pt(i, 18 + (score[c] / max) * 62).join(",")).join(" ");
  return (
    <svg viewBox="0 0 200 200" className="mx-auto w-[230px]">
      {[0.33, 0.66, 1].map((k) => (
        <polygon key={k} points={COMPS.map((_, i) => pt(i, 18 + 62 * k).join(",")).join(" ")} fill="none" stroke="#e3e6ee" />
      ))}
      <polygon points={poly} fill="var(--primary)" fillOpacity=".16" stroke="var(--primary)" strokeWidth="1.6" />
      {COMPS.map((c, i) => {
        const [x, y] = pt(i, 94);
        return (
          <text key={c} x={x} y={y} textAnchor="middle" dominantBaseline="middle" className="fill-[#4b5563] text-[10px] font-semibold">
            {c}
          </text>
        );
      })}
    </svg>
  );
}

function MyActivity({ st, onQr, onOpen }: { st: ReturnType<typeof myStats>; onQr: (p: Program) => void; onOpen: (p: Program) => void }) {
  const [view, setView] = useState<"applied" | "done">("applied");
  const upcoming = st.mine.filter((a) => PG[a.pid].date >= TODAY && !a.att).sort((a, b) => PG[a.pid].date.localeCompare(PG[b.pid].date));
  const history = [...st.done.map((a) => ({ title: PG[a.pid].title, term: "2026-2", pts: PG[a.pid].pts, date: PG[a.pid].date })), ...[...PREV].reverse().map((p) => ({ ...p, date: "" }))];
  return (
    <div className="space-y-3 px-4 pt-5">
      <h1 className="px-1 text-[20px] font-bold">내 활동</h1>
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <p className="text-[14px] font-bold">핵심역량</p>
          <span className="text-[12.5px] text-muted-foreground">누적 {num(st.pts)}점</span>
        </div>
        <Radar score={st.score} />
      </Card>
      <Segmented
        value={view}
        onChange={setView}
        options={[
          { v: "applied", label: `신청 ${upcoming.length}` },
          { v: "done", label: `이수 ${history.length}` },
        ]}
        className="bg-white"
      />
      {view === "applied" ? (
        <Card className="divide-y">
          {upcoming.map((a) => {
            const p = PG[a.pid];
            const today = p.date === TODAY;
            return (
              <div key={a.pid} className="flex items-center gap-3 p-4">
                <button onClick={() => onOpen(p)} className="min-w-0 flex-1 cursor-pointer text-left">
                  <p className="text-[12.5px] font-semibold text-primary tabular-nums">{today ? "오늘" : `${dl(p.date)} · D-${dday(p.date)}`}</p>
                  <p className="truncate text-[14.5px] font-semibold">{p.title}</p>
                  <p className="text-[12.5px] text-muted-foreground">+{p.pts}점 · {p.place}</p>
                </button>
                {today ? (
                  <Button size="sm" onClick={() => onQr(p)}>
                    <QrCode className="size-3.5" /> QR
                  </Button>
                ) : (
                  <ChevronRight className="size-4 text-muted-foreground" />
                )}
              </div>
            );
          })}
          {!upcoming.length && <p className="p-6 text-center text-[13px] text-muted-foreground">신청한 프로그램이 없어요.</p>}
        </Card>
      ) : (
        <Card className="divide-y">
          {history.map((h) => (
            <div key={h.title} className="flex items-center gap-3 px-4 py-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                <Check className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold">{h.title}</p>
                <p className="text-[12px] text-muted-foreground tabular-nums">{h.date ? dl(h.date) : `${h.term} 학기`}</p>
              </div>
              <span className="text-[14px] font-bold tabular-nums">+{h.pts}</span>
            </div>
          ))}
          <div className="p-3">
            <Button variant="outline" className="w-full" onClick={() => toast("비교과 이수 확인서(PDF)를 내려받았어요.")}>
              <Download /> 이수 확인서 받기
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}

/* ───────────────────────── 운영자 화면 ───────────────────────── */

function Admin({ tab, applies, setApplies, reset }: Ctx & { tab: string; reset: () => void }) {
  const nav = [
    { id: "programs", label: "프로그램", icon: CalendarDays },
    { id: "attend", label: "출석 체크", icon: UserCheck, badge: PROGRAMS.filter((p) => p.date === TODAY).length },
    { id: "report", label: "운영 보고", icon: BarChart3 },
  ];
  const titles: Record<string, string> = { programs: "프로그램", attend: "출석 체크", report: "운영 보고 · 2026학년도 2학기" };
  return (
    <AdminShell brand="가온대학교" logo="spark" sub="비교과 운영" nav={nav} active={tab} base="admin/" onReset={reset} title={titles[tab] ?? ""}>
      {tab === "attend" ? <Attend applies={applies} setApplies={setApplies} /> : tab === "report" ? <Report applies={applies} /> : <ProgramsAdmin applies={applies} />}
    </AdminShell>
  );
}

function ProgramsAdmin({ applies }: { applies: Apply[] }) {
  const [view, setView] = useState<"open" | "past">("open");
  const [add, setAdd] = useState(false);
  const list = PROGRAMS.filter((p) => (view === "open" ? p.date >= TODAY : p.date < TODAY)).sort((a, b) => (view === "open" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)));
  const n = (pid: string) => applies.filter((a) => a.pid === pid).length;
  const att = (pid: string) => applies.filter((a) => a.pid === pid && a.att).length;
  const open = PROGRAMS.filter((p) => p.date >= TODAY);
  const past = PROGRAMS.filter((p) => p.date < TODAY);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="모집 중" value={`${open.length}개`} />
        <Stat label="신청 인원 (모집 중)" value={`${num(open.reduce((s, p) => s + n(p.id), 0))}명`} />
        <Stat label="이번 학기 출석률" value={`${Math.round((past.reduce((s, p) => s + att(p.id), 0) / Math.max(1, past.reduce((s, p) => s + n(p.id), 0))) * 100)}%`} sub="신청자 중 QR 출석" />
        <Stat label="평균 만족도" value={`${(past.reduce((s, p) => s + (p.sat ?? 0), 0) / past.length).toFixed(1)} / 5`} />
      </div>
      <Card className="overflow-hidden">
        <CardHead
          title="프로그램 목록"
          right={
            <div className="flex items-center gap-2">
              <Segmented
                value={view}
                onChange={setView}
                options={[
                  { v: "open", label: "모집·진행" },
                  { v: "past", label: "종료" },
                ]}
              />
              <Button size="sm" onClick={() => setAdd(true)}>
                <Plus className="size-3.5" /> 새 프로그램
              </Button>
            </div>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-[14px]">
            <THead>
              <TH>프로그램</TH>
              <TH>역량</TH>
              <TH>일시</TH>
              <TH>주관</TH>
              <TH r>신청 / 정원</TH>
              <TH r>{view === "open" ? "점수" : "출석 · 만족도"}</TH>
            </THead>
            <tbody className="divide-y">
              {list.map((p) => {
                const k = n(p.id);
                return (
                  <tr key={p.id}>
                    <TD>
                      <div className="flex items-center gap-3">
                        <img src={p.img} alt="" className="size-10 rounded-md object-cover" />
                        <div>
                          <b className="text-[14px]">{p.title}</b>
                          <span className="block text-[12.5px] text-muted-foreground">{p.kind}</span>
                        </div>
                      </div>
                    </TD>
                    <TD>
                      <div className="flex flex-wrap gap-1">
                        {p.comps.map((c) => (
                          <Badge key={c}>{c}</Badge>
                        ))}
                      </div>
                    </TD>
                    <TD className="whitespace-nowrap tabular-nums">
                      {dl(p.date)}
                      {p.date === TODAY && <Badge tone="primary" className="ml-1.5">오늘</Badge>}
                    </TD>
                    <TD className="text-muted-foreground">{p.host}</TD>
                    <TD r>
                      <span className={cn(k >= p.cap && "font-semibold text-primary")}>
                        {k} / {p.cap}
                      </span>
                      <div className="mt-1 ml-auto h-1 w-20 overflow-hidden rounded-full bg-muted">
                        <div className="h-full bg-primary" style={{ width: `${Math.min(100, (k / p.cap) * 100)}%` }} />
                      </div>
                    </TD>
                    <TD r>{view === "open" ? `${p.pts}점` : `${Math.round((att(p.id) / Math.max(1, k)) * 100)}% · ${p.sat?.toFixed(1)}`}</TD>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <Sheet open={add} onOpenChange={setAdd} title="새 프로그램">
        <div className="grid gap-4">
          <Field label="프로그램명">
            <Input placeholder="예: 면접 이미지 메이킹 특강" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="유형">
              <select className={cn(selectCls, "h-11")}>
                {KINDS.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </Field>
            <Field label="마일리지">
              <Input defaultValue="20" inputMode="numeric" />
            </Field>
          </div>
          <div>
            <p className="mb-1.5 text-[13px] font-semibold text-foreground/80">연결 역량</p>
            <div className="flex flex-wrap gap-1.5">
              {COMPS.map((c) => (
                <label key={c} className="flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] has-checked:border-primary has-checked:bg-primary/5">
                  <input type="checkbox" className="accent-[var(--primary)]" /> {c}
                </label>
              ))}
            </div>
          </div>
          <Button onClick={() => (setAdd(false), toast.success("프로그램을 등록했습니다. 학생 앱에 바로 보입니다."))}>등록</Button>
        </div>
      </Sheet>
    </div>
  );
}

function Attend({ applies, setApplies }: Pick<Ctx, "applies" | "setApplies">) {
  const todays = PROGRAMS.filter((p) => p.date === TODAY);
  const [pid, setPid] = useState(todays[0]?.id ?? "p1");
  const [q, setQ] = useState("");
  const roster = applies.filter((a) => a.pid === pid);
  const shown = roster.filter((a) => !q || a.name.includes(q) || a.sid.includes(q));
  const here = roster.filter((a) => a.att).length;
  const p = PG[pid];
  const toggle = (sid: string) => setApplies((x) => x.map((a) => (a.pid === pid && a.sid === sid ? { ...a, att: !a.att, at: a.att ? undefined : new Date().toTimeString().slice(0, 5) } : a)));
  const scan = () => {
    const next = roster.find((a) => !a.att);
    if (!next) return toast("모든 신청자가 출석했습니다.");
    toggle(next.sid);
    toast.success(`${next.name} (${next.dept}) 출석`);
  };
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <select value={pid} onChange={(e) => setPid(e.target.value)} className={cn(selectCls, "min-w-[320px]")}>
          {PROGRAMS.filter((x) => x.date >= ymd(dayOffset(-7)) && x.date <= TODAY).map((x) => (
            <option key={x.id} value={x.id}>
              {dl(x.date)} · {x.title}
            </option>
          ))}
        </select>
        <Button className="ml-auto" onClick={scan}>
          <ScanLine /> QR 스캔
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="신청" value={`${roster.length}명`} />
        <Stat label="출석" value={`${here}명`} />
        <Stat label="출석률" value={`${Math.round((here / Math.max(1, roster.length)) * 100)}%`} />
        <Stat label="장소 · 시간" value={<span className="text-[16px]">{p.time.split(" ")[0]}</span>} sub={p.place} />
      </div>
      <Card className="overflow-hidden">
        <CardHead title="명단" sub="QR을 못 찍은 학생은 이름 옆 칸을 눌러 출석 처리" right={<Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="이름·학번" className="h-9 w-44" />} />
        <div className="max-h-[560px] overflow-y-auto">
          <table className="w-full text-[14px]">
            <THead>
              <TH className="w-12" />
              <TH>이름</TH>
              <TH>학번</TH>
              <TH>학과</TH>
              <TH>학년</TH>
              <TH>출석 시각</TH>
            </THead>
            <tbody className="divide-y">
              {shown.map((a) => (
                <tr key={a.sid + a.name} className={cn(a.att && "bg-primary/[0.03]")}>
                  <TD>
                    <button onClick={() => toggle(a.sid)} aria-label={`${a.name} 출석`} className={cn("grid size-6 cursor-pointer place-items-center rounded-md border", a.att ? "border-primary bg-primary text-white" : "bg-white")}>
                      {a.att && <Check className="size-4" />}
                    </button>
                  </TD>
                  <TD className="font-semibold">{a.name}</TD>
                  <TD className="text-muted-foreground tabular-nums">{a.sid}</TD>
                  <TD>{a.dept}</TD>
                  <TD>{a.year}학년</TD>
                  <TD className="text-muted-foreground tabular-nums">{a.att ? (a.at ?? "QR") : "-"}</TD>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Report({ applies }: { applies: Apply[] }) {
  const done = applies.filter((a) => a.att);
  const byComp = COMPS.map((c) => ({ c, n: done.filter((a) => PG[a.pid].comps.includes(c)).length }));
  const maxC = Math.max(...byComp.map((x) => x.n), 1);
  const low = [...byComp].sort((a, b) => a.n - b.n)[0].c;
  const students = new Set(done.map((a) => a.sid + a.name)).size;
  const byDept = DEPTS.map((dpt) => {
    const rows = done.filter((a) => a.dept === dpt);
    return { dpt, n: rows.length, uniq: new Set(rows.map((a) => a.sid + a.name)).size };
  }).sort((a, b) => b.n - a.n);
  const byYear = [1, 2, 3, 4].map((y) => ({ y, n: done.filter((a) => a.year === y).length }));
  const maxY = Math.max(...byYear.map((x) => x.n), 1);
  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button variant="outline" onClick={() => toast("학기 운영 실적을 엑셀로 내려받았습니다.")}>
          <Download /> 실적 엑셀 받기
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="운영 프로그램" value={`${PROGRAMS.length}개`} />
        <Stat label="참여 연인원" value={`${num(done.length)}명`} sub="출석 기준" />
        <Stat label="참여 실인원" value={`${num(students)}명`} />
        <Stat label="지급 마일리지" value={`${num(done.reduce((s, a) => s + PG[a.pid].pts, 0))}점`} />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="overflow-hidden">
          <CardHead title="역량별 참여" sub="연인원" />
          <div className="space-y-3 p-5">
            {byComp.map(({ c, n }) => (
              <div key={c} className="flex items-center gap-3 text-[14px]">
                <span className="w-16 shrink-0 font-semibold">{c}</span>
                <div className="h-6 flex-1 overflow-hidden rounded bg-muted">
                  <div className="h-full rounded bg-primary/85" style={{ width: `${(n / maxC) * 100}%` }} />
                </div>
                <span className="w-12 text-right tabular-nums">{n}</span>
              </div>
            ))}
            <p className="pt-1 text-[13px] text-muted-foreground">{low} 역량 프로그램 참여가 가장 적습니다. 다음 학기 편성 때 참고하세요.</p>
          </div>
        </Card>
        <Card className="overflow-hidden">
          <CardHead title="학년별 참여" />
          <div className="flex h-[248px] items-end gap-6 px-8 pt-6 pb-5">
            {byYear.map(({ y, n }) => (
              <div key={y} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-[13px] font-semibold tabular-nums">{n}</span>
                <div className="w-full max-w-16 rounded-t-md bg-primary/85" style={{ height: `${(n / maxY) * 160}px` }} />
                <span className="text-[13px] text-muted-foreground">{y}학년</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card className="overflow-hidden">
        <CardHead title="학과별 참여" />
        <table className="w-full text-[14px]">
          <THead>
            <TH>학과</TH>
            <TH r>연인원</TH>
            <TH r>실인원</TH>
            <TH r>1인당 참여</TH>
          </THead>
          <tbody className="divide-y">
            {byDept.map((r) => (
              <tr key={r.dpt}>
                <TD className="font-semibold">{r.dpt}</TD>
                <TD r>{r.n}</TD>
                <TD r>{r.uniq}</TD>
                <TD r>{(r.n / Math.max(1, r.uniq)).toFixed(1)}회</TD>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
