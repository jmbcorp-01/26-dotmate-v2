import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Building2, FileText, Landmark, LogOut, Minus, Package, Plus, Receipt, RotateCcw, Search, ShoppingBag, Trash2, Warehouse } from "lucide-react";
import { dayOffset, md, num, useHashRoute, useStored, wd, won, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input, Textarea } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, Stat, TD, TH, THead, Toast, Wrap } from "../shared/ui/layout";
import hero from "./img/hero.webp";
import { CATS, ME, seedOrders, seedProducts, seedQuotes, TEMPLES, type Order, type Product, type Quote } from "./data";

type Line = { pid: string; qty: number };
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dl = (s: string) => {
  const d = parse(s);
  return `${d.getMonth() + 1}월 ${d.getDate()}일(${wd(d)})`;
};
function unit(p: Product, qty: number, temple: boolean) {
  if (!temple) return p.price;
  let u = p.temple;
  for (const [min, v] of p.tiers ?? []) if (qty >= min) u = v;
  return u;
}
const owed = (t: (typeof TEMPLES)[number]) => t.aging.reduce((a, b) => a + b, 0);
const tname = (id: string) => TEMPLES.find((t) => t.id === id)!.name;

export default function App() {
  const [route, go] = useHashRoute("shop");
  const [products, setProducts, r1] = useStored<Product[]>("hyangdan:products:v1", seedProducts);
  const [orders, setOrders, r2] = useStored<Order[]>("hyangdan:orders:v1", () => seedOrders(seedProducts()));
  const [quotes, setQuotes, r3] = useStored<Quote[]>("hyangdan:quotes:v1", seedQuotes);
  const [temple, setTemple, r4] = useStored<boolean>("hyangdan:temple:v1", () => false);
  const [cart, setCart, r5] = useStored<Line[]>("hyangdan:cart:v1", () => []);
  const [seg, arg] = route.split("/");
  useEffect(() => window.scrollTo(0, 0), [seg, arg]);
  return (
    <>
      <Toast />
      {seg === "admin" ? (
        <Admin tab={arg || "orders"} products={products} setProducts={setProducts} orders={orders} setOrders={setOrders} quotes={quotes} setQuotes={setQuotes} reset={() => (r1(), r2(), r3(), r4(), r5(), toast("처음 데이터로 되돌렸습니다."))} />
      ) : (
        <Shop go={go} products={products} setProducts={setProducts} orders={orders} setOrders={setOrders} quotes={quotes} setQuotes={setQuotes} temple={temple} setTemple={setTemple} cart={cart} setCart={setCart} />
      )}
    </>
  );
}

type ShopProps = {
  go: (r: string) => void;
  products: Product[];
  setProducts: (f: (p: Product[]) => Product[]) => void;
  orders: Order[];
  setOrders: (f: (p: Order[]) => Order[]) => void;
  quotes: Quote[];
  setQuotes: (f: (p: Quote[]) => Quote[]) => void;
  temple: boolean;
  setTemple: (v: boolean) => void;
  cart: Line[];
  setCart: (f: Line[] | ((p: Line[]) => Line[])) => void;
};

