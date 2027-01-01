import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Logo } from "../shared/ui/logo";
import { BadgeCheck, Bell, Boxes, ChevronRight, LayoutDashboard, Package, ShoppingBag, Truck, Users } from "lucide-react";
import { dayOffset, md, num, rng, useHashRoute, useStored, won, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input, Stepper } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Stat, TD, TH, THead, Toast, Wrap } from "../shared/ui/layout";
import hero from "./img/hero.webp";
import useImg from "./img/use.webp";
import burr from "./img/burr.webp";
import colorsImg from "./img/colors.webp";
import pour from "./img/pour.webp";

type Color = "graphite" | "silver" | "black";
const COLORS: { id: Color; name: string; swatch: string }[] = [
  { id: "graphite", name: "그래파이트", swatch: "#4a4c50" },
  { id: "silver", name: "알루미늄", swatch: "#c9ccd0" },
  { id: "black", name: "매트 블랙", swatch: "#1b1c1e" },
];
const PRICE = 189000;
const SUPPORTER = 159000;
const PREORDER_SHIP = "1월 셋째 주";
const FUNDED = 1284;

type Status = "결제 완료" | "배송 중" | "배송 완료" | "예약";
type Order = { id: string; date: string; name: string; color: Color; qty: number; supporter: boolean; amount: number; status: Status };
type Alert = { id: string; color: Color; phone: string; date: string; sent?: boolean };
type State = { orders: Order[]; alerts: Alert[]; verified: number; stock: Record<Color, number> };

function seed(): State {
  const r = rng(91);
  const sur = "김이박최정강조윤장임한오서신권황안송";
  const giv = ["도현", "서진", "나래", "우식", "하린", "태오", "아름", "민호", "별", "지우", "승현", "다온", "예준", "수아", "건우"];
  const orders: Order[] = [];
  let n = 0;
  for (let d = -27; d <= 0; d++) {
    const k = Math.floor(3 + r() * 6 + (d > -14 ? 2 : 0));
    for (let i = 0; i < k; i++) {
      const supporter = r() < 0.52;
      const pre = r() < 0.18;
      const color: Color = pre ? "black" : r() < 0.68 ? "graphite" : "silver";
      const qty = r() < 0.9 ? 1 : 2;
      n++;
      orders.push({
        id: `OR${ymd(dayOffset(d)).replace(/-/g, "").slice(2)}-${String(n).padStart(3, "0")}`,
        date: ymd(dayOffset(d)),
        name: sur[Math.floor(r() * sur.length)] + giv[(n * 7) % giv.length],
        color,
        qty,
        supporter,
        amount: (supporter ? SUPPORTER : PRICE) * qty,
        status: pre ? "예약" : d > -2 ? "결제 완료" : d > -5 ? "배송 중" : "배송 완료",
      });
    }
  }
  const alerts: Alert[] = Array.from({ length: 41 }, (_, i) => ({ id: `al${i}`, color: i < 33 ? "black" : "silver", phone: `010-****-${String(1000 + Math.floor(r() * 8999))}`, date: ymd(dayOffset(-Math.floor(r() * 14))) }));
  return { orders: orders.reverse(), alerts, verified: 486, stock: { graphite: 46, silver: 18, black: 0 } };
}

export default function App() {
  const [route, go] = useHashRoute("shop");
  const [st, setSt, reset] = useStored<State>("orot:v3", seed);
  const [supporter, setSupporter] = useStored<string | null>("orot:supporter:v3", () => null);
  const [seg, arg] = route.split("/");
  useEffect(() => { window.scrollTo(0, 0); }, [seg]);
  return (
    <>
      <Toast />
      {seg === "admin" ? (
        <Admin tab={arg || "home"} st={st} setSt={setSt} reset={reset} />
      ) : (
        <Shop st={st} setSt={setSt} supporter={supporter} setSupporter={setSupporter} go={go} done={seg === "done" ? arg : ""} />
      )}
    </>
  );
}

