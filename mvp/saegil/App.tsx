import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Boxes, Building2, ClipboardList, FileWarning, Monitor, Printer, Truck, Warehouse } from "lucide-react";
import { md, num, useHashRoute, useStored, wd, won, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input, Textarea } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, Stat, TD, TH, THead, Toast } from "../shared/ui/layout";
import { Logo } from "../shared/ui/logo";
import dockImg from "./img/dock.webp";
import partsImg from "./img/parts.webp";
import { ITEMS, ME, SUPPLIERS, seedAsns, seedClaims, seedPos, type Asn, type Claim, type Po } from "./data";

const TODAY = ymd(new Date());
const parse = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dl = (s: string) => `${md(parse(s))}(${wd(parse(s))})`;
const I = Object.fromEntries(ITEMS.map((i) => [i.pn, i]));
const V = Object.fromEntries(SUPPLIERS.map((v) => [v.id, v]));
const POS0 = seedPos();

type Ctx = {
  pos: Po[];
  setPos: (f: Po[] | ((p: Po[]) => Po[])) => void;
  asns: Asn[];
  setAsns: (f: Asn[] | ((p: Asn[]) => Asn[])) => void;
  claims: Claim[];
  setClaims: (f: Claim[] | ((p: Claim[]) => Claim[])) => void;
  go: (r: string) => void;
};

