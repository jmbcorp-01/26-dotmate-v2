import { useMemo, useState } from "react";
import { Toaster, toast } from "sonner";
import { AlertTriangle, Boxes, Check, ChevronLeft, ChevronRight, FileSpreadsheet, LayoutDashboard, PackageCheck, Receipt, RotateCcw, Search, ShoppingCart, Truck, Upload as UploadIcon } from "lucide-react";
import { dayOffset, md, num, useHashRoute, useStored, wd, won, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { CHANNELS, COLUMN_MAP, chan, expectedPayout, prod, PRODUCTS, seedOrders, seedPayouts, weekKey, type Channel, type Order, type OrderStatus, type Payout, type Product } from "./data";

const NAV = [
  { id: "today", label: "홈", icon: LayoutDashboard },
  { id: "orders", label: "통합 주문", icon: ShoppingCart },
  { id: "stock", label: "재고", icon: Boxes },
  { id: "settle", label: "정산 대사", icon: Receipt },
];
const dOf = (s: string) => new Date(s + "T00:00:00");
const select = "h-9 rounded-[10px] border border-input bg-card px-2.5 text-[14px] outline-none focus-visible:border-ring";

export default function App() {
  const [route, go] = useHashRoute("today");
  const [orders, setOrders, resetOrders] = useStored<Order[]>("moa:orders:v3", seedOrders);
  const [stock, setStock, resetStock] = useStored<Product[]>("moa:stock:v3", () => PRODUCTS);
  const [payouts, setPayouts, resetPayouts] = useStored<Payout[]>("moa:payouts:v3", () => seedPayouts(seedOrders()));
  const [upload, setUpload] = useState(false);
  const today = dayOffset(0);
  const pending = orders.filter((o) => o.status === "신규" || o.status === "출고 대기").length;
  const page = NAV.find((n) => n.id === route) ?? NAV[0];

  return (
    <>
    <Toaster position="top-center" toastOptions={{ style: { fontFamily: "inherit" } }} />
    <div className="min-h-dvh md:grid md:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="flex flex-col border-r bg-white md:sticky md:top-0 md:h-dvh">
        <div className="flex items-center gap-2.5 px-5 py-5">
          <span className="grid size-8 place-items-center rounded-[9px] bg-primary text-[15px] font-bold text-white">하</span>
          <div className="leading-tight">
            <b className="text-[15px]">하루살림</b>
            <p className="text-xs text-muted-foreground">운영센터</p>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 md:block md:space-y-0.5">
          {NAV.map((n) => {
            const on = page.id === n.id;
            return (
              <a key={n.id} href={`#/${n.id}`} className={cn("flex shrink-0 items-center gap-2.5 rounded-[9px] px-3 py-2 text-[14px] font-semibold", on ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}>
                <n.icon className="size-4" />
                <span className="flex-1">{n.label}</span>
                {n.id === "orders" && pending > 0 && <span className="rounded-full bg-accent px-1.5 text-[11px] leading-[18px] text-white tabular-nums">{pending}</span>}
              </a>
            );
          })}
        </nav>
        <div className="mt-auto hidden border-t px-5 py-4 md:block">
          <p className="mb-2 text-xs font-semibold text-muted-foreground">연결된 판매 채널</p>
          <ul className="space-y-1.5 text-[13px]">
            {CHANNELS.map((c) => (
              <li key={c.id} className="flex items-center gap-2">
                <span className="size-2 rounded-[3px]" style={{ background: c.color }} />
                <span className="flex-1">{c.id}</span>
                <Check className="size-3.5 text-muted-foreground" />
              </li>
            ))}
          </ul>
          <button
            onClick={() => (resetOrders(), resetStock(), resetPayouts(), toast("처음 데이터로 되돌렸습니다."))}
            className="mt-4 flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-3" /> 데이터 초기화
          </button>
        </div>
      </aside>

      <main className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-white/90 px-5 backdrop-blur md:px-8">
          <h1 className="text-[18px] font-bold">{page.label}</h1>
          <span className="hidden text-sm text-muted-foreground sm:inline">
            {today.getFullYear()}년 {today.getMonth() + 1}월 {today.getDate()}일 ({wd(today)})
          </span>
          <Button className="ml-auto" size="sm" onClick={() => setUpload(true)}>
            <UploadIcon /> 주문 파일 올리기
          </Button>
        </header>
        <div className="p-5 md:p-8">
          {page.id === "today" && <Today orders={orders} stock={stock} payouts={payouts} go={go} />}
          {page.id === "orders" && <Orders orders={orders} setOrders={setOrders} setStock={setStock} />}
          {page.id === "stock" && <Stock orders={orders} stock={stock} setStock={setStock} />}
          {page.id === "settle" && <Settle orders={orders} payouts={payouts} setPayouts={setPayouts} />}
        </div>
      </main>
      <Upload
        open={upload}
        setOpen={setUpload}
        existing={orders}
        add={(rows) => {
          setOrders((p) => [...rows, ...p]);
          toast.success(`${rows.length}건을 통합 주문에 넣었습니다.`);
          setUpload(false);
          go("orders");
        }}
      />
    </div>
    </>
  );
}

function Ch({ c }: { c: Channel }) {
  const x = chan(c);
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap">
      <span className="size-2 rounded-[3px]" style={{ background: x.color }} />
      {x.id}
    </span>
  );
}

const ST_TONE: Record<OrderStatus, "neutral" | "primary" | "warn" | "danger" | "solid"> = { 신규: "primary", "출고 대기": "warn", "출고 완료": "neutral", "배송 완료": "neutral", 취소: "danger" };
const CardHead = ({ title, right, sub }: { title: string; right?: React.ReactNode; sub?: string }) => (
  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-5 py-3.5">
    <b className="text-[15px]">{title}</b>
    {sub && <span className="text-[13px] text-muted-foreground">{sub}</span>}
    <div className="ml-auto">{right}</div>
  </div>
);

/* ---------------- 홈 ---------------- */
function Today({ orders, stock, payouts, go }: { orders: Order[]; stock: Product[]; payouts: Payout[]; go: (r: string) => void }) {
  const t = ymd(dayOffset(0));
  const y = ymd(dayOffset(-1));
  const todays = orders.filter((o) => o.date === t && o.status !== "취소");
  const yest = orders.filter((o) => o.date === y && o.status !== "취소");
  const waiting = orders.filter((o) => o.status === "신규" || o.status === "출고 대기");
  const days = Array.from({ length: 14 }, (_, i) => ymd(dayOffset(i - 13)));
  const byDay = days.map((d) => {
    const row = orders.filter((o) => o.date === d && o.status !== "취소");
    return { d, total: row.reduce((s, o) => s + o.amount, 0), per: CHANNELS.map((c) => row.filter((o) => o.channel === c.id).reduce((s, o) => s + o.amount, 0)) };
  });
  const max = Math.max(...byDay.map((x) => x.total));
  const low = stock.filter((p) => p.stock < p.safety);
  const gaps = payouts.filter((p) => p.paid !== null && p.paid !== expectedPayout(orders, p.channel, p.week));
  const sales = todays.reduce((s, o) => s + o.amount, 0);
  const ySales = yest.reduce((s, o) => s + o.amount, 0);

  const stat = (label: string, value: string, sub: React.ReactNode, onClick?: () => void, alert?: boolean) => (
    <button onClick={onClick} disabled={!onClick} className="group cursor-pointer rounded-[var(--radius)] border bg-card p-5 text-left transition-colors hover:border-foreground/25 disabled:cursor-default disabled:hover:border-border">
      <p className="flex items-center gap-1.5 text-[13px] font-semibold text-muted-foreground">
        {alert && <AlertTriangle className="size-3.5 text-destructive" />}
        {label}
      </p>
      <p className={cn("mt-2 text-[26px] font-bold tracking-tight tabular-nums", alert && "text-destructive")}>{value}</p>
      <p className="mt-1 text-[13px] text-muted-foreground">{sub}</p>
    </button>
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stat("출고할 주문", `${num(waiting.length)}건`, "오후 3시 택배 마감", () => go("orders"))}
        {stat("오늘 매출", won(sales), <>어제 같은 시간 {won(ySales)}</>)}
        {stat("안전재고 아래", `${low.length}개 품목`, low.map((p) => p.name).slice(0, 2).join(", ") || "모두 충분", () => go("stock"), low.length > 0)}
        {stat("정산 차이", `${gaps.length}건`, gaps.map((g) => g.channel).join(", ") || "모두 일치", () => go("settle"), gaps.length > 0)}
      </div>

      <Card>
        <CardHead
          title="최근 14일 채널별 매출"
          right={
            <div className="flex flex-wrap gap-3 text-[12px] text-muted-foreground">
              {CHANNELS.map((c) => (
                <span key={c.id} className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-[3px]" style={{ background: c.color }} />
                  {c.id}
                </span>
              ))}
            </div>
          }
        />
        <div className="flex h-56 items-end gap-2 px-5 pt-6 pb-4" role="img" aria-label="최근 14일 채널별 매출">
          {byDay.map((x) => {
            const d = dOf(x.d);
            const isToday = x.d === t;
            return (
              <div key={x.d} className="group relative flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div className="flex w-full max-w-9 flex-col-reverse overflow-hidden rounded-[5px]" style={{ height: `${(x.total / max) * 85}%` }}>
                  {x.per.map((v, i) => (
                    <span key={i} style={{ flexGrow: v, background: CHANNELS[i].color }} />
                  ))}
                </div>
                <span className={cn("text-[11px] tabular-nums", isToday ? "font-bold text-foreground" : "text-muted-foreground")}>{isToday ? "오늘" : md(d)}</span>
                <span className="pointer-events-none absolute -top-2 z-10 hidden rounded-[6px] bg-primary px-2 py-1 text-[11px] whitespace-nowrap text-white group-hover:block">{won(x.total)}</span>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <CardHead title="채널별 오늘 주문" />
          <table className="w-full text-[14px]">
            <thead className="text-left text-[12px] text-muted-foreground">
              <tr>
                <th className="px-5 py-2.5 font-semibold">채널</th>
                <th className="px-3 py-2.5 text-right font-semibold">주문</th>
                <th className="px-3 py-2.5 text-right font-semibold">금액</th>
                <th className="px-5 py-2.5 text-right font-semibold">수수료율</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {CHANNELS.map((c) => {
                const row = todays.filter((o) => o.channel === c.id);
                return (
                  <tr key={c.id}>
                    <td className="px-5 py-3">
                      <Ch c={c.id} />
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">{row.length}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{num(row.reduce((s, o) => s + o.amount, 0))}</td>
                    <td className="px-5 py-3 text-right text-muted-foreground tabular-nums">{(c.fee * 100).toFixed(1)}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
        <Card className="overflow-hidden">
          <CardHead
            title="가장 오래 기다린 출고"
            right={
              <Button variant="ghost" size="sm" onClick={() => go("orders")}>
                모두 보기 <ChevronRight />
              </Button>
            }
          />
          <ul className="divide-y">
            {waiting
              .slice()
              .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
              .slice(0, 5)
              .map((o) => (
                <li key={o.id} className="flex items-center gap-3 px-5 py-3 text-[14px]">
                  <Ch c={o.channel} />
                  <span className="min-w-0 flex-1 truncate">
                    {prod(o.sku)?.name} × {o.qty}
                  </span>
                  <span className="text-[13px] text-muted-foreground tabular-nums">{o.date === t ? `오늘 ${o.time}` : `${md(dOf(o.date))} ${o.time}`}</span>
                </li>
              ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

/* ---------------- 통합 주문 ---------------- */
const STATUSES: OrderStatus[] = ["신규", "출고 대기", "출고 완료", "배송 완료", "취소"];

function Orders({ orders, setOrders, setStock }: { orders: Order[]; setOrders: (f: (p: Order[]) => Order[]) => void; setStock: (f: (p: Product[]) => Product[]) => void }) {
  const [ch, setCh] = useState<Channel | "전체">("전체");
  const [st, setSt] = useState<OrderStatus | "처리 필요">("처리 필요");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const rows = useMemo(
    () =>
      orders.filter(
        (o) => (ch === "전체" || o.channel === ch) && (st === "처리 필요" ? o.status === "신규" || o.status === "출고 대기" : o.status === st) && (!q || o.id.includes(q) || o.buyer.includes(q) || prod(o.sku)?.name.includes(q)),
      ),
    [orders, ch, st, q],
  );
  const PER = 20;
  const view = rows.slice(page * PER, page * PER + PER);
  const allOn = view.length > 0 && view.every((o) => sel.includes(o.id));
  const countBy = (c: Channel | "전체") => orders.filter((o) => (c === "전체" || o.channel === c) && (o.status === "신규" || o.status === "출고 대기")).length;

  const ship = () => {
    const ids = new Set(sel);
    const picked = orders.filter((o) => ids.has(o.id) && (o.status === "신규" || o.status === "출고 대기"));
    if (!picked.length) return toast.error("출고할 주문을 먼저 고르세요.");
    setOrders((p) => p.map((o) => (ids.has(o.id) && (o.status === "신규" || o.status === "출고 대기") ? { ...o, status: "출고 완료", invoice: String(5000000000 + Math.floor(Math.random() * 899999999)) } : o)));
    setStock((p) =>
      p.map((s) => {
        const used = picked.filter((o) => o.sku === s.sku).reduce((a, o) => a + o.qty, 0);
        return used ? { ...s, stock: s.stock - used } : s;
      }),
    );
    setSel([]);
    toast.success(`${picked.length}건 출고 처리했습니다.`, { description: "송장번호를 발급하고 재고에서 뺐습니다." });
  };
  const ready = () => {
    const ids = new Set(sel);
    setOrders((p) => p.map((o) => (ids.has(o.id) && o.status === "신규" ? { ...o, status: "출고 대기" } : o)));
    toast(`${sel.length}건을 출고 대기로 옮겼습니다.`);
    setSel([]);
  };

  return (
    <Card className="overflow-hidden">
      <div className="scroll-x flex gap-1 overflow-x-auto border-b px-3 pt-2">
        {(["전체", ...CHANNELS.map((c) => c.id)] as const).map((c) => (
          <button
            key={c}
            onClick={() => (setCh(c), setPage(0))}
            className={cn("flex shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-3 py-2.5 text-[14px] font-semibold", ch === c ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}
          >
            {c}
            <span className="rounded-full bg-muted px-1.5 text-[11px] leading-[18px] tabular-nums">{countBy(c)}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 px-5 py-3">
        <select className={select} value={st} onChange={(e) => (setSt(e.target.value as OrderStatus), setPage(0))} aria-label="주문 상태">
          <option>처리 필요</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="h-9 pl-9 text-[14px]" placeholder="주문번호, 받는 분, 상품" value={q} onChange={(e) => (setQ(e.target.value), setPage(0))} />
        </div>
        <span className="ml-auto text-[13px] text-muted-foreground">{num(rows.length)}건</span>
      </div>
      {sel.length > 0 && (
        <div className="flex items-center gap-2 border-y bg-muted/60 px-5 py-2">
          <span className="text-[13px] font-semibold">{sel.length}건 선택</span>
          <Button size="sm" variant="outline" className="ml-auto" onClick={ready}>
            출고 대기로
          </Button>
          <Button size="sm" onClick={ship}>
            <Truck /> 출고 처리 · 송장 발급
          </Button>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-[14px]">
          <thead className="border-b bg-muted/40 text-left text-[12px] text-muted-foreground">
            <tr>
              <th className="w-10 py-2.5 pl-5">
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--primary)]"
                  aria-label="이 페이지 모두 선택"
                  checked={allOn}
                  onChange={() => setSel(allOn ? sel.filter((id) => !view.some((o) => o.id === id)) : [...new Set([...sel, ...view.map((o) => o.id)])])}
                />
              </th>
              {["채널", "주문번호", "주문 시각", "받는 분", "상품"].map((h) => (
                <th key={h} className="px-3 py-2.5 font-semibold">
                  {h}
                </th>
              ))}
              <th className="px-3 py-2.5 text-right font-semibold">수량</th>
              <th className="px-3 py-2.5 text-right font-semibold">금액</th>
              <th className="px-3 py-2.5 font-semibold">상태</th>
              <th className="px-5 py-2.5 font-semibold">송장</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {view.map((o) => {
              const on = sel.includes(o.id);
              return (
                <tr key={o.id} className={cn("hover:bg-muted/40", on && "bg-accent/[0.04]")}>
                  <td className="py-2.5 pl-5">
                    <input type="checkbox" className="size-4 accent-[var(--primary)]" aria-label={`${o.id} 선택`} checked={on} onChange={() => setSel(on ? sel.filter((x) => x !== o.id) : [...sel, o.id])} />
                  </td>
                  <td className="px-3 py-2.5">
                    <Ch c={o.channel} />
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[13px]">{o.id}</td>
                  <td className="px-3 py-2.5 text-muted-foreground tabular-nums">
                    {md(dOf(o.date))} {o.time}
                  </td>
                  <td className="px-3 py-2.5">{o.buyer}</td>
                  <td className="px-3 py-2.5">{prod(o.sku)?.name ?? o.sku}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{o.qty}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{num(o.amount)}</td>
                  <td className="px-3 py-2.5">
                    <Badge tone={ST_TONE[o.status]}>{o.status}</Badge>
                  </td>
                  <td className="px-5 py-2.5 font-mono text-[12px] text-muted-foreground">{o.invoice ?? "-"}</td>
                </tr>
              );
            })}
            {!view.length && (
              <tr>
                <td colSpan={10} className="py-16 text-center">
                  <PackageCheck className="mx-auto size-8 text-muted-foreground" strokeWidth={1.5} />
                  <p className="mt-2 font-semibold">처리할 주문이 없습니다</p>
                  <p className="text-[13px] text-muted-foreground">채널이나 상태를 바꿔 보세요.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {rows.length > PER && (
        <div className="flex items-center justify-end gap-2 border-t px-5 py-3 text-[13px]">
          <span className="text-muted-foreground tabular-nums">
            {page * PER + 1}-{Math.min(rows.length, (page + 1) * PER)} / {num(rows.length)}
          </span>
          <Button size="icon" variant="outline" className="size-8" disabled={!page} onClick={() => setPage(page - 1)} aria-label="이전 페이지">
            <ChevronLeft />
          </Button>
          <Button size="icon" variant="outline" className="size-8" disabled={(page + 1) * PER >= rows.length} onClick={() => setPage(page + 1)} aria-label="다음 페이지">
            <ChevronRight />
          </Button>
        </div>
      )}
    </Card>
  );
}

/* ---------------- 재고 ---------------- */
function Stock({ orders, stock, setStock }: { orders: Order[]; stock: Product[]; setStock: (f: (p: Product[]) => Product[]) => void }) {
  const since = ymd(dayOffset(-6));
  const [inSku, setInSku] = useState(stock[0].sku);
  const [inQty, setInQty] = useState(100);
  const sold = (sku: string) => orders.filter((o) => o.sku === sku && o.date >= since && o.status !== "취소").reduce((s, o) => s + o.qty, 0);
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Card className="overflow-hidden">
        <CardHead title="품목별 재고" sub="판매량은 최근 7일, 4개 채널 합계" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[14px]">
            <thead className="bg-muted/40 text-left text-[12px] text-muted-foreground">
              <tr>
                <th className="px-5 py-2.5 font-semibold">품목</th>
                <th className="px-3 py-2.5 text-right font-semibold">현재 재고</th>
                <th className="px-3 py-2.5 text-right font-semibold">안전재고</th>
                <th className="px-3 py-2.5 text-right font-semibold">7일 판매</th>
                <th className="px-3 py-2.5 text-right font-semibold">소진 예상</th>
                <th className="w-40 px-5 py-2.5 font-semibold">재고 수준</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {stock.map((p) => {
                const s7 = sold(p.sku);
                const days = s7 ? Math.floor(p.stock / (s7 / 7)) : 99;
                const pct = Math.min(100, (p.stock / (p.safety * 3)) * 100);
                const low = p.stock < p.safety;
                return (
                  <tr key={p.sku}>
                    <td className="px-5 py-3">
                      <p className="font-semibold">{p.name}</p>
                      <p className="font-mono text-[12px] text-muted-foreground">{p.sku}</p>
                    </td>
                    <td className={cn("px-3 py-3 text-right font-bold tabular-nums", low && "text-destructive")}>{num(p.stock)}</td>
                    <td className="px-3 py-3 text-right text-muted-foreground tabular-nums">{num(p.safety)}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{num(s7)}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{days >= 99 ? "-" : low ? <Badge tone="danger">{days}일 뒤</Badge> : `${days}일 뒤`}</td>
                    <td className="px-5 py-3">
                      <span className="relative block h-1.5 rounded-full bg-muted" aria-label={`안전재고 대비 ${Math.round((p.stock / p.safety) * 100)}%`}>
                        <span className={cn("block h-full rounded-full", low ? "bg-destructive" : "bg-primary")} style={{ width: `${pct}%` }} />
                        <span className="absolute -top-1 h-3.5 w-px bg-foreground/40" style={{ left: "33.3%" }} />
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <Card className="h-fit">
        <CardHead title="입고 등록" />
        <form
          className="grid gap-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            setStock((p) => p.map((s) => (s.sku === inSku ? { ...s, stock: s.stock + inQty } : s)));
            toast.success(`${stock.find((s) => s.sku === inSku)?.name} ${num(inQty)}개를 입고했습니다.`);
          }}
        >
          <Field label="품목">
            <select className={cn(select, "h-11 w-full")} value={inSku} onChange={(e) => setInSku(e.target.value)}>
              {stock.map((p) => (
                <option key={p.sku} value={p.sku}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="수량" hint="반영하면 모든 채널의 판매 가능 수량이 함께 바뀝니다.">
            <Input type="number" min={1} value={inQty} onChange={(e) => setInQty(Math.max(1, Number(e.target.value)))} />
          </Field>
          <Button>입고 반영</Button>
        </form>
      </Card>
    </div>
  );
}

/* ---------------- 정산 대사 ---------------- */
function Settle({ orders, payouts, setPayouts }: { orders: Order[]; payouts: Payout[]; setPayouts: (f: (p: Payout[]) => Payout[]) => void }) {
  const weeks = [...new Set(payouts.map((p) => p.week))].sort().reverse();
  const firstGap = payouts.find((p) => p.paid !== null && p.paid !== expectedPayout(orders, p.channel, p.week));
  const [open, setOpen] = useState<{ c: Channel; w: string } | null>(firstGap ? { c: firstGap.channel, w: firstGap.week } : null);
  const [typed, setTyped] = useState("");
  const wlabel = (w: string) => {
    const s = dOf(w);
    const e = new Date(s);
    e.setDate(e.getDate() + 6);
    return `${md(s)} ~ ${md(e)}`;
  };
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
      <Card className="h-fit overflow-hidden">
        <CardHead title="주간 정산 대사" sub="예상 정산액 = 판매액 − 채널 수수료" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[14px]">
            <thead className="bg-muted/40 text-left text-[12px] text-muted-foreground">
              <tr>
                <th className="px-5 py-2.5 font-semibold">채널</th>
                {weeks.map((w) => (
                  <th key={w} className="px-3 py-2.5 font-semibold tabular-nums">
                    {wlabel(w)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {CHANNELS.map((c) => (
                <tr key={c.id}>
                  <td className="px-5 py-3">
                    <Ch c={c.id} />
                  </td>
                  {weeks.map((w) => {
                    const p = payouts.find((x) => x.channel === c.id && x.week === w)!;
                    const exp = expectedPayout(orders, c.id, w);
                    const diff = p.paid === null ? null : p.paid - exp;
                    const on = open?.c === c.id && open.w === w;
                    return (
                      <td key={w} className="p-1.5">
                        <button
                          onClick={() => (setOpen({ c: c.id, w }), setTyped(""))}
                          className={cn("w-full cursor-pointer rounded-[9px] border px-3 py-2 text-left transition-colors", on ? "border-foreground" : "border-transparent hover:bg-muted/60", diff !== null && diff !== 0 && "bg-red-50")}
                        >
                          <p className="text-[12px] text-muted-foreground tabular-nums">{num(exp)}</p>
                          <p className={cn("text-[13px] font-semibold", diff === null ? "text-muted-foreground" : diff === 0 ? "" : "text-destructive")}>
                            {diff === null ? "입금 전" : diff === 0 ? (
                              <span className="inline-flex items-center gap-1">
                                <Check className="size-3.5" /> 일치
                              </span>
                            ) : (
                              `${diff > 0 ? "+" : ""}${num(diff)}`
                            )}
                          </p>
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
      <Card className="h-fit overflow-hidden">
        {!open ? (
          <div className="p-10 text-center text-[14px] text-muted-foreground">왼쪽 표에서 칸을 누르면 그 주의 주문 내역과 입금 차이를 볼 수 있습니다.</div>
        ) : (
          (() => {
            const p = payouts.find((x) => x.channel === open.c && x.week === open.w)!;
            const list = orders.filter((o) => o.channel === open.c && weekKey(o.date) === open.w);
            const sales = list.filter((o) => o.status !== "취소").reduce((s, o) => s + o.amount, 0);
            const exp = expectedPayout(orders, open.c, open.w);
            const gap = p.paid === null ? null : p.paid - exp;
            const line = (k: string, v: string, cls?: string) => (
              <div className={cn("flex justify-between py-1.5", cls)}>
                <span>{k}</span>
                <span className="tabular-nums">{v}</span>
              </div>
            );
            return (
              <>
                <CardHead title={open.c} sub={wlabel(open.w)} />
                <div className="p-5 text-[14px]">
                  {line(`판매액 (${list.filter((o) => o.status !== "취소").length}건)`, won(sales))}
                  {line(`수수료 ${(chan(open.c).fee * 100).toFixed(1)}%`, `− ${won(sales - exp)}`, "text-muted-foreground")}
                  <div className="my-2 border-t" />
                  {line("예상 정산액", won(exp), "font-bold")}
                  {line("실제 입금액", p.paid === null ? "입금 전" : won(p.paid))}
                  {gap !== null && gap !== 0 && line("차이", won(gap), "font-bold text-destructive")}
                  {gap !== null && gap !== 0 && (
                    <p className="mt-3 rounded-[10px] bg-red-50 p-3 text-[13px] text-red-800">
                      입금액이 예상보다 {won(Math.abs(gap))} {gap < 0 ? "적습니다" : "많습니다"}. 이 주의 반품·추가 수수료 내역을 채널 정산서와 비교해 보세요.
                    </p>
                  )}
                  {p.paid === null && (
                    <form
                      className="mt-4 flex items-end gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const v = Number(typed.replace(/[^0-9]/g, ""));
                        if (!v) return toast.error("입금액을 숫자로 입력하세요.");
                        setPayouts((all) => all.map((x) => (x.channel === open.c && x.week === open.w ? { ...x, paid: v } : x)));
                        v === exp ? toast.success("입금액이 예상 정산액과 일치합니다.") : toast("입금액을 기록했습니다. 차이를 확인하세요.");
                      }}
                    >
                      <Field label="입금액 기록" className="flex-1">
                        <Input className="h-10" inputMode="numeric" placeholder={num(exp)} value={typed} onChange={(e) => setTyped(e.target.value)} />
                      </Field>
                      <Button>기록</Button>
                    </form>
                  )}
                </div>
                <div className="border-t px-5 py-3 text-[13px] font-semibold">이 주의 주문 {list.length}건</div>
                <ul className="max-h-72 divide-y overflow-y-auto border-t text-[13px]">
                  {list.slice(0, 60).map((o) => (
                    <li key={o.id} className={cn("flex gap-3 px-5 py-2", o.status === "취소" && "text-muted-foreground line-through")}>
                      <span className="font-mono">{o.id}</span>
                      <span className="min-w-0 flex-1 truncate">
                        {prod(o.sku)?.name} × {o.qty}
                      </span>
                      <span className="tabular-nums">{num(o.amount)}</span>
                    </li>
                  ))}
                </ul>
              </>
            );
          })()
        )}
      </Card>
    </div>
  );
}

/* ---------------- 주문 파일 올리기 ---------------- */
function sampleSheet(c: Channel, existing: Order[]): string[][] {
  const map = COLUMN_MAP[c];
  const head = Object.keys(map);
  const t = ymd(dayOffset(0));
  const base = existing.length + 9000;
  const names = ["정*연", "문*호", "배*아", "유*진", "고*석", "남*희", "백*현", "하*율", "노*은", "구*민"];
  const rows = names.map((n, i) => {
    const p = c === "카카오선물하기" ? PRODUCTS[6 + (i % 2)] : PRODUCTS[i % 6];
    const qty = i % 4 === 0 ? 2 : 1;
    const cells: Record<string, string> = {
      id: `${c === "자사몰" ? "HS" : ""}${base + i}`,
      date: `${t} ${String(9 + i).padStart(2, "0")}:${String((i * 7) % 60).padStart(2, "0")}`,
      buyer: n,
      sku: p.sku,
      qty: String(qty),
      amount: String(p.price * qty),
    };
    return head.map((h) => cells[map[h] as string]);
  });
  return [head, ...rows];
}
const parseCsv = (text: string) =>
  text
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => l.split(",").map((x) => x.trim().replace(/^"|"$/g, "")));
const LABEL: Record<string, string> = { id: "주문번호", date: "주문 시각", buyer: "받는 분", sku: "품목코드", qty: "수량", amount: "금액" };

function Upload({ open, setOpen, add, existing }: { open: boolean; setOpen: (v: boolean) => void; add: (rows: Order[]) => void; existing: Order[] }) {
  const [c, setC] = useState<Channel>("쿠팡");
  const [sheet, setSheet] = useState<string[][] | null>(null);
  const [fileName, setFileName] = useState("");
  const map = COLUMN_MAP[c];
  const head = sheet?.[0] ?? [];
  const matched = head.filter((h) => map[h]);
  const toOrders = (): Order[] =>
    (sheet ?? []).slice(1).map((r) => {
      const get = (k: string) => r[head.findIndex((h) => map[h] === k)] ?? "";
      const [date, time = "12:00"] = get("date").split(" ");
      const sku = get("sku");
      const qty = Number(get("qty")) || 1;
      return { id: `${chan(c).short.slice(0, 1)}-${get("id")}`, channel: c, date: date || ymd(dayOffset(0)), time, buyer: get("buyer"), sku, qty, amount: Number(get("amount")) || (prod(sku)?.price ?? 0) * qty, status: "신규" };
    });
  return (
    <Sheet open={open} onOpenChange={setOpen} title="채널 주문 파일 올리기" className="sm:w-[min(760px,94vw)]">
      <p className="-mt-2 mb-4 text-[14px] text-muted-foreground">채널마다 다른 열 이름을 통합 주문 형식에 맞춰 넣습니다.</p>
      <div className="flex rounded-[10px] bg-muted p-1">
        {CHANNELS.map((x) => (
          <button
            key={x.id}
            onClick={() => (setC(x.id), setSheet(null), setFileName(""))}
            className={cn("h-8 flex-1 cursor-pointer rounded-[7px] text-[13px] font-semibold whitespace-nowrap", c === x.id ? "bg-white shadow-sm" : "text-muted-foreground")}
          >
            {x.id}
          </button>
        ))}
      </div>
      {!sheet ? (
        <div className="mt-4 rounded-[12px] border-2 border-dashed p-8 text-center">
          <FileSpreadsheet className="mx-auto size-8 text-muted-foreground" strokeWidth={1.5} />
          <p className="mt-2 text-[14px] font-semibold">{c} 판매자센터에서 받은 주문 CSV를 올리세요</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button asChild variant="outline" size="sm">
              <label className="cursor-pointer">
                파일 고르기
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="sr-only"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setFileName(f.name);
                    setSheet(parseCsv(await f.text()));
                  }}
                />
              </label>
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setSheet(sampleSheet(c, existing));
                setFileName(`${c}_주문내역_${ymd(dayOffset(0)).replace(/-/g, "")}.csv`);
              }}
            >
              오늘 받은 {c} 파일 불러오기
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <p className="flex items-center gap-2 text-[14px] font-semibold">
            <FileSpreadsheet className="size-4" /> {fileName} <span className="font-normal text-muted-foreground">{sheet.length - 1}건</span>
          </p>
          <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {head.map((h) => (
              <div key={h} className={cn("flex items-center justify-between rounded-[8px] border px-2.5 py-1.5 text-[12px]", !map[h] && "opacity-50")}>
                <span className="truncate text-muted-foreground">{h}</span>
                <b className="shrink-0 pl-2">{map[h] ? LABEL[map[h] as string] : "쓰지 않음"}</b>
              </div>
            ))}
          </div>
          <div className="mt-3 max-h-48 overflow-auto rounded-[10px] border">
            <table className="w-full text-[12px]">
              <thead className="sticky top-0 bg-muted text-left">
                <tr>
                  {head.map((h) => (
                    <th key={h} className="px-2.5 py-1.5 font-semibold whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {sheet.slice(1, 7).map((r, i) => (
                  <tr key={i}>
                    {r.map((v, j) => (
                      <td key={j} className="px-2.5 py-1.5 whitespace-nowrap">
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <span className="text-[13px] text-muted-foreground">
              {matched.length}/{Object.keys(map).length}개 열을 맞췄습니다
            </span>
            <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setSheet(null)}>
              다시 고르기
            </Button>
            <Button size="sm" disabled={matched.length < 3} onClick={() => (add(toOrders()), setSheet(null))}>
              통합 주문에 {sheet.length - 1}건 넣기
            </Button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