/* ================= 브랜드몰 ================= */
function Shop({ st, setSt, supporter, setSupporter, go, done }: { st: State; setSt: (f: (p: State) => State) => void; supporter: string | null; setSupporter: (v: string | null) => void; go: (r: string) => void; done: string }) {
  const [color, setColor] = useState<Color>("graphite");
  const [qty, setQty] = useState(1);
  const [verify, setVerify] = useState(false);
  const [code, setCode] = useState("");
  const [verr, setVerr] = useState("");
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertPhone, setAlertPhone] = useState("");
  const [checkout, setCheckout] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [addr, setAddr] = useState("");
  const out = st.stock[color] <= 0;
  const unit = supporter ? SUPPORTER : PRICE;
  const doneOrder = st.orders.find((o) => o.id === done);
  const cname = COLORS.find((x) => x.id === color)!.name;

  const order = () => {
    if (name.trim().length < 2 || phone.replace(/\D/g, "").length < 10 || addr.trim().length < 5) return toast.error("받는 분, 연락처, 주소를 적어 주세요.");
    const id = `OR${ymd(dayOffset(0)).replace(/-/g, "").slice(2)}-${String(st.orders.length + 1).padStart(3, "0")}`;
    const o: Order = { id, date: ymd(dayOffset(0)), name: name.trim(), color, qty, supporter: !!supporter, amount: unit * qty, status: out ? "예약" : "결제 완료" };
    setSt((p) => ({ ...p, orders: [o, ...p.orders], stock: out ? p.stock : { ...p.stock, [color]: p.stock[color] - qty } }));
    setCheckout(false);
    go(`done/${id}`);
  };

  return (
    <div className="pb-16">
      <header className="sticky top-0 z-40 border-b bg-white/90 backdrop-blur">
        <Wrap className="flex h-16 items-center gap-6">
          <a href="#/shop" className="flex items-center">
            <Logo v="ring" label="OROT" className="text-foreground" />
          </a>
          <nav className="hidden gap-6 text-[14px] font-medium text-muted-foreground md:flex">
            <a href="#/shop" className="hover:text-foreground">핸드 그라인더</a>
            <a href="#story" className="hover:text-foreground">2차 생산 노트</a>
            <a href="#spec" className="hover:text-foreground">사양</a>
          </nav>
          <div className="ml-auto">
            {supporter ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-[13px] font-semibold">
                <BadgeCheck className="size-4 text-accent" /> 서포터 {supporter}
              </span>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setVerify(true)}>
                와디즈 서포터 인증
              </Button>
            )}
          </div>
        </Wrap>
      </header>

      {doneOrder ? (
        <Wrap className="max-w-lg py-20 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-muted">{doneOrder.status === "예약" ? <Package className="size-7" /> : <Truck className="size-7" />}</span>
          <h1 className="mt-5 text-2xl font-bold">{doneOrder.status === "예약" ? "예약 주문이 접수됐습니다" : "주문이 완료됐습니다"}</h1>
          <p className="mt-2 text-[15px] text-muted-foreground">{doneOrder.status === "예약" ? `${PREORDER_SHIP}에 주문 순서대로 출고하고, 출고 전날 문자로 알려 드립니다.` : "오후 3시 전 주문은 오늘 출고합니다."}</p>
          <Card className="mt-8 flex items-center gap-4 p-4 text-left">
            <img src={hero} alt="" className="size-20 rounded-[8px] object-cover" />
            <div className="text-[14px]">
              <p className="font-bold">오롯 핸드 그라인더 · {COLORS.find((x) => x.id === doneOrder.color)!.name}</p>
              <p className="text-muted-foreground">
                {doneOrder.qty}대 · {won(doneOrder.amount)} {doneOrder.supporter && "· 서포터가"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">주문번호 {doneOrder.id}</p>
            </div>
          </Card>
          <Button className="mt-6" size="lg" onClick={() => go("shop")}>
            계속 둘러보기
          </Button>
        </Wrap>
      ) : (
        <>
          <Wrap className="grid gap-10 pt-8 md:grid-cols-[1.25fr_1fr] md:gap-14 md:pt-12">
            <div className="grid gap-3">
              <img src={hero} alt="오롯 핸드 그라인더 그래파이트" className="aspect-[4/3.2] w-full rounded-[14px] object-cover" />
              <div className="grid grid-cols-3 gap-3">
                {[useImg, burr, colorsImg].map((s, i) => (
                  <img key={i} src={s} alt="" className="aspect-square w-full rounded-[10px] object-cover" />
                ))}
              </div>
            </div>
            <div className="md:sticky md:top-24 md:self-start">
              <p className="text-[13px] font-semibold text-muted-foreground">와디즈 펀딩 {num(FUNDED)}명 참여 · 2차 생산분</p>
              <h1 className="mt-2 text-[30px] leading-tight font-bold tracking-tight">오롯 핸드 그라인더</h1>
              <p className="mt-2 text-[15px] text-muted-foreground">38mm 스테인리스 코니컬 버, 48단계 분쇄 조절</p>
              <div className="mt-5 flex items-baseline gap-2">
                {supporter && <s className="text-[15px] text-muted-foreground">{won(PRICE)}</s>}
                <b className="text-[26px] tracking-tight">{won(unit)}</b>
                {supporter && <Badge tone="solid">서포터 전용가</Badge>}
              </div>
              {!supporter && (
                <button onClick={() => setVerify(true)} className="mt-3 flex w-full cursor-pointer items-center justify-between rounded-[10px] bg-muted px-4 py-3 text-left text-[14px]">
                  <span>
                    와디즈 서포터는 <b>{won(SUPPORTER)}</b>에 살 수 있어요
                  </span>
                  <ChevronRight className="size-4" />
                </button>
              )}

              <p className="mt-7 mb-2.5 text-[13px] font-bold">색상 · {cname}</p>
              <div className="flex gap-2.5" role="radiogroup" aria-label="색상">
                {COLORS.map((x) => (
                  <button
                    key={x.id}
                    role="radio"
                    aria-checked={color === x.id}
                    aria-label={x.name}
                    onClick={() => setColor(x.id)}
                    className={cn("relative grid size-12 cursor-pointer place-items-center rounded-full border-2", color === x.id ? "border-foreground" : "border-transparent")}
                  >
                    <span className="size-9 rounded-full border border-black/10" style={{ background: x.swatch }} />
                  </button>
                ))}
              </div>
              <p className={cn("mt-2 text-[13px]", out ? "font-semibold text-accent" : "text-muted-foreground")}>
                {out ? `품절 · ${PREORDER_SHIP} 출고분 예약 주문을 받고 있습니다` : `${st.stock[color]}대 남음 · 오후 3시 전 주문 시 오늘 출고`}
              </p>

              <div className="mt-6 flex items-center justify-between rounded-[10px] border px-4 py-3">
                <span className="text-[15px] font-semibold">수량</span>
                <Stepper label="수량" value={qty} onChange={setQty} min={1} max={3} />
              </div>
              <Button size="lg" className="mt-4 w-full" onClick={() => setCheckout(true)}>
                {out ? `예약 주문 · ${won(unit * qty)}` : `구매하기 · ${won(unit * qty)}`}
              </Button>
              {out && (
                <Button size="lg" variant="outline" className="mt-2 w-full" onClick={() => setAlertOpen(true)}>
                  <Bell /> 입고되면 알림 받기
                </Button>
              )}
              <ul className="mt-6 space-y-1.5 border-t pt-5 text-[13px] text-muted-foreground">
                <li>무료 배송 · 30일 안에 쓰던 상태로도 반품</li>
                <li>버 마모는 2년 동안 무상 교체</li>
              </ul>
            </div>
          </Wrap>

          <section id="story" className="mt-28 bg-muted py-20">
            <Wrap>
              <h2 className="max-w-xl text-[30px] leading-tight font-bold tracking-tight">서포터 {num(FUNDED)}명의 사용 후기로 세 군데를 고쳤습니다</h2>
              <div className="mt-10 grid gap-8 md:grid-cols-3">
                {[
                  ["손잡이 12mm 연장", "곱게 갈 때 힘이 많이 든다는 의견이 가장 많았습니다. 손잡이를 늘려 같은 힘으로 더 쉽게 돌아갑니다."],
                  ["다이얼 숫자 각인", "지난 설정으로 되돌리기 어렵다는 의견을 반영해 48단계 모두 숫자를 새겼습니다."],
                  ["원두 용기 뚜껑", "갈 때 원두가 튀어 나가는 문제를 줄이려고 자석 뚜껑을 더했습니다."],
                ].map(([t, d]) => (
                  <div key={t} className="border-t-2 border-foreground pt-4">
                    <p className="text-[17px] font-bold">{t}</p>
                    <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{d}</p>
                  </div>
                ))}
              </div>
            </Wrap>
          </section>

          <Wrap className="mt-24 grid items-center gap-10 md:grid-cols-2">
            <img src={pour} alt="핸드 드립 준비" className="aspect-[4/3] w-full rounded-[14px] object-cover" />
            <div>
              <h2 className="text-[28px] leading-tight font-bold tracking-tight">아침 한 잔, 20초면 충분합니다</h2>
              <p className="mt-4 text-[16px] leading-relaxed text-muted-foreground">원두 15g을 중간 굵기로 가는 데 손잡이를 40바퀴쯤 돌립니다. 버가 흔들리지 않게 위아래 두 곳에서 잡아 주어 입자가 고르게 나옵니다.</p>
            </div>
          </Wrap>

          <Wrap id="spec" className="mt-24">
            <h2 className="text-[24px] font-bold">사양</h2>
            <dl className="mt-6 grid border-t text-[15px] sm:grid-cols-2 sm:gap-x-12">
              {[
                ["분쇄 방식", "38mm 스테인리스 코니컬 버"],
                ["조절", "48단계, 한 칸에 약 25μm"],
                ["용량", "원두 35g"],
                ["무게", "640g"],
                ["크기", "지름 52mm, 높이 190mm"],
                ["구성", "본체, 손잡이, 청소 솔, 파우치"],
              ].map(([k, v]) => (
                <div key={k} className="flex border-b py-3.5">
                  <dt className="w-24 shrink-0 text-muted-foreground">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </Wrap>
        </>
      )}

      <footer className="mt-24 border-t">
        <Wrap className="flex flex-wrap items-end justify-between gap-4 py-10 text-[13px] text-muted-foreground">
          <div>
            <p className="text-[15px] font-extrabold tracking-[-0.04em] text-foreground">OROT</p>
            <p className="mt-1">수동 커피 그라인더 · 고객센터 평일 오전 10시 ~ 오후 5시</p>
          </div>
          <a href="#/admin" className="hover:text-foreground">
            판매자 관리
          </a>
        </Wrap>
      </footer>

      <Sheet open={verify} onOpenChange={setVerify} title="와디즈 서포터 인증">
        <p className="text-[14px] text-muted-foreground">와디즈 후원 내역에 있는 후원 번호를 넣으면 서포터 전용가가 적용됩니다.</p>
        <form
          className="mt-5 grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const v = code.trim().toUpperCase();
            if (!/^W\d{4}-\d{4}$/.test(v)) return setVerr("후원 번호는 W2408-0000 형식입니다.");
            setSupporter(v);
            setSt((p) => ({ ...p, verified: p.verified + 1 }));
            setVerify(false);
            setVerr("");
            toast.success("서포터 인증이 끝났어요. 전용가가 적용됩니다.");
          }}
        >
          <Field label="후원 번호" hint="와디즈 > 나의 후원 > 후원 상세에서 볼 수 있습니다.">
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="W2408-0000" aria-invalid={!!verr} />
          </Field>
          {verr && <p className="text-sm font-medium text-destructive">{verr}</p>}
          <Button size="lg">인증하기</Button>
        </form>
      </Sheet>

      <Sheet open={alertOpen} onOpenChange={setAlertOpen} title="입고 알림 신청">
        <p className="text-[14px] text-muted-foreground">{cname}이 다시 들어오는 날 문자로 알려 드립니다.</p>
        <form
          className="mt-5 grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (alertPhone.replace(/\D/g, "").length < 10) return toast.error("휴대폰 번호를 적어 주세요.");
            const masked = alertPhone.replace(/\D/g, "").replace(/^(\d{3})\d{3,4}(\d{4})$/, "$1-****-$2");
            setSt((p) => ({ ...p, alerts: [{ id: `al${Date.now()}`, color, phone: masked, date: ymd(dayOffset(0)) }, ...p.alerts] }));
            setAlertOpen(false);
            setAlertPhone("");
            toast.success("입고 알림을 신청했어요.");
          }}
        >
          <Field label="휴대폰 번호">
            <Input value={alertPhone} onChange={(e) => setAlertPhone(e.target.value)} inputMode="tel" placeholder="010-0000-0000" />
          </Field>
          <Button size="lg">알림 신청</Button>
        </form>
      </Sheet>

      <Sheet open={checkout} onOpenChange={setCheckout} title={out ? "예약 주문" : "주문하기"}>
        <div className="mb-5 flex gap-3 rounded-[10px] bg-muted p-3">
          <img src={hero} alt="" className="size-14 rounded-[8px] object-cover" />
          <div className="text-[14px]">
            <p className="font-bold">오롯 핸드 그라인더 · {cname}</p>
            <p className="text-muted-foreground">
              {qty}대 · {won(unit * qty)} {supporter && "· 서포터가"}
            </p>
            {out && <p className="text-[12px] font-semibold text-accent">{PREORDER_SHIP} 출고</p>}
          </div>
        </div>
        <div className="grid gap-4">
          <Field label="받는 분">
            <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </Field>
          <Field label="연락처">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="010-0000-0000" autoComplete="tel" />
          </Field>
          <Field label="주소">
            <Input value={addr} onChange={(e) => setAddr(e.target.value)} autoComplete="street-address" placeholder="도로명 주소와 동·호수" />
          </Field>
          <Button size="lg" onClick={order}>
            {won(unit * qty)} 결제하기
          </Button>
          <p className="text-center text-xs text-muted-foreground">결제는 카드·간편결제로 진행됩니다.</p>
        </div>
      </Sheet>
    </div>
  );
}

