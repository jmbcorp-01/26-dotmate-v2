import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Check, ClipboardList, PackageCheck, Plus, Receipt, School as SchoolIcon, Smartphone, Sprout, Truck, Wallet } from "lucide-react";
import { dayOffset, md, num, useHashRoute, useStored, wd, won, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, selectCls, Stat, TD, TH, THead, Toast, Wrap } from "../shared/ui/layout";
import farmerImg from "./img/farmer.webp";
import hub from "./img/hub.webp";
import lunch from "./img/lunch.webp";
import { DELIVERY, FARMERS, itemOf, ITEMS, ME, MY_SCHOOL, ROUTES, SCHOOLS, seedOrders, seedShips, TRUCKS, type Order, type Ship } from "./data";

const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dl = (s: string | Date) => {
  const d = typeof s === "string" ? parse(s) : s;
  return `${d.getMonth() + 1}월 ${d.getDate()}일(${wd(d)})`;
};
const GRADE = { 특: 1.1, 상: 1, 보통: 0.9 } as const;
const FEE = 0.08;
const amount = (s: Ship) => Math.round(s.qty * itemOf(s.item).price * GRADE[s.grade]);
const fname = (id: string) => FARMERS.find((f) => f.id === id)!.name;
const fmtQty = (id: string, q: number) => `${num(q)}${itemOf(id).unit}`;

function useSupply(orders: Order[], ships: Ship[]) {
  return useMemo(() => {
    const need: Record<string, number> = {};
    const have: Record<string, number> = {};
    const pending: Record<string, number> = {};
    orders.filter((o) => o.date === DELIVERY).forEach((o) => Object.entries(o.qty).forEach(([i, q]) => (need[i] = (need[i] ?? 0) + q)));
    ships.filter((s) => s.date === DELIVERY).forEach((s) => {
      if (s.status === "검수 완료") have[s.item] = (have[s.item] ?? 0) + s.qty;
      if (s.status === "입고 대기") pending[s.item] = (pending[s.item] ?? 0) + s.qty;
    });
    return ITEMS.map((it) => ({ it, need: need[it.id] ?? 0, have: have[it.id] ?? 0, pending: pending[it.id] ?? 0 })).filter((x) => x.need > 0);
  }, [orders, ships]);
}

export default function App() {
  const [route, go] = useHashRoute("admin/supply");
  const [orders, setOrders, r1] = useStored<Order[]>("purundeul:orders:v2", seedOrders);
  const [ships, setShips, r2] = useStored<Ship[]>("purundeul:ships:v2", () => seedShips(seedOrders()));
  const [alloc, setAlloc, r3] = useStored<boolean>("purundeul:alloc:v2", () => false);
  const [loaded, setLoaded, r4] = useStored<string[]>("purundeul:loaded:v2", () => []);
  const [paid, setPaid, r5] = useStored<boolean>("purundeul:paid:v2", () => false);
  const [seg, arg] = route.split("/");
  useEffect(() => window.scrollTo(0, 0), [seg, arg]);
  const shared = { orders, setOrders, ships, setShips, alloc, setAlloc, loaded, setLoaded, paid, setPaid };
  return (
    <>
      <Toast />
      {seg === "farmer" ? <FarmerApp {...shared} /> : seg === "school" ? <SchoolPage {...shared} /> : <Admin tab={arg || "supply"} {...shared} reset={() => (r1(), r2(), r3(), r4(), r5(), toast("처음 데이터로 되돌렸습니다."))} />}
      <ViewSwitch seg={seg} go={go} />
    </>
  );
}

type S = {
  orders: Order[];
  setOrders: (f: Order[] | ((p: Order[]) => Order[])) => void;
  ships: Ship[];
  setShips: (f: Ship[] | ((p: Ship[]) => Ship[])) => void;
  alloc: boolean;
  setAlloc: (v: boolean) => void;
  loaded: string[];
  setLoaded: (f: string[] | ((p: string[]) => string[])) => void;
  paid: boolean;
  setPaid: (v: boolean) => void;
};

