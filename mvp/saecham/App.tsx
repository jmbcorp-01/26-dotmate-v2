import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Check, ClipboardCheck, Clock, FileText, Home, ListChecks, Phone, Receipt, RotateCcw, Search, ShoppingBasket, Smartphone, Store, Truck, Users, Wallet } from "lucide-react";
import { dayOffset, md, num, useHashRoute, useStored, wd, won, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Stepper, Textarea } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, Stat, TD, TH, THead, Toast } from "../shared/ui/layout";
import { Logo } from "../shared/ui/logo";
import kitchen from "./img/kitchen.webp";
import { CATS, CUSTOMERS, ME_ID, P, PRODUCTS, SPECIAL, TIER_OFF, priceFor, seedOrders, total, type Customer, type Line, type Order } from "./data";

const TODAY = ymd(new Date());
const PAST = Array.from({ length: 13 }, (_, i) => ymd(dayOffset(-13 + i)));
const parse = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dl = (s: string) => `${md(parse(s))}(${wd(parse(s))})`;
const C = Object.fromEntries(CUSTOMERS.map((c) => [c.id, c])) as Record<string, Customer>;
const ME = C[ME_ID];

function useCutoff() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  const cut = new Date(now);
  cut.setHours(23, 0, 0, 0);
  const left = Math.max(0, cut.getTime() - now.getTime());
  const h = Math.floor(left / 36e5);
  const m = Math.floor((left % 36e5) / 6e4);
  return { open: left > 0, label: left > 0 ? (h ? `${h}시간 ${m}분` : `${m}분`) : "마감" };
}

type Ctx = { orders: Order[]; setOrders: (f: Order[] | ((p: Order[]) => Order[])) => void; go: (r: string) => void };

