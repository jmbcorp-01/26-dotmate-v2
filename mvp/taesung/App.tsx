import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, ArrowLeft, Check, ClipboardCheck, Cog, Monitor, Package, QrCode, ScanLine, Smartphone, Wrench, X } from "lucide-react";
import { dayOffset, md, num, useHashRoute, useStored, wd, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input, Textarea } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, selectCls, Stat, TD, TH, THead, Toast } from "../shared/ui/layout";
import { Logo } from "../shared/ui/logo";
import machineImg from "./img/machine.webp";
import repairImg from "./img/repair.webp";
import { EQUIPS, PARTS, checklistOf, seedChecks, seedRepairs, type Check as Chk, type Equip, type Part, type Repair } from "./data";

const TODAY = ymd(new Date());
const parse = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dl = (s: string) => `${md(parse(s))}(${wd(parse(s))})`;
const E = Object.fromEntries(EQUIPS.map((e) => [e.id, e])) as Record<string, Equip>;
const PT = Object.fromEntries(PARTS.map((p) => [p.id, p])) as Record<string, Part>;
const ME = "최성민";

type Ctx = {
  checks: Chk[];
  setChecks: (f: Chk[] | ((p: Chk[]) => Chk[])) => void;
  repairs: Repair[];
  setRepairs: (f: Repair[] | ((p: Repair[]) => Repair[])) => void;
  parts: Part[];
  setParts: (f: Part[] | ((p: Part[]) => Part[])) => void;
  go: (r: string) => void;
};

