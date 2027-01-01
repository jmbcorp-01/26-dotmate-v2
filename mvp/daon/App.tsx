import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, ChevronDown, ClipboardList, Factory, LayoutDashboard, Monitor, Pause, Play, Plus, ShieldAlert, Tablet, X } from "lucide-react";
import { dayOffset, md, num, useHashRoute, useStored, wd, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, selectCls, Stat, TD, TH, THead, Toast } from "../shared/ui/layout";
import { Logo } from "../shared/ui/logo";
import line from "./img/line.webp";
import { NG_REASONS, STATIONS, ngSum, seedHourly, seedWOs, type Station, type WO } from "./data";

const TODAY = ymd(new Date());
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dday = (s: string) => Math.round((parse(s).getTime() - dayOffset(0).getTime()) / 864e5);
const dueLabel = (s: string) => (dday(s) === 0 ? "오늘" : dday(s) === 1 ? "내일" : `${md(parse(s))}(${wd(parse(s))})`);
const ST = Object.fromEntries(STATIONS.map((s) => [s.id, s])) as Record<string, Station>;

type Ctx = {
  wos: WO[];
  setWos: (f: WO[] | ((p: WO[]) => WO[])) => void;
  stations: Record<string, Station>;
  setStations: (f: Record<string, Station> | ((p: Record<string, Station>) => Record<string, Station>)) => void;
  go: (r: string) => void;
};