export default function App() {
  const [route, go] = useHashRoute("");
  const [orders, setOrders, r1] = useStored<Order[]>(`saecham:orders:${TODAY}`, () => seedOrders(TODAY, PAST));
  const [seg, arg] = route.split("/");
  useEffect(() => { window.scrollTo(0, 0); }, [seg, arg]);
  const admin = seg === "admin";
  const c: Ctx = { orders, setOrders, go };
  return (
    <>
      <Toast />
      {admin ? <Admin tab={arg || "orders"} {...c} reset={() => (r1(), toast("처음 데이터로 되돌렸습니다."))} /> : <Shop tab={seg || "home"} {...c} />}
      <nav aria-label="화면 바꾸기" className={cn("fixed left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-[#0c1f1c]/95 p-1 whitespace-nowrap shadow-lg backdrop-blur md:right-5 md:left-auto md:translate-x-0", admin ? "bottom-4" : "bottom-[150px] md:bottom-4")}>
        {(
          [
            ["", "거래처 앱", Smartphone],
            ["admin/orders", "도매 관리", Store],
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

/* ───────────────────────── 거래처(식당) 앱 ───────────────────────── */

function Shop({ tab, orders, setOrders, go }: Ctx & { tab: string }) {
  const mine = orders.filter((o) => o.cid === ME_ID).sort((a, b) => b.at.localeCompare(a.at));
  const todayOrder = mine.find((o) => o.date === TODAY);
  const [cart, setCart] = useStored<Record<string, number>>(`saecham:cart:${TODAY}`, () => ({}));
  const cut = useCutoff();
  const count = Object.values(cart).filter(Boolean).length;
  const sum = Object.entries(cart).reduce((a, [pid, q]) => a + q * priceFor(ME, pid), 0);
  const [cartOpen, setCartOpen] = useState(false);
  const setQ = (pid: string, q: number) => setCart((c) => ({ ...c, [pid]: Math.max(0, q) }));

  const place = (memo: string) => {
    const lines: Line[] = Object.entries(cart)
      .filter(([, q]) => q > 0)
      .map(([pid, qty]) => ({ pid, qty, price: priceFor(ME, pid) }));
    const n = new Date();
    const at = `${TODAY} ${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`;
    if (todayOrder) setOrders((p) => p.map((o) => (o.id === todayOrder.id ? { ...o, lines, memo, at, status: "접수" } : o)));
    else setOrders((p) => [...p, { id: `S${TODAY.slice(5).replace("-", "")}-${String(p.length + 1).padStart(3, "0")}`, cid: ME_ID, date: TODAY, at, lines, memo, status: "접수" }]);
    setCart({});
    setCartOpen(false);
    toast.success(todayOrder ? "주문을 고쳤습니다. 내일 아침 7시 전에 도착해요." : "주문했습니다. 내일 아침 7시 전에 도착해요.");
    go("orders");
  };

  return (
    <div className="min-h-dvh bg-[#e7ecea] md:grid md:place-items-center md:py-8">
      <div className="relative mx-auto flex h-dvh w-full max-w-[420px] flex-col overflow-hidden bg-[#f5f6f5] md:h-[820px] md:rounded-[36px] md:border md:border-black/10 md:shadow-2xl">
        <header className="bg-white px-5 pt-5 pb-3">
          <div className="flex items-center gap-2.5">
            <Logo v="basket" label="새참푸드" className="size-7" />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[16px] font-bold">{ME.name}</p>
              <p className="text-[12px] text-muted-foreground">{ME.owner} 사장님</p>
            </div>
            <a href="tel:0319000000" onClick={(e) => (e.preventDefault(), toast("담당 영업 김준수 과장에게 전화를 겁니다."))} aria-label="담당자 전화" className="grid size-9 place-items-center rounded-full bg-muted">
              <Phone className="size-4" />
            </a>
          </div>
          <div className={cn("mt-3 flex items-center gap-2 rounded-[10px] px-3 py-2 text-[13px]", cut.open ? "bg-primary/8 text-primary" : "bg-muted text-muted-foreground")}>
            <Clock className="size-4" />
            {cut.open ? (
              <span>
                오늘 밤 11시 마감까지 <b>{cut.label}</b> · 내일 오전 7시 전 도착
              </span>
            ) : (
              <span>오늘 주문은 마감됐어요. 지금 담으면 모레 아침에 도착합니다.</span>
            )}
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto pb-6">
          {tab === "orders" ? <MyOrders mine={mine} /> : tab === "account" ? <Account mine={mine} /> : <Catalog cart={cart} setQ={setQ} last={mine.find((o) => o.date !== TODAY) ?? mine[0]} todayOrder={todayOrder} setCart={setCart} />}
        </main>

        {count > 0 && tab === "home" && (
          <button onClick={() => setCartOpen(true)} className="mx-4 mb-3 flex cursor-pointer items-center justify-between rounded-[12px] bg-primary px-4 py-3.5 text-white shadow-lg">
            <span className="flex items-center gap-2 text-[14px]">
              <span className="grid size-6 place-items-center rounded-full bg-white text-[12px] font-bold text-primary">{count}</span> 장바구니 보기
            </span>
            <b className="text-[15px] tabular-nums">{won(sum)}</b>
          </button>
        )}

        <nav className="grid grid-cols-3 border-t bg-white pb-[env(safe-area-inset-bottom)]">
          {(
            [
              ["home", "주문하기", Home],
              ["orders", "주문 내역", Receipt],
              ["account", "정산", Wallet],
            ] as const
          ).map(([id, l, Icon]) => (
            <button key={id} onClick={() => go(id === "home" ? "" : id)} className={cn("flex cursor-pointer flex-col items-center gap-1 py-2.5 text-[11.5px] font-semibold", tab === id ? "text-primary" : "text-muted-foreground")}>
              <Icon className="size-5" /> {l}
            </button>
          ))}
        </nav>

        <Sheet open={cartOpen} onOpenChange={setCartOpen} title={todayOrder ? "내일 도착 주문 고치기" : "내일 아침 도착"}>
          <CartBody cart={cart} setQ={setQ} sum={sum} onPlace={place} defMemo={todayOrder?.memo ?? ""} edit={!!todayOrder} />
        </Sheet>
      </div>
    </div>
  );
}

function Thumb({ pid, className }: { pid: string; className?: string }) {
  const p = P[pid];
  return p.img ? <img src={p.img} alt="" className={cn("rounded-[10px] bg-white object-cover", className)} /> : <span className={cn("grid place-items-center rounded-[10px] bg-[#eef1ef] text-[13px] font-bold text-primary/70", className)}>{p.name.slice(0, 2)}</span>;
}

function ProductRow({ pid, q, setQ }: { pid: string; q: number; setQ: (pid: string, q: number) => void }) {
  const p = P[pid];
  const my = priceFor(ME, pid);
  return (
    <li className="flex items-center gap-3 py-3">
      <Thumb pid={pid} className="size-14 shrink-0 border border-black/5" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold">
          {p.name} <span className="text-[12px] font-normal text-muted-foreground">{p.origin}</span>
        </p>
        <p className="text-[12.5px] text-muted-foreground">{p.unit}</p>
        <p className="text-[14px] font-bold tabular-nums">
          {won(my)}
          {my < p.price && <span className="ml-1.5 text-[12px] font-normal text-muted-foreground line-through">{num(p.price)}</span>}
          {SPECIAL[ME.id]?.[pid] && <span className="ml-1.5 rounded bg-primary/10 px-1 text-[11px] font-semibold text-primary">약정가</span>}
        </p>
      </div>
      {q > 0 ? (
        <Stepper value={q} onChange={(n) => setQ(pid, n)} min={0} max={99} label={p.name} />
      ) : (
        <button onClick={() => setQ(pid, 1)} className="h-9 cursor-pointer rounded-full border px-3.5 text-[13px] font-semibold hover:border-primary hover:text-primary">
          담기
        </button>
      )}
    </li>
  );
}

function Catalog({ cart, setQ, last, todayOrder, setCart }: { cart: Record<string, number>; setQ: (pid: string, q: number) => void; last?: Order; todayOrder?: Order; setCart: (c: Record<string, number>) => void }) {
  const [cat, setCat] = useState("자주 사는 품목");
  const [q, setQuery] = useState("");
  const freq = ["pork", "daepa", "onion", "pork2", "garlic", "chili", "eggs"];
  const list = q ? PRODUCTS.filter((p) => p.name.includes(q)).map((p) => p.id) : cat === "자주 사는 품목" ? freq : PRODUCTS.filter((p) => p.cat === cat).map((p) => p.id);
  return (
    <div className="space-y-3 px-4 pt-3">
      {todayOrder ? (
        <Card className="flex items-center gap-3 p-4">
          <span className="grid size-10 place-items-center rounded-full bg-primary/10 text-primary">
            <Truck className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-bold">내일 아침 도착 주문이 있어요</p>
            <p className="truncate text-[12.5px] text-muted-foreground">
              {todayOrder.lines.length}개 품목 · {won(total(todayOrder))} · 마감 전까지 고칠 수 있어요
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={() => (setCart(Object.fromEntries(todayOrder.lines.map((l) => [l.pid, l.qty]))), toast("장바구니에 불러왔어요. 고친 뒤 다시 주문해 주세요."))}>
            고치기
          </Button>
        </Card>
      ) : (
        last && (
          <Card className="overflow-hidden">
            <div className="relative h-24">
              <img src={kitchen} alt="" className="absolute inset-0 size-full object-cover object-[50%_40%]" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/70 to-black/10" />
              <p className="absolute bottom-3 left-4 text-[15px] font-bold text-white">
                지난 주문 그대로 담기
                <span className="block text-[12px] font-normal text-white/80">
                  {dl(last.date)} · {last.lines.length}개 품목 · {won(last.lines.reduce((a, l) => a + l.qty * priceFor(ME, l.pid), 0))}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2 p-3">
              <p className="min-w-0 flex-1 truncate text-[13px] text-muted-foreground">{last.lines.map((l) => `${P[l.pid].name} ${l.qty}`).join(", ")}</p>
              <Button size="sm" onClick={() => (setCart(Object.fromEntries(last.lines.map((l) => [l.pid, l.qty]))), toast("지난 주문을 담았어요."))}>
                <RotateCcw className="size-3.5" /> 담기
              </Button>
            </div>
          </Card>
        )
      )}

      <label className="flex h-11 items-center gap-2 rounded-[12px] border bg-white px-3">
        <Search className="size-4 text-muted-foreground" />
        <input value={q} onChange={(e) => setQuery(e.target.value)} placeholder="품목 검색" className="flex-1 bg-transparent text-[15px] outline-none" />
      </label>
      {!q && (
        <div className="scroll-x -mx-4 flex gap-1.5 overflow-x-auto px-4">
          {["자주 사는 품목", ...CATS].map((c) => (
            <button key={c} onClick={() => setCat(c)} className={cn("shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-[13px] font-semibold", cat === c ? "bg-foreground text-white" : "bg-white text-foreground/75")}>
              {c}
            </button>
          ))}
        </div>
      )}
      <Card className="px-4">
        <ul className="divide-y">
          {list.map((pid) => (
            <ProductRow key={pid} pid={pid} q={cart[pid] ?? 0} setQ={setQ} />
          ))}
        </ul>
        {!list.length && <p className="py-10 text-center text-[14px] text-muted-foreground">찾는 품목이 없어요. 담당자에게 말씀해 주시면 넣어 드려요.</p>}
      </Card>
    </div>
  );
}

function CartBody({ cart, setQ, sum, onPlace, defMemo, edit }: { cart: Record<string, number>; setQ: (pid: string, q: number) => void; sum: number; onPlace: (memo: string) => void; defMemo: string; edit: boolean }) {
  const [memo, setMemo] = useState(defMemo);
  const lines = Object.entries(cart).filter(([, q]) => q > 0);
  return (
    <div>
      <ul className="divide-y">
        {lines.map(([pid, q]) => (
          <li key={pid} className="flex items-center gap-3 py-2.5">
            <Thumb pid={pid} className="size-11 shrink-0 border border-black/5" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-semibold">{P[pid].name}</p>
              <p className="text-[12px] text-muted-foreground tabular-nums">
                {P[pid].unit} · {won(priceFor(ME, pid) * q)}
              </p>
            </div>
            <Stepper value={q} onChange={(n) => setQ(pid, n)} min={0} max={99} label={P[pid].name} />
          </li>
        ))}
      </ul>
      <Textarea value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="배송 메모 (예: 뒷문 냉장고에 넣어 주세요)" className="mt-3 min-h-16" />
      <div className="mt-4 flex items-baseline justify-between">
        <span className="text-[14px] text-muted-foreground">합계 (부가세 포함)</span>
        <b className="text-[20px] tabular-nums">{won(sum)}</b>
      </div>
      <p className="mt-1 text-[12px] text-muted-foreground">결제는 {ME.terms}로 정산됩니다.</p>
      <Button size="lg" className="mt-4 w-full" disabled={!lines.length} onClick={() => onPlace(memo)}>
        {edit ? "주문 고치기" : "주문하기"}
      </Button>
    </div>
  );
}

const statusTone = (s: Order["status"]) => (s === "배송 완료" ? "neutral" : s === "출고" ? "solid" : "primary");

function MyOrders({ mine }: { mine: Order[] }) {
  const [open, setOpen] = useState<Order | null>(null);
  return (
    <div className="space-y-2.5 px-4 pt-3">
      <h2 className="px-1 text-[17px] font-bold">주문 내역</h2>
      {mine.map((o) => (
        <Card key={o.id} className="cursor-pointer p-4" onClick={() => setOpen(o)}>
          <div className="flex items-center justify-between">
            <p className="text-[14px] font-bold">{o.date === TODAY ? "내일 아침 도착" : `${dl(ymd(dayOffset(1, parse(o.date))))} 도착`}</p>
            <Badge tone={statusTone(o.status)}>{o.date === TODAY && o.status !== "출고" ? (o.status === "확인" ? "주문 확인됨" : "접수") : o.status}</Badge>
          </div>
          <p className="mt-1 truncate text-[13px] text-muted-foreground">{o.lines.map((l) => `${P[l.pid].name} ${l.qty}`).join(", ")}</p>
          <p className="mt-1.5 text-[15px] font-bold tabular-nums">{won(total(o))}</p>
        </Card>
      ))}
      <Sheet open={!!open} onOpenChange={(v) => !v && setOpen(null)} title="거래명세서">
        {open && (
          <div>
            <div className="flex justify-between text-[13px] text-muted-foreground">
              <span>{open.id}</span>
              <span>{dl(open.date)} 주문</span>
            </div>
            <table className="mt-3 w-full text-[13.5px]">
              <thead className="border-y text-left text-[12px] text-muted-foreground">
                <tr>
                  <th className="py-2 font-semibold">품목</th>
                  <th className="py-2 text-right font-semibold">수량</th>
                  <th className="py-2 text-right font-semibold">단가</th>
                  <th className="py-2 text-right font-semibold">금액</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {open.lines.map((l) => (
                  <tr key={l.pid}>
                    <td className="py-2">
                      {P[l.pid].name} <span className="text-[11.5px] text-muted-foreground">{P[l.pid].unit}</span>
                    </td>
                    <td className="py-2 text-right tabular-nums">{l.qty}</td>
                    <td className="py-2 text-right tabular-nums">{num(l.price)}</td>
                    <td className="py-2 text-right tabular-nums">{num(l.price * l.qty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-3 flex justify-between border-t pt-3">
              <span className="text-[14px]">합계</span>
              <b className="text-[18px] tabular-nums">{won(total(open))}</b>
            </div>
            {open.memo && <p className="mt-3 rounded-md bg-muted p-2.5 text-[13px]">메모: {open.memo}</p>}
            <Button variant="outline" className="mt-4 w-full" onClick={() => toast("명세서 PDF를 내려받았어요.")}>
              <FileText /> 명세서 내려받기
            </Button>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function Account({ mine }: { mine: Order[] }) {
  const month = TODAY.slice(0, 7);
  const monthSum = mine.filter((o) => o.date.startsWith(month)).reduce((a, o) => a + total(o), 0);
  const byDay = PAST.slice(-10).map((d) => ({ d, v: mine.filter((o) => o.date === d).reduce((a, o) => a + total(o), 0) }));
  const max = Math.max(...byDay.map((x) => x.v), 1);
  const due = ME.due;
  return (
    <div className="space-y-3 px-4 pt-3">
      <Card className="p-5">
        <p className="text-[13px] text-muted-foreground">이번 달 거래액</p>
        <p className="mt-1 text-[26px] font-bold tabular-nums">{won(monthSum)}</p>
        <div className="mt-4 flex h-20 items-end gap-1.5">
          {byDay.map((x) => (
            <div key={x.d} className="flex flex-1 flex-col items-center gap-1">
              <div className={cn("w-full rounded-t-[4px]", x.v ? "bg-primary/80" : "bg-muted")} style={{ height: `${Math.max(4, (x.v / max) * 64)}px` }} />
              <span className="text-[10px] text-muted-foreground tabular-nums">{md(parse(x.d))}</span>
            </div>
          ))}
        </div>
      </Card>
      <Card className="divide-y">
        {[
          ["결제 조건", ME.terms],
          ["미결제 금액", won(due)],
          ["지난 정산", ME.lastPaid],
          ["단가 등급", `${ME.tier} (기본가 대비 ${Math.round(TIER_OFF[ME.tier] * 100)}% 할인, 약정 품목 별도)`],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 px-4 py-3 text-[14px]">
            <span className="text-muted-foreground">{k}</span>
            <span className="text-right font-semibold">{v}</span>
          </div>
        ))}
      </Card>
      <Card className="p-4">
        <p className="text-[13px] text-muted-foreground">입금 계좌 (거래처 전용)</p>
        <p className="mt-1 text-[15px] font-bold tabular-nums">농협 351-1290-4481-23</p>
        <p className="text-[12.5px] text-muted-foreground">예금주 새참푸드 · 이 계좌로 입금하면 자동으로 정산돼요</p>
        <Button variant="outline" className="mt-3 w-full" onClick={() => toast("12월 거래명세서 묶음을 내려받았어요.")}>
          <FileText /> 이번 달 명세서 모아 받기
        </Button>
      </Card>
    </div>
  );
}

/* ───────────────────────── 도매 관리 ───────────────────────── */

function Admin({ tab, orders, setOrders, reset }: Ctx & { tab: string; reset: () => void }) {
  const today = orders.filter((o) => o.date === TODAY);
  const nav = [
    { id: "orders", label: "오늘 주문", icon: ClipboardCheck, badge: today.filter((o) => o.status === "접수").length },
    { id: "picking", label: "출고 피킹", icon: ListChecks },
    { id: "route", label: "배송 순서", icon: Truck },
    { id: "accounts", label: "거래처·미수금", icon: Users },
  ];
  const titles: Record<string, string> = { orders: `오늘 주문 · ${dl(ymd(dayOffset(1)))} 아침 배송분`, picking: "출고 피킹", route: "배송 순서", accounts: "거래처·미수금" };
  return (
    <AdminShell brand="새참푸드" logo="basket" sub="주문·배송" nav={nav} active={tab} base="admin/" onReset={reset} title={titles[tab] ?? ""}>
      {tab === "picking" ? <Picking today={today} setOrders={setOrders} /> : tab === "route" ? <RouteTab today={today} /> : tab === "accounts" ? <Accounts orders={orders} /> : <TodayOrders today={today} setOrders={setOrders} />}
    </AdminShell>
  );
}

function TodayOrders({ today, setOrders }: { today: Order[]; setOrders: Ctx["setOrders"] }) {
  const cut = useCutoff();
  const [open, setOpen] = useState<string | null>(null);
  const missing = CUSTOMERS.filter((c) => !today.some((o) => o.cid === c.id));
  const sorted = [...today].sort((a, b) => b.at.localeCompare(a.at));
  const confirm = (ids: string[]) => (setOrders((p) => p.map((o) => (ids.includes(o.id) ? { ...o, status: "확인" } : o))), toast.success(`${ids.length}건 주문 확인했습니다. 거래처 앱에 표시됩니다.`));
  const pending = today.filter((o) => o.status === "접수");
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="주문 마감까지" value={cut.label} sub="밤 11시 마감" />
        <Stat label="주문한 거래처" value={`${today.length} / ${CUSTOMERS.length}곳`} />
        <Stat label="주문 금액" value={won(today.reduce((a, o) => a + total(o), 0))} />
        <Stat label="확인 안 한 주문" value={`${pending.length}건`} alert={pending.length > 0} />
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="overflow-hidden">
          <CardHead title="들어온 주문" sub={`${today.length}건`} right={pending.length > 0 && <Button size="sm" onClick={() => confirm(pending.map((o) => o.id))}><Check className="size-3.5" /> 모두 확인</Button>} />
          <ul className="divide-y">
            {sorted.map((o) => {
              const c = C[o.cid];
              const on = open === o.id;
              return (
                <li key={o.id}>
                  <button onClick={() => setOpen(on ? null : o.id)} className="flex w-full cursor-pointer items-center gap-4 px-5 py-3 text-left hover:bg-muted/30">
                    <span className="w-12 text-[13px] text-muted-foreground tabular-nums">{o.at.slice(11)}</span>
                    <span className="min-w-0 flex-1">
                      <b className="text-[14.5px]">{c.name}</b>
                      <span className="block truncate text-[13px] text-muted-foreground">{o.lines.map((l) => `${P[l.pid].name} ${l.qty}`).join(", ")}</span>
                    </span>
                    {o.memo && <Badge tone="warn">메모</Badge>}
                    <span className="w-24 text-right text-[14px] font-semibold tabular-nums">{won(total(o))}</span>
                    <Badge tone={o.status === "접수" ? "danger" : o.status === "출고" ? "solid" : "primary"}>{o.status}</Badge>
                  </button>
                  {on && (
                    <div className="bg-muted/30 px-5 pt-1 pb-4">
                      <table className="w-full text-[13px]">
                        <tbody className="divide-y divide-border/60">
                          {o.lines.map((l) => (
                            <tr key={l.pid}>
                              <td className="py-1.5">{P[l.pid].name}</td>
                              <td className="py-1.5 text-muted-foreground">{P[l.pid].unit}</td>
                              <td className="py-1.5 text-right tabular-nums">{l.qty}</td>
                              <td className="py-1.5 text-right tabular-nums">{num(l.price)}</td>
                              <td className="py-1.5 text-right tabular-nums">{num(l.price * l.qty)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {o.memo && <p className="mt-2 rounded-md bg-amber-50 p-2 text-[13px] text-amber-900">“{o.memo}”</p>}
                      {o.status === "접수" && (
                        <div className="mt-3 flex justify-end">
                          <Button size="sm" onClick={() => confirm([o.id])}>
                            주문 확인
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
        <Card className="h-fit overflow-hidden">
          <CardHead title="아직 주문 안 한 곳" sub={`${missing.length}곳`} />
          <ul className="divide-y">
            {missing.map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-5 py-3">
                <span className="min-w-0 flex-1">
                  <b className="text-[14px]">{c.name}</b>
                  <span className="block text-[12.5px] text-muted-foreground">평소 주 {c.id === "c1" ? 4 : 3}회 · {c.owner} 사장님</span>
                </span>
                <Button size="sm" variant="outline" onClick={() => toast(`${c.name}에 주문 알림 문자를 보냈습니다.`)}>
                  알림
                </Button>
              </li>
            ))}
            {!missing.length && <li className="px-5 py-6 text-center text-[13px] text-muted-foreground">모든 거래처가 주문했습니다.</li>}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function Picking({ today, setOrders }: { today: Order[]; setOrders: Ctx["setOrders"] }) {
  const [done, setDone] = useStored<string[]>(`saecham:pick:${TODAY}`, () => []);
  const agg = useMemo(() => {
    const m: Record<string, { qty: number; who: string[] }> = {};
    for (const o of today) for (const l of o.lines) {
      m[l.pid] ??= { qty: 0, who: [] };
      m[l.pid].qty += l.qty;
      m[l.pid].who.push(`${C[o.cid].name.split(" ")[0]} ${l.qty}`);
    }
    return m;
  }, [today]);
  const pids = Object.keys(agg);
  const shipped = today.length > 0 && today.every((o) => o.status === "출고");
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-[14px] text-muted-foreground">
          품목 {pids.length}개 중 <b className="text-foreground">{done.filter((d) => pids.includes(d)).length}개</b> 담음
        </p>
        <div className="h-2 w-48 overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-primary" style={{ width: `${(done.filter((d) => pids.includes(d)).length / Math.max(1, pids.length)) * 100}%` }} />
        </div>
        <Button className="ml-auto" disabled={shipped} onClick={() => (setOrders((p) => p.map((o) => (o.date === TODAY ? { ...o, status: "출고" } : o))), toast.success("오늘 주문을 모두 출고 처리했습니다."))}>
          <Truck /> {shipped ? "출고 완료" : "전체 출고 처리"}
        </Button>
      </div>
      {CATS.map((cat) => {
        const ps = pids.filter((p) => P[p].cat === cat);
        if (!ps.length) return null;
        return (
          <Card key={cat} className="overflow-hidden">
            <CardHead title={cat} sub={`${ps.length}품목`} />
            <table className="w-full text-[14px]">
              <tbody className="divide-y">
                {ps.map((pid) => {
                  const on = done.includes(pid);
                  return (
                    <tr key={pid} className={cn(on && "bg-muted/40 text-muted-foreground")}>
                      <TD className="w-12">
                        <button onClick={() => setDone(on ? done.filter((d) => d !== pid) : [...done, pid])} aria-label={`${P[pid].name} 담음`} className={cn("grid size-6 cursor-pointer place-items-center rounded-md border", on ? "border-primary bg-primary text-white" : "bg-white")}>
                          {on && <Check className="size-4" />}
                        </button>
                      </TD>
                      <TD className={cn("font-semibold", on && "line-through")}>{P[pid].name}</TD>
                      <TD className="text-muted-foreground">{P[pid].unit}</TD>
                      <TD r className="text-[16px] font-bold">{agg[pid].qty}</TD>
                      <TD className="hidden text-[12.5px] text-muted-foreground lg:table-cell">{agg[pid].who.join(" · ")}</TD>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        );
      })}
    </div>
  );
}

function RouteTab({ today }: { today: Order[] }) {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {(["1호차", "2호차"] as const).map((r) => {
        const stops = CUSTOMERS.filter((c) => c.route === r).sort((a, b) => a.stop - b.stop);
        const o = (cid: string) => today.find((x) => x.cid === cid);
        return (
          <Card key={r} className="overflow-hidden">
            <CardHead title={r} sub={`${r === "1호차" ? "김준수 · 일산동구" : "박성민 · 일산서구"} · 05:30 출발`} right={<Badge tone="primary">{stops.filter((s) => o(s.id)).length}곳</Badge>} />
            <ol className="p-5">
              {stops.map((c, i) => {
                const od = o(c.id);
                return (
                  <li key={c.id} className="relative flex gap-4 pb-5 last:pb-0">
                    {i < stops.length - 1 && <span className="absolute top-7 bottom-0 left-[13px] w-px bg-border" />}
                    <span className={cn("relative z-10 grid size-7 shrink-0 place-items-center rounded-full text-[12px] font-bold", od ? "bg-primary text-white" : "bg-muted text-muted-foreground")}>{c.stop}</span>
                    <div className="min-w-0 flex-1">
                      <p className={cn("text-[14.5px] font-semibold", !od && "text-muted-foreground")}>
                        {c.name} {!od && <span className="text-[12px] font-normal">· 주문 없음, 건너뜀</span>}
                      </p>
                      <p className="text-[12.5px] text-muted-foreground">{c.area}</p>
                      {od && (
                        <p className="mt-1 text-[13px]">
                          {od.lines.length}품목 · {num(od.lines.reduce((a, l) => a + l.qty, 0))}개{od.memo && <span className="ml-2 text-amber-700">“{od.memo}”</span>}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </Card>
        );
      })}
    </div>
  );
}

function Accounts({ orders }: { orders: Order[] }) {
  const [sort, setSort] = useState<"due" | "sales">("due");
  const month = TODAY.slice(0, 7);
  const rows = CUSTOMERS.map((c) => ({ c, sales: orders.filter((o) => o.cid === c.id && o.date.startsWith(month)).reduce((a, o) => a + total(o), 0) })).sort((a, b) => (sort === "due" ? b.c.due - a.c.due : b.sales - a.sales));
  const dueSum = CUSTOMERS.reduce((a, c) => a + c.due, 0);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="거래처" value={`${CUSTOMERS.length}곳`} />
        <Stat label="미수금 합계" value={won(dueSum)} />
        <Stat label="정산일 지난 곳" value={`${CUSTOMERS.filter((c) => c.lastPaid.includes("미입금")).length}곳`} alert />
        <Stat label="이번 달 매출" value={won(rows.reduce((a, r) => a + r.sales, 0))} />
      </div>
      <Card className="overflow-hidden">
        <CardHead
          title="거래처"
          right={
            <Segmented
              value={sort}
              onChange={setSort}
              options={[
                { v: "due", label: "미수금 순" },
                { v: "sales", label: "매출 순" },
              ]}
            />
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[14px]">
            <THead>
              <TH>거래처</TH>
              <TH>단가</TH>
              <TH>결제 조건</TH>
              <TH r>이번 달 매출</TH>
              <TH r>미수금</TH>
              <TH>지난 정산</TH>
              <TH />
            </THead>
            <tbody className="divide-y">
              {rows.map(({ c, sales }) => (
                <tr key={c.id}>
                  <TD>
                    <b>{c.name}</b>
                    <span className="block text-[12.5px] text-muted-foreground">
                      {c.owner} · {c.area}
                    </span>
                  </TD>
                  <TD>
                    <Badge tone={c.tier === "특약" ? "solid" : c.tier === "우대" ? "primary" : "neutral"}>{c.tier}</Badge>
                    {SPECIAL[c.id] && <span className="ml-1.5 text-[12px] text-muted-foreground">약정 {Object.keys(SPECIAL[c.id]).length}품목</span>}
                  </TD>
                  <TD className="text-muted-foreground">{c.terms}</TD>
                  <TD r>{won(sales)}</TD>
                  <TD r className={cn("font-semibold", c.lastPaid.includes("미입금") && "text-destructive")}>{won(c.due)}</TD>
                  <TD className={cn(c.lastPaid.includes("미입금") && "text-destructive")}>{c.lastPaid}</TD>
                  <TD r>
                    {c.due > 0 && (
                      <Button size="sm" variant="outline" onClick={() => toast(`${c.name}에 미수금 안내 문자를 보냈습니다.`)}>
                        <ShoppingBasket className="size-3.5" /> 안내
                      </Button>
                    )}
                  </TD>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