function Shop(p: ShopProps) {
  const [cat, setCat] = useState("전체");
  const [open, setOpen] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [login, setLogin] = useState(false);
  const [quote, setQuote] = useState(false);
  const list = p.products.filter((x) => cat === "전체" || x.cat === cat);
  const count = p.cart.reduce((s, c) => s + c.qty, 0);
  const myQuotes = p.quotes.filter((q) => q.tid === ME.id);
  const last = p.orders.filter((o) => o.who === ME.name).slice(0, 3);
  const debt = owed(ME) + p.orders.filter((o) => o.who === ME.name && o.pay === "월말 정산" && Date.now() - o.at < 86400000).reduce((a, o) => a + o.total, 0);
  return (
    <div className="min-h-dvh">
      {p.temple && (
        <div className="bg-primary text-white">
          <Wrap className="flex flex-wrap items-center gap-x-5 gap-y-1 py-2 text-[13px]">
            <span className="flex items-center gap-1.5 font-semibold">
              <Landmark className="size-4" /> {ME.name} 사찰 회원
            </span>
            <span className="text-white/80">사찰가 적용 중</span>
            <span className="text-white/80">
              월말 정산 한도 {won(ME.limit)} · 남은 {won(Math.max(0, ME.limit - debt))}
            </span>
            <button onClick={() => (p.setTemple(false), p.setCart([]), toast("일반 회원으로 바꿨습니다."))} className="ml-auto flex cursor-pointer items-center gap-1 text-white/80 hover:text-white">
              <LogOut className="size-3.5" /> 로그아웃
            </button>
          </Wrap>
        </div>
      )}
      <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur">
        <Wrap className="flex h-16 items-center gap-6">
          <button onClick={() => (setCat("전체"), p.go("shop"))} className="flex cursor-pointer items-baseline gap-2">
            <b className="text-[22px] tracking-tight text-primary">향단</b>
            <span className="text-[13px] text-muted-foreground">불교용품</span>
          </button>
          <nav className="scroll-x hidden gap-1 md:flex">
            {["전체", ...CATS].map((c) => (
              <button key={c} onClick={() => setCat(c)} className={cn("cursor-pointer rounded-md px-3 py-1.5 text-[14px]", cat === c ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground")}>
                {c}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {!p.temple && (
              <Button size="sm" variant="outline" onClick={() => setLogin(true)}>
                <Building2 /> 사찰 회원
              </Button>
            )}
            <button onClick={() => setCartOpen(true)} className="relative grid size-10 cursor-pointer place-items-center rounded-full hover:bg-muted" aria-label="장바구니">
              <ShoppingBag className="size-5" />
              {count > 0 && <span className="absolute top-1 right-0 grid min-w-4.5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">{count > 99 ? "99+" : count}</span>}
            </button>
          </div>
        </Wrap>
        <Wrap className="scroll-x flex gap-1 pb-2 md:hidden">
          {["전체", ...CATS].map((c) => (
            <button key={c} onClick={() => setCat(c)} className={cn("shrink-0 rounded-full px-3 py-1 text-[13px]", cat === c ? "bg-primary text-white" : "bg-muted text-muted-foreground")}>
              {c}
            </button>
          ))}
        </Wrap>
      </header>

      {p.temple ? (
        <Wrap className="grid gap-4 pt-8 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <Card className="p-5">
            <CardHead title="지난 주문 다시 담기" />
            <ul className="mt-3 divide-y">
              {last.length === 0 && <li className="py-4 text-[14px] text-muted-foreground">아직 주문 내역이 없습니다.</li>}
              {last.map((o) => {
                const pr = p.products.find((x) => x.id === o.items[0].pid)!;
                return (
                  <li key={o.id} className="flex items-center gap-3 py-3">
                    <img src={pr.img} alt="" className="size-11 rounded-md object-cover" />
                    <div className="flex-1">
                      <p className="text-[14px] font-medium">{pr.name}</p>
                      <p className="text-[12px] text-muted-foreground">
                        {md(new Date(o.at))} · {num(o.items[0].qty)}
                        {pr.unit}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        p.setCart((c) => [...c.filter((x) => x.pid !== pr.id), { pid: pr.id, qty: o.items[0].qty }]);
                        toast.success(`${pr.name} ${o.items[0].qty}${pr.unit}를 담았습니다.`);
                      }}
                    >
                      <RotateCcw /> 다시 담기
                    </Button>
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card className="flex flex-col p-5">
            <CardHead title="대량·행사 견적" sub="연등, 수계 기념품처럼 수량이 많거나 인쇄가 필요하면" />
            <ul className="mt-3 flex-1 space-y-2">
              {myQuotes.slice(0, 2).map((q) => (
                <li key={q.id} className="flex items-center justify-between rounded-md bg-muted px-3 py-2 text-[13px]">
                  <span>
                    {q.id} · {p.products.find((x) => x.id === q.lines[0].pid)!.name}
                  </span>
                  <Badge tone={q.status === "견적 발송" ? "primary" : "neutral"}>{q.status}</Badge>
                </li>
              ))}
            </ul>
            <Button className="mt-4" onClick={() => setQuote(true)}>
              <FileText /> 견적 요청
            </Button>
          </Card>
        </Wrap>
      ) : (
        <section className="relative">
          <img src={hero} alt="향과 향로, 염주" className="h-[46vh] min-h-[320px] w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/25 to-transparent" />
          <Wrap className="absolute inset-0 flex flex-col justify-center text-white">
            <h1 className="max-w-md text-[34px] leading-tight font-bold sm:text-[42px]">절에서 쓰는 그대로, 집에서도</h1>
            <p className="mt-3 max-w-sm text-[15px] text-white/85">전국 사찰 120여 곳에 납품하는 향·초·염주를 낱개로도 보내 드립니다.</p>
          </Wrap>
        </section>
      )}

      <Wrap className="pt-10">
        <div className="mb-5 flex items-end justify-between">
          <h2 className="text-[20px] font-bold">{cat === "전체" ? "전체 상품" : cat}</h2>
          {p.temple && <span className="text-[13px] text-muted-foreground">사찰가 · 최소 주문 수량 기준</span>}
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
          {list.map((x) => (
            <button key={x.id} onClick={() => setOpen(x)} className="group cursor-pointer text-left">
              <div className="relative overflow-hidden rounded-lg bg-muted">
                <img src={x.img} alt={x.name} className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                {x.stock < 15 && <span className="absolute top-2 left-2 rounded bg-white/90 px-1.5 py-0.5 text-[11px] font-semibold">{x.stock}개 남음</span>}
              </div>
              <p className="mt-3 text-[12px] text-muted-foreground">{x.cat}</p>
              <p className="text-[15px] font-semibold">{x.name}</p>
              {p.temple ? (
                <p className="mt-1 text-[14px]">
                  <b className="text-primary tabular-nums">{won(x.temple)}</b> <span className="text-muted-foreground line-through tabular-nums">{won(x.price)}</span>
                  <span className="block text-[12px] text-muted-foreground">
                    최소 {x.moq}
                    {x.unit}
                    {x.tiers && ` · ${num(x.tiers[0][0])}${x.unit} 이상 더 저렴`}
                  </span>
                </p>
              ) : (
                <p className="mt-1 text-[14px] tabular-nums">{won(x.price)}</p>
              )}
            </button>
          ))}
        </div>
      </Wrap>
      <footer className="mt-24 border-t py-10 text-[13px] text-muted-foreground">
        <Wrap className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <b className="text-foreground">향단</b>
          <span>평일 09:00–18:00 · 사찰 납품 상담 가능</span>
          <span>5만원 이상 무료 배송</span>
          <button onClick={() => p.go("admin")} className="ml-auto cursor-pointer hover:text-foreground">
            관리자
          </button>
        </Wrap>
      </footer>

      <ProductSheet product={open} close={() => setOpen(null)} temple={p.temple} add={(l) => (p.setCart((c) => [...c.filter((x) => x.pid !== l.pid), l]), setOpen(null), toast.success("장바구니에 담았습니다.", { action: { label: "보기", onClick: () => setCartOpen(true) } }))} />
      <CartSheet open={cartOpen} setOpen={setCartOpen} {...p} debt={debt} />
      <Sheet open={login} onOpenChange={setLogin} title="사찰 회원 로그인">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            p.setTemple(true);
            p.setCart([]);
            setLogin(false);
            toast.success(`${ME.name}으로 로그인했습니다. 사찰가가 적용됩니다.`);
          }}
          className="space-y-4"
        >
          <Field label="사업자등록번호 또는 아이디">
            <Input defaultValue="dowonsa" />
          </Field>
          <Field label="비밀번호">
            <Input type="password" defaultValue="••••••••" />
          </Field>
          <Button type="submit" size="lg" className="w-full">
            로그인
          </Button>
          <p className="text-center text-[13px] text-muted-foreground">사찰 회원은 고유번호증 확인 후 하루 안에 승인됩니다.</p>
        </form>
      </Sheet>
      <QuoteSheet open={quote} setOpen={setQuote} products={p.products} setQuotes={p.setQuotes} />
    </div>
  );
}

function ProductSheet({ product, close, temple, add }: { product: Product | null; close: () => void; temple: boolean; add: (l: Line) => void }) {
  const [qty, setQty] = useState(1);
  useEffect(() => {
    if (product) setQty(temple ? product.moq : 1);
  }, [product, temple]);
  if (!product) return <Sheet open={false} onOpenChange={close} title="" children={null} />;
  const p = product;
  const min = temple ? p.moq : 1;
  const u = unit(p, qty, temple);
  const step = temple && p.moq >= 10 ? p.moq / (p.moq >= 100 ? 1 : 1) : 1;
  return (
    <Sheet open onOpenChange={(v) => !v && close()} title={p.name} className="sm:max-w-2xl">
      <div className="grid gap-5 sm:grid-cols-[220px_minmax(0,1fr)]">
        <img src={p.img} alt="" className="aspect-square w-full rounded-lg object-cover" />
        <div>
          <p className="text-[14px] leading-relaxed text-foreground/80">{p.desc}</p>
          {temple && (
            <table className="mt-4 w-full text-[13px]">
              <tbody>
                <tr className="border-b">
                  <td className="py-1.5 text-muted-foreground">
                    {p.moq}
                    {p.unit} 이상
                  </td>
                  <td className="text-right tabular-nums">{won(p.temple)}</td>
                </tr>
                {p.tiers?.map(([m, v]) => (
                  <tr key={m} className="border-b">
                    <td className="py-1.5 text-muted-foreground">
                      {num(m)}
                      {p.unit} 이상
                    </td>
                    <td className="text-right font-semibold text-primary tabular-nums">{won(v)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="mt-4 flex items-center justify-between rounded-lg border px-3 py-2">
            <span className="text-[14px]">수량</span>
            <div className="flex items-center gap-2">
              <button aria-label="빼기" disabled={qty <= min} onClick={() => setQty(Math.max(min, qty - step))} className="grid size-8 cursor-pointer place-items-center rounded-full border disabled:opacity-30">
                <Minus className="size-3.5" />
              </button>
              <input value={qty} onChange={(e) => setQty(Math.max(0, Number(e.target.value.replace(/\D/g, "")) || 0))} onBlur={() => setQty(Math.max(min, qty))} inputMode="numeric" className="h-8 w-16 rounded-md border text-center tabular-nums" aria-label="수량" />
              <button aria-label="더하기" onClick={() => setQty(qty + step)} className="grid size-8 cursor-pointer place-items-center rounded-full border">
                <Plus className="size-3.5" />
              </button>
            </div>
          </div>
          {qty > p.stock && <p className="mt-2 text-[13px] text-amber-700">재고가 {num(p.stock)}{p.unit}입니다. 나머지는 입고 후 나눠서 보냅니다.</p>}
          <div className="mt-4 flex items-end justify-between">
            <span className="text-[13px] text-muted-foreground">
              {won(u)} × {num(qty)}
            </span>
            <b className="text-[22px] tabular-nums">{won(u * qty)}</b>
          </div>
          <Button size="lg" className="mt-4 w-full" disabled={qty < min} onClick={() => add({ pid: p.id, qty })}>
            장바구니 담기
          </Button>
        </div>
      </div>
    </Sheet>
  );
}

function CartSheet({ open, setOpen, cart, setCart, products, setProducts, temple, setOrders, debt }: ShopProps & { open: boolean; setOpen: (v: boolean) => void; debt: number }) {
  const [pay, setPay] = useState<Order["pay"]>("월말 정산");
  const lines = cart.map((c) => {
    const p = products.find((x) => x.id === c.pid)!;
    return { ...c, p, u: unit(p, c.qty, temple) };
  });
  const sub = lines.reduce((a, l) => a + l.u * l.qty, 0);
  const ship = temple || sub >= 50000 || sub === 0 ? 0 : 3000;
  const over = temple && pay === "월말 정산" && debt + sub > ME.limit;
  return (
    <Sheet open={open} onOpenChange={setOpen} title="장바구니">
      {lines.length === 0 ? (
        <p className="py-10 text-center text-[14px] text-muted-foreground">담긴 상품이 없습니다.</p>
      ) : (
        <>
          <ul className="divide-y">
            {lines.map((l) => (
              <li key={l.pid} className="flex items-center gap-3 py-3">
                <img src={l.p.img} alt="" className="size-14 rounded-md object-cover" />
                <div className="flex-1">
                  <p className="text-[14px] font-semibold">{l.p.name}</p>
                  <p className="text-[12px] text-muted-foreground">
                    {won(l.u)} × {num(l.qty)}
                    {l.p.unit}
                  </p>
                </div>
                <span className="text-[14px] tabular-nums">{won(l.u * l.qty)}</span>
                <button aria-label="삭제" onClick={() => setCart((c) => c.filter((x) => x.pid !== l.pid))} className="grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted">
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-2 space-y-1 border-t pt-3 text-[14px]">
            <div className="flex justify-between">
              <span className="text-muted-foreground">배송비</span>
              <span>{ship ? won(ship) : "무료"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">합계</span>
              <b className="text-[18px] tabular-nums">{won(sub + ship)}</b>
            </div>
          </div>
          {temple && (
            <div className="mt-4">
              <p className="mb-1.5 text-[13px] font-medium">결제</p>
              <Segmented value={pay} onChange={setPay} options={(["월말 정산", "카드"] as const).map((v) => ({ v, label: v }))} />
              {pay === "월말 정산" && <p className={cn("mt-2 text-[13px]", over ? "text-destructive" : "text-muted-foreground")}>{over ? `한도를 ${won(debt + sub - ME.limit)} 넘습니다. 카드로 결제하거나 지난 미수금을 먼저 정리해 주세요.` : `이달 말 세금계산서와 함께 청구합니다. 남은 한도 ${won(ME.limit - debt)}`}</p>}
            </div>
          )}
          <Button
            size="lg"
            className="mt-5 w-full"
            disabled={over}
            onClick={() => {
              const id = "HD" + (5821 + Math.floor(Math.random() * 90));
              setOrders((o) => [{ id, at: Date.now(), kind: temple ? "사찰" : "소매", who: temple ? ME.name : "비회원 주문", items: lines.map((l) => ({ pid: l.pid, qty: l.qty, price: l.u })), total: sub + ship, pay: temple ? pay : "카드", status: "결제 완료" }, ...o]);
              setProducts((ps) => ps.map((x) => ({ ...x, stock: Math.max(0, x.stock - (cart.find((c) => c.pid === x.id)?.qty ?? 0)) })));
              setCart([]);
              setOpen(false);
              toast.success(temple && pay === "월말 정산" ? `주문 ${id}을 받았습니다. 월말에 함께 청구합니다.` : `주문 ${id} 결제가 끝났습니다.`);
            }}
          >
            {temple && pay === "월말 정산" ? "주문하기" : `${won(sub + ship)} 결제하기`}
          </Button>
        </>
      )}
    </Sheet>
  );
}

function QuoteSheet({ open, setOpen, products, setQuotes }: { open: boolean; setOpen: (v: boolean) => void; products: Product[]; setQuotes: ShopProps["setQuotes"] }) {
  const [pid, setPid] = useState("p4");
  return (
    <Sheet open={open} onOpenChange={setOpen} title="견적 요청">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setQuotes((q) => [{ id: "Q-" + (312 + q.length), tid: ME.id, date: ymd(new Date()), need: String(f.get("need")), lines: [{ pid, qty: Number(f.get("qty")) }], memo: String(f.get("memo")), status: "요청" }, ...q]);
          setOpen(false);
          toast.success("견적 요청을 보냈습니다. 하루 안에 견적서를 보내 드립니다.");
        }}
        className="space-y-4"
      >
        <Field label="품목">
          <select value={pid} onChange={(e) => setPid(e.target.value)} className="h-10 w-full rounded-[10px] border border-input bg-card px-2.5 text-[14px]">
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="수량">
            <Input name="qty" required inputMode="numeric" defaultValue={1000} />
          </Field>
          <Field label="받을 날짜">
            <Input name="need" type="date" required defaultValue={ymd(dayOffset(45))} />
          </Field>
        </div>
        <Field label="요청 사항">
          <Textarea name="memo" rows={3} placeholder="색상, 사찰 이름 인쇄, 나눠 받기 등" />
        </Field>
        <Button type="submit" size="lg" className="w-full">
          요청 보내기
        </Button>
      </form>
    </Sheet>
  );
}

/* ───────────────────────── 관리자 ───────────────────────── */

type AdminProps = {
  tab: string;
  products: Product[];
  setProducts: (f: Product[] | ((p: Product[]) => Product[])) => void;
  orders: Order[];
  setOrders: (f: Order[] | ((p: Order[]) => Order[])) => void;
  quotes: Quote[];
  setQuotes: (f: Quote[] | ((p: Quote[]) => Quote[])) => void;
  reset: () => void;
};

function Admin(p: AdminProps) {
  const nav = [
    { id: "orders", label: "주문", icon: Package, badge: p.orders.filter((o) => o.status === "결제 완료").length },
    { id: "quotes", label: "견적", icon: FileText, badge: p.quotes.filter((q) => q.status === "요청").length },
    { id: "stock", label: "재고", icon: Warehouse },
    { id: "ar", label: "사찰 미수금", icon: Receipt },
  ];
  const titles: Record<string, string> = { orders: "주문", quotes: "견적", stock: "재고", ar: "사찰 미수금" };
  return (
    <AdminShell brand="향단" sub="판매·납품 관리" nav={nav} active={p.tab} base="admin" onReset={p.reset} title={titles[p.tab] ?? ""} actions={<Button size="sm" variant="outline" onClick={() => (location.hash = "/shop")}>쇼핑몰 보기</Button>}>
      {p.tab === "quotes" ? <Quotes {...p} /> : p.tab === "stock" ? <Stock {...p} /> : p.tab === "ar" ? <AR /> : <Orders {...p} />}
    </AdminShell>
  );
}

const NEXT: Partial<Record<Order["status"], Order["status"]>> = { "결제 완료": "출고 대기", "출고 대기": "배송 중", "배송 중": "배송 완료" };
function Orders({ orders, setOrders, products }: AdminProps) {
  const [kind, setKind] = useState<"전체" | "소매" | "사찰">("전체");
  const [q, setQ] = useState("");
  const list = orders.filter((o) => (kind === "전체" || o.kind === kind) && (!q || o.who.includes(q) || o.id.includes(q.toUpperCase())));
  const today = dayOffset(0).getTime();
  const todays = orders.filter((o) => o.at >= today);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="오늘 주문" value={`${todays.length}건`} sub={won(todays.reduce((a, o) => a + o.total, 0))} />
        <Stat label="출고할 주문" value={`${orders.filter((o) => o.status === "결제 완료" || o.status === "출고 대기").length}건`} alert />
        <Stat label="이번 달 사찰 매출" value={won(orders.filter((o) => o.kind === "사찰").reduce((a, o) => a + o.total, 0))} />
        <Stat label="이번 달 소매 매출" value={won(orders.filter((o) => o.kind === "소매").reduce((a, o) => a + o.total, 0))} />
      </div>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 p-4">
          <Segmented value={kind} onChange={setKind} options={(["전체", "사찰", "소매"] as const).map((v) => ({ v, label: v }))} />
          <div className="relative ml-auto w-full sm:w-56">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="주문자, 주문번호" className="pl-9" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-[14px]">
            <THead>
              <TH>주문번호</TH>
              <TH>주문 시각</TH>
              <TH>구분</TH>
              <TH>주문자</TH>
              <TH>상품</TH>
              <TH r>금액</TH>
              <TH>결제</TH>
              <TH>상태</TH>
            </THead>
            <tbody>
              {list.slice(0, 20).map((o) => {
                const pr = products.find((x) => x.id === o.items[0].pid)!;
                const d = new Date(o.at);
                return (
                  <tr key={o.id} className="border-t">
                    <TD className="font-medium tabular-nums">{o.id}</TD>
                    <TD className="text-muted-foreground tabular-nums">
                      {md(d)} {String(d.getHours()).padStart(2, "0")}:{String(d.getMinutes()).padStart(2, "0")}
                    </TD>
                    <TD>{o.kind === "사찰" ? <Badge tone="primary">사찰</Badge> : <Badge>소매</Badge>}</TD>
                    <TD>{o.who}</TD>
                    <TD>
                      {pr.name} <span className="text-muted-foreground tabular-nums">× {num(o.items[0].qty)}</span>
                      {o.items.length > 1 && <span className="text-muted-foreground"> 외 {o.items.length - 1}</span>}
                    </TD>
                    <TD r className="tabular-nums">
                      {won(o.total)}
                    </TD>
                    <TD className="text-muted-foreground">{o.pay}</TD>
                    <TD>
                      {NEXT[o.status] ? (
                        <button
                          onClick={() => {
                            setOrders((os) => os.map((x) => (x.id === o.id ? { ...x, status: NEXT[o.status]! } : x)));
                            toast.success(`${o.id} → ${NEXT[o.status]}`);
                          }}
                          className="cursor-pointer"
                          title="다음 단계로"
                        >
                          <Badge tone={o.status === "결제 완료" ? "solid" : o.status === "출고 대기" ? "warn" : "neutral"}>{o.status} ›</Badge>
                        </button>
                      ) : (
                        <Badge>{o.status}</Badge>
                      )}
                    </TD>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Quotes({ quotes, setQuotes, products, setOrders }: AdminProps) {
  const [open, setOpen] = useState<Quote | null>(null);
  const [price, setPrice] = useState("");
  const suggested = useMemo(() => {
    if (!open) return 0;
    return open.lines.reduce((a, l) => {
      const p = products.find((x) => x.id === l.pid)!;
      return a + unit(p, l.qty, true) * l.qty;
    }, 0);
  }, [open, products]);
  useEffect(() => setPrice(open ? String(open.offer ?? suggested) : ""), [open, suggested]);
  return (
    <>
      <div className="grid gap-3 md:grid-cols-2">
        {quotes.map((q) => (
          <Card key={q.id} className="flex flex-col p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[12px] text-muted-foreground">
                  {q.id} · {md(parse(q.date))} 요청
                </p>
                <p className="text-[16px] font-semibold">{tname(q.tid)}</p>
              </div>
              <Badge tone={q.status === "요청" ? "solid" : q.status === "견적 발송" ? "primary" : "neutral"}>{q.status}</Badge>
            </div>
            <ul className="mt-3 space-y-1 text-[14px]">
              {q.lines.map((l) => {
                const p = products.find((x) => x.id === l.pid)!;
                return (
                  <li key={l.pid}>
                    {p.name} <b className="tabular-nums">{num(l.qty)}</b>
                    {p.unit}
                  </li>
                );
              })}
            </ul>
            {q.memo && <p className="mt-2 rounded-md bg-muted px-3 py-2 text-[13px] text-foreground/80">{q.memo}</p>}
            <div className="mt-auto flex items-center justify-between pt-4 text-[13px]">
              <span className="text-muted-foreground">납기 {dl(q.need)}</span>
              {q.status === "요청" ? (
                <Button size="sm" onClick={() => setOpen(q)}>
                  견적 작성
                </Button>
              ) : (
                <span className="font-semibold tabular-nums">{q.offer ? won(q.offer) : ""}</span>
              )}
            </div>
            {q.status === "견적 발송" && (
              <Button
                size="sm"
                variant="outline"
                className="mt-3"
                onClick={() => {
                  setQuotes((qs) => qs.map((x) => (x.id === q.id ? { ...x, status: "주문 전환" } : x)));
                  setOrders((o) => [{ id: "HD" + (5900 + quotes.length), at: Date.now(), kind: "사찰", who: tname(q.tid), items: q.lines.map((l) => ({ ...l, price: Math.round((q.offer ?? 0) / l.qty / q.lines.length) })), total: q.offer ?? 0, pay: "월말 정산", status: "결제 완료" }, ...o]);
                  toast.success(`${tname(q.tid)} 견적을 주문으로 바꿨습니다.`);
                }}
              >
                사찰 승인 → 주문으로
              </Button>
            )}
          </Card>
        ))}
      </div>
      <Sheet open={!!open} onOpenChange={(v) => !v && setOpen(null)} title={open ? `${tname(open.tid)} 견적서` : ""}>
        {open && (
          <div className="space-y-4">
            <table className="w-full text-[14px]">
              <tbody>
                {open.lines.map((l) => {
                  const p = products.find((x) => x.id === l.pid)!;
                  const u = unit(p, l.qty, true);
                  return (
                    <tr key={l.pid} className="border-b">
                      <td className="py-2">{p.name}</td>
                      <td className="text-right tabular-nums">
                        {num(l.qty)} × {won(u)}
                      </td>
                      <td className="text-right font-semibold tabular-nums">{won(u * l.qty)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="text-[13px] text-muted-foreground">구간 단가로 계산한 금액은 {won(suggested)}입니다. 조정해서 보낼 수 있습니다.</p>
            <Field label="견적 금액 (부가세 포함)">
              <Input value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className="text-[18px] font-bold tabular-nums" />
            </Field>
            <Button
              size="lg"
              className="w-full"
              onClick={() => {
                setQuotes((qs) => qs.map((x) => (x.id === open.id ? { ...x, status: "견적 발송", offer: Number(price) } : x)));
                toast.success(`${tname(open.tid)}에 견적서(PDF)를 보냈습니다.`);
                setOpen(null);
              }}
            >
              견적서 보내기
            </Button>
          </div>
        )}
      </Sheet>
    </>
  );
}

function Stock({ products, setProducts }: AdminProps) {
  const low = products.filter((p) => p.stock < Math.max(15, p.moq * 3));
  return (
    <div className="space-y-5">
      {low.length > 0 && (
        <Card className="flex flex-wrap items-center gap-3 border-amber-200 bg-amber-50 p-4 text-[14px] text-amber-900">
          <AlertTriangle className="size-5" />
          <span>
            <b>{low.map((p) => p.name).join(", ")}</b> 재고가 적습니다.
          </span>
          <Button size="sm" variant="outline" className="ml-auto bg-white" onClick={() => toast.success("거래처에 발주서를 보냈습니다.")}>
            발주서 보내기
          </Button>
        </Card>
      )}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-[14px]">
            <THead>
              <TH>상품</TH>
              <TH r>소매가</TH>
              <TH r>사찰가</TH>
              <TH r>최소 수량</TH>
              <TH r>재고</TH>
            </THead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-t">
                  <TD>
                    <div className="flex items-center gap-3">
                      <img src={p.img} alt="" className="size-10 rounded-md object-cover" />
                      <span className="font-medium">{p.name}</span>
                    </div>
                  </TD>
                  <TD r className="tabular-nums">
                    {won(p.price)}
                  </TD>
                  <TD r className="tabular-nums">
                    {won(p.temple)}
                  </TD>
                  <TD r className="tabular-nums">
                    {p.moq}
                    {p.unit}
                  </TD>
                  <TD r>
                    <Input
                      value={p.stock}
                      onChange={(e) => setProducts((ps) => ps.map((x) => (x.id === p.id ? { ...x, stock: Number(e.target.value.replace(/\D/g, "")) || 0 } : x)))}
                      inputMode="numeric"
                      aria-label={`${p.name} 재고`}
                      className={cn("ml-auto h-9 w-24 text-right tabular-nums", low.includes(p) && "border-amber-400 bg-amber-50")}
                    />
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

function AR() {
  const [sent, setSent] = useState<string[]>([]);
  const rows = [...TEMPLES].sort((a, b) => b.aging[3] + b.aging[2] - (a.aging[3] + a.aging[2]) || owed(b) - owed(a));
  const total = TEMPLES.reduce((a, t) => a + owed(t), 0);
  const late = TEMPLES.reduce((a, t) => a + t.aging[2] + t.aging[3], 0);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="거래 사찰" value={`${TEMPLES.length}곳`} />
        <Stat label="미수금 합계" value={won(total)} />
        <Stat label="60일 넘은 미수" value={won(late)} alert={late > 0} />
        <Stat label="이번 달 청구일" value={`${new Date().getMonth() + 1}월 말일`} sub="세금계산서 일괄 발행" />
      </div>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-[14px]">
            <THead>
              <TH>사찰</TH>
              <TH>담당</TH>
              <TH r>30일 이내</TH>
              <TH r>31–60일</TH>
              <TH r>61–90일</TH>
              <TH r>90일 초과</TH>
              <TH r>한도 사용</TH>
              <TH />
            </THead>
            <tbody>
              {rows.map((t) => {
                const late = t.aging[2] + t.aging[3] > 0;
                return (
                  <tr key={t.id} className="border-t">
                    <TD>
                      <p className="font-medium">{t.name}</p>
                      <p className="text-[12px] text-muted-foreground">{t.area}</p>
                    </TD>
                    <TD className="text-muted-foreground">{t.contact}</TD>
                    {t.aging.map((v, i) => (
                      <TD key={i} r className={cn("tabular-nums", v && i >= 2 && "font-semibold text-destructive", !v && "text-muted-foreground/50")}>
                        {v ? won(v) : "—"}
                      </TD>
                    ))}
                    <TD r className="w-32">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <div className={cn("h-full rounded-full", owed(t) / t.limit > 0.8 ? "bg-destructive" : "bg-primary")} style={{ width: `${Math.min(100, (owed(t) / t.limit) * 100)}%` }} />
                        </div>
                        <span className="w-9 text-[12px] tabular-nums">{Math.round((owed(t) / t.limit) * 100)}%</span>
                      </div>
                    </TD>
                    <TD r>
                      {late &&
                        (sent.includes(t.id) ? (
                          <span className="text-[12px] text-muted-foreground">안내함</span>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSent((s) => [...s, t.id]);
                              toast.success(`${t.name} ${t.contact}께 미수금 안내와 거래명세서를 보냈습니다.`);
                            }}
                          >
                            결제 안내
                          </Button>
                        ))}
                    </TD>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
