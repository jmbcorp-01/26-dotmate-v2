import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { BarChart3, Bell, Check, Disc3, Lock, Minus, Moon, Package, Plus, Search, ShoppingBag, Trash2, Truck, Users } from "lucide-react";
import { dayOffset, md, num, useHashRoute, useStored, wd, won } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, Stat, TD, TH, THead, Toast, Wrap } from "../shared/ui/layout";
import hero from "./img/hero.webp";
import fans from "./img/fans.webp";
import { ARTISTS, GENERAL_OPEN, MEMBER_TOTAL, seedMembers, seedOrders, seedProducts, SHOWS, type Member, type Order, type OrderStatus, type Product } from "./data";

type CartItem = { pid: string; qty: number; size?: string };
type Me = { no: number; name: string; phone: string; since: number } | null;

const SHIP_FREE = 50000;
const shipFee = (sub: number) => (sub === 0 || sub >= SHIP_FREE ? 0 : 3000);
const dl = (d: Date) => `${d.getMonth() + 1}월 ${d.getDate()}일(${wd(d)})`;

function useNow(ms = 1000) {
  const [n, set] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => set(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return n;
}
const pad = (n: number) => String(n).padStart(2, "0");
function left(ms: number) {
  if (ms <= 0) return "0초";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  return `${d ? d + "일 " : ""}${Math.floor((s % 86400) / 3600)}시간 ${pad(Math.floor((s % 3600) / 60))}분 ${pad(s % 60)}초`;
}

export default function App() {
  const [route, go] = useHashRoute("shop");
  const [products, setProducts, r1] = useStored<Product[]>("saebyeok:products:v2", seedProducts);
  const [orders, setOrders, r2] = useStored<Order[]>("saebyeok:orders:v2", () => seedOrders(seedProducts()));
  const [members, setMembers, r3] = useStored<Member[]>("saebyeok:members:v2", seedMembers);
  const [me, setMe, r4] = useStored<Me>("saebyeok:me:v2", () => null);
  const [mine, setMine, r5] = useStored<string[]>("saebyeok:mine:v2", () => []);
  const [cart, setCart, r6] = useStored<CartItem[]>("saebyeok:cart:v2", () => []);
  const [seg, arg] = route.split("/");
  const isAdmin = seg === "admin";
  useEffect(() => window.scrollTo(0, 0), [route]);
  useEffect(() => {
    document.documentElement.classList.toggle("admin-light", isAdmin);
  }, [isAdmin]);

  const placeOrder = (info: { name: string; phone: string; city: string; pay: string }) => {
    const id = "SB" + (24181 + mine.length + Math.floor(Math.random() * 7));
    let next = Math.max(0, ...orders.flatMap((o) => o.items.map((i) => i.serial ?? 0)));
    const items: Order["items"] = [];
    for (const c of cart) {
      const p = products.find((x) => x.id === c.pid)!;
      if (p.limit) for (let k = 0; k < c.qty; k++) items.push({ pid: c.pid, qty: 1, size: c.size, serial: p.id === "first-lp" ? ++next : undefined });
      else items.push({ ...c });
    }
    const sub = cart.reduce((s, c) => s + products.find((x) => x.id === c.pid)!.price * c.qty, 0);
    const o: Order = { id, at: Date.now(), name: info.name, phone: info.phone, city: info.city, member: !!me, items, total: sub + shipFee(sub), status: items.some((i) => i.pid === "first-lp") ? "예약" : "결제 완료" };
    setProducts((ps) => ps.map((p) => ({ ...p, stock: p.stock - cart.filter((c) => c.pid === p.id).reduce((s, c) => s + c.qty, 0) })));
    setOrders((os) => [o, ...os]);
    setMine((m) => [id, ...m]);
    setCart([]);
    go("done/" + id);
  };

  return (
    <>
      <Toast />
      {isAdmin ? (
        <Admin
          tab={arg || "home"}
          products={products}
          setProducts={setProducts}
          orders={orders}
          setOrders={setOrders}
          members={members}
          reset={() => (r1(), r2(), r3(), r4(), r5(), r6(), toast("처음 데이터로 되돌렸습니다."))}
        />
      ) : (
        <Store
          seg={seg}
          arg={arg}
          go={go}
          products={products}
          orders={orders}
          me={me}
          join={(name, phone) => {
            const no = MEMBER_TOTAL + 1 + members.length - 48;
            setMe({ no, name, phone, since: Date.now() });
            setMembers((ms) => [{ no, name, joined: 0, orders: 0, spent: 0, via: "스토어" }, ...ms]);
          }}
          mine={mine}
          cart={cart}
          setCart={setCart}
          placeOrder={placeOrder}
        />
      )}
    </>
  );
}

/* ───────────────────────── 스토어 ───────────────────────── */

type StoreProps = {
  seg: string;
  arg?: string;
  go: (r: string) => void;
  products: Product[];
  orders: Order[];
  me: Me;
  join: (name: string, phone: string) => void;
  mine: string[];
  cart: CartItem[];
  setCart: (v: CartItem[] | ((p: CartItem[]) => CartItem[])) => void;
  placeOrder: (info: { name: string; phone: string; city: string; pay: string }) => void;
};

function Store(p: StoreProps) {
  const [cartOpen, setCartOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const count = p.cart.reduce((s, c) => s + c.qty, 0);
  const nav = [
    ["shop", "스토어"],
    ["membership", "멤버십"],
    ["shows", "공연"],
    ["orders", "주문 조회"],
  ];
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-white/8 bg-background/85 backdrop-blur">
        <Wrap className="flex h-16 items-center gap-6">
          <button onClick={() => p.go("shop")} className="flex cursor-pointer items-center gap-2 text-[17px] font-extrabold tracking-tight">
            <Moon className="size-4.5 fill-current" />
            새벽레코즈
          </button>
          <nav className="scroll-x hidden gap-1 sm:flex">
            {nav.map(([id, l]) => (
              <button key={id} onClick={() => p.go(id)} className={cn("cursor-pointer rounded-md px-3 py-1.5 text-[14px] font-medium", p.seg === id ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
                {l}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {p.me ? (
              <span className="hidden items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 text-[12px] sm:flex">
                <Moon className="size-3 fill-current" /> 새벽회원 No.{p.me.no}
              </span>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => setJoinOpen(true)} className="hidden sm:inline-flex">
                멤버십 가입
              </Button>
            )}
            <button onClick={() => setCartOpen(true)} className="relative grid size-10 cursor-pointer place-items-center rounded-full hover:bg-muted" aria-label="장바구니">
              <ShoppingBag className="size-5" />
              {count > 0 && <span className="absolute top-1 right-0.5 grid size-4.5 place-items-center rounded-full bg-foreground text-[10px] font-bold text-background">{count}</span>}
            </button>
          </div>
        </Wrap>
        <Wrap className="scroll-x flex gap-1 pb-2 sm:hidden">
          {nav.map(([id, l]) => (
            <button key={id} onClick={() => p.go(id)} className={cn("shrink-0 rounded-full px-3 py-1 text-[13px]", p.seg === id ? "bg-foreground text-background" : "text-muted-foreground")}>
              {l}
            </button>
          ))}
        </Wrap>
      </header>

      {p.seg === "item" ? (
        <Item {...p} id={p.arg!} openCart={() => setCartOpen(true)} openJoin={() => setJoinOpen(true)} />
      ) : p.seg === "membership" ? (
        <Membership me={p.me} openJoin={() => setJoinOpen(true)} />
      ) : p.seg === "shows" ? (
        <Shows me={p.me} openJoin={() => setJoinOpen(true)} />
      ) : p.seg === "orders" ? (
        <MyOrders orders={p.orders.filter((o) => p.mine.includes(o.id))} products={p.products} go={p.go} />
      ) : p.seg === "done" ? (
        <Done order={p.orders.find((o) => o.id === p.arg)} products={p.products} go={p.go} />
      ) : (
        <Shop {...p} openJoin={() => setJoinOpen(true)} />
      )}

      <footer className="mt-24 border-t border-white/8 py-10 text-[13px] text-muted-foreground">
        <Wrap className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <span className="font-bold text-foreground">새벽레코즈</span>
          <span>고객센터 평일 11:00–18:00</span>
          <span>5만원 이상 무료 배송</span>
          <button onClick={() => p.go("admin")} className="ml-auto cursor-pointer underline-offset-4 hover:underline">
            관리자
          </button>
        </Wrap>
      </footer>

      <CartSheet open={cartOpen} onOpenChange={setCartOpen} {...p} />
      <JoinSheet open={joinOpen} onOpenChange={setJoinOpen} join={p.join} />
    </div>
  );
}

function Shop({ products, go, me, openJoin }: StoreProps & { openJoin: () => void }) {
  const now = useNow();
  const [artist, setArtist] = useState<string>("전체");
  const lp = products.find((x) => x.id === "first-lp")!;
  const sold = lp.limit! - lp.stock;
  const list = products.filter((x) => artist === "전체" || x.artist === artist);
  return (
    <>
      <section className="relative">
        <img src={hero} alt="새벽빛 공연 사진" className="h-[78vh] max-h-[680px] min-h-[460px] w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        <Wrap className="absolute inset-x-0 bottom-0 pb-10">
          <div className="grid items-end gap-6 md:grid-cols-[minmax(0,1fr)_360px]">
            <div>
              <p className="mb-3 text-[14px] text-white/75">새벽빛 정규 2집 · 1월 발매</p>
              <h1 className="text-[44px] leading-[1.05] font-extrabold tracking-tight sm:text-[68px]">첫차</h1>
              <p className="mt-4 max-w-[30rem] text-[15px] leading-relaxed text-white/80">
                밤새 깨어 있던 사람들이 첫차를 기다리며 듣는 열 곡. LP는 500장만 찍고, 재킷마다 번호를 붙여 보냅니다.
              </p>
            </div>
            <Card className="border-white/10 bg-black/55 p-5 backdrop-blur-md">
              <div className="flex items-baseline justify-between">
                <b className="text-[15px]">한정 LP 500장</b>
                <span className="text-[13px] text-white/70 tabular-nums">남은 수량 {lp.stock}</span>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-white" style={{ width: `${(sold / lp.limit!) * 100}%` }} />
              </div>
              <div className="mt-4 rounded-md bg-white/8 px-3 py-2.5 text-[13px]">
                {now < GENERAL_OPEN.getTime() ? (
                  <>
                    지금은 <b>새벽회원 선구매</b> 기간입니다.
                    <br />
                    <span className="text-white/70">일반 판매까지</span> <b className="tabular-nums">{left(GENERAL_OPEN.getTime() - now)}</b>
                  </>
                ) : (
                  <>일반 판매 중입니다.</>
                )}
              </div>
              <div className="mt-4 flex gap-2">
                <Button className="flex-1" onClick={() => go("item/first-lp")}>
                  LP 보기
                </Button>
                {!me && (
                  <Button variant="outline" className="flex-1 border-white/25 bg-transparent" onClick={openJoin}>
                    멤버십 가입
                  </Button>
                )}
              </div>
            </Card>
          </div>
        </Wrap>
      </section>

      <Wrap className="pt-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-[22px] font-bold">스토어</h2>
          <div className="scroll-x flex gap-1.5">
            {["전체", ...ARTISTS].map((a) => (
              <button key={a} onClick={() => setArtist(a)} className={cn("shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-[13px]", artist === a ? "border-foreground bg-foreground text-background" : "border-white/15 text-muted-foreground hover:text-foreground")}>
                {a}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3">
          {list.map((x) => (
            <ProductCard key={x.id} p={x} onClick={() => go("item/" + x.id)} />
          ))}
        </div>
      </Wrap>

      <Wrap className="pt-20">
        <div className="mb-5 flex items-end justify-between">
          <h2 className="text-[22px] font-bold">다가오는 공연</h2>
          <button onClick={() => go("shows")} className="cursor-pointer text-[13px] text-muted-foreground hover:text-foreground">
            전체 보기
          </button>
        </div>
        <ShowList me={me} onLocked={openJoin} />
      </Wrap>
    </>
  );
}

function ProductCard({ p, onClick }: { p: Product; onClick: () => void }) {
  const soldOut = p.stock <= 0;
  return (
    <button onClick={onClick} className="group cursor-pointer text-left">
      <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-card">
        <img src={p.img} alt={p.name} className={cn("size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]", soldOut && "opacity-45")} />
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1">
          {soldOut ? (
            <span className="rounded-sm bg-black/70 px-2 py-0.5 text-[11px] font-semibold">품절</span>
          ) : (
            <>
              {p.memberFirst && <span className="rounded-sm bg-white px-2 py-0.5 text-[11px] font-semibold text-black">회원 선구매</span>}
              {p.limit && <span className="rounded-sm bg-black/70 px-2 py-0.5 text-[11px] font-semibold">한정 {p.limit}</span>}
              {p.stock > 0 && p.stock < 20 && <span className="rounded-sm bg-black/70 px-2 py-0.5 text-[11px] font-semibold">{p.stock}개 남음</span>}
            </>
          )}
        </div>
      </div>
      <p className="mt-3 text-[12px] text-muted-foreground">{p.artist}</p>
      <p className="mt-0.5 text-[15px] font-semibold">{p.name}</p>
      <p className="mt-1 text-[14px] tabular-nums">{won(p.price)}</p>
    </button>
  );
}

function Item({ id, products, me, cart, setCart, openCart, openJoin, go }: StoreProps & { id: string; openCart: () => void; openJoin: () => void }) {
  const p = products.find((x) => x.id === id);
  const now = useNow();
  const [size, setSize] = useState<string | undefined>();
  const [qty, setQty] = useState(1);
  const [alertOpen, setAlertOpen] = useState(false);
  if (!p) return <Wrap className="py-24 text-muted-foreground">상품을 찾을 수 없습니다.</Wrap>;
  const locked = p.memberFirst && !me && now < GENERAL_OPEN.getTime();
  const inCart = cart.filter((c) => c.pid === p.id).reduce((s, c) => s + c.qty, 0);
  const max = Math.max(0, Math.min(p.stock, (p.perPerson ?? 9) - inCart));
  const soldOut = p.stock <= 0;
  const nextSerial = p.limit ? p.limit - p.stock + 1 : 0;
  const add = (buy?: boolean) => {
    if (p.sizes && !size) return toast.error("사이즈를 골라 주세요.");
    if (max <= 0) return toast.error(p.perPerson ? `1인 ${p.perPerson}개까지 살 수 있습니다.` : "재고가 부족합니다.");
    setCart((c) => {
      const i = c.findIndex((x) => x.pid === p.id && x.size === size);
      if (i < 0) return [...c, { pid: p.id, qty, size }];
      return c.map((x, k) => (k === i ? { ...x, qty: x.qty + qty } : x));
    });
    if (buy) openCart();
    else toast.success("장바구니에 담았습니다.", { action: { label: "보기", onClick: openCart } });
  };
  return (
    <Wrap className="grid gap-10 pt-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:pt-12">
      <div className="overflow-hidden rounded-md bg-card">
        <img src={p.img} alt={p.name} className="aspect-[4/5] w-full object-cover" />
      </div>
      <div className="md:sticky md:top-24 md:h-fit">
        <button onClick={() => go("shop")} className="cursor-pointer text-[13px] text-muted-foreground hover:text-foreground">
          {p.artist}
        </button>
        <h1 className="mt-1 text-[28px] leading-tight font-bold">{p.name}</h1>
        <p className="mt-3 text-[22px] font-semibold tabular-nums">{won(p.price)}</p>
        <p className="mt-5 text-[15px] leading-relaxed text-white/75">{p.desc}</p>

        {p.limit && (
          <div className="mt-6 rounded-md border border-white/10 p-4">
            <div className="flex items-baseline justify-between text-[14px]">
              <b>한정 {p.limit}장</b>
              <span className="text-muted-foreground tabular-nums">
                {p.limit - p.stock} / {p.limit} 판매
              </span>
            </div>
            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/12">
              <div className="h-full bg-white" style={{ width: `${((p.limit - p.stock) / p.limit) * 100}%` }} />
            </div>
            {p.id === "first-lp" && !soldOut && <p className="mt-2.5 text-[13px] text-muted-foreground">지금 주문하면 No.{nextSerial}부터 받습니다.</p>}
          </div>
        )}
        {p.shipDate && (
          <p className="mt-3 flex items-center gap-2 text-[13px] text-muted-foreground">
            <Truck className="size-4" /> 예약 판매 · {dl(dayOffset(p.shipDate))}부터 차례로 출고
          </p>
        )}

        {p.sizes && !soldOut && (
          <div className="mt-6">
            <p className="mb-2 text-[13px] text-muted-foreground">사이즈</p>
            <div className="flex gap-2">
              {p.sizes.map((s) => (
                <button key={s} onClick={() => setSize(s)} className={cn("h-10 w-14 cursor-pointer rounded-md border text-[14px]", size === s ? "border-foreground bg-foreground text-background" : "border-white/15 hover:border-white/40")}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {soldOut ? (
          <div className="mt-8">
            <Button size="lg" className="w-full" onClick={() => setAlertOpen(true)}>
              <Bell /> 재입고 알림 받기
            </Button>
            <p className="mt-2 text-center text-[13px] text-muted-foreground">모두 팔렸습니다. 다시 찍으면 먼저 알려 드릴게요.</p>
          </div>
        ) : locked ? (
          <div className="mt-8 rounded-md border border-white/15 p-5">
            <p className="flex items-center gap-2 text-[15px] font-semibold">
              <Lock className="size-4" /> 새벽회원 선구매 중
            </p>
            <p className="mt-1.5 text-[14px] text-muted-foreground">
              일반 판매는 {dl(GENERAL_OPEN)} 20시에 열립니다. 남은 시간 <span className="text-foreground tabular-nums">{left(GENERAL_OPEN.getTime() - now)}</span>
            </p>
            <Button size="lg" className="mt-4 w-full" onClick={openJoin}>
              멤버십 가입하고 지금 사기
            </Button>
          </div>
        ) : (
          <>
            <div className="mt-6 flex items-center justify-between rounded-md border border-white/10 px-4 py-2.5">
              <span className="text-[14px]">수량{p.perPerson ? ` · 1인 ${p.perPerson}개` : ""}</span>
              <div className="flex items-center gap-3">
                <button aria-label="빼기" disabled={qty <= 1} onClick={() => setQty(qty - 1)} className="grid size-8 cursor-pointer place-items-center rounded-full border border-white/15 disabled:opacity-30">
                  <Minus className="size-3.5" />
                </button>
                <span className="w-5 text-center tabular-nums">{qty}</span>
                <button aria-label="더하기" disabled={qty >= max} onClick={() => setQty(qty + 1)} className="grid size-8 cursor-pointer place-items-center rounded-full border border-white/15 disabled:opacity-30">
                  <Plus className="size-3.5" />
                </button>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button size="lg" variant="outline" className="border-white/20 bg-transparent" onClick={() => add()}>
                장바구니
              </Button>
              <Button size="lg" onClick={() => add(true)}>
                바로 구매
              </Button>
            </div>
            {p.memberFirst && me && <p className="mt-3 text-center text-[13px] text-muted-foreground">새벽회원 No.{me.no}로 선구매합니다.</p>}
          </>
        )}
      </div>
      <Sheet open={alertOpen} onOpenChange={setAlertOpen} title="재입고 알림">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAlertOpen(false);
            toast.success("재입고되면 문자로 알려 드립니다.");
          }}
        >
          <Field label="휴대폰 번호">
            <Input required inputMode="tel" placeholder="010-0000-0000" />
          </Field>
          <Button type="submit" size="lg" className="mt-5 w-full">
            알림 신청
          </Button>
        </form>
      </Sheet>
    </Wrap>
  );
}

function CartSheet({ open, onOpenChange, cart, setCart, products, me, placeOrder }: StoreProps & { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [step, setStep] = useState<"cart" | "pay">("cart");
  const [pay, setPay] = useState("카드");
  useEffect(() => {
    if (!open) setStep("cart");
  }, [open]);
  const sub = cart.reduce((s, c) => s + products.find((x) => x.id === c.pid)!.price * c.qty, 0);
  const fee = shipFee(sub);
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={step === "cart" ? "장바구니" : "주문 정보"}>
      {cart.length === 0 ? (
        <p className="py-10 text-center text-[14px] text-muted-foreground">장바구니가 비어 있습니다.</p>
      ) : step === "cart" ? (
        <>
          <ul className="divide-y divide-border">
            {cart.map((c, i) => {
              const p = products.find((x) => x.id === c.pid)!;
              return (
                <li key={i} className="flex gap-3 py-3">
                  <img src={p.img} alt="" className="size-16 rounded-md object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold">{p.name}</p>
                    <p className="text-[12px] text-muted-foreground">
                      {p.artist}
                      {c.size && ` · ${c.size}`} · {c.qty}개
                    </p>
                    <p className="mt-1 text-[14px] tabular-nums">{won(p.price * c.qty)}</p>
                  </div>
                  <button aria-label="삭제" onClick={() => setCart(cart.filter((_, k) => k !== i))} className="grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted">
                    <Trash2 className="size-4" />
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 space-y-1.5 border-t border-border pt-4 text-[14px]">
            <Row l="상품 금액" r={won(sub)} />
            <Row l="배송비" r={fee ? won(fee) : "무료"} />
            <Row l="결제 금액" r={<b className="text-[16px]">{won(sub + fee)}</b>} />
          </div>
          <Button size="lg" className="mt-5 w-full" onClick={() => setStep("pay")}>
            주문하기
          </Button>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            placeOrder({ name: String(f.get("name")), phone: String(f.get("phone")), city: String(f.get("addr")).split(" ").slice(0, 2).join(" "), pay });
            onOpenChange(false);
            toast.success("결제가 끝났습니다.");
          }}
          className="space-y-4"
        >
          <Field label="받는 분">
            <Input name="name" required defaultValue={me?.name} />
          </Field>
          <Field label="휴대폰 번호">
            <Input name="phone" required inputMode="tel" defaultValue={me?.phone} placeholder="010-0000-0000" />
          </Field>
          <Field label="주소">
            <Input name="addr" required placeholder="서울 마포구 와우산로 00" />
          </Field>
          <div>
            <p className="mb-1.5 text-[13px] font-medium">결제 수단</p>
            <Segmented value={pay} onChange={setPay} options={["카드", "카카오페이", "계좌이체"].map((v) => ({ v, label: v }))} />
          </div>
          <Button type="submit" size="lg" className="w-full">
            {won(sub + fee)} 결제하기
          </Button>
        </form>
      )}
    </Sheet>
  );
}

const Row = ({ l, r }: { l: string; r: React.ReactNode }) => (
  <div className="flex items-center justify-between">
    <span className="text-muted-foreground">{l}</span>
    <span className="tabular-nums">{r}</span>
  </div>
);

function JoinSheet({ open, onOpenChange, join }: { open: boolean; onOpenChange: (v: boolean) => void; join: (n: string, p: string) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="새벽회원 가입">
      <p className="-mt-2 mb-5 text-[14px] text-muted-foreground">연 30,000원 · 가입 즉시 선구매와 선예매를 쓸 수 있습니다.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          join(String(f.get("name")), String(f.get("phone")));
          onOpenChange(false);
          toast.success("새벽회원이 되었습니다. 지금 선구매할 수 있어요.");
        }}
        className="space-y-4"
      >
        <Field label="이름">
          <Input name="name" required />
        </Field>
        <Field label="휴대폰 번호" hint="선구매·선예매 안내를 문자로 보냅니다.">
          <Input name="phone" required inputMode="tel" placeholder="010-0000-0000" />
        </Field>
        <label className="flex items-start gap-2 text-[13px] text-muted-foreground">
          <input type="checkbox" required className="mt-0.5 accent-current" /> 1년 자동 갱신에 동의합니다. 갱신 7일 전에 알려 드립니다.
        </label>
        <Button type="submit" size="lg" className="w-full">
          30,000원 결제하고 가입
        </Button>
      </form>
    </Sheet>
  );
}

function Membership({ me, openJoin }: { me: Me; openJoin: () => void }) {
  const perks = [
    ["한정 음반 48시간 선구매", "LP·카세트 같은 한정 상품은 회원에게 먼저 엽니다."],
    ["공연 선예매", "일반 예매 하루 전, 1인 2매까지."],
    ["회원 전용 음원", "데모와 합주실 라이브를 달마다 한 곡씩."],
    ["생일 엽서", "멤버가 손글씨로 써서 보냅니다."],
  ];
  return (
    <>
      <section className="relative">
        <img src={fans} alt="공연장 앞에 줄 선 관객" className="h-[56vh] min-h-[380px] w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
        <Wrap className="absolute inset-x-0 bottom-0 pb-10">
          <h1 className="text-[40px] font-extrabold tracking-tight sm:text-[56px]">새벽회원</h1>
          <p className="mt-2 max-w-md text-[15px] text-white/80">새벽레코즈 음악가들을 가장 먼저 만나는 방법. 지금 {num(MEMBER_TOTAL)}명이 함께하고 있습니다.</p>
        </Wrap>
      </section>
      <Wrap className="grid gap-10 pt-12 md:grid-cols-[minmax(0,1fr)_380px]">
        <ul className="divide-y divide-white/8 border-y border-white/8">
          {perks.map(([t, d]) => (
            <li key={t} className="flex gap-4 py-5">
              <Check className="mt-0.5 size-5 shrink-0" />
              <div>
                <p className="text-[16px] font-semibold">{t}</p>
                <p className="mt-1 text-[14px] text-muted-foreground">{d}</p>
              </div>
            </li>
          ))}
        </ul>
        {me ? (
          <div className="h-fit rounded-xl bg-gradient-to-br from-[#2a2a2a] to-[#111] p-6 ring-1 ring-white/10">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[14px] font-bold">
                <Moon className="size-4 fill-current" /> 새벽회원
              </span>
              <span className="text-[12px] text-white/60">{new Date(me.since).getFullYear()}–{new Date(me.since).getFullYear() + 1}</span>
            </div>
            <p className="mt-10 text-[34px] font-extrabold tabular-nums">No.{me.no}</p>
            <p className="mt-1 text-[14px] text-white/70">{me.name}</p>
          </div>
        ) : (
          <Card className="h-fit p-6">
            <p className="text-[14px] text-muted-foreground">1년 회비</p>
            <p className="mt-1 text-[30px] font-bold">30,000원</p>
            <Button size="lg" className="mt-5 w-full" onClick={openJoin}>
              가입하기
            </Button>
            <p className="mt-3 text-[12px] text-muted-foreground">가입 후 7일 안에 혜택을 쓰지 않았다면 전액 환불합니다.</p>
          </Card>
        )}
      </Wrap>
    </>
  );
}

function ShowList({ me, onLocked }: { me: Me; onLocked: () => void }) {
  return (
    <ul className="divide-y divide-white/8 border-y border-white/8">
      {SHOWS.map((s) => {
        const d = dayOffset(s.d);
        const full = s.left === 0;
        return (
          <li key={s.title} className="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-4 py-5 sm:grid-cols-[80px_minmax(0,1fr)_auto]">
            <div>
              <p className="text-[24px] leading-none font-bold tabular-nums">{md(d)}</p>
              <p className="mt-1 text-[12px] text-muted-foreground">{wd(d)}요일</p>
            </div>
            <div>
              <p className="text-[16px] font-semibold">
                {s.artist} · {s.title}
              </p>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                {s.venue} · {won(s.price)} · {full ? "매진" : `${s.left}석 남음`}
              </p>
            </div>
            <Button
              variant={full ? "outline" : "default"}
              disabled={full}
              className={cn("col-span-2 sm:col-span-1", full && "border-white/15 bg-transparent")}
              onClick={() => (me ? toast.success(`${s.title} 선예매를 신청했습니다. 결제 링크를 문자로 보냅니다.`) : onLocked())}
            >
              {full ? "매진" : me ? "회원 선예매" : "회원 선예매 (가입 필요)"}
            </Button>
          </li>
        );
      })}
    </ul>
  );
}

function Shows({ me, openJoin }: { me: Me; openJoin: () => void }) {
  return (
    <Wrap className="pt-12">
      <h1 className="text-[30px] font-bold">공연</h1>
      <p className="mt-2 mb-8 text-[15px] text-muted-foreground">새벽회원은 일반 예매 하루 전에 먼저 예매합니다.</p>
      <ShowList me={me} onLocked={openJoin} />
    </Wrap>
  );
}

const statusLabel = (o: Order) => (o.status === "예약" ? "예약 · 출고 대기" : o.status);

function MyOrders({ orders, products, go }: { orders: Order[]; products: Product[]; go: (r: string) => void }) {
  return (
    <Wrap className="max-w-2xl pt-12">
      <h1 className="text-[30px] font-bold">주문 조회</h1>
      {orders.length === 0 ? (
        <div className="mt-10 rounded-md border border-white/10 p-10 text-center">
          <p className="text-[15px]">이 기기에서 한 주문이 없습니다.</p>
          <Button className="mt-4" onClick={() => go("shop")}>
            스토어 둘러보기
          </Button>
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {orders.map((o) => (
            <li key={o.id}>
              <button onClick={() => go("done/" + o.id)} className="w-full cursor-pointer rounded-md border border-white/10 p-4 text-left hover:border-white/25">
                <div className="flex justify-between text-[13px] text-muted-foreground">
                  <span>
                    {o.id} · {md(new Date(o.at))}
                  </span>
                  <span>{statusLabel(o)}</span>
                </div>
                <p className="mt-1.5 text-[15px] font-semibold">
                  {products.find((p) => p.id === o.items[0].pid)?.name}
                  {o.items.length > 1 && ` 외 ${o.items.length - 1}건`}
                </p>
                <p className="mt-0.5 text-[14px] tabular-nums">{won(o.total)}</p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Wrap>
  );
}

function Done({ order, products, go }: { order?: Order; products: Product[]; go: (r: string) => void }) {
  if (!order) return <Wrap className="py-24 text-muted-foreground">주문을 찾을 수 없습니다.</Wrap>;
  const serials = order.items.filter((i) => i.serial).map((i) => i.serial!);
  const ship = products.find((p) => order.items.some((i) => i.pid === p.id) && p.shipDate);
  return (
    <Wrap className="max-w-xl pt-16 text-center">
      <div className="mx-auto grid size-14 place-items-center rounded-full bg-foreground text-background">
        <Check className="size-7" />
      </div>
      <h1 className="mt-5 text-[26px] font-bold">주문이 들어왔습니다</h1>
      <p className="mt-2 text-[14px] text-muted-foreground">주문번호 {order.id} · 안내 문자를 {order.phone}로 보냈습니다.</p>
      {serials.length > 0 && (
        <div className="mx-auto mt-8 max-w-sm rounded-md border border-white/15 p-6">
          <p className="text-[13px] text-muted-foreground">받으실 한정 번호</p>
          <p className="mt-1 text-[40px] font-extrabold tabular-nums">{serials.map((s) => `No.${s}`).join(", ")}</p>
          <p className="text-[13px] text-muted-foreground">/ 500</p>
        </div>
      )}
      <div className="mx-auto mt-6 max-w-sm space-y-2 text-left text-[14px]">
        {order.items.map((i, k) => {
          const p = products.find((x) => x.id === i.pid)!;
          return <Row key={k} l={`${p.name}${i.size ? ` (${i.size})` : ""} × ${i.qty}`} r={won(p.price * i.qty)} />;
        })}
        <div className="border-t border-white/10 pt-2">
          <Row l="결제 금액" r={<b>{won(order.total)}</b>} />
        </div>
      </div>
      {ship && <p className="mt-6 text-[13px] text-muted-foreground">예약 상품은 {dl(dayOffset(ship.shipDate!))}부터 번호 순서대로 출고합니다.</p>}
      <div className="mt-8 flex justify-center gap-2">
        <Button variant="outline" className="border-white/20 bg-transparent" onClick={() => go("orders")}>
          주문 조회
        </Button>
        <Button onClick={() => go("shop")}>계속 둘러보기</Button>
      </div>
    </Wrap>
  );
}

/* ───────────────────────── 관리자 ───────────────────────── */

type AdminProps = {
  tab: string;
  products: Product[];
  setProducts: (v: Product[] | ((p: Product[]) => Product[])) => void;
  orders: Order[];
  setOrders: (v: Order[] | ((p: Order[]) => Order[])) => void;
  members: Member[];
  reset: () => void;
};

const NEXT: Partial<Record<OrderStatus, OrderStatus>> = { "결제 완료": "출고 대기", "출고 대기": "배송 중", "배송 중": "배송 완료" };
const tone = (s: OrderStatus) => (s === "결제 완료" ? "solid" : s === "출고 대기" ? "warn" : s === "예약" ? "primary" : "neutral");

function Admin(p: AdminProps) {
  const paid = p.orders.filter((o) => o.status === "결제 완료").length;
  const nav = [
    { id: "home", label: "대시보드", icon: BarChart3 },
    { id: "orders", label: "주문", icon: Package, badge: paid },
    { id: "products", label: "상품·한정판", icon: Disc3 },
    { id: "members", label: "새벽회원", icon: Users },
  ];
  const titles: Record<string, string> = { home: "대시보드", orders: "주문", products: "상품·한정판", members: "새벽회원" };
  return (
    <AdminShell
      brand="새벽레코즈"
      sub="스토어 관리"
      mark={
        <span className="grid size-8 place-items-center rounded-[9px] bg-primary text-white">
          <Moon className="size-4 fill-current" />
        </span>
      }
      nav={nav}
      active={p.tab}
      base="admin"
      onReset={p.reset}
      title={titles[p.tab] ?? "대시보드"}
      actions={
        <Button size="sm" variant="outline" onClick={() => (location.hash = "/shop")}>
          스토어 보기
        </Button>
      }
    >
      {p.tab === "orders" ? <Orders {...p} /> : p.tab === "products" ? <Products {...p} /> : p.tab === "members" ? <Members {...p} /> : <Home {...p} />}
    </AdminShell>
  );
}

function Home({ products, orders, members }: AdminProps) {
  const now = useNow(30000);
  const today = dayOffset(0).getTime();
  const todays = orders.filter((o) => o.at >= today);
  const lp = products.find((x) => x.id === "first-lp")!;
  const days = Array.from({ length: 7 }, (_, i) => dayOffset(i - 6));
  const byDay = days.map((d) => {
    const s = d.getTime();
    const os = orders.filter((o) => o.at >= s && o.at < s + 86400000);
    return { d, m: os.filter((o) => o.member).reduce((a, o) => a + o.total, 0), g: os.filter((o) => !o.member).reduce((a, o) => a + o.total, 0) };
  });
  const top = Math.max(...byDay.map((x) => x.m + x.g), 1);
  const newMembers = members.filter((m) => m.joined < 7).length;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="오늘 매출" value={won(todays.reduce((s, o) => s + o.total, 0))} sub={`주문 ${todays.length}건`} />
        <Stat label="출고할 주문" value={`${orders.filter((o) => o.status === "결제 완료" || o.status === "출고 대기").length}건`} sub="결제 완료 + 출고 대기" alert />
        <Stat label="『첫차』 LP" value={`${lp.limit! - lp.stock} / ${lp.limit}`} sub={`남은 ${lp.stock}장`} />
        <Stat label="새벽회원" value={`${num(MEMBER_TOTAL + members.length - 48)}명`} sub={`이번 주 +${newMembers}`} />
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card className="p-5">
          <CardHead
            title="최근 7일 매출"
            right={
              <div className="flex gap-3 text-[12px] text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <i className="size-2.5 rounded-sm bg-primary" />
                  회원
                </span>
                <span className="flex items-center gap-1.5">
                  <i className="size-2.5 rounded-sm bg-[#c9c9c4]" />
                  비회원
                </span>
              </div>
            }
          />
          <div className="mt-4 flex h-52 items-end gap-3">
            {byDay.map((x) => (
              <div key={x.d.getTime()} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <span className="text-[11px] text-muted-foreground tabular-nums">{Math.round((x.m + x.g) / 10000)}만</span>
                <div className="flex w-full max-w-10 flex-col justify-end overflow-hidden rounded-t-[4px]">
                  <div className="bg-[#c9c9c4]" style={{ height: (x.g / top) * 160 }} />
                  <div className="bg-primary" style={{ height: (x.m / top) * 160 }} />
                </div>
                <span className="text-[11px] text-muted-foreground">{md(x.d)}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <CardHead title="『첫차』 한정판" sub={now < GENERAL_OPEN.getTime() ? `회원 선구매 중 · 일반 판매 ${dl(GENERAL_OPEN)} 20시` : "일반 판매 중"} />
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-primary" style={{ width: `${((lp.limit! - lp.stock) / lp.limit!) * 100}%` }} />
          </div>
          <dl className="mt-5 space-y-2.5 text-[14px]">
            <Row l="판매" r={`${lp.limit! - lp.stock}장`} />
            <Row l="남은 수량" r={`${lp.stock}장`} />
            <Row l="다음 한정 번호" r={`No.${lp.limit! - lp.stock + 1}`} />
            <Row l="출고 시작" r={dl(dayOffset(lp.shipDate!))} />
          </dl>
        </Card>
      </div>
      <Card className="overflow-hidden">
        <div className="p-5 pb-3">
          <CardHead title="최근 주문" />
        </div>
        <OrderTable orders={orders.slice(0, 6)} products={products} />
      </Card>
    </div>
  );
}

function OrderTable({ orders, products, sel, setSel, onOpen }: { orders: Order[]; products: Product[]; sel?: string[]; setSel?: (v: string[]) => void; onOpen?: (o: Order) => void }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-[14px]">
        <THead>
          {setSel && (
            <TH className="w-10">
              <input type="checkbox" aria-label="전체 선택" checked={orders.length > 0 && orders.every((o) => sel!.includes(o.id))} onChange={(e) => setSel(e.target.checked ? orders.map((o) => o.id) : [])} />
            </TH>
          )}
          <TH>주문번호</TH>
          <TH>주문 시각</TH>
          <TH>주문자</TH>
          <TH>상품</TH>
          <TH r>금액</TH>
          <TH>상태</TH>
        </THead>
        <tbody>
          {orders.map((o) => {
            const first = products.find((p) => p.id === o.items[0].pid)!;
            const d = new Date(o.at);
            return (
              <tr key={o.id} onClick={() => onOpen?.(o)} className={cn("border-t", onOpen && "cursor-pointer hover:bg-muted/60")}>
                {setSel && (
                  <TD>
                    <input type="checkbox" aria-label={`${o.id} 선택`} checked={sel!.includes(o.id)} onClick={(e) => e.stopPropagation()} onChange={(e) => setSel(e.target.checked ? [...sel!, o.id] : sel!.filter((x) => x !== o.id))} />
                  </TD>
                )}
                <TD className="font-medium tabular-nums">{o.id}</TD>
                <TD className="text-muted-foreground tabular-nums">
                  {md(d)} {pad(d.getHours())}:{pad(d.getMinutes())}
                </TD>
                <TD>
                  {o.name}
                  {o.member && <Moon className="ml-1 inline size-3 fill-current align-[-1px]" aria-label="회원" />}
                </TD>
                <TD>
                  {first.name}
                  {o.items.length > 1 && <span className="text-muted-foreground"> 외 {o.items.length - 1}</span>}
                  {o.items[0].serial && <span className="ml-1.5 text-muted-foreground tabular-nums">No.{o.items[0].serial}</span>}
                </TD>
                <TD r className="tabular-nums">
                  {won(o.total)}
                </TD>
                <TD>
                  <Badge tone={tone(o.status)}>{statusLabel(o)}</Badge>
                </TD>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Orders({ orders, setOrders, products }: AdminProps) {
  const [f, setF] = useState<"전체" | OrderStatus>("전체");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<Order | null>(null);
  const list = useMemo(() => orders.filter((o) => (f === "전체" || o.status === f) && (!q || o.name.includes(q) || o.id.includes(q.toUpperCase()) || o.phone.endsWith(q))), [orders, f, q]);
  const pages = Math.max(1, Math.ceil(list.length / 15));
  const view = list.slice(page * 15, page * 15 + 15);
  const advance = (ids: string[]) => {
    let n = 0;
    setOrders((os) =>
      os.map((o) => {
        if (!ids.includes(o.id) || !NEXT[o.status]) return o;
        n++;
        return { ...o, status: NEXT[o.status]! };
      }),
    );
    setSel([]);
    setTimeout(() => toast.success(n ? `${n}건을 다음 단계로 넘겼습니다.` : "넘길 주문이 없습니다."), 0);
  };
  const count = (s: OrderStatus) => orders.filter((o) => o.status === s).length;
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 p-4">
        <div className="scroll-x flex gap-1">
          {(["전체", "결제 완료", "출고 대기", "배송 중", "예약", "배송 완료"] as const).map((s) => (
            <button
              key={s}
              onClick={() => (setF(s), setPage(0), setSel([]))}
              className={cn("shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-[13px] font-medium", f === s ? "bg-primary text-white" : "text-muted-foreground hover:bg-muted")}
            >
              {s}
              <span className="ml-1 tabular-nums opacity-70">{s === "전체" ? orders.length : count(s)}</span>
            </button>
          ))}
        </div>
        <div className="relative ml-auto w-full sm:w-60">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => (setQ(e.target.value), setPage(0))} placeholder="이름, 주문번호, 전화 끝자리" className="pl-9" />
        </div>
      </div>
      {sel.length > 0 && (
        <div className="flex items-center gap-3 border-t bg-muted px-4 py-2.5 text-[14px]">
          <b>{sel.length}건 선택</b>
          <Button size="sm" onClick={() => advance(sel)}>
            <Truck /> 다음 단계로
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSel([])}>
            선택 해제
          </Button>
        </div>
      )}
      <OrderTable orders={view} products={products} sel={sel} setSel={setSel} onOpen={setOpen} />
      <div className="flex items-center justify-between border-t px-4 py-3 text-[13px] text-muted-foreground">
        <span>
          {list.length}건 중 {list.length ? page * 15 + 1 : 0}–{Math.min(list.length, page * 15 + 15)}
        </span>
        <div className="flex gap-1">
          <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>
            이전
          </Button>
          <Button size="sm" variant="outline" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>
            다음
          </Button>
        </div>
      </div>
      <Sheet open={!!open} onOpenChange={(v) => !v && setOpen(null)} title={open ? `주문 ${open.id}` : ""}>
        {open && (
          <div className="space-y-4 text-[14px]">
            <div className="flex items-center gap-2">
              <Badge tone={tone(open.status)}>{statusLabel(open)}</Badge>
              {open.member && <Badge>새벽회원</Badge>}
            </div>
            <div className="space-y-1.5 rounded-md bg-muted p-3.5">
              <Row l="주문자" r={open.name} />
              <Row l="연락처" r={open.phone} />
              <Row l="배송지" r={open.city} />
              <Row l="주문 시각" r={new Date(open.at).toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short" })} />
            </div>
            <ul className="space-y-2">
              {open.items.map((i, k) => {
                const pr = products.find((x) => x.id === i.pid)!;
                return (
                  <li key={k} className="flex items-center gap-3">
                    <img src={pr.img} alt="" className="size-11 rounded-md object-cover" />
                    <div className="flex-1">
                      <p className="font-medium">{pr.name}</p>
                      <p className="text-[12px] text-muted-foreground">
                        {i.size && `${i.size} · `}
                        {i.qty}개{i.serial && ` · 한정 No.${i.serial}`}
                      </p>
                    </div>
                    <span className="tabular-nums">{won(pr.price * i.qty)}</span>
                  </li>
                );
              })}
            </ul>
            <div className="border-t pt-3">
              <Row l="결제 금액" r={<b>{won(open.total)}</b>} />
            </div>
            {NEXT[open.status] ? (
              <Button
                size="lg"
                className="w-full"
                onClick={() => {
                  advance([open.id]);
                  setOpen(null);
                }}
              >
                {NEXT[open.status]}(으)로 바꾸기
              </Button>
            ) : open.status === "예약" ? (
              <p className="text-center text-[13px] text-muted-foreground">예약 상품 출고일이 되면 번호 순서대로 출고 대기로 넘어갑니다.</p>
            ) : null}
          </div>
        )}
      </Sheet>
    </Card>
  );
}

function Products({ products, setProducts }: AdminProps) {
  const set = (id: string, patch: Partial<Product>) => setProducts((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-[14px]">
          <THead>
            <TH>상품</TH>
            <TH>아티스트</TH>
            <TH r>가격</TH>
            <TH>판매</TH>
            <TH r>재고</TH>
            <TH>회원 선구매</TH>
          </THead>
          <tbody>
            {products.map((p) => {
              const sold = p.limit ? p.limit - p.stock : null;
              return (
                <tr key={p.id} className="border-t">
                  <TD>
                    <div className="flex items-center gap-3">
                      <img src={p.img} alt="" className="size-11 rounded-md object-cover" />
                      <div>
                        <p className="font-medium">{p.name}</p>
                        <p className="text-[12px] text-muted-foreground">
                          {p.kind}
                          {p.limit && ` · 한정 ${p.limit}`}
                          {p.shipDate && ` · 예약 ${md(dayOffset(p.shipDate))} 출고`}
                        </p>
                      </div>
                    </div>
                  </TD>
                  <TD>{p.artist}</TD>
                  <TD r className="tabular-nums">
                    {won(p.price)}
                  </TD>
                  <TD className="w-40">
                    {sold !== null ? (
                      <div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                          <div className="h-full bg-primary" style={{ width: `${(sold / p.limit!) * 100}%` }} />
                        </div>
                        <p className="mt-1 text-[12px] text-muted-foreground tabular-nums">
                          {sold}/{p.limit}
                        </p>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">상시 판매</span>
                    )}
                  </TD>
                  <TD r>
                    <div className="flex items-center justify-end gap-2">
                      {p.stock <= 0 && <Badge tone="danger">품절</Badge>}
                      {p.stock > 0 && p.stock < 20 && <Badge tone="warn">부족</Badge>}
                      <Input
                        type="number"
                        min={0}
                        value={p.stock}
                        onChange={(e) => set(p.id, { stock: Math.max(0, Number(e.target.value) || 0) })}
                        className="h-9 w-20 text-right tabular-nums"
                        aria-label={`${p.name} 재고`}
                      />
                    </div>
                  </TD>
                  <TD>
                    <button
                      role="switch"
                      aria-checked={!!p.memberFirst}
                      aria-label={`${p.name} 회원 선구매`}
                      onClick={() => {
                        set(p.id, { memberFirst: !p.memberFirst });
                        toast(p.memberFirst ? `${p.name}: 누구나 살 수 있게 열었습니다.` : `${p.name}: 회원 선구매로 바꿨습니다.`);
                      }}
                      className={cn("relative h-6 w-11 cursor-pointer rounded-full transition-colors", p.memberFirst ? "bg-primary" : "bg-[#d4d4cf]")}
                    >
                      <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", p.memberFirst ? "left-[22px]" : "left-0.5")} />
                    </button>
                  </TD>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Members({ members }: AdminProps) {
  const [q, setQ] = useState("");
  const list = members.filter((m) => !q || m.name.includes(q) || String(m.no).includes(q));
  const repeat = members.filter((m) => m.orders >= 2).length / members.length;
  const vias = ["공연장 QR", "인스타그램", "스토어", "뉴스레터"].map((v) => [v, members.filter((m) => m.via === v).length] as const);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="전체 회원" value={`${num(MEMBER_TOTAL + members.length - 48)}명`} />
        <Stat label="이번 주 가입" value={`${members.filter((m) => m.joined < 7).length}명`} />
        <Stat label="재구매 회원" value={`${Math.round(repeat * 100)}%`} sub="2회 이상 주문" />
        <Card className="p-4">
          <p className="text-[13px] text-muted-foreground">가입 경로</p>
          <div className="mt-2 space-y-1">
            {vias.map(([v, n]) => (
              <div key={v} className="flex items-center gap-2 text-[12px]">
                <span className="w-16 shrink-0 text-muted-foreground">{v}</span>
                <div className="h-1.5 flex-1 rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(n / members.length) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card className="overflow-hidden">
        <div className="flex items-center gap-3 p-4">
          <b className="text-[15px]">최근 가입 순</b>
          <div className="relative ml-auto w-full sm:w-56">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="이름, 회원번호" className="pl-9" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-[14px]">
            <THead>
              <TH>회원번호</TH>
              <TH>이름</TH>
              <TH>가입일</TH>
              <TH>가입 경로</TH>
              <TH r>주문</TH>
              <TH r>누적 구매</TH>
            </THead>
            <tbody>
              {list.slice(0, 30).map((m) => (
                <tr key={m.no} className="border-t">
                  <TD className="tabular-nums">No.{m.no}</TD>
                  <TD className="font-medium">{m.name}</TD>
                  <TD className="text-muted-foreground tabular-nums">{md(dayOffset(-m.joined))}</TD>
                  <TD>{m.via}</TD>
                  <TD r className="tabular-nums">
                    {m.orders}
                  </TD>
                  <TD r className="tabular-nums">
                    {won(m.spent)}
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