export default function App() {
  const [route, go] = useHashRoute("");
  const [wos, setWos, r1] = useStored<WO[]>(`daon:wos:${TODAY}`, seedWOs);
  const [stations, setStations, r2] = useStored<Record<string, Station>>(`daon:st:${TODAY}`, () => ST);
  const [seg, arg] = route.split("/");
  useEffect(() => { window.scrollTo(0, 0); }, [seg, arg]);
  const admin = seg === "admin";
  const c: Ctx = { wos, setWos, stations, setStations, go };
  return (
    <>
      <Toast />
      {admin ? <Admin tab={arg || "board"} {...c} reset={() => (r1(), r2(), toast("처음 데이터로 되돌렸습니다."))} /> : <Floor sid={arg || "P2"} {...c} />}
      <nav aria-label="화면 바꾸기" className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-[#18181b]/95 p-1 whitespace-nowrap shadow-lg ring-1 ring-white/10 backdrop-blur md:right-5 md:left-auto md:translate-x-0">
        {(
          [
            ["", "현장 태블릿", Tablet],
            ["admin/board", "사무실 현황판", Monitor],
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

/* ───────────────────────── 현장 태블릿 ───────────────────────── */

function Floor({ sid, wos, setWos, stations, setStations, go }: Ctx & { sid: string }) {
  const st = stations[sid] ?? stations.P2;
  const mine = wos.filter((w) => w.station === st.id && w.status !== "완료").sort((a, b) => a.seq - b.seq);
  const cur = mine.find((w) => w.status === "진행") ?? mine[0];
  const done = wos.filter((w) => w.station === st.id && w.status === "완료");
  const [ngOpen, setNgOpen] = useState(false);
  const [pick, setPick] = useState(false);
  const [stopOpen, setStopOpen] = useState(false);
  const [clock, setClock] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 20000);
    return () => clearInterval(t);
  }, []);
  const upd = (id: string, f: (w: WO) => WO) => setWos((p) => p.map((w) => (w.id === id ? f(w) : w)));
  const setStatus = (s: Station["status"], reason?: string) => setStations((p) => ({ ...p, [st.id]: { ...p[st.id], status: s, stopReason: reason } }));
  const add = (n: number) => {
    if (!cur) return;
    if (cur.status !== "진행") upd(cur.id, (w) => ({ ...w, status: "진행", startedAt: clock.toTimeString().slice(0, 5) }));
    if (st.status !== "가동") setStatus("가동");
    upd(cur.id, (w) => ({ ...w, good: Math.min(w.qty, w.good + n) }));
  };
  const finish = () => {
    if (!cur) return;
    upd(cur.id, (w) => ({ ...w, status: "완료" }));
    toast.success(`${cur.part} 작업 완료로 보고했습니다. 사무실 현황판에 바로 반영돼요.`);
  };
  const ng = cur ? ngSum(cur) : 0;
  const pct = cur ? Math.round((cur.good / cur.qty) * 100) : 0;
  return (
    <div className="min-h-dvh bg-[#0f0f11] text-white">
      <header className="flex h-16 items-center gap-4 border-b border-white/10 px-5">
        <Logo v="board" label="다온산업" className="size-7 text-[#f59e0b]" />
        <button onClick={() => setPick(true)} className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-white/8 px-3 py-1.5 text-[16px] font-bold">
          {st.name} <ChevronDown className="size-4 text-white/60" />
        </button>
        <span className={cn("flex items-center gap-1.5 text-[14px] font-semibold", st.status === "가동" ? "text-emerald-400" : st.status === "정지" ? "text-red-400" : "text-white/55")}>
          <span className={cn("size-2 rounded-full", st.status === "가동" ? "bg-emerald-400" : st.status === "정지" ? "bg-red-400" : "bg-white/40")} />
          {st.status}
          {st.stopReason && ` · ${st.stopReason}`}
        </span>
        <div className="ml-auto text-right leading-tight">
          <p className="text-[15px] font-semibold">{st.worker}</p>
          <p className="text-[12px] text-white/50 num">
            주간조 · {clock.getHours()}:{String(clock.getMinutes()).padStart(2, "0")}
          </p>
        </div>
      </header>

      <div className="grid gap-5 p-5 pb-24 lg:grid-cols-[minmax(0,1fr)_340px]">
        {cur ? (
          <section className="rounded-[18px] bg-[#1a1a1e] p-6 ring-1 ring-white/8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[14px] text-white/55 num">
                  {cur.id} · {cur.pno} · {cur.customer}
                </p>
                <h1 className="mt-1 text-[30px] font-bold tracking-tight">{cur.part}</h1>
              </div>
              <span className={cn("rounded-full px-3 py-1 text-[14px] font-semibold", dday(cur.due) <= 0 ? "bg-red-500/15 text-red-300" : "bg-white/8 text-white/75")}>납기 {dueLabel(cur.due)}</span>
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3">
              {[
                ["지시", num(cur.qty), ""],
                ["양품", num(cur.good), "text-emerald-400"],
                ["불량", num(ng), ng ? "text-red-400" : ""],
              ].map(([k, v, c]) => (
                <div key={k} className="rounded-[14px] bg-black/30 p-4">
                  <p className="text-[14px] text-white/55">{k}</p>
                  <p className={cn("mt-1 text-[40px] leading-none font-bold num", c)}>{v}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 h-3 overflow-hidden rounded-full bg-white/8">
              <div className="h-full rounded-full bg-[#f59e0b] transition-[width]" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-2 text-[14px] text-white/55 num">
              {pct}% · 남은 수량 {num(cur.qty - cur.good)}개{cur.startedAt && ` · ${cur.startedAt} 시작`}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <button onClick={() => add(1)} className="h-24 cursor-pointer rounded-[16px] bg-emerald-600 text-[22px] font-bold active:scale-[.98]">
                양품 +1
              </button>
              <button onClick={() => add(10)} className="h-24 cursor-pointer rounded-[16px] bg-emerald-700 text-[22px] font-bold active:scale-[.98]">
                양품 +10
              </button>
              <button onClick={() => setNgOpen(true)} className="h-24 cursor-pointer rounded-[16px] bg-red-600/90 text-[22px] font-bold active:scale-[.98]">
                불량 등록
              </button>
              {st.status === "정지" ? (
                <button onClick={() => (setStatus("가동"), toast("가동을 다시 시작했습니다."))} className="flex h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-[16px] bg-white/10 text-[18px] font-bold">
                  <Play className="size-6" /> 재가동
                </button>
              ) : (
                <button onClick={() => setStopOpen(true)} className="flex h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-[16px] bg-white/10 text-[18px] font-bold">
                  <Pause className="size-6" /> 비가동
                </button>
              )}
            </div>
            <Button size="lg" onClick={finish} className="mt-4 h-14 w-full bg-[#f59e0b] text-[17px] text-black hover:bg-[#f59e0b]/90">
              작업 완료 보고
            </Button>
          </section>
        ) : (
          <section className="grid place-items-center rounded-[18px] bg-[#1a1a1e] p-10 text-white/60">오늘 배정된 작업을 모두 마쳤습니다.</section>
        )}

        <aside className="space-y-4">
          <div className="rounded-[18px] bg-[#1a1a1e] p-5 ring-1 ring-white/8">
            <p className="text-[14px] font-semibold text-white/60">다음 작업</p>
            <ul className="mt-2 divide-y divide-white/8">
              {mine
                .filter((w) => w.id !== cur?.id)
                .map((w) => (
                  <li key={w.id} className="py-3">
                    <p className="text-[16px] font-semibold">{w.part}</p>
                    <p className="text-[13px] text-white/50 num">
                      {num(w.qty)}개 · 납기 {dueLabel(w.due)}
                    </p>
                  </li>
                ))}
              {mine.length <= 1 && <li className="py-3 text-[14px] text-white/45">대기 중인 작업이 없습니다.</li>}
            </ul>
          </div>
          <div className="rounded-[18px] bg-[#1a1a1e] p-5 ring-1 ring-white/8">
            <p className="text-[14px] font-semibold text-white/60">오늘 이 설비</p>
            <p className="mt-2 text-[28px] font-bold num">{num(wos.filter((w) => w.station === st.id).reduce((a, w) => a + w.good, 0))}개</p>
            <p className="text-[13px] text-white/50">완료 보고 {done.length}건</p>
          </div>
          <img src={line} alt="" className="hidden aspect-[4/3] w-full rounded-[18px] object-cover opacity-70 lg:block" />
        </aside>
      </div>

      <StopSheet open={stopOpen} setOpen={setStopOpen} onPick={(r) => (setStatus("정지", r), toast(`비가동 등록: ${r}`))} />
      <Sheet open={ngOpen} onOpenChange={setNgOpen} title="불량 등록">
        <div className="grid grid-cols-2 gap-2">
          {NG_REASONS.map((r) => (
            <button key={r} onClick={() => cur && (upd(cur.id, (w) => ({ ...w, ng: { ...w.ng, [r]: (w.ng[r] ?? 0) + 1 } })), toast(`불량 1개 (${r})`), setNgOpen(false))} className="h-16 cursor-pointer rounded-[12px] border text-[16px] font-semibold hover:border-red-400 hover:bg-red-50">
              {r}
            </button>
          ))}
        </div>
      </Sheet>
      <Sheet open={pick} onOpenChange={setPick} title="설비 선택">
        <ul className="divide-y rounded-[10px] border">
          {Object.values(stations).map((s) => (
            <li key={s.id}>
              <button onClick={() => (go(`floor/${s.id}`), setPick(false))} className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left hover:bg-muted/50">
                <span>
                  <b className="text-[15px]">{s.name}</b>
                  <span className="ml-2 text-[13px] text-muted-foreground">{s.worker}</span>
                </span>
                <Badge tone={s.status === "가동" ? "primary" : s.status === "정지" ? "danger" : "neutral"}>{s.status}</Badge>
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  );
}

function StopSheet({ open, setOpen, onPick }: { open: boolean; setOpen: (v: boolean) => void; onPick: (r: string) => void }) {
  return (
    <Sheet open={open} onOpenChange={setOpen} title="비가동 사유">
      <div className="grid grid-cols-2 gap-2">
        {["금형 교체", "자재 대기", "설비 고장", "품질 확인", "휴식", "기타"].map((r) => (
          <button key={r} onClick={() => (onPick(r), setOpen(false))} className="h-16 cursor-pointer rounded-[12px] border text-[16px] font-semibold hover:bg-muted">
            {r}
          </button>
        ))}
      </div>
    </Sheet>
  );
}

/* ───────────────────────── 사무실 현황판 ───────────────────────── */

function Admin({ tab, wos, setWos, stations, reset }: Ctx & { tab: string; reset: () => void }) {
  const risk = wos.filter((w) => w.status !== "완료" && w.good > 0 && dday(w.due) <= 1 && w.good / w.qty < 0.7);
  const nav = [
    { id: "board", label: "생산 현황판", icon: LayoutDashboard, badge: risk.length },
    { id: "orders", label: "작업지시", icon: ClipboardList },
    { id: "quality", label: "불량 현황", icon: ShieldAlert },
  ];
  const titles: Record<string, string> = { board: `생산 현황판 · ${md(new Date())}(${wd(new Date())}) 주간조`, orders: "작업지시", quality: "불량 현황 · 오늘" };
  return (
    <AdminShell brand="다온산업" logo="board" sub="생산 현황" nav={nav} active={tab} base="admin/" onReset={reset} title={titles[tab] ?? ""}>
      {tab === "orders" ? <Orders wos={wos} setWos={setWos} /> : tab === "quality" ? <Quality wos={wos} /> : <Board wos={wos} stations={stations} risk={risk} />}
    </AdminShell>
  );
}

function Board({ wos, stations, risk }: { wos: WO[]; stations: Record<string, Station>; risk: WO[] }) {
  const [base] = useState(seedHourly);
  const good = wos.reduce((a, w) => a + w.good, 0);
  const bsum = base.reduce((a, h) => a + h.good, 0);
  const hourly = base.map((h) => ({ ...h, good: Math.round((h.good / bsum) * good) }));
  const ng = wos.reduce((a, w) => a + ngSum(w), 0);
  const plan = wos.reduce((a, w) => a + w.qty, 0);
  const max = Math.max(...hourly.map((h) => h.good));
  const running = Object.values(stations).filter((s) => s.status === "가동").length;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="오늘 생산 (양품)" value={`${num(good)}개`} sub={`계획 ${num(plan)}개의 ${Math.round((good / plan) * 100)}%`} />
        <Stat label="불량률" value={`${((ng / Math.max(1, good + ng)) * 100).toFixed(2)}%`} sub={`불량 ${num(ng)}개`} />
        <Stat label="가동 중 설비" value={`${running} / ${STATIONS.length}`} alert={Object.values(stations).some((s) => s.status === "정지")} sub={Object.values(stations).filter((s) => s.status === "정지").map((s) => `${s.name} ${s.stopReason ?? ""}`).join(", ") || "정지 없음"} />
        <Stat label="납기 위험" value={`${risk.length}건`} alert={risk.length > 0} sub="내일까지인데 70% 미만" />
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {Object.values(stations).map((s) => {
          const cur = wos.filter((w) => w.station === s.id && w.status !== "완료").sort((a, b) => a.seq - b.seq);
          const w = cur.find((x) => x.status === "진행") ?? cur[0];
          const p = w ? Math.round((w.good / w.qty) * 100) : 100;
          return (
            <Card key={s.id} className="p-4">
              <div className="flex items-center justify-between">
                <b className="text-[15px]">{s.name}</b>
                <span className={cn("flex items-center gap-1.5 text-[12.5px] font-semibold", s.status === "가동" ? "text-emerald-600" : s.status === "정지" ? "text-red-600" : "text-muted-foreground")}>
                  <span className={cn("size-2 rounded-full", s.status === "가동" ? "bg-emerald-500" : s.status === "정지" ? "bg-red-500" : "bg-zinc-300")} />
                  {s.status}
                </span>
              </div>
              <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                {s.worker}
                {s.stopReason && s.status === "정지" && ` · ${s.stopReason}`}
              </p>
              {w ? (
                <>
                  <p className="mt-3 truncate text-[14px] font-semibold">{w.part}</p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                    <div className={cn("h-full rounded-full", dday(w.due) <= 1 && p < 80 ? "bg-red-500" : "bg-accent")} style={{ width: `${p}%` }} />
                  </div>
                  <p className="mt-1.5 flex justify-between text-[12.5px] text-muted-foreground num">
                    <span>
                      {num(w.good)} / {num(w.qty)}
                    </span>
                    <span>납기 {dueLabel(w.due)}</span>
                  </p>
                </>
              ) : (
                <p className="mt-3 text-[13px] text-muted-foreground">배정된 작업 없음</p>
              )}
            </Card>
          );
        })}
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <Card className="overflow-hidden">
          <CardHead title="시간대별 생산량" sub="양품 기준 · 12시 점심" />
          <div className="flex h-[220px] items-end gap-2 px-5 pt-4 pb-3">
            {hourly.map((h) => (
              <div key={h.h} className="flex flex-1 flex-col items-center gap-1.5">
                <span className="text-[11px] text-muted-foreground num">{num(h.good)}</span>
                <div className="w-full rounded-t bg-accent/85" style={{ height: `${(h.good / max) * 150}px` }} />
                <span className="text-[11.5px] text-muted-foreground num">{h.h}시</span>
              </div>
            ))}
          </div>
        </Card>
        <Card className="overflow-hidden">
          <CardHead title="납기 위험 작업" sub={`${risk.length}건`} />
          <ul className="divide-y">
            {risk.map((w) => (
              <li key={w.id} className="flex items-center gap-3 px-5 py-3">
                <AlertTriangle className="size-4 shrink-0 text-red-500" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold">{w.part}</p>
                  <p className="text-[12.5px] text-muted-foreground">
                    {ST[w.station].name} · {w.customer}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[13px] font-semibold num">{Math.round((w.good / w.qty) * 100)}%</p>
                  <p className="text-[12px] text-red-600">{dueLabel(w.due)}</p>
                </div>
              </li>
            ))}
            {!risk.length && <li className="px-5 py-8 text-center text-[13px] text-muted-foreground">납기 위험 작업이 없습니다.</li>}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function Orders({ wos, setWos }: Pick<Ctx, "wos" | "setWos">) {
  const [view, setView] = useState<"open" | "done">("open");
  const [add, setAdd] = useState(false);
  const [f, setF] = useState({ part: "", pno: "", customer: "한성시트", station: "P1", qty: "1000", due: ymd(dayOffset(3)) });
  const list = wos.filter((w) => (view === "open" ? w.status !== "완료" : w.status === "완료")).sort((a, b) => a.due.localeCompare(b.due) || a.seq - b.seq);
  const create = () => {
    if (!f.part) return toast.error("품명을 입력해 주세요.");
    const n = wos.length + 1;
    setWos((p) => [...p, { id: `WO-${TODAY.slice(5).replace("-", "")}-${String(n).padStart(2, "0")}`, part: f.part, pno: f.pno || "-", customer: f.customer, station: f.station, qty: Number(f.qty) || 0, good: 0, ng: {}, due: f.due, status: "대기", seq: 100 + n }]);
    setAdd(false);
    toast.success(`${ST[f.station].name} 태블릿에 작업지시를 내렸습니다.`);
  };
  return (
    <Card className="overflow-hidden">
      <CardHead
        title="작업지시"
        right={
          <div className="flex items-center gap-2">
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { v: "open", label: "진행·대기" },
                { v: "done", label: "완료" },
              ]}
            />
            <Button size="sm" onClick={() => setAdd(true)}>
              <Plus className="size-3.5" /> 작업지시
            </Button>
          </div>
        }
      />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-[14px]">
          <THead>
            <TH>지시번호</TH>
            <TH>품명 · 품번</TH>
            <TH>고객사</TH>
            <TH>설비</TH>
            <TH r>진행</TH>
            <TH r>불량</TH>
            <TH>납기</TH>
            <TH>상태</TH>
          </THead>
          <tbody className="divide-y">
            {list.map((w) => (
              <tr key={w.id}>
                <TD className="text-muted-foreground num">{w.id}</TD>
                <TD>
                  <b>{w.part}</b>
                  <span className="block text-[12.5px] text-muted-foreground">{w.pno}</span>
                </TD>
                <TD>{w.customer}</TD>
                <TD>
                  <select value={w.station} onChange={(e) => (setWos((p) => p.map((x) => (x.id === w.id ? { ...x, station: e.target.value } : x))), toast("설비를 바꿨습니다."))} className={cn(selectCls, "h-8 text-[13px]")} disabled={w.status === "완료"}>
                    {STATIONS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </TD>
                <TD r>
                  {num(w.good)} / {num(w.qty)}
                </TD>
                <TD r className={cn(ngSum(w) > 0 && "text-red-600")}>{ngSum(w)}</TD>
                <TD className={cn(dday(w.due) <= 0 && w.status !== "완료" && "font-semibold text-red-600")}>{dueLabel(w.due)}</TD>
                <TD>
                  <Badge tone={w.status === "진행" ? "primary" : w.status === "완료" ? "solid" : "neutral"}>{w.status}</Badge>
                </TD>
              </tr>
            ))}
            {!list.length && (
              <tr>
                <TD colSpan={8} className="py-10 text-center text-muted-foreground">
                  해당하는 작업지시가 없습니다.
                </TD>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Sheet open={add} onOpenChange={setAdd} title="작업지시 내리기">
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="품명">
              <Input value={f.part} onChange={(e) => setF({ ...f, part: e.target.value })} placeholder="예: 시트 레일 브래킷" />
            </Field>
            <Field label="품번">
              <Input value={f.pno} onChange={(e) => setF({ ...f, pno: e.target.value })} placeholder="SR-2210-B" />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="고객사">
              <select value={f.customer} onChange={(e) => setF({ ...f, customer: e.target.value })} className={cn(selectCls, "h-11")}>
                {["한성시트", "대원오토", "그린모빌"].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="설비">
              <select value={f.station} onChange={(e) => setF({ ...f, station: e.target.value })} className={cn(selectCls, "h-11")}>
                {STATIONS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="지시 수량">
              <Input value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value.replace(/\D/g, "") })} inputMode="numeric" />
            </Field>
            <Field label="납기">
              <Input type="date" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} />
            </Field>
          </div>
          <Button onClick={create}>현장 태블릿으로 보내기</Button>
        </div>
      </Sheet>
    </Card>
  );
}

function Quality({ wos }: { wos: WO[] }) {
  const byReason = NG_REASONS.map((r) => ({ r, n: wos.reduce((a, w) => a + (w.ng[r] ?? 0), 0) })).sort((a, b) => b.n - a.n);
  const total = byReason.reduce((a, x) => a + x.n, 0);
  let acc = 0;
  const byPart = Object.values(
    wos.reduce<Record<string, { part: string; good: number; ng: number }>>((m, w) => {
      m[w.part] ??= { part: w.part, good: 0, ng: 0 };
      m[w.part].good += w.good;
      m[w.part].ng += ngSum(w);
      return m;
    }, {}),
  )
    .filter((x) => x.good)
    .sort((a, b) => b.ng / (b.good + b.ng) - a.ng / (a.good + a.ng));
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Card className="overflow-hidden">
        <CardHead title="불량 사유" sub={`총 ${total}개 · 많은 순`} />
        <div className="space-y-3 p-5">
          {byReason.map(({ r, n }) => {
            acc += n;
            return (
              <div key={r} className="flex items-center gap-3 text-[14px]">
                <span className="w-24 shrink-0 font-semibold">{r}</span>
                <div className="h-6 flex-1 overflow-hidden rounded bg-muted">
                  <div className="h-full rounded bg-red-500/80" style={{ width: `${(n / Math.max(1, byReason[0].n)) * 100}%` }} />
                </div>
                <span className="w-10 text-right num">{n}</span>
                <span className="w-12 text-right text-[12.5px] text-muted-foreground num">{total ? Math.round((acc / total) * 100) : 0}%</span>
              </div>
            );
          })}
          <p className="pt-1 text-[13px] text-muted-foreground">오른쪽 숫자는 누적 비율입니다. 위 두세 가지가 대부분이면 그것부터 원인을 잡습니다.</p>
        </div>
      </Card>
      <Card className="overflow-hidden">
        <CardHead title="품목별 불량률" />
        <table className="w-full text-[14px]">
          <THead>
            <TH>품목</TH>
            <TH r>양품</TH>
            <TH r>불량</TH>
            <TH r>불량률</TH>
          </THead>
          <tbody className="divide-y">
            {byPart.map((x) => {
              const rate = (x.ng / (x.good + x.ng)) * 100;
              return (
                <tr key={x.part}>
                  <TD className="font-semibold">{x.part}</TD>
                  <TD r>{num(x.good)}</TD>
                  <TD r>{x.ng}</TD>
                  <TD r className={cn(rate > 1.5 && "font-semibold text-red-600")}>{rate.toFixed(2)}%</TD>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