function ViewSwitch({ seg, go }: { seg: string; go: (r: string) => void }) {
  const it = (r: string, label: string, Icon: typeof Sprout, on: boolean) => (
    <button onClick={() => go(r)} className={cn("flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold", on ? "bg-white text-foreground" : "text-white/75 hover:text-white")}>
      <Icon className="size-3.5" />
      {label}
    </button>
  );
  return (
    <nav aria-label="화면 바꾸기" className={cn("fixed left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-[#14201a]/95 p-1 whitespace-nowrap shadow-lg backdrop-blur md:right-5 md:left-auto md:translate-x-0", seg === "farmer" ? "bottom-[84px] md:bottom-4" : "bottom-4")}>
      {it("farmer", "농가 앱", Smartphone, seg === "farmer")}
      {it("school", "학교 발주", SchoolIcon, seg === "school")}
      {it("admin/supply", "센터 관리", ClipboardList, seg === "admin")}
    </nav>
  );
}

/* ───────────────────────── 농가 앱 ───────────────────────── */

function FarmerApp({ orders, ships, setShips, paid }: S) {
  const [tab, setTab] = useState<"ship" | "list" | "pay">("ship");
  const supply = useSupply(orders, ships);
  const short = supply.filter((x) => ME.items.includes(x.it.id) && x.have + x.pending < x.need);
  const mine = ships.filter((s) => s.fid === ME.id).sort((a, b) => b.date.localeCompare(a.date));
  const [item, setItem] = useState(ME.items[0]);
  const [qty, setQty] = useState("");
  const [grade, setGrade] = useState<Ship["grade"]>("상");
  const ym = ymd(new Date()).slice(0, 7);
  const month = mine.filter((s) => s.date.startsWith(ym) && s.status === "검수 완료");
  const gross = month.reduce((a, s) => a + amount(s), 0);
  return (
    <div className="min-h-dvh bg-[#eef1ec] md:py-8">
      <div className="mx-auto flex min-h-dvh max-w-[430px] flex-col bg-background pb-28 md:h-[calc(100dvh-4rem)] md:min-h-0 md:overflow-y-auto md:pb-0 md:rounded-[28px] md:shadow-xl">
        <header className="relative h-40 overflow-hidden md:rounded-t-[28px]">
          <img src={farmerImg} alt="" className="absolute inset-0 size-full object-cover object-[50%_30%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/10" />
          <div className="absolute bottom-4 left-5 text-white">
            <p className="text-[14px] text-white/80">{ME.village}</p>
            <p className="text-[22px] font-bold">{ME.name} 님</p>
          </div>
        </header>

        {tab === "ship" && (
          <div className="space-y-4 p-4">
            {short.length > 0 && (
              <Card className="border-primary/30 bg-primary/5 p-4">
                <p className="flex items-center gap-1.5 text-[15px] font-bold text-primary">
                  <AlertTriangle className="size-4" /> {dl(DELIVERY)} 납품분이 모자랍니다
                </p>
                <ul className="mt-2 space-y-1 text-[15px]">
                  {short.map((x) => (
                    <li key={x.it.id} className="flex justify-between">
                      <span>{x.it.name}</span>
                      <b className="tabular-nums">{fmtQty(x.it.id, x.need - x.have - x.pending)} 더 필요</b>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            <Card className="p-4">
              <p className="text-[17px] font-bold">출하 등록</p>
              <p className="text-[14px] text-muted-foreground">{dl(DELIVERY)} 아침 7시까지 센터로 가져와 주세요.</p>
              <div className="mt-4 space-y-4">
                <div>
                  <p className="mb-2 text-[14px] font-medium">품목</p>
                  <div className="grid grid-cols-3 gap-2">
                    {ME.items.map((i) => (
                      <button key={i} onClick={() => setItem(i)} className={cn("h-14 cursor-pointer rounded-xl border text-[17px] font-semibold", item === i ? "border-primary bg-primary text-white" : "bg-white")}>
                        {itemOf(i).name}
                      </button>
                    ))}
                  </div>
                </div>
                <Field label={`수량 (${itemOf(item).unit})`}>
                  <Input value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="0" className="h-14 text-[22px] font-bold" />
                </Field>
                <div>
                  <p className="mb-2 text-[14px] font-medium">등급</p>
                  <Segmented value={grade} onChange={setGrade} options={(["특", "상", "보통"] as const).map((v) => ({ v, label: v }))} />
                </div>
                <p className="text-[14px] text-muted-foreground">
                  예상 금액 <b className="text-foreground">{won(Math.round(Number(qty || 0) * itemOf(item).price * GRADE[grade]))}</b> · {itemOf(item).unit}당 {won(itemOf(item).price)}
                </p>
                <Button
                  size="lg"
                  className="h-14 w-full text-[18px]"
                  disabled={!Number(qty)}
                  onClick={() => {
                    setShips((p) => [...p, { id: "n" + Date.now(), fid: ME.id, item, qty: Number(qty), grade, date: DELIVERY, status: "입고 대기" }]);
                    setQty("");
                    toast.success(`${itemOf(item).name} ${qty}${itemOf(item).unit} 출하를 등록했습니다.`);
                  }}
                >
                  출하 등록
                </Button>
              </div>
            </Card>
          </div>
        )}

        {tab === "list" && (
          <ul className="space-y-2 p-4">
            {mine.slice(0, 20).map((s) => (
              <li key={s.id} className="flex items-center justify-between rounded-xl border bg-white px-4 py-3">
                <div>
                  <p className="text-[16px] font-semibold">
                    {itemOf(s.item).name} {fmtQty(s.item, s.qty)}
                  </p>
                  <p className="text-[13px] text-muted-foreground">
                    {dl(s.date)} · {s.grade}
                  </p>
                </div>
                <Badge tone={s.status === "검수 완료" ? "primary" : s.status === "반품" ? "danger" : "warn"}>{s.status}</Badge>
              </li>
            ))}
          </ul>
        )}

        {tab === "pay" && (
          <div className="space-y-4 p-4">
            <Card className="p-5">
              <p className="text-[14px] text-muted-foreground">{new Date().getMonth() + 1}월 정산 예정</p>
              <p className="mt-1 text-[30px] font-bold tabular-nums">{won(Math.round(gross * (1 - FEE)))}</p>
              <div className="mt-3 space-y-1 text-[14px] text-muted-foreground">
                <p className="flex justify-between">
                  <span>출하 금액</span>
                  <span className="tabular-nums">{won(gross)}</span>
                </p>
                <p className="flex justify-between">
                  <span>운영 수수료 8%</span>
                  <span className="tabular-nums">−{won(Math.round(gross * FEE))}</span>
                </p>
              </div>
              <p className={cn("mt-4 rounded-lg px-3 py-2 text-[14px]", paid ? "bg-primary/10 text-primary" : "bg-muted")}>{paid ? "정산이 확정되었습니다. 다음 달 10일에 농협 계좌로 들어갑니다." : "매달 말일에 확정하고 다음 달 10일에 지급합니다."}</p>
            </Card>
            <ul className="space-y-2">
              {month.slice(0, 12).map((s) => (
                <li key={s.id} className="flex justify-between rounded-xl border bg-white px-4 py-3 text-[15px]">
                  <span>
                    {md(parse(s.date))} {itemOf(s.item).name} {fmtQty(s.item, s.qty)}
                  </span>
                  <span className="tabular-nums">{won(amount(s))}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto grid max-w-[430px] grid-cols-3 border-t bg-white pb-[env(safe-area-inset-bottom)] md:sticky md:mt-auto md:w-full">
          {(
            [
              ["ship", "출하 등록", Plus],
              ["list", "내 출하", PackageCheck],
              ["pay", "정산", Wallet],
            ] as const
          ).map(([id, l, Icon]) => (
            <button key={id} onClick={() => setTab(id)} className={cn("flex cursor-pointer flex-col items-center gap-1 py-3 text-[13px] font-semibold", tab === id ? "text-primary" : "text-muted-foreground")}>
              <Icon className="size-6" />
              {l}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}

/* ───────────────────────── 학교 발주 ───────────────────────── */

const DAYS = ["월", "화", "수", "목", "금"];
function nextWeek() {
  const t = new Date();
  const add = ((8 - t.getDay()) % 7) || 7;
  return DAYS.map((_, i) => dayOffset(add + i));
}

function SchoolPage({ orders, alloc, ships }: S) {
  const week = useMemo(nextWeek, []);
  const [grid, setGrid] = useStored<Record<string, number[]>>("purundeul:grid:v2", () => {
    const g: Record<string, number[]> = {};
    ITEMS.slice(0, 6).forEach((it, i) => (g[it.id] = DAYS.map((_, d) => ((i + d) % 3 === 0 ? Math.round(MY_SCHOOL.students * (it.unit === "kg" ? 0.07 : 0.12)) : 0))));
    return g;
  });
  const [sent, setSent] = useStored<boolean>("purundeul:sent:v2", () => false);
  const total = Object.entries(grid).reduce((s, [i, qs]) => s + qs.reduce((a, q) => a + q, 0) * itemOf(i).price, 0);
  const supply = useSupply(orders, ships);
  const mineTomorrow = orders.find((o) => o.sid === MY_SCHOOL.id && o.date === DELIVERY)!;
  const ratio = (id: string) => {
    const x = supply.find((s) => s.it.id === id);
    return x ? Math.min(1, x.have / x.need) : 1;
  };
  return (
    <div className="min-h-dvh bg-[#f7f8f6] pb-24">
      <header className="border-b bg-white">
        <Wrap className="flex h-16 items-center gap-3">
          <span className="grid size-8 place-items-center rounded-[9px] bg-primary text-white">
            <Sprout className="size-4.5" />
          </span>
          <b>푸른들 급식 발주</b>
          <span className="ml-auto text-[14px] text-muted-foreground">
            {MY_SCHOOL.name} · 영양교사 {MY_SCHOOL.dietitian}
          </span>
        </Wrap>
      </header>
      <Wrap className="grid gap-5 pt-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <h1 className="text-[20px] font-bold">다음 주 발주서</h1>
              <p className="text-[14px] text-muted-foreground">
                {md(week[0])}–{md(week[4])} 납품분 · 이번 주 목요일 15시 마감
              </p>
            </div>
            {sent ? <Badge tone="primary">제출 완료</Badge> : <Badge tone="warn">작성 중</Badge>}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-[14px]">
              <THead>
                <TH>품목</TH>
                {week.map((d, i) => (
                  <TH key={i} className="text-center">
                    {DAYS[i]} {md(d)}
                  </TH>
                ))}
                <TH r>금액</TH>
              </THead>
              <tbody>
                {ITEMS.map((it) => {
                  const qs = grid[it.id] ?? [0, 0, 0, 0, 0];
                  const sum = qs.reduce((a, q) => a + q, 0);
                  return (
                    <tr key={it.id} className="border-t">
                      <TD>
                        <p className="font-medium">{it.name}</p>
                        <p className="text-[12px] text-muted-foreground">
                          {won(it.price)}/{it.unit}
                        </p>
                      </TD>
                      {qs.map((q, d) => (
                        <TD key={d} className="px-1.5">
                          <input
                            value={q || ""}
                            disabled={sent}
                            inputMode="numeric"
                            aria-label={`${it.name} ${DAYS[d]}요일`}
                            onChange={(e) => {
                              const v = Number(e.target.value.replace(/\D/g, "")) || 0;
                              setGrid((g) => ({ ...g, [it.id]: (g[it.id] ?? [0, 0, 0, 0, 0]).map((x, k) => (k === d ? v : x)) }));
                            }}
                            className={cn("h-9 w-full rounded-md border px-2 text-right tabular-nums outline-none focus:border-primary disabled:bg-muted", q ? "border-primary/40 bg-primary/5 font-semibold" : "bg-white")}
                          />
                        </TD>
                      ))}
                      <TD r className="tabular-nums">
                        {sum ? won(sum * it.price) : "—"}
                      </TD>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t p-5">
            <span className="text-[15px]">
              합계 <b className="text-[20px] tabular-nums">{won(total)}</b>
            </span>
            <div className="flex gap-2">
              {sent ? (
                <Button variant="outline" onClick={() => setSent(false)}>
                  수정하기
                </Button>
              ) : (
                <Button
                  onClick={() => {
                    setSent(true);
                    toast.success("발주서를 제출했습니다. 센터 확인 후 문자로 알려 드립니다.");
                  }}
                >
                  발주서 제출
                </Button>
              )}
            </div>
          </div>
        </Card>
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <img src={lunch} alt="" className="aspect-[16/9] w-full object-cover" />
            <div className="p-5">
              <CardHead title={`내일 ${dl(DELIVERY)} 납품`} sub={alloc ? "배분이 끝났습니다. 아침 8시 전 도착 예정" : "센터에서 배분 중입니다"} />
              <ul className="mt-3 space-y-2 text-[14px]">
                {Object.entries(mineTomorrow.qty).map(([i, q]) => {
                  const got = alloc ? Math.round(q * ratio(i)) : null;
                  return (
                    <li key={i} className="flex items-center justify-between">
                      <span>{itemOf(i).name}</span>
                      <span className="tabular-nums">
                        {got !== null && got < q ? (
                          <>
                            <b className="text-amber-700">{fmtQty(i, got)}</b> <span className="text-muted-foreground">/ {fmtQty(i, q)}</span>
                          </>
                        ) : (
                          fmtQty(i, q)
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
              {alloc && Object.entries(mineTomorrow.qty).some(([i]) => ratio(i) < 1) && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-800">일부 품목이 덜 들어와 줄여서 보냅니다. 모자란 금액은 청구하지 않습니다.</p>}
            </div>
          </Card>
        </div>
      </Wrap>
    </div>
  );
}

/* ───────────────────────── 센터 관리 ───────────────────────── */

function Admin(p: S & { tab: string; reset: () => void }) {
  const waiting = p.ships.filter((s) => s.date === DELIVERY && s.status === "입고 대기").length;
  const nav = [
    { id: "supply", label: "수급 현황", icon: ClipboardList },
    { id: "inbound", label: "입고 검수", icon: PackageCheck, badge: waiting },
    { id: "dispatch", label: "배분·배송", icon: Truck },
    { id: "settle", label: "농가 정산", icon: Receipt },
  ];
  const titles: Record<string, string> = { supply: "수급 현황", inbound: "입고 검수", dispatch: "배분·배송", settle: "농가 정산" };
  return (
    <AdminShell brand="푸른들" sub="공공급식지원센터" mark={<span className="grid size-8 place-items-center rounded-[9px] bg-primary text-white"><Sprout className="size-4.5" /></span>} nav={nav} active={p.tab} base="admin" onReset={p.reset} title={<span>{titles[p.tab] ?? ""} <span className="ml-1 text-[14px] font-normal text-muted-foreground">{dl(DELIVERY)} 납품</span></span>}>
      <div className="pb-16">{p.tab === "inbound" ? <Inbound {...p} /> : p.tab === "dispatch" ? <Dispatch {...p} /> : p.tab === "settle" ? <Settle {...p} /> : <Supply {...p} />}</div>
    </AdminShell>
  );
}

function Supply({ orders, ships }: S) {
  const supply = useSupply(orders, ships);
  const short = supply.filter((x) => x.have + x.pending < x.need);
  const [open, setOpen] = useState<string | null>(null);
  const totalNeed = supply.reduce((s, x) => s + x.need * x.it.price, 0);
  const totalHave = supply.reduce((s, x) => s + Math.min(x.need, x.have) * x.it.price, 0);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="발주 학교" value={`${SCHOOLS.length}곳`} sub={`학생 ${num(SCHOOLS.reduce((s, x) => s + x.students, 0))}명`} />
        <Stat label="발주 금액" value={won(totalNeed)} />
        <Stat label="확보율" value={`${Math.round((totalHave / totalNeed) * 100)}%`} sub="검수 완료 기준" />
        <Stat label="부족 품목" value={`${short.length}개`} sub="입고 대기 포함해도 모자람" alert={short.length > 0} />
      </div>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <CardHead title="품목별 수급" sub="품목을 누르면 학교별 발주량을 봅니다" />
          <Button
            variant="outline"
            disabled={short.length === 0}
            onClick={() => {
              const growers = new Set(FARMERS.filter((f) => f.items.some((i) => short.some((x) => x.it.id === i))).map((f) => f.id));
              toast.success(`${short.map((x) => x.it.name).join(", ")} 재배 농가 ${growers.size}곳에 추가 출하 요청 문자를 보냈습니다.`);
            }}
          >
            부족 품목 농가에 요청
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[14px]">
            <THead>
              <TH>품목</TH>
              <TH r>발주</TH>
              <TH r>검수 완료</TH>
              <TH r>입고 대기</TH>
              <TH className="w-64">확보</TH>
              <TH>상태</TH>
            </THead>
            <tbody>
              {supply.map((x) => {
                const gap = x.need - x.have - x.pending;
                return (
                  <tr key={x.it.id} onClick={() => setOpen(x.it.id)} className="cursor-pointer border-t hover:bg-muted/60">
                    <TD className="font-medium">{x.it.name}</TD>
                    <TD r className="tabular-nums">
                      {fmtQty(x.it.id, x.need)}
                    </TD>
                    <TD r className="tabular-nums">
                      {fmtQty(x.it.id, x.have)}
                    </TD>
                    <TD r className="text-muted-foreground tabular-nums">
                      {x.pending ? fmtQty(x.it.id, x.pending) : "—"}
                    </TD>
                    <TD>
                      <div className="flex h-2 overflow-hidden rounded-full bg-muted">
                        <div className="bg-primary" style={{ width: `${Math.min(100, (x.have / x.need) * 100)}%` }} />
                        <div className="bg-primary/35" style={{ width: `${Math.min(100 - Math.min(100, (x.have / x.need) * 100), (x.pending / x.need) * 100)}%` }} />
                      </div>
                    </TD>
                    <TD>{gap > 0 ? <Badge tone="danger">{fmtQty(x.it.id, gap)} 부족</Badge> : x.have < x.need ? <Badge tone="warn">검수 기다림</Badge> : <Badge tone="primary">충분</Badge>}</TD>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <Sheet open={!!open} onOpenChange={(v) => !v && setOpen(null)} title={open ? `${itemOf(open).name} 학교별 발주` : ""}>
        {open && (
          <ul className="divide-y text-[14px]">
            {orders
              .filter((o) => o.qty[open])
              .map((o) => {
                const s = SCHOOLS.find((x) => x.id === o.sid)!;
                return (
                  <li key={o.sid} className="flex justify-between py-2.5">
                    <span>
                      {s.name} <span className="text-muted-foreground">· {s.route}</span>
                    </span>
                    <b className="tabular-nums">{fmtQty(open, o.qty[open])}</b>
                  </li>
                );
              })}
          </ul>
        )}
      </Sheet>
    </div>
  );
}

function Inbound({ ships, setShips }: S) {
  const list = ships.filter((s) => s.date === DELIVERY).sort((a, b) => (a.status === "입고 대기" ? -1 : 1) - (b.status === "입고 대기" ? -1 : 1));
  const [ret, setRet] = useState<Ship | null>(null);
  const [reason, setReason] = useState("상처·무름");
  const set = (id: string, patch: Partial<Ship>) => setShips((p) => p.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  return (
    <Card className="overflow-hidden">
      <div className="p-5">
        <CardHead title="오늘 들어온 출하" sub="무게와 상태를 보고 검수합니다. 검수 완료분만 학교에 배분됩니다." />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-[14px]">
          <THead>
            <TH>농가</TH>
            <TH>품목</TH>
            <TH r>수량</TH>
            <TH>등급</TH>
            <TH r>금액</TH>
            <TH>검수</TH>
          </THead>
          <tbody>
            {list.map((s) => (
              <tr key={s.id} className="border-t">
                <TD>
                  <p className="font-medium">{fname(s.fid)}</p>
                  <p className="text-[12px] text-muted-foreground">{FARMERS.find((f) => f.id === s.fid)!.village}</p>
                </TD>
                <TD>{itemOf(s.item).name}</TD>
                <TD r className="tabular-nums">
                  {fmtQty(s.item, s.qty)}
                </TD>
                <TD>
                  {s.status === "입고 대기" ? (
                    <select value={s.grade} onChange={(e) => set(s.id, { grade: e.target.value as Ship["grade"] })} className={cn(selectCls, "h-8 text-[13px]")}>
                      {["특", "상", "보통"].map((g) => (
                        <option key={g}>{g}</option>
                      ))}
                    </select>
                  ) : (
                    s.grade
                  )}
                </TD>
                <TD r className="tabular-nums">
                  {won(amount(s))}
                </TD>
                <TD>
                  {s.status === "입고 대기" ? (
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        onClick={() => {
                          set(s.id, { status: "검수 완료" });
                          toast.success(`${fname(s.fid)} ${itemOf(s.item).name} 검수 완료`);
                        }}
                      >
                        <Check /> 합격
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setRet(s)}>
                        반품
                      </Button>
                    </div>
                  ) : (
                    <Badge tone={s.status === "반품" ? "danger" : "primary"}>
                      {s.status}
                      {s.note && ` · ${s.note}`}
                    </Badge>
                  )}
                </TD>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Sheet open={!!ret} onOpenChange={(v) => !v && setRet(null)} title="반품 처리">
        {ret && (
          <div className="space-y-4">
            <p className="text-[14px]">
              {fname(ret.fid)} · {itemOf(ret.item).name} {fmtQty(ret.item, ret.qty)}
            </p>
            <Segmented value={reason} onChange={setReason} options={["상처·무름", "중량 미달", "규격 미달"].map((v) => ({ v, label: v }))} />
            <Button
              className="w-full"
              size="lg"
              onClick={() => {
                setShips((p) => p.map((s) => (s.id === ret.id ? { ...s, status: "반품", note: reason } : s)));
                toast(`${fname(ret.fid)} 님께 반품 사유(${reason})를 문자로 보냈습니다.`);
                setRet(null);
              }}
            >
              반품하고 농가에 알리기
            </Button>
          </div>
        )}
      </Sheet>
    </Card>
  );
}

function Dispatch({ orders, ships, alloc, setAlloc, loaded, setLoaded }: S) {
  const supply = useSupply(orders, ships);
  const ratio = Object.fromEntries(supply.map((x) => [x.it.id, Math.min(1, x.have / x.need)]));
  const [route, setRoute] = useState<(typeof ROUTES)[number]>("중부");
  const stops = SCHOOLS.filter((s) => s.route === route);
  return (
    <div className="space-y-5">
      <Card className="relative overflow-hidden">
        <img src={hub} alt="" className="absolute inset-0 size-full object-cover opacity-20" />
        <div className="relative flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <p className="text-[18px] font-bold">{alloc ? "배분을 마쳤습니다" : "검수 완료분을 학교별로 나눕니다"}</p>
            <p className="mt-1 text-[14px] text-foreground/75">모자란 품목은 발주량 비율대로 줄여서 나누고, 학교에 미리 알립니다.</p>
          </div>
          {alloc ? (
            <Button variant="outline" className="bg-white" onClick={() => (setAlloc(false), setLoaded([]))}>
              배분 다시 하기
            </Button>
          ) : (
            <Button
              size="lg"
              onClick={() => {
                setAlloc(true);
                toast.success(`${SCHOOLS.length}개 학교 배분을 마치고 거래명세서를 만들었습니다.`);
              }}
            >
              자동 배분
            </Button>
          )}
        </div>
      </Card>
      {alloc && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Segmented value={route} onChange={setRoute} options={ROUTES.map((r) => ({ v: r, label: `${r} · ${SCHOOLS.filter((s) => s.route === r).length}곳` }))} />
            <span className="text-[13px] text-muted-foreground">{TRUCKS[route]} · 07:20 출발</span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {stops.map((s, i) => {
              const o = orders.find((x) => x.sid === s.id)!;
              const on = loaded.includes(s.id);
              return (
                <Card key={s.id} className={cn("p-5", on && "border-primary/40 bg-primary/[0.03]")}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[12px] text-muted-foreground">{i + 1}번째 도착</p>
                      <p className="text-[16px] font-semibold">{s.name}</p>
                      <p className="text-[13px] text-muted-foreground">영양교사 {s.dietitian}</p>
                    </div>
                    <Button size="sm" variant={on ? "secondary" : "outline"} onClick={() => setLoaded((l) => (on ? l.filter((x) => x !== s.id) : [...l, s.id]))}>
                      {on ? (
                        <>
                          <Check /> 상차 완료
                        </>
                      ) : (
                        "상차 확인"
                      )}
                    </Button>
                  </div>
                  <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-[13px]">
                    {Object.entries(o.qty).map(([it, q]) => {
                      const got = Math.round(q * (ratio[it] ?? 1));
                      return (
                        <li key={it} className="flex justify-between">
                          <span>{itemOf(it).name}</span>
                          <span className={cn("tabular-nums", got < q && "font-semibold text-amber-700")}>{fmtQty(it, got)}</span>
                        </li>
                      );
                    })}
                  </ul>
                </Card>
              );
            })}
          </div>
          <div className="flex justify-end">
            <Button
              disabled={!stops.every((s) => loaded.includes(s.id))}
              onClick={() => toast.success(`${route} 노선 출발을 학교 ${stops.length}곳에 알렸습니다.`)}
            >
              <Truck /> {route} 노선 출발
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

function Settle({ ships, paid, setPaid }: S) {
  const ym = ymd(new Date()).slice(0, 7);
  const rows = FARMERS.map((f) => {
    const ok = ships.filter((s) => s.fid === f.id && s.date.startsWith(ym) && s.status === "검수 완료");
    const back = ships.filter((s) => s.fid === f.id && s.date.startsWith(ym) && s.status === "반품").length;
    const gross = ok.reduce((a, s) => a + amount(s), 0);
    return { f, n: ok.length, back, gross, fee: Math.round(gross * FEE), net: Math.round(gross * (1 - FEE)) };
  }).sort((a, b) => b.gross - a.gross);
  const total = rows.reduce((a, r) => a + r.net, 0);
  const payDay = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 10);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="참여 농가" value={`${FARMERS.length}곳`} />
        <Stat label="이번 달 출하액" value={won(rows.reduce((a, r) => a + r.gross, 0))} />
        <Stat label="지급 예정액" value={won(total)} sub={`수수료 ${FEE * 100}% 차감`} />
        <Stat label="지급일" value={dl(payDay)} sub={paid ? "정산 확정됨" : "말일 확정"} />
      </div>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-[14px]">
            <THead>
              <TH>농가</TH>
              <TH>품목</TH>
              <TH r>출하</TH>
              <TH r>반품</TH>
              <TH r>출하액</TH>
              <TH r>수수료</TH>
              <TH r>지급액</TH>
            </THead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.f.id} className="border-t">
                  <TD>
                    <p className="font-medium">{r.f.name}</p>
                    <p className="text-[12px] text-muted-foreground">{r.f.village}</p>
                  </TD>
                  <TD className="text-muted-foreground">{r.f.items.map((i) => itemOf(i).name).join(", ")}</TD>
                  <TD r className="tabular-nums">
                    {r.n}건
                  </TD>
                  <TD r className="tabular-nums">
                    {r.back || "—"}
                  </TD>
                  <TD r className="tabular-nums">
                    {won(r.gross)}
                  </TD>
                  <TD r className="text-muted-foreground tabular-nums">
                    {won(r.fee)}
                  </TD>
                  <TD r className="font-semibold tabular-nums">
                    {won(r.net)}
                  </TD>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t p-4">
          <span className="text-[14px]">
            합계 <b className="text-[18px] tabular-nums">{won(total)}</b>
          </span>
          <Button
            disabled={paid}
            onClick={() => {
              setPaid(true);
              toast.success(`농가 ${FARMERS.length}곳에 정산서를 문자로 보냈습니다.`);
            }}
          >
            {paid ? "정산 확정됨" : "이번 달 정산 확정"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