export default function App() {
  const [route, go] = useHashRoute("");
  const [checks, setChecks, r1] = useStored<Chk[]>(`taesung:checks:${TODAY}`, seedChecks);
  const [repairs, setRepairs, r2] = useStored<Repair[]>(`taesung:repairs:${TODAY}`, seedRepairs);
  const [parts, setParts, r3] = useStored<Part[]>(`taesung:parts:${TODAY}`, () => PARTS);
  const [seg, arg] = route.split("/");
  useEffect(() => { window.scrollTo(0, 0); }, [seg, arg]);
  const admin = seg === "admin";
  const c: Ctx = { checks, setChecks, repairs, setRepairs, parts, setParts, go };
  return (
    <>
      <Toast />
      {admin ? <Admin tab={arg || "home"} {...c} reset={() => (r1(), r2(), r3(), toast("처음 데이터로 되돌렸습니다."))} /> : <Mobile eid={seg === "eq" ? arg : undefined} {...c} />}
      <nav aria-label="화면 바꾸기" className={cn("fixed left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-[#0f1a13]/95 p-1 whitespace-nowrap shadow-lg backdrop-blur md:right-5 md:left-auto md:translate-x-0", admin ? "bottom-4" : "bottom-[96px] md:bottom-4")}>
        {(
          [
            ["", "현장 점검 앱", Smartphone],
            ["admin/home", "설비 관리", Monitor],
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

/* ───────────────────────── 현장 점검 앱 ───────────────────────── */

function Mobile({ eid, checks, setChecks, repairs, setRepairs, go }: Ctx & { eid?: string }) {
  const todayDone = (id: string) => checks.some((c) => c.eid === id && c.date === TODAY);
  const left = EQUIPS.filter((e) => !todayDone(e.id));
  const [scanning, setScanning] = useState(false);
  const scan = () => {
    setScanning(true);
    setTimeout(() => {
      setScanning(false);
      go(`eq/${(left[0] ?? EQUIPS[0]).id}`);
    }, 900);
  };
  const e = eid ? E[eid] : undefined;
  return (
    <div className="min-h-dvh bg-[#e3e8e4] md:grid md:place-items-center md:py-8">
      <div className="relative mx-auto flex h-dvh w-full max-w-[420px] flex-col overflow-hidden bg-[#f4f6f4] md:h-[820px] md:rounded-[36px] md:border md:border-black/10 md:shadow-2xl">
        {e ? (
          <EquipPage e={e} checks={checks} setChecks={setChecks} repairs={repairs} setRepairs={setRepairs} back={() => go("")} />
        ) : (
          <>
            <header className="bg-primary px-5 pt-5 pb-6 text-white">
              <div className="flex items-center justify-between">
                <Logo v="gauge" label="태성기공" className="size-7 text-white" />
                <span className="text-[12.5px] text-white/70">{ME} · 설비보전</span>
              </div>
              <p className="mt-5 text-[14px] text-white/70">
                {dl(TODAY)} 일상 점검
              </p>
              <p className="text-[24px] font-bold">
                {EQUIPS.length - left.length} / {EQUIPS.length}대 완료
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-white" style={{ width: `${((EQUIPS.length - left.length) / EQUIPS.length) * 100}%` }} />
              </div>
            </header>
            <main className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-6">
              <button onClick={scan} className="flex w-full cursor-pointer items-center gap-4 rounded-[16px] bg-white p-4 text-left shadow-sm ring-1 ring-black/5">
                <span className="grid size-12 place-items-center rounded-[12px] bg-primary text-white">
                  <ScanLine className="size-6" />
                </span>
                <span>
                  <b className="block text-[16px]">설비 QR 찍기</b>
                  <span className="text-[13px] text-muted-foreground">설비 옆 QR을 찍으면 점검표와 고장 이력이 열려요</span>
                </span>
              </button>
              {repairs.some((r) => r.status !== "완료") && (
                <Card className="mt-3 border-red-200 bg-red-50 p-4">
                  <p className="flex items-center gap-1.5 text-[13px] font-semibold text-red-800">
                    <AlertTriangle className="size-4" /> 수리 대기·진행
                  </p>
                  {repairs
                    .filter((r) => r.status !== "완료")
                    .map((r) => (
                      <button key={r.id} onClick={() => go(`eq/${r.eid}`)} className="mt-2 block w-full cursor-pointer text-left">
                        <p className="text-[14px] font-semibold">
                          {E[r.eid].name} <span className="text-[12px] font-normal text-red-700">· {r.status}</span>
                        </p>
                        <p className="truncate text-[12.5px] text-red-900/70">{r.symptom}</p>
                      </button>
                    ))}
                </Card>
              )}
              <p className="mt-5 mb-2 px-1 text-[14px] font-bold">오늘 점검할 설비</p>
              <Card className="divide-y">
                {EQUIPS.map((x) => {
                  const done = todayDone(x.id);
                  return (
                    <button key={x.id} onClick={() => go(`eq/${x.id}`)} className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left">
                      <span className={cn("grid size-8 place-items-center rounded-full", done ? "bg-primary text-white" : "bg-muted text-muted-foreground")}>{done ? <Check className="size-4" /> : <QrCode className="size-4" />}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14.5px] font-semibold">{x.name}</span>
                        <span className="text-[12px] text-muted-foreground">
                          {x.id} · {x.loc}
                        </span>
                      </span>
                      {x.status === "고장" ? <Badge tone="danger">고장</Badge> : x.status === "점검 필요" ? <Badge tone="warn">점검 필요</Badge> : null}
                    </button>
                  );
                })}
              </Card>
            </main>
          </>
        )}
        {scanning && (
          <div className="absolute inset-0 z-40 grid place-items-center bg-black/85">
            <div className="relative size-56 rounded-[24px] border-2 border-white/80">
              <span className="absolute inset-x-4 top-1/2 h-0.5 animate-pulse bg-emerald-400" />
            </div>
            <p className="absolute bottom-32 text-[14px] text-white/80">QR을 네모 안에 맞춰 주세요</p>
          </div>
        )}
      </div>
    </div>
  );
}

function EquipPage({ e, checks, setChecks, repairs, setRepairs, back }: { e: Equip; back: () => void } & Pick<Ctx, "checks" | "setChecks" | "repairs" | "setRepairs">) {
  const items = checklistOf(e);
  const done = checks.find((c) => c.eid === e.id && c.date === TODAY);
  const [vals, setVals] = useState<Record<string, string | boolean>>({});
  const [report, setReport] = useState(false);
  const [symptom, setSymptom] = useState("");
  const history = repairs.filter((r) => r.eid === e.id).sort((a, b) => b.at.localeCompare(a.at));
  const out = (it: (typeof items)[number]) => it.min !== undefined && vals[it.id] !== undefined && vals[it.id] !== "" && (Number(vals[it.id]) < it.min || Number(vals[it.id]) > (it.max ?? Infinity));
  const save = () => {
    const missing = items.filter((it) => vals[it.id] === undefined || vals[it.id] === "");
    if (missing.length) return toast.error(`${missing[0].label} 항목을 확인해 주세요.`);
    const bad = items.some((it) => vals[it.id] === false || out(it));
    setChecks((p) => [...p, { eid: e.id, date: TODAY, by: ME, ok: !bad }]);
    toast.success(bad ? "점검 저장. 이상 항목이 있어 관리 화면에 표시됩니다." : "점검을 저장했습니다.");
    if (bad) setReport(true);
  };
  return (
    <>
      <header className="relative h-44 shrink-0">
        <img src={e.type === "press" ? repairImg : machineImg} alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-black/10" />
        <button onClick={back} aria-label="뒤로" className="absolute top-4 left-4 grid size-9 cursor-pointer place-items-center rounded-full bg-black/40 text-white">
          <ArrowLeft className="size-5" />
        </button>
        <div className="absolute bottom-4 left-5 text-white">
          <p className="text-[13px] text-white/75">
            {e.id} · {e.loc} · {e.maker} {e.year}
          </p>
          <p className="text-[21px] font-bold">{e.name}</p>
        </div>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-6">
        {done ? (
          <Card className="flex items-center gap-3 p-4">
            <span className={cn("grid size-9 place-items-center rounded-full", done.ok ? "bg-primary text-white" : "bg-red-100 text-red-700")}>{done.ok ? <Check className="size-5" /> : <AlertTriangle className="size-5" />}</span>
            <p className="text-[14px]">
              오늘 점검 완료 · {done.by} {done.ok ? "· 이상 없음" : "· 이상 있음"}
            </p>
          </Card>
        ) : (
          <Card className="p-4">
            <p className="text-[15px] font-bold">오늘 점검표</p>
            <ul className="mt-2 divide-y">
              {items.map((it) => (
                <li key={it.id} className="flex items-center gap-3 py-3">
                  <span className="min-w-0 flex-1 text-[14px]">
                    {it.label}
                    {it.min !== undefined && (
                      <span className="block text-[12px] text-muted-foreground">
                        기준 {it.min}~{it.max} {it.unit}
                      </span>
                    )}
                  </span>
                  {it.min !== undefined ? (
                    <Input value={String(vals[it.id] ?? "")} onChange={(ev) => setVals({ ...vals, [it.id]: ev.target.value })} inputMode="decimal" placeholder={it.unit} aria-invalid={out(it)} className="h-10 w-24 text-right" />
                  ) : (
                    <div className="flex gap-1">
                      {[true, false].map((v) => (
                        <button key={String(v)} onClick={() => setVals({ ...vals, [it.id]: v })} className={cn("h-9 w-12 cursor-pointer rounded-[8px] border text-[13px] font-bold", vals[it.id] === v ? (v ? "border-primary bg-primary text-white" : "border-red-500 bg-red-500 text-white") : "bg-white")}>
                          {v ? "OK" : "NG"}
                        </button>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <Button size="lg" className="mt-2 w-full" onClick={save}>
              점검 저장
            </Button>
          </Card>
        )}
        <Button variant="outline" size="lg" className="mt-3 w-full border-red-200 text-red-700 hover:bg-red-50" onClick={() => setReport(true)}>
          <Wrench /> 고장 신고
        </Button>
        <p className="mt-5 mb-2 px-1 text-[14px] font-bold">고장·수리 이력</p>
        <Card className="divide-y">
          {history.map((r) => (
            <div key={r.id} className="px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] text-muted-foreground num">{dl(r.at)}</span>
                <Badge tone={r.status === "완료" ? "neutral" : r.status === "수리 중" ? "warn" : "danger"}>{r.status}</Badge>
              </div>
              <p className="mt-1 text-[14px] font-semibold">{r.symptom}</p>
              {r.cause && <p className="text-[13px] text-muted-foreground">원인: {r.cause}</p>}
              {r.parts?.length ? <p className="text-[12.5px] text-muted-foreground">교체: {r.parts.map((p) => `${PT[p.pid].name} ${p.qty}`).join(", ")}</p> : null}
            </div>
          ))}
          {!history.length && <p className="p-5 text-center text-[13px] text-muted-foreground">고장 이력이 없습니다.</p>}
        </Card>
      </main>
      <Sheet open={report} onOpenChange={setReport} title="고장 신고">
        <Textarea value={symptom} onChange={(ev) => setSymptom(ev.target.value)} placeholder="증상 (예: 램 하강 속도 느림, 실린더 누유)" className="min-h-24" />
        <Button
          size="lg"
          className="mt-4 w-full"
          onClick={() => {
            if (!symptom) return toast.error("증상을 적어 주세요.");
            const n = new Date();
            setRepairs((p) => [{ id: `RP-${TODAY.slice(5).replace("-", "")}-${String(p.length + 1).padStart(2, "0")}`, eid: e.id, at: `${TODAY} ${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`, symptom, reporter: `${ME} (설비)`, status: "신고" }, ...p]);
            setReport(false);
            setSymptom("");
            toast.success("고장 신고를 보냈습니다. 설비보전 담당에게 알림이 갑니다.");
          }}
        >
          신고 보내기
        </Button>
      </Sheet>
    </>
  );
}

/* ───────────────────────── 설비 관리 ───────────────────────── */

function Admin({ tab, checks, repairs, setRepairs, parts, setParts, reset }: Ctx & { tab: string; reset: () => void }) {
  const open = repairs.filter((r) => r.status !== "완료");
  const low = parts.filter((p) => p.stock < p.min);
  const nav = [
    { id: "home", label: "설비 현황", icon: Cog },
    { id: "repairs", label: "고장·수리", icon: Wrench, badge: open.length },
    { id: "checks", label: "점검 이행", icon: ClipboardCheck },
    { id: "parts", label: "예비 부품", icon: Package, badge: low.length },
  ];
  const titles: Record<string, string> = { home: "설비 현황", repairs: "고장·수리", checks: "점검 이행 · 최근 2주", parts: "예비 부품" };
  return (
    <AdminShell brand="태성기공" logo="gauge" sub="설비 보전" nav={nav} active={tab} base="admin/" onReset={reset} title={titles[tab] ?? ""}>
      {tab === "repairs" ? <Repairs repairs={repairs} setRepairs={setRepairs} parts={parts} setParts={setParts} /> : tab === "checks" ? <Checks checks={checks} /> : tab === "parts" ? <Parts parts={parts} setParts={setParts} /> : <Home checks={checks} repairs={repairs} low={low} />}
    </AdminShell>
  );
}

function Home({ checks, repairs, low }: { checks: Chk[]; repairs: Repair[]; low: Part[] }) {
  const month = TODAY.slice(0, 7);
  const mr = repairs.filter((r) => r.at.startsWith(month));
  const fin = repairs.filter((r) => r.status === "완료" && r.downMin);
  const mttr = Math.round(fin.reduce((a, r) => a + (r.downMin ?? 0), 0) / Math.max(1, fin.length));
  const todayDone = EQUIPS.filter((e) => checks.some((c) => c.eid === e.id && c.date === TODAY)).length;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="오늘 점검" value={`${todayDone} / ${EQUIPS.length}대`} />
        <Stat label="수리 대기·진행" value={`${repairs.filter((r) => r.status !== "완료").length}건`} alert={repairs.some((r) => r.status !== "완료")} />
        <Stat label="이번 달 고장" value={`${mr.length}건`} sub={`설비 정지 ${num(mr.reduce((a, r) => a + (r.downMin ?? 0), 0))}분`} />
        <Stat label="평균 수리 시간" value={`${mttr}분`} sub="신고부터 재가동까지" />
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="overflow-hidden">
          <CardHead title="설비" sub={`${EQUIPS.length}대`} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-[14px]">
              <THead>
                <TH>설비</TH>
                <TH>위치</TH>
                <TH>상태</TH>
                <TH>오늘 점검</TH>
                <TH r>최근 90일 고장</TH>
                <TH>마지막 수리</TH>
              </THead>
              <tbody className="divide-y">
                {EQUIPS.map((e) => {
                  const rs = repairs.filter((r) => r.eid === e.id);
                  const open = rs.find((r) => r.status !== "완료");
                  const c = checks.find((x) => x.eid === e.id && x.date === TODAY);
                  return (
                    <tr key={e.id}>
                      <TD>
                        <b>{e.name}</b>
                        <span className="block text-[12.5px] text-muted-foreground">
                          {e.id} · {e.maker} {e.year}
                        </span>
                      </TD>
                      <TD className="text-muted-foreground">{e.loc}</TD>
                      <TD>{open ? <Badge tone="danger">{open.status === "신고" ? "고장 신고" : "수리 중"}</Badge> : e.status === "점검 필요" ? <Badge tone="warn">점검 필요</Badge> : <Badge tone="primary">정상</Badge>}</TD>
                      <TD>{c ? (c.ok ? <span className="text-primary">완료</span> : <span className="text-destructive">이상 있음</span>) : <span className="text-muted-foreground">-</span>}</TD>
                      <TD r className={cn(rs.length >= 2 && "font-semibold text-destructive")}>{rs.length}</TD>
                      <TD className="text-muted-foreground num">{rs[0] ? dl(rs[0].at) : "-"}</TD>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <img src={repairImg} alt="" className="aspect-[16/8] w-full object-cover" />
            <div className="p-4">
              <p className="text-[14px] font-bold">고장이 잦은 설비</p>
              <p className="mt-1 text-[13px] text-muted-foreground">유압 프레스 300T (PR-02)가 최근 3주 동안 두 번 누유로 멈췄습니다. 호스 교체 다음에 패킹 마모가 이어져 유압 계통 전체 점검을 권합니다.</p>
            </div>
          </Card>
          <Card className="overflow-hidden">
            <CardHead title="부족한 예비 부품" />
            <ul className="divide-y">
              {low.map((p) => (
                <li key={p.id} className="flex items-center justify-between px-5 py-2.5 text-[13.5px]">
                  <span>
                    {p.name} <span className="text-muted-foreground">{p.spec}</span>
                  </span>
                  <span className="font-semibold text-destructive num">
                    {p.stock} / {p.min}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Repairs({ repairs, setRepairs, parts, setParts }: Pick<Ctx, "repairs" | "setRepairs" | "parts" | "setParts">) {
  const [sel, setSel] = useState<string | null>(null);
  const cur = repairs.find((r) => r.id === sel);
  const [view, setView] = useState<"open" | "done">("open");
  const list = repairs.filter((r) => (view === "open" ? r.status !== "완료" : r.status === "완료"));
  return (
    <Card className="overflow-hidden">
      <CardHead
        title="고장·수리"
        right={
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { v: "open", label: "대기·진행" },
              { v: "done", label: "완료" },
            ]}
          />
        }
      />
      <ul className="divide-y">
        {list.map((r) => (
          <li key={r.id}>
            <button onClick={() => setSel(r.id)} className="flex w-full cursor-pointer items-center gap-4 px-5 py-3.5 text-left hover:bg-muted/30">
              <span className="w-24 text-[12.5px] text-muted-foreground num">
                {dl(r.at)} {r.at.slice(11)}
              </span>
              <span className="min-w-0 flex-1">
                <b className="text-[14.5px]">{E[r.eid].name}</b>
                <span className="block truncate text-[13px] text-muted-foreground">{r.symptom}</span>
              </span>
              <span className="w-20 text-[13px] text-muted-foreground">{r.tech ?? "미배정"}</span>
              {r.downMin && <span className="w-16 text-right text-[13px] num">{r.downMin}분</span>}
              <Badge tone={r.status === "완료" ? "neutral" : r.status === "수리 중" ? "warn" : "danger"}>{r.status}</Badge>
            </button>
          </li>
        ))}
        {!list.length && <li className="py-10 text-center text-[14px] text-muted-foreground">없습니다.</li>}
      </ul>
      <Sheet open={!!cur} onOpenChange={(v) => !v && setSel(null)} title={cur ? `${E[cur.eid].name} · ${cur.id}` : ""}>
        {cur && <RepairForm key={cur.id} r={cur} parts={parts} onSave={(nr, used) => (setRepairs((p) => p.map((x) => (x.id === nr.id ? nr : x))), used.length && setParts((p) => p.map((x) => ({ ...x, stock: x.stock - (used.find((u) => u.pid === x.id)?.qty ?? 0) }))), setSel(null))} />}
      </Sheet>
    </Card>
  );
}

function RepairForm({ r, parts, onSave }: { r: Repair; parts: Part[]; onSave: (r: Repair, used: { pid: string; qty: number }[]) => void }) {
  const [tech, setTech] = useState(r.tech ?? "윤태호");
  const [cause, setCause] = useState(r.cause ?? "");
  const [pid, setPid] = useState("");
  const [used, setUsed] = useState<{ pid: string; qty: number }[]>([]);
  const [down, setDown] = useState(String(r.downMin ?? ""));
  const done = r.status === "완료";
  return (
    <div className="space-y-4 text-[14px]">
      <p className="rounded-md bg-muted p-3">
        {r.symptom}
        <span className="mt-1 block text-[12.5px] text-muted-foreground">
          {r.reporter} · {dl(r.at)} {r.at.slice(11)}
        </span>
      </p>
      <Field label="담당 기사">
        <select value={tech} onChange={(e) => setTech(e.target.value)} className={cn(selectCls, "h-10")} disabled={done}>
          {["윤태호", "강지훈", "최성민"].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Field>
      <Field label="원인">
        <Textarea value={cause} onChange={(e) => setCause(e.target.value)} className="min-h-14" disabled={done} />
      </Field>
      {!done && (
        <div>
          <p className="mb-1.5 text-[13px] font-semibold text-foreground/80">사용 부품</p>
          <div className="flex gap-2">
            <select value={pid} onChange={(e) => setPid(e.target.value)} className={cn(selectCls, "flex-1")}>
              <option value="">부품 선택</option>
              {parts.map((p) => (
                <option key={p.id} value={p.id} disabled={p.stock <= 0}>
                  {p.name} {p.spec} (재고 {p.stock})
                </option>
              ))}
            </select>
            <Button variant="outline" onClick={() => pid && (setUsed([...used.filter((u) => u.pid !== pid), { pid, qty: (used.find((u) => u.pid === pid)?.qty ?? 0) + 1 }]), setPid(""))}>
              추가
            </Button>
          </div>
          {used.map((u) => (
            <p key={u.pid} className="mt-2 flex items-center justify-between rounded-md border px-3 py-1.5 text-[13px]">
              {PT[u.pid].name} × {u.qty}
              <button onClick={() => setUsed(used.filter((x) => x.pid !== u.pid))} aria-label="빼기" className="cursor-pointer text-muted-foreground">
                <X className="size-4" />
              </button>
            </p>
          ))}
        </div>
      )}
      <Field label="설비 정지 시간 (분)">
        <Input value={down} onChange={(e) => setDown(e.target.value.replace(/\D/g, ""))} inputMode="numeric" disabled={done} />
      </Field>
      {!done && (
        <div className="flex gap-2">
          {r.status === "신고" && (
            <Button variant="outline" className="flex-1" onClick={() => (onSave({ ...r, tech, cause, status: "수리 중" }, []), toast(`${tech} 기사에게 배정했습니다.`))}>
              배정·수리 시작
            </Button>
          )}
          <Button
            className="flex-1"
            onClick={() => {
              if (!cause) return toast.error("원인을 적어 주세요.");
              const n = new Date();
              onSave({ ...r, tech, cause, status: "완료", parts: used, downMin: Number(down) || undefined, done: `${TODAY} ${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}` }, used);
              toast.success("수리 완료. 설비 이력과 부품 재고에 반영했습니다.");
            }}
          >
            수리 완료
          </Button>
        </div>
      )}
    </div>
  );
}

function Checks({ checks }: { checks: Chk[] }) {
  const days = Array.from({ length: 14 }, (_, i) => dayOffset(-13 + i)).filter((d) => d.getDay() !== 0);
  const rate = Math.round((checks.filter((c) => days.some((d) => ymd(d) === c.date)).length / (days.length * EQUIPS.length)) * 100);
  return (
    <Card className="overflow-hidden">
      <CardHead title="설비별 일상 점검" sub={`이행률 ${rate}% · 일요일 제외`} />
      <div className="overflow-x-auto p-5">
        <table className="text-[13px]">
          <thead>
            <tr>
              <th className="w-48" />
              {days.map((d) => (
                <th key={ymd(d)} className="w-9 pb-2 text-center text-[11px] font-semibold text-muted-foreground num">
                  {md(d)}
                  <span className="block font-normal">{wd(d)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {EQUIPS.map((e) => (
              <tr key={e.id}>
                <td className="py-1 pr-3 font-semibold whitespace-nowrap">{e.name}</td>
                {days.map((d) => {
                  const c = checks.find((x) => x.eid === e.id && x.date === ymd(d));
                  return (
                    <td key={ymd(d)} className="p-0.5">
                      <span title={c ? `${c.by} · ${c.ok ? "이상 없음" : "이상 있음"}` : "점검 안 함"} className={cn("block size-7 rounded-[6px]", !c ? "bg-muted" : c.ok ? "bg-primary/80" : "bg-red-500")} />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-4 flex gap-4 text-[12.5px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm bg-primary/80" /> 이상 없음
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm bg-red-500" /> 이상 있음
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm bg-muted" /> 점검 안 함
          </span>
        </div>
      </div>
    </Card>
  );
}

function Parts({ parts, setParts }: Pick<Ctx, "parts" | "setParts">) {
  return (
    <Card className="overflow-hidden">
      <CardHead title="예비 부품" sub="수리 완료 때 쓴 만큼 자동 차감" />
      <table className="w-full text-[14px]">
        <THead>
          <TH>부품</TH>
          <TH>규격</TH>
          <TH>사용 설비</TH>
          <TH r>재고</TH>
          <TH r>최소</TH>
          <TH />
        </THead>
        <tbody className="divide-y">
          {parts.map((p) => (
            <tr key={p.id}>
              <TD className="font-semibold">{p.name}</TD>
              <TD className="text-muted-foreground">{p.spec}</TD>
              <TD>{p.for}</TD>
              <TD r className={cn(p.stock < p.min && "font-semibold text-destructive")}>{p.stock}</TD>
              <TD r>{p.min}</TD>
              <TD r>
                <Button size="sm" variant={p.stock < p.min ? "default" : "outline"} onClick={() => (setParts((x) => x.map((y) => (y.id === p.id ? { ...y, stock: y.stock + p.min } : y))), toast(`${p.name} ${p.min}개 입고 처리했습니다.`))}>
                  입고
                </Button>
              </TD>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