/* ================= 판매자 관리 ================= */
function Admin({ tab, st, setSt, reset }: { tab: string; st: State; setSt: (f: (p: State) => State) => void; reset: () => void }) {
  const t = ymd(dayOffset(0));
  const pre = st.orders.filter((o) => o.status === "예약");
  const pendingAlerts = st.alerts.filter((a) => !a.sent);
  const nav = [
    { id: "home", label: "홈", icon: LayoutDashboard },
    { id: "orders", label: "주문", icon: ShoppingBag, badge: st.orders.filter((o) => o.status === "결제 완료").length },
    { id: "stock", label: "재고·입고 알림", icon: Boxes, badge: pendingAlerts.length },
  ];
  const title = nav.find((n) => n.id === tab)?.label ?? "홈";
  const supBuyers = new Set(st.orders.filter((o) => o.supporter).map((o) => o.name)).size;
  const days = Array.from({ length: 14 }, (_, i) => ymd(dayOffset(i - 13)));
  const byDay = days.map((d) => {
    const row = st.orders.filter((o) => o.date === d);
    return { d, sup: row.filter((o) => o.supporter).reduce((s, o) => s + o.amount, 0), gen: row.filter((o) => !o.supporter).reduce((s, o) => s + o.amount, 0) };
  });
  const max = Math.max(...byDay.map((x) => x.sup + x.gen));
  const todays = st.orders.filter((o) => o.date === t);

  return (
    <AdminShell
      brand="OROT"
      logo="ring"
      sub="판매자 관리"
      nav={nav}
      active={tab}
      base="admin/"
      title={title}
      onReset={() => (reset(), toast("처음 데이터로 되돌렸습니다."))}
      actions={
        <Button size="sm" variant="outline" asChild>
          <a href="#/shop">쇼핑몰 보기</a>
        </Button>
      }
    >
      {tab === "home" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="오늘 주문" value={`${todays.length}건`} sub={won(todays.reduce((s, o) => s + o.amount, 0))} />
            <Stat label="예약 주문" value={`${pre.reduce((s, o) => s + o.qty, 0)}대`} sub={`매트 블랙 · ${PREORDER_SHIP} 출고`} />
            <Stat label="입고 알림 대기" value={`${pendingAlerts.length}명`} sub="재입고 때 문자 발송" />
            <Stat label="서포터 인증" value={`${num(st.verified)}명`} sub={`펀딩 ${num(FUNDED)}명 중 ${Math.round((st.verified / FUNDED) * 100)}%`} />
          </div>
          <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
            <Card className="overflow-hidden">
              <CardHead title="펀딩 서포터가 자사몰 고객이 되기까지" />
              <div className="space-y-4 p-5">
                {(
                  [
                    ["펀딩 참여", FUNDED],
                    ["자사몰 서포터 인증", st.verified],
                    ["자사몰 구매", supBuyers],
                  ] as [string, number][]
                ).map(([k, v], i) => (
                  <div key={k}>
                    <div className="flex justify-between text-[14px]">
                      <span className="font-semibold">{k}</span>
                      <span className="tabular-nums">
                        {num(v)}명 {i > 0 && <span className="text-muted-foreground">({Math.round((v / FUNDED) * 100)}%)</span>}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 rounded-full bg-muted">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${(v / FUNDED) * 100}%` }} />
                    </div>
                  </div>
                ))}
                <p className="text-[13px] text-muted-foreground">인증한 서포터는 회원으로 남아 다음 제품을 낼 때 먼저 안내받습니다.</p>
              </div>
            </Card>
            <Card className="overflow-hidden">
              <CardHead
                title="최근 14일 매출"
                right={
                  <div className="flex gap-3 text-[12px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2 rounded-[3px] bg-primary" />
                      서포터
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2 rounded-[3px] bg-[#c9c6c1]" />
                      일반
                    </span>
                  </div>
                }
              />
              <div className="flex h-56 items-end gap-2 px-5 pt-6 pb-4">
                {byDay.map((x) => (
                  <div key={x.d} className="flex h-full flex-1 flex-col items-center justify-end gap-2" title={won(x.sup + x.gen)}>
                    <div className="flex w-full max-w-8 flex-col-reverse overflow-hidden rounded-[4px]" style={{ height: `${((x.sup + x.gen) / max) * 85}%` }}>
                      <span className="bg-primary" style={{ flexGrow: x.sup }} />
                      <span className="bg-[#c9c6c1]" style={{ flexGrow: x.gen }} />
                    </div>
                    <span className={cn("text-[11px] tabular-nums", x.d === t ? "font-bold" : "text-muted-foreground")}>{x.d === t ? "오늘" : md(new Date(x.d + "T00:00:00"))}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === "orders" && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-[14px]">
              <THead>
                <TH>주문번호</TH>
                <TH>주문일</TH>
                <TH>주문자</TH>
                <TH>색상</TH>
                <TH r>수량</TH>
                <TH r>금액</TH>
                <TH>구분</TH>
                <TH>상태</TH>
              </THead>
              <tbody className="divide-y">
                {st.orders.slice(0, 40).map((o) => {
                  const c = COLORS.find((x) => x.id === o.color)!;
                  return (
                    <tr key={o.id} className="hover:bg-muted/40">
                      <TD className="font-mono text-[13px]">{o.id}</TD>
                      <TD className="text-muted-foreground tabular-nums">{md(new Date(o.date + "T00:00:00"))}</TD>
                      <TD>{o.name}</TD>
                      <TD>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="size-2.5 rounded-full border border-black/10" style={{ background: c.swatch }} />
                          {c.name}
                        </span>
                      </TD>
                      <TD r>{o.qty}</TD>
                      <TD r>{num(o.amount)}</TD>
                      <TD>{o.supporter ? <Badge tone="solid">서포터</Badge> : <Badge>일반</Badge>}</TD>
                      <TD>
                        {o.status === "결제 완료" ? (
                          <Button size="sm" variant="outline" onClick={() => (setSt((p) => ({ ...p, orders: p.orders.map((x) => (x.id === o.id ? { ...x, status: "배송 중" } : x)) })), toast(`${o.id} 출고 처리했습니다.`))}>
                            <Truck /> 출고
                          </Button>
                        ) : (
                          <Badge tone={o.status === "예약" ? "warn" : "neutral"}>{o.status}</Badge>
                        )}
                      </TD>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "stock" && <StockTab st={st} setSt={setSt} />}
    </AdminShell>
  );
}

function StockTab({ st, setSt }: { st: State; setSt: (f: (p: State) => State) => void }) {
  const [inColor, setInColor] = useState<Color>("black");
  const [inQty, setInQty] = useState(120);
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-5">
        <Card className="overflow-hidden">
          <CardHead title="색상별 재고" />
          <table className="w-full text-[14px]">
            <THead>
              <TH>색상</TH>
              <TH r>재고</TH>
              <TH r>예약 주문</TH>
              <TH r>입고 알림 대기</TH>
            </THead>
            <tbody className="divide-y">
              {COLORS.map((c) => (
                <tr key={c.id}>
                  <TD>
                    <span className="inline-flex items-center gap-2 font-semibold">
                      <span className="size-3 rounded-full border border-black/10" style={{ background: c.swatch }} />
                      {c.name}
                    </span>
                  </TD>
                  <TD r className={cn(st.stock[c.id] === 0 && "font-bold text-destructive")}>{st.stock[c.id] === 0 ? "품절" : `${st.stock[c.id]}대`}</TD>
                  <TD r>{st.orders.filter((o) => o.color === c.id && o.status === "예약").reduce((s, o) => s + o.qty, 0)}대</TD>
                  <TD r>{st.alerts.filter((a) => a.color === c.id && !a.sent).length}명</TD>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card className="overflow-hidden">
          <CardHead title="입고 알림 신청" sub={`대기 ${st.alerts.filter((a) => !a.sent).length}명`} />
          <ul className="max-h-80 divide-y overflow-y-auto text-[14px]">
            {st.alerts.slice(0, 30).map((a) => (
              <li key={a.id} className="flex items-center gap-4 px-5 py-2.5">
                <span className="w-28 tabular-nums">{a.phone}</span>
                <span className="flex-1 text-muted-foreground">{COLORS.find((c) => c.id === a.color)!.name}</span>
                <span className="text-[13px] text-muted-foreground tabular-nums">{md(new Date(a.date + "T00:00:00"))} 신청</span>
                {a.sent ? <Badge>발송함</Badge> : <Badge tone="warn">대기</Badge>}
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Card className="h-fit">
        <CardHead title="입고 등록" />
        <form
          className="grid gap-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            const waiting = st.orders.filter((o) => o.color === inColor && o.status === "예약").reduce((s, o) => s + o.qty, 0);
            const alerts = st.alerts.filter((a) => a.color === inColor && !a.sent).length;
            setSt((p) => ({
              ...p,
              stock: { ...p.stock, [inColor]: p.stock[inColor] + Math.max(0, inQty - waiting) },
              orders: p.orders.map((o) => (o.color === inColor && o.status === "예약" ? { ...o, status: "결제 완료" } : o)),
              alerts: p.alerts.map((a) => (a.color === inColor ? { ...a, sent: true } : a)),
            }));
            toast.success(`${COLORS.find((c) => c.id === inColor)!.name} ${inQty}대를 입고했습니다.`, { description: `예약 ${waiting}대를 출고 대상으로 옮기고, 알림 신청 ${alerts}명에게 문자를 보냈습니다.` });
          }}
        >
          <Field label="색상">
            <select className="h-11 w-full rounded-[10px] border border-input bg-card px-3 text-[15px]" value={inColor} onChange={(e) => setInColor(e.target.value as Color)}>
              {COLORS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="입고 수량">
            <Input type="number" min={1} value={inQty} onChange={(e) => setInQty(Math.max(1, Number(e.target.value)))} />
          </Field>
          <p className="rounded-[10px] bg-muted p-3 text-[13px] text-muted-foreground">입고하면 예약 주문이 먼저 배정되고, 남은 수량이 재고로 잡힙니다. 입고 알림을 신청한 분들께 문자가 함께 나갑니다.</p>
          <Button>
            <Users /> 입고 반영하고 알림 보내기
          </Button>
        </form>
      </Card>
    </div>
  );
}