export default function App() {
  const [route, go] = useHashRoute("");
  const [pos, setPos, r1] = useStored<Po[]>(`saegil:po:${TODAY}`, () => POS0);
  const [asns, setAsns, r2] = useStored<Asn[]>(`saegil:asn:${TODAY}`, () => seedAsns(POS0));
  const [claims, setClaims, r3] = useStored<Claim[]>(`saegil:cl:${TODAY}`, seedClaims);
  const [seg, arg] = route.split("/");
  useEffect(() => { window.scrollTo(0, 0); }, [seg, arg]);
  const admin = seg === "admin";
  const c: Ctx = { pos, setPos, asns, setAsns, claims, setClaims, go };
  return (
    <>
      <Toast />
      {admin ? <Admin tab={arg || "dock"} {...c} reset={() => (r1(), r2(), r3(), toast("처음 데이터로 되돌렸습니다."))} /> : <Portal tab={arg || "po"} {...c} />}
      <nav aria-label="화면 바꾸기" className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-[#0f172a]/95 p-1 whitespace-nowrap shadow-lg backdrop-blur md:right-5 md:left-auto md:translate-x-0">
        {(
          [
            ["p/po", "협력사 포털", Building2],
            ["admin/dock", "구매·입고", Monitor],
          ] as const
        ).map(([r, l, Icon]) => (
          <button key={r} onClick={() => go(r)} className={cn("flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold", r.startsWith("admin") === admin ? "bg-white text-foreground" : "text-white/75 hover:text-white")}>
            <Icon className="size-3.5" /> {l}
          </button>
        ))}
      </nav>
    </>
  );
}

/* ───────────────────────── 협력사 포털 ───────────────────────── */

function Portal({ tab, pos, setPos, asns, setAsns, claims, setClaims, go }: Ctx & { tab: string }) {
  const mine = pos.filter((p) => p.vid === ME);
  const myClaims = claims.filter((c) => c.vid === ME);
  const tabs = [
    ["po", "납품 요청"],
    ["asn", "출하 내역"],
    ["claim", "품질 클레임"],
    ["pay", "정산"],
  ];
  return (
    <div className="min-h-dvh bg-muted/60 pb-20">
      <header className="border-b bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-5">
          <Logo v="chain" label="새길모빌리티" />
          <nav className="flex h-full gap-1">
            {tabs.map(([id, l]) => (
              <button key={id} onClick={() => go(`p/${id}`)} className={cn("relative h-full cursor-pointer px-3 text-[14px] font-semibold", tab === id ? "text-foreground after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-primary" : "text-muted-foreground")}>
                {l}
                {id === "claim" && myClaims.some((c) => c.status === "회신 대기") && <span className="ml-1 inline-block size-1.5 -translate-y-1.5 rounded-full bg-red-500" />}
              </button>
            ))}
          </nav>
          <span className="ml-auto text-[13px] text-muted-foreground">
            {V[ME].name} · {V[ME].contact}
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 pt-6">{tab === "asn" ? <MyAsns asns={asns} pos={pos} /> : tab === "claim" ? <MyClaims claims={myClaims} setClaims={setClaims} /> : tab === "pay" ? <Pay pos={mine} /> : <MyPos pos={mine} asns={asns} setAsns={setAsns} setPos={setPos} />}</main>
    </div>
  );
}

function MyPos({ pos, asns, setAsns, setPos }: { pos: Po[] } & Pick<Ctx, "asns" | "setAsns" | "setPos">) {
  const [sel, setSel] = useState<string | null>(null);
  const cur = pos.find((p) => p.id === sel);
  const open = pos.filter((p) => p.shipped < p.qty).sort((a, b) => a.due.localeCompare(b.due));
  const late = open.filter((p) => p.due < TODAY);
  const days = [...new Set(open.map((p) => p.due))];
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="space-y-5">
        {late.length > 0 && (
          <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-800">
            <AlertTriangle className="size-4" /> 납기 지난 요청 {late.length}건이 있습니다. 오늘 출하가 어려우면 담당 구매에 알려 주세요.
          </div>
        )}
        {days.map((day) => (
          <Card key={day} className="overflow-hidden">
            <CardHead title={day === TODAY ? `오늘 ${dl(day)}` : dl(day)} sub={day < TODAY ? "납기 지남" : `${open.filter((p) => p.due === day).length}건`} />
            <table className="w-full text-[14px]">
              <THead>
                <TH>발주번호</TH>
                <TH>품목</TH>
                <TH r>요청</TH>
                <TH r>출하</TH>
                <TH r>박스</TH>
                <TH />
              </THead>
              <tbody className="divide-y">
                {open
                  .filter((p) => p.due === day)
                  .map((p) => {
                    const pending = asns.find((a) => a.po === p.id && a.status === "출하");
                    return (
                      <tr key={p.id}>
                        <TD className="text-muted-foreground num">{p.id}</TD>
                        <TD>
                          <b>{I[p.pn].name}</b>
                          <span className="block text-[12.5px] text-muted-foreground">{p.pn}</span>
                        </TD>
                        <TD r>{num(p.qty)}</TD>
                        <TD r className={cn(p.shipped > 0 && "text-primary")}>{num(p.shipped)}</TD>
                        <TD r className="text-muted-foreground">{(p.qty - p.shipped) / I[p.pn].snp}</TD>
                        <TD r>{pending ? <Badge tone="primary">출하 등록됨</Badge> : <Button size="sm" onClick={() => setSel(p.id)}>출하 등록</Button>}</TD>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </Card>
        ))}
      </div>
      <aside className="space-y-4">
        <Card className="overflow-hidden">
          <img src={partsImg} alt="" className="aspect-[16/10] w-full object-cover" />
          <div className="space-y-2 p-4 text-[13.5px]">
            <p className="font-bold">납품 안내</p>
            <p className="text-muted-foreground">평택 1공장 2번 도크 · 오전 08:00~11:30, 오후 13:00~16:30. 출하 등록한 차량만 도크 배정됩니다.</p>
            <p className="text-muted-foreground">박스마다 출하 라벨(바코드)을 붙여 주세요. 입고 때 스캔으로 수량을 확인합니다.</p>
          </div>
        </Card>
        <Card className="p-4">
          <p className="text-[13px] text-muted-foreground">이번 달 납기 준수율</p>
          <p className="text-[26px] font-bold">{(() => {
            const due = pos.filter((p) => p.due < TODAY);
            return `${Math.round((due.filter((p) => p.received >= p.qty).length / Math.max(1, due.length)) * 1000) / 10}%`;
          })()}</p>
          <p className="text-[12.5px] text-muted-foreground">목표 95% · 납기 지난 발주 기준</p>
        </Card>
      </aside>
      <Sheet open={!!cur} onOpenChange={(v) => !v && setSel(null)} title={cur ? `출하 등록 · ${I[cur.pn].name}` : ""}>
        {cur && (
          <ShipForm
            key={cur.id}
            po={cur}
            onDone={(a) => {
              setAsns((p) => [a, ...p]);
              setPos((p) => p.map((x) => (x.id === cur.id ? { ...x, shipped: x.shipped + a.qty } : x)));
              setSel(null);
              toast.success(`${a.id} 출하 등록. 구매·입고 담당 화면에 도착 예정으로 표시됩니다.`);
            }}
          />
        )}
      </Sheet>
    </div>
  );
}

function ShipForm({ po, onDone }: { po: Po; onDone: (a: Asn) => void }) {
  const it = I[po.pn];
  const [boxes, setBoxes] = useState(String((po.qty - po.shipped) / it.snp));
  const [lot, setLot] = useState(`L${TODAY.slice(2).replace(/-/g, "")}A`);
  const [eta, setEta] = useState("14:00");
  const [truck, setTruck] = useState("경기 85바 4021");
  const qty = (Number(boxes) || 0) * it.snp;
  return (
    <div className="space-y-4 text-[14px]">
      <p className="rounded-md bg-muted p-3">
        {po.id} · 남은 수량 {num(po.qty - po.shipped)} · 박스당 {it.snp}개
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="박스 수">
          <Input value={boxes} onChange={(e) => setBoxes(e.target.value.replace(/\D/g, ""))} inputMode="numeric" />
        </Field>
        <Field label="수량">
          <Input value={num(qty)} disabled />
        </Field>
        <Field label="로트">
          <Input value={lot} onChange={(e) => setLot(e.target.value)} />
        </Field>
        <Field label="도착 예정">
          <Input value={eta} onChange={(e) => setEta(e.target.value)} />
        </Field>
      </div>
      <Field label="차량 번호">
        <Input value={truck} onChange={(e) => setTruck(e.target.value)} />
      </Field>
      {qty > po.qty - po.shipped && <p className="text-[13px] text-destructive">요청 수량보다 많습니다.</p>}
      <div className="rounded-md border border-dashed p-3">
        <p className="mb-2 text-[12.5px] text-muted-foreground">라벨 미리보기</p>
        <div className="flex items-center gap-3 rounded border bg-white p-3">
          <div className="h-12 w-28 bg-[repeating-linear-gradient(90deg,#111_0_2px,transparent_2px_4px,#111_4px_5px,transparent_5px_8px)]" />
          <div className="text-[12px] leading-snug">
            <b>{po.pn}</b> {it.name}
            <br />
            {it.snp} EA · {lot} · {V[ME].name}
          </div>
        </div>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => toast("라벨 {n}장을 프린터로 보냈습니다.".replace("{n}", boxes))}>
          <Printer /> 라벨 인쇄
        </Button>
        <Button className="flex-1" onClick={() => (qty <= 0 || qty > po.qty - po.shipped ? toast.error("박스 수를 확인해 주세요.") : onDone({ id: `ASN-${TODAY.slice(5).replace("-", "")}-${Math.floor(Math.random() * 90 + 10)}`, po: po.id, qty, boxes: Number(boxes), lot, eta, truck, status: "출하" }))}>
          출하 등록
        </Button>
      </div>
    </div>
  );
}

function MyAsns({ asns, pos }: { asns: Asn[]; pos: Po[] }) {
  const P = Object.fromEntries(pos.map((p) => [p.id, p]));
  const mine = asns.filter((a) => P[a.po]?.vid === ME);
  return (
    <Card className="overflow-hidden">
      <CardHead title="출하 내역" />
      <table className="w-full text-[14px]">
        <THead>
          <TH>출하번호</TH>
          <TH>품목</TH>
          <TH r>수량</TH>
          <TH>로트</TH>
          <TH>차량</TH>
          <TH>도착</TH>
          <TH>상태</TH>
        </THead>
        <tbody className="divide-y">
          {mine.map((a) => (
            <tr key={a.id}>
              <TD className="num">{a.id}</TD>
              <TD>{I[P[a.po].pn].name}</TD>
              <TD r>{num(a.qty)}</TD>
              <TD className="text-muted-foreground">{a.lot}</TD>
              <TD className="text-muted-foreground">{a.truck}</TD>
              <TD>{a.eta}</TD>
              <TD>
                <Badge tone={a.status === "입고 완료" ? "neutral" : a.status === "검사 보류" ? "danger" : "primary"}>{a.status}</Badge>
              </TD>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function MyClaims({ claims, setClaims }: { claims: Claim[]; setClaims: Ctx["setClaims"] }) {
  const [sel, setSel] = useState<string | null>(null);
  const cur = claims.find((c) => c.id === sel);
  const [reply, setReply] = useState("");
  return (
    <div className="space-y-3">
      {claims.map((c) => (
        <Card key={c.id} className="flex items-start gap-4 p-5">
          <FileWarning className={cn("mt-0.5 size-5 shrink-0", c.status === "회신 대기" ? "text-destructive" : "text-muted-foreground")} />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] text-muted-foreground">
              {c.id} · {dl(c.date)} · {I[c.pn].name} · {c.qty}개
            </p>
            <p className="mt-0.5 text-[15px] font-semibold">{c.defect}</p>
            {c.reply && <p className="mt-1 text-[13.5px] text-muted-foreground">회신: {c.reply}</p>}
          </div>
          {c.status === "회신 대기" ? (
            <Button size="sm" onClick={() => (setSel(c.id), setReply(""))}>
              대책 회신
            </Button>
          ) : (
            <Badge>{c.status}</Badge>
          )}
        </Card>
      ))}
      <Sheet open={!!cur} onOpenChange={(v) => !v && setSel(null)} title="대책 회신">
        <div className="space-y-4">
          <p className="rounded-md bg-muted p-3 text-[14px]">{cur?.defect}</p>
          <Field label="원인과 대책">
            <Textarea value={reply} onChange={(e) => setReply(e.target.value)} placeholder="발생 원인, 유출 원인, 재발 방지 대책" className="min-h-28" />
          </Field>
          <Button className="w-full" onClick={() => (reply ? (setClaims((p) => p.map((x) => (x.id === sel ? { ...x, reply, status: "대책 검토" } : x))), setSel(null), toast.success("회신했습니다. 품질 담당 검토 후 종결됩니다.")) : toast.error("대책을 적어 주세요."))}>
            회신 보내기
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

function Pay({ pos }: { pos: Po[] }) {
  const rec = pos.filter((p) => p.received > 0);
  const total = rec.reduce((a, p) => a + p.received * I[p.pn].unit, 0);
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="12월 입고 금액" value={won(total)} sub="부가세 별도" />
        <Stat label="지급 예정일" value="1월 25일" sub="월말 마감 · 익월 25일" />
        <Stat label="입고 건수" value={`${rec.length}건`} />
      </div>
      <Card className="overflow-hidden">
        <CardHead title="입고 확정 내역" />
        <table className="w-full text-[14px]">
          <THead>
            <TH>납기</TH>
            <TH>품목</TH>
            <TH r>입고</TH>
            <TH r>단가</TH>
            <TH r>금액</TH>
          </THead>
          <tbody className="divide-y">
            {rec.map((p) => (
              <tr key={p.id}>
                <TD className="text-muted-foreground num">{dl(p.due)}</TD>
                <TD>{I[p.pn].name}</TD>
                <TD r>{num(p.received)}</TD>
                <TD r className="text-muted-foreground">{num(I[p.pn].unit)}</TD>
                <TD r className="font-semibold">{won(p.received * I[p.pn].unit)}</TD>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

/* ───────────────────────── 구매·입고 ───────────────────────── */

function Admin({ tab, reset, ...c }: Ctx & { tab: string; reset: () => void }) {
  const pending = c.asns.filter((a) => a.status !== "입고 완료").length;
  const nav = [
    { id: "dock", label: "오늘 입고", icon: Warehouse, badge: pending },
    { id: "vendors", label: "협력사 평가", icon: Building2 },
    { id: "po", label: "발주", icon: ClipboardList },
    { id: "claims", label: "품질 클레임", icon: FileWarning, badge: c.claims.filter((x) => x.status !== "종결").length },
  ];
  const titles: Record<string, string> = { dock: `오늘 입고 · ${dl(TODAY)}`, vendors: "협력사 평가 · 최근 30일", po: "발주", claims: "품질 클레임" };
  return (
    <AdminShell brand="새길모빌리티" logo="chain" sub="구매·입고" nav={nav} active={tab} base="admin/" onReset={reset} title={titles[tab] ?? ""}>
      {tab === "vendors" ? <Vendors pos={c.pos} claims={c.claims} /> : tab === "po" ? <AllPos pos={c.pos} /> : tab === "claims" ? <AllClaims claims={c.claims} setClaims={c.setClaims} /> : <Dock {...c} />}
    </AdminShell>
  );
}

function Dock({ pos, setPos, asns, setAsns }: Ctx) {
  const P = Object.fromEntries(pos.map((p) => [p.id, p]));
  const today = pos.filter((p) => p.due === TODAY);
  const noAsn = today.filter((p) => p.received < p.qty && !asns.some((a) => a.po === p.id));
  const sorted = [...asns].sort((a, b) => a.eta.localeCompare(b.eta));
  const act = (a: Asn, status: Asn["status"]) => {
    setAsns((p) => p.map((x) => (x.id === a.id ? { ...x, status } : x)));
    if (status === "입고 완료") setPos((p) => p.map((x) => (x.id === a.po ? { ...x, received: Math.min(x.qty, x.received + a.qty) } : x)));
    toast.success(status === "입고 완료" ? `${a.id} 입고 확정. 협력사 정산에 반영됩니다.` : `${a.id} 검사 보류로 돌렸습니다.`);
  };
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="오늘 납기" value={`${today.length}건`} />
        <Stat label="입고 완료" value={`${today.filter((p) => p.received >= p.qty).length}건`} />
        <Stat label="도착 예정" value={`${asns.filter((a) => a.status === "출하").length}대`} />
        <Stat label="출하 등록 없음" value={`${noAsn.length}건`} alert={noAsn.length > 0} sub="협력사 확인 필요" />
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="overflow-hidden">
          <CardHead title="도착 예정 차량" sub="평택 1공장 2번 도크" />
          <ul className="divide-y">
            {sorted.map((a) => {
              const p = P[a.po];
              return (
                <li key={a.id} className="flex items-center gap-4 px-5 py-3.5">
                  <span className="w-12 text-[15px] font-bold num">{a.eta}</span>
                  <span className="min-w-0 flex-1">
                    <b className="text-[14.5px]">{V[p.vid].name}</b> <span className="text-[13px] text-muted-foreground">{a.truck}</span>
                    <span className="block truncate text-[13px] text-muted-foreground">
                      {I[p.pn].name} {num(a.qty)}개 · {a.boxes}박스 · {a.lot}
                    </span>
                  </span>
                  {a.status === "출하" ? (
                    <span className="flex gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => act(a, "검사 보류")}>
                        보류
                      </Button>
                      <Button size="sm" onClick={() => act(a, "입고 완료")}>
                        입고 확정
                      </Button>
                    </span>
                  ) : a.status === "검사 보류" ? (
                    <span className="flex items-center gap-1.5">
                      <Badge tone="danger">검사 보류</Badge>
                      <Button size="sm" variant="outline" onClick={() => act(a, "입고 완료")}>
                        합격 처리
                      </Button>
                    </span>
                  ) : (
                    <Badge>입고 완료</Badge>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <img src={dockImg} alt="" className="aspect-[16/9] w-full object-cover" />
          </Card>
          <Card className="overflow-hidden">
            <CardHead title="출하 등록 안 된 오늘 납기" />
            <ul className="divide-y">
              {noAsn.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 px-5 py-2.5 text-[13.5px]">
                  <span className="min-w-0">
                    <b>{V[p.vid].name}</b>
                    <span className="block truncate text-muted-foreground">
                      {I[p.pn].name} {num(p.qty - p.received)}개
                    </span>
                  </span>
                  <Button size="sm" variant="outline" onClick={() => toast(`${V[p.vid].name} ${V[p.vid].contact}에게 출하 확인 문자를 보냈습니다.`)}>
                    확인 요청
                  </Button>
                </li>
              ))}
              {!noAsn.length && <li className="py-6 text-center text-[13px] text-muted-foreground">모두 출하 등록됐습니다.</li>}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Vendors({ pos, claims }: { pos: Po[]; claims: Claim[] }) {
  const rows = useMemo(
    () =>
      SUPPLIERS.map((v) => {
        const due = pos.filter((p) => p.vid === v.id && p.due < TODAY);
        const ok = due.filter((p) => p.received >= p.qty).length;
        const cl = claims.filter((c) => c.vid === v.id);
        const ontime = due.length ? ok / due.length : 1;
        const score = Math.round(ontime * 70 + Math.max(0, 30 - cl.length * 10));
        return { v, due: due.length, ontime, cl: cl.length, open: cl.filter((c) => c.status !== "종결").length, score };
      }).sort((a, b) => b.score - a.score),
    [pos, claims],
  );
  return (
    <Card className="overflow-hidden">
      <CardHead title="협력사 평가" sub="납기 70점 + 품질 30점" />
      <table className="w-full text-[14px]">
        <THead>
          <TH>협력사</TH>
          <TH>품목</TH>
          <TH r>납기 건</TH>
          <TH>납기 준수</TH>
          <TH r>클레임</TH>
          <TH r>점수</TH>
        </THead>
        <tbody className="divide-y">
          {rows.map((r) => (
            <tr key={r.v.id}>
              <TD>
                <b>{r.v.name}</b>
                <span className="block text-[12.5px] text-muted-foreground">
                  {r.v.city} · {r.v.contact}
                </span>
              </TD>
              <TD className="text-muted-foreground">{r.v.items.map((p) => I[p].name).join(", ")}</TD>
              <TD r>{r.due}</TD>
              <TD>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                    <div className={cn("h-full", r.ontime < 0.9 ? "bg-destructive" : "bg-primary")} style={{ width: `${r.ontime * 100}%` }} />
                  </div>
                  <span className="text-[13px] num">{Math.round(r.ontime * 100)}%</span>
                </div>
              </TD>
              <TD r className={cn(r.open > 0 && "text-destructive")}>
                {r.cl}
                {r.open > 0 && ` (진행 ${r.open})`}
              </TD>
              <TD r>
                <b className={cn("text-[16px]", r.score < 80 && "text-destructive")}>{r.score}</b>
              </TD>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function AllPos({ pos }: { pos: Po[] }) {
  const [f, setF] = useState<"open" | "all">("open");
  const list = pos.filter((p) => (f === "all" ? true : p.received < p.qty)).sort((a, b) => a.due.localeCompare(b.due));
  return (
    <Card className="overflow-hidden">
      <CardHead
        title="발주"
        sub={`${list.length}건`}
        right={
          <div className="flex gap-2">
            <Segmented
              value={f}
              onChange={setF}
              options={[
                { v: "open", label: "미입고" },
                { v: "all", label: "전체" },
              ]}
            />
            <Button size="sm" onClick={() => toast("다음 주 소요량 기준으로 발주 초안 12건을 만들었습니다.")}>
              <Boxes /> 발주 초안
            </Button>
          </div>
        }
      />
      <div className="max-h-[640px] overflow-auto">
        <table className="w-full text-[14px]">
          <THead>
            <TH>발주번호</TH>
            <TH>협력사</TH>
            <TH>품목</TH>
            <TH>납기</TH>
            <TH r>발주</TH>
            <TH r>입고</TH>
          </THead>
          <tbody className="divide-y">
            {list.map((p) => (
              <tr key={p.id}>
                <TD className="text-muted-foreground num">{p.id}</TD>
                <TD className="font-semibold">{V[p.vid].name}</TD>
                <TD>{I[p.pn].name}</TD>
                <TD className={cn("num", p.due < TODAY && p.received < p.qty && "font-semibold text-destructive")}>{dl(p.due)}</TD>
                <TD r>{num(p.qty)}</TD>
                <TD r>{num(p.received)}</TD>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function AllClaims({ claims, setClaims }: { claims: Claim[]; setClaims: Ctx["setClaims"] }) {
  return (
    <Card className="overflow-hidden">
      <CardHead title="품질 클레임" right={<Button size="sm" onClick={() => toast("클레임 등록 창은 수입검사 화면에서 열립니다.")}><Truck /> 클레임 등록</Button>} />
      <ul className="divide-y">
        {claims.map((c) => (
          <li key={c.id} className="flex items-start gap-4 px-5 py-4">
            <div className="min-w-0 flex-1">
              <p className="text-[13px] text-muted-foreground">
                {c.id} · {dl(c.date)} · <b className="text-foreground">{V[c.vid].name}</b> · {I[c.pn].name} {c.qty}개
              </p>
              <p className="mt-0.5 text-[14.5px] font-semibold">{c.defect}</p>
              {c.reply && <p className="mt-1 text-[13.5px] text-muted-foreground">협력사 회신: {c.reply}</p>}
            </div>
            {c.status === "대책 검토" ? (
              <Button size="sm" onClick={() => (setClaims((p) => p.map((x) => (x.id === c.id ? { ...x, status: "종결" } : x))), toast.success("대책을 승인하고 종결했습니다."))}>
                승인·종결
              </Button>
            ) : (
              <Badge tone={c.status === "회신 대기" ? "danger" : "neutral"}>{c.status}</Badge>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
