import { useMemo, useState } from "react";
import { dayOffset, md, num, useHashRoute, useStored, wd, won, ymd } from "../shared/store";
import {
  CHANNELS,
  COLUMN_MAP,
  chan,
  expectedPayout,
  prod,
  PRODUCTS,
  seedOrders,
  seedPayouts,
  weekKey,
  type Channel,
  type Order,
  type OrderStatus,
  type Payout,
  type Product,
} from "./data";

const NAV = [
  { id: "today", label: "오늘" },
  { id: "orders", label: "통합 주문" },
  { id: "stock", label: "재고" },
  { id: "settle", label: "정산 대사" },
];

export default function App() {
  const [route, go] = useHashRoute("today");
  const [orders, setOrders, resetOrders] = useStored<Order[]>("moa:orders", seedOrders);
  const [stock, setStock, resetStock] = useStored<Product[]>("moa:stock", () => PRODUCTS);
  const [payouts, setPayouts, resetPayouts] = useStored<Payout[]>("moa:payouts", () => seedPayouts(seedOrders()));
  const [upload, setUpload] = useState(false);
  const [toast, setToast] = useState("");
  const say = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(""), 2600);
  };
  const today = dayOffset(0);
  const pending = orders.filter((o) => o.status === "신규" || o.status === "출고 대기").length;

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          <span className="mark" aria-hidden>
            <i /><i /><i /><i />
          </span>
          <div>
            <b>하루살림</b>
            <small>운영센터</small>
          </div>
        </div>
        <nav>
          {NAV.map((n) => (
            <a key={n.id} href={`#/${n.id}`} className={route === n.id ? "on" : ""}>
              {n.label}
              {n.id === "orders" && pending > 0 && <em>{pending}</em>}
            </a>
          ))}
        </nav>
        <div className="side-foot">
          <p>연결된 판매 채널</p>
          {CHANNELS.map((c) => (
            <span key={c.id} className="chip-line">
              <i style={{ background: c.color }} />
              {c.id}
            </span>
          ))}
          <button
            className="link"
            onClick={() => {
              resetOrders();
              resetStock();
              resetPayouts();
              say("처음 데이터로 되돌렸습니다");
            }}
          >
            데이터 초기화
          </button>
        </div>
      </aside>
      <main>
        <header className="top">
          <h1>{NAV.find((n) => n.id === route)?.label ?? "오늘"}</h1>
          <span className="date">
            {today.getFullYear()}년 {md(today).replace(".", "월 ")}일 ({wd(today)})
          </span>
          <button className="primary" onClick={() => setUpload(true)}>
            채널 주문 엑셀 올리기
          </button>
        </header>
        {route === "today" && <Today orders={orders} stock={stock} payouts={payouts} go={go} />}
        {route === "orders" && <Orders orders={orders} setOrders={setOrders} setStock={setStock} say={say} />}
        {route === "stock" && <Stock orders={orders} stock={stock} setStock={setStock} say={say} />}
        {route === "settle" && <Settle orders={orders} payouts={payouts} setPayouts={setPayouts} say={say} />}
      </main>
      {upload && (
        <Upload
          close={() => setUpload(false)}
          add={(rows) => {
            setOrders((p) => [...rows, ...p]);
            say(`${rows.length}건을 통합 주문에 넣었습니다`);
            setUpload(false);
            go("orders");
          }}
          existing={orders}
        />
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

/* ---------------- 오늘 ---------------- */
function Today({ orders, stock, payouts, go }: { orders: Order[]; stock: Product[]; payouts: Payout[]; go: (r: string) => void }) {
  const t = ymd(dayOffset(0));
  const todays = orders.filter((o) => o.date === t && o.status !== "취소");
  const waiting = orders.filter((o) => o.status === "신규" || o.status === "출고 대기");
  const days = Array.from({ length: 14 }, (_, i) => ymd(dayOffset(i - 13)));
  const byDay = days.map((d) => {
    const row = orders.filter((o) => o.date === d && o.status !== "취소");
    return { d, total: row.reduce((s, o) => s + o.amount, 0), per: CHANNELS.map((c) => row.filter((o) => o.channel === c.id).reduce((s, o) => s + o.amount, 0)) };
  });
  const max = Math.max(...byDay.map((x) => x.total));
  const low = stock.filter((p) => p.stock < p.safety);
  const gaps = payouts.filter((p) => p.paid !== null && p.paid !== expectedPayout(orders, p.channel, p.week));

  return (
    <div className="today">
      <section className="finding">
        <h2>
          오늘 {num(todays.length)}건이 들어왔고, 출고할 주문은 {num(waiting.length)}건입니다.
        </h2>
        <ul className="verdicts">
          <li>
            <button onClick={() => go("orders")}>
              <b>{num(waiting.length)}건</b> 오후 3시 택배 마감 전 출고
            </button>
          </li>
          <li className={low.length ? "hot" : ""}>
            <button onClick={() => go("stock")}>
              <b>{low.length}개 품목</b> 안전재고 아래 ({low.map((p) => p.name).slice(0, 2).join(", ") || "없음"})
            </button>
          </li>
          <li className={gaps.length ? "hot" : ""}>
            <button onClick={() => go("settle")}>
              <b>{gaps.length}건</b> 입금액이 예상 정산액과 다름 ({gaps.map((g) => g.channel).join(", ") || "모두 일치"})
            </button>
          </li>
          <li>
            <span>
              <b>{won(todays.reduce((s, o) => s + o.amount, 0))}</b> 오늘 매출, 4개 채널 합계
            </span>
          </li>
        </ul>
      </section>
      <section className="panel">
        <div className="panel-head">
          <h2>최근 14일 채널별 매출</h2>
          <div className="legend">
            {CHANNELS.map((c) => (
              <span key={c.id}>
                <i style={{ background: c.color }} />
                {c.id}
              </span>
            ))}
          </div>
        </div>
        <div className="bars" role="img" aria-label="최근 14일 채널별 매출 막대그래프">
          {byDay.map((x) => {
            const d = new Date(x.d + "T00:00:00");
            return (
              <div key={x.d} className="bar-col" title={`${md(d)} ${won(x.total)}`}>
                <div className="bar" style={{ height: `${(x.total / max) * 100}%` }}>
                  {x.per.map((v, i) => (
                    <span key={i} style={{ flexGrow: v, background: CHANNELS[i].color }} />
                  ))}
                </div>
                <small className={d.getDay() === 0 ? "sun" : ""}>{md(d)}</small>
              </div>
            );
          })}
        </div>
      </section>

      <section className="split">
        <div className="panel">
          <div className="panel-head">
            <h2>채널별 오늘 주문</h2>
          </div>
          <table className="grid compact">
            <thead>
              <tr>
                <th>채널</th>
                <th className="r">주문</th>
                <th className="r">금액</th>
                <th className="r">수수료율</th>
              </tr>
            </thead>
            <tbody>
              {CHANNELS.map((c) => {
                const row = todays.filter((o) => o.channel === c.id);
                return (
                  <tr key={c.id}>
                    <td>
                      <Ch c={c.id} />
                    </td>
                    <td className="r">{row.length}</td>
                    <td className="r">{num(row.reduce((s, o) => s + o.amount, 0))}</td>
                    <td className="r muted">{(c.fee * 100).toFixed(1)}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="panel">
          <div className="panel-head">
            <h2>가장 오래 기다린 출고</h2>
            <button className="link" onClick={() => go("orders")}>
              통합 주문에서 처리
            </button>
          </div>
          <ul className="queue">
            {waiting
              .slice()
              .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
              .slice(0, 6)
              .map((o) => (
                <li key={o.id}>
                  <Ch c={o.channel} dot />
                  <span className="mono">{o.id}</span>
                  <span className="grow">{prod(o.sku)?.name} × {o.qty}</span>
                  <span className="muted">{o.date === t ? `오늘 ${o.time}` : `${md(new Date(o.date))} ${o.time}`}</span>
                </li>
              ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

function Ch({ c, dot }: { c: Channel; dot?: boolean }) {
  const x = chan(c);
  return (
    <span className={`ch ${dot ? "dot" : ""}`} style={{ ["--c" as string]: x.color }}>
      {dot ? x.short : x.id}
    </span>
  );
}

/* ---------------- 통합 주문 ---------------- */
const STATUSES: OrderStatus[] = ["신규", "출고 대기", "출고 완료", "배송 완료", "취소"];

function Orders({
  orders,
  setOrders,
  setStock,
  say,
}: {
  orders: Order[];
  setOrders: (f: (p: Order[]) => Order[]) => void;
  setStock: (f: (p: Product[]) => Product[]) => void;
  say: (t: string) => void;
}) {
  const [ch, setCh] = useState<Channel | "전체">("전체");
  const [st, setSt] = useState<OrderStatus | "처리 필요">("처리 필요");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const rows = useMemo(
    () =>
      orders.filter(
        (o) =>
          (ch === "전체" || o.channel === ch) &&
          (st === "처리 필요" ? o.status === "신규" || o.status === "출고 대기" : o.status === st) &&
          (!q || o.id.includes(q) || o.buyer.includes(q) || prod(o.sku)?.name.includes(q)),
      ),
    [orders, ch, st, q],
  );
  const PER = 25;
  const view = rows.slice(page * PER, page * PER + PER);
  const allOn = view.length > 0 && view.every((o) => sel.includes(o.id));

  const ship = () => {
    const ids = new Set(sel);
    const picked = orders.filter((o) => ids.has(o.id) && (o.status === "신규" || o.status === "출고 대기"));
    if (!picked.length) return say("출고할 주문을 먼저 고르세요");
    setOrders((p) =>
      p.map((o) => (ids.has(o.id) && (o.status === "신규" || o.status === "출고 대기") ? { ...o, status: "출고 완료", invoice: String(5000000000 + Math.floor(Math.random() * 899999999)) } : o)),
    );
    setStock((p) =>
      p.map((s) => {
        const used = picked.filter((o) => o.sku === s.sku).reduce((a, o) => a + o.qty, 0);
        return used ? { ...s, stock: s.stock - used } : s;
      }),
    );
    setSel([]);
    say(`${picked.length}건 출고 완료, 송장번호를 채널에 보낼 준비가 됐습니다`);
  };
  const ready = () => {
    const ids = new Set(sel);
    setOrders((p) => p.map((o) => (ids.has(o.id) && o.status === "신규" ? { ...o, status: "출고 대기" } : o)));
    say(`${sel.length}건을 출고 대기로 옮겼습니다`);
    setSel([]);
  };

  return (
    <div className="panel">
      <div className="filters">
        <div className="seg" role="group" aria-label="채널">
          {(["전체", ...CHANNELS.map((c) => c.id)] as const).map((c) => (
            <button key={c} className={ch === c ? "on" : ""} onClick={() => (setCh(c), setPage(0))}>
              {c}
            </button>
          ))}
        </div>
        <select value={st} onChange={(e) => (setSt(e.target.value as OrderStatus), setPage(0))} aria-label="주문 상태">
          <option>처리 필요</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <input placeholder="주문번호, 받는 분, 상품" value={q} onChange={(e) => (setQ(e.target.value), setPage(0))} />
      </div>
      <div className="actions">
        <span>
          {num(rows.length)}건 중 <b>{sel.length}</b>건 선택
        </span>
        <button onClick={ready} disabled={!sel.length}>
          출고 대기로
        </button>
        <button className="primary" onClick={ship} disabled={!sel.length}>
          출고 처리 · 송장 발급
        </button>
      </div>
      <div className="table-wrap">
        <table className="grid">
          <thead>
            <tr>
              <th className="check">
                <input
                  type="checkbox"
                  aria-label="이 페이지 모두 선택"
                  checked={allOn}
                  onChange={() => setSel(allOn ? sel.filter((id) => !view.some((o) => o.id === id)) : [...new Set([...sel, ...view.map((o) => o.id)])])}
                />
              </th>
              <th>채널</th>
              <th>주문번호</th>
              <th>주문 시각</th>
              <th>받는 분</th>
              <th>상품</th>
              <th className="r">수량</th>
              <th className="r">금액</th>
              <th>상태</th>
              <th>송장</th>
            </tr>
          </thead>
          <tbody>
            {view.map((o) => (
              <tr key={o.id} className={sel.includes(o.id) ? "picked" : ""}>
                <td className="check">
                  <input
                    type="checkbox"
                    aria-label={`${o.id} 선택`}
                    checked={sel.includes(o.id)}
                    onChange={() => setSel(sel.includes(o.id) ? sel.filter((x) => x !== o.id) : [...sel, o.id])}
                  />
                </td>
                <td>
                  <Ch c={o.channel} dot />
                </td>
                <td className="mono">{o.id}</td>
                <td className="muted">
                  {md(new Date(o.date))} {o.time}
                </td>
                <td>{o.buyer}</td>
                <td>{prod(o.sku)?.name ?? o.sku}</td>
                <td className="r">{o.qty}</td>
                <td className="r">{num(o.amount)}</td>
                <td>
                  <span className={`st st-${STATUSES.indexOf(o.status)}`}>{o.status}</span>
                </td>
                <td className="mono muted">{o.invoice ?? ""}</td>
              </tr>
            ))}
            {!view.length && (
              <tr>
                <td colSpan={10} className="empty">
                  조건에 맞는 주문이 없습니다. 위에서 채널이나 상태를 바꿔 보세요.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {rows.length > PER && (
        <div className="pager">
          <button disabled={!page} onClick={() => setPage(page - 1)}>
            이전
          </button>
          <span>
            {page + 1} / {Math.ceil(rows.length / PER)}
          </span>
          <button disabled={(page + 1) * PER >= rows.length} onClick={() => setPage(page + 1)}>
            다음
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------------- 재고 ---------------- */
function Stock({ orders, stock, setStock, say }: { orders: Order[]; stock: Product[]; setStock: (f: (p: Product[]) => Product[]) => void; say: (t: string) => void }) {
  const since = ymd(dayOffset(-6));
  const [inSku, setInSku] = useState(stock[0].sku);
  const [inQty, setInQty] = useState(100);
  const sold = (sku: string) => orders.filter((o) => o.sku === sku && o.date >= since && o.status !== "취소").reduce((s, o) => s + o.qty, 0);
  return (
    <div className="split wide-left">
      <div className="panel">
        <div className="panel-head">
          <h2>품목별 재고</h2>
          <span className="muted">판매량은 최근 7일, 4개 채널 합계</span>
        </div>
        <table className="grid">
          <thead>
            <tr>
              <th>품목코드</th>
              <th>품목</th>
              <th className="r">현재 재고</th>
              <th className="r">안전재고</th>
              <th className="r">7일 판매</th>
              <th className="r">소진 예상</th>
              <th>재고 상태</th>
            </tr>
          </thead>
          <tbody>
            {stock.map((p) => {
              const s7 = sold(p.sku);
              const days = s7 ? Math.floor(p.stock / (s7 / 7)) : 99;
              const pct = Math.min(100, (p.stock / (p.safety * 3)) * 100);
              return (
                <tr key={p.sku} className={p.stock < p.safety ? "low" : ""}>
                  <td className="mono">{p.sku}</td>
                  <td>{p.name}</td>
                  <td className="r strong">{num(p.stock)}</td>
                  <td className="r muted">{num(p.safety)}</td>
                  <td className="r">{num(s7)}</td>
                  <td className="r">{days >= 99 ? "-" : `${days}일 뒤`}</td>
                  <td>
                    <span className="meter" aria-label={`안전재고 대비 ${Math.round((p.stock / p.safety) * 100)}%`}>
                      <span style={{ width: `${pct}%` }} />
                      <i style={{ left: "33.3%" }} />
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="panel">
        <div className="panel-head">
          <h2>입고 등록</h2>
        </div>
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            setStock((p) => p.map((s) => (s.sku === inSku ? { ...s, stock: s.stock + inQty } : s)));
            say(`${stock.find((s) => s.sku === inSku)?.name} ${inQty}개 입고했습니다`);
          }}
        >
          <label>
            품목
            <select value={inSku} onChange={(e) => setInSku(e.target.value)}>
              {stock.map((p) => (
                <option key={p.sku} value={p.sku}>
                  {p.sku} {p.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            수량
            <input type="number" min={1} value={inQty} onChange={(e) => setInQty(Math.max(1, Number(e.target.value)))} />
          </label>
          <button className="primary">입고 반영</button>
          <p className="hint">입고를 반영하면 모든 채널의 판매 가능 수량이 함께 바뀝니다.</p>
        </form>
      </div>
    </div>
  );
}

/* ---------------- 정산 대사 ---------------- */
function Settle({ orders, payouts, setPayouts, say }: { orders: Order[]; payouts: Payout[]; setPayouts: (f: (p: Payout[]) => Payout[]) => void; say: (t: string) => void }) {
  const weeks = [...new Set(payouts.map((p) => p.week))].sort().reverse();
  const [open, setOpen] = useState<{ c: Channel; w: string } | null>(null);
  const [typed, setTyped] = useState("");
  const wlabel = (w: string) => {
    const s = new Date(w + "T00:00:00");
    const e = new Date(s);
    e.setDate(e.getDate() + 6);
    return `${md(s)} ~ ${md(e)}`;
  };
  return (
    <div className="split wide-left">
      <div className="panel">
        <div className="panel-head">
          <h2>주간 정산 대사</h2>
          <span className="muted">예상 정산액 = 판매액 − 채널 수수료</span>
        </div>
        <div className="recon" style={{ gridTemplateColumns: `9rem repeat(${weeks.length}, 1fr)` }}>
          <div />
          {weeks.map((w) => (
            <div key={w} className="recon-h">
              {wlabel(w)}
            </div>
          ))}
          {CHANNELS.map((c) => (
            <Row key={c.id}>
              <div className="recon-c">
                <Ch c={c.id} />
              </div>
              {weeks.map((w) => {
                const p = payouts.find((x) => x.channel === c.id && x.week === w)!;
                const exp = expectedPayout(orders, c.id, w);
                const diff = p.paid === null ? null : p.paid - exp;
                const on = open?.c === c.id && open.w === w;
                return (
                  <button key={w} className={`cell ${diff === null ? "wait" : diff === 0 ? "ok" : "bad"} ${on ? "on" : ""}`} onClick={() => (setOpen({ c: c.id, w }), setTyped(""))}>
                    <span>예상 {num(exp)}</span>
                    <span>입금 {p.paid === null ? "대기" : num(p.paid)}</span>
                    <b>{diff === null ? "입금 전" : diff === 0 ? "일치" : `${diff > 0 ? "+" : ""}${num(diff)}`}</b>
                  </button>
                );
              })}
            </Row>
          ))}
        </div>
      </div>
      <div className="panel detail">
        {!open ? (
          <div className="empty">
            왼쪽 표에서 칸을 누르면 그 주의 주문 내역과 입금 차이를 확인할 수 있습니다.
          </div>
        ) : (
          (() => {
            const p = payouts.find((x) => x.channel === open.c && x.week === open.w)!;
            const list = orders.filter((o) => o.channel === open.c && weekKey(o.date) === open.w);
            const sales = list.filter((o) => o.status !== "취소").reduce((s, o) => s + o.amount, 0);
            const exp = expectedPayout(orders, open.c, open.w);
            const fee = sales - exp;
            return (
              <>
                <div className="panel-head">
                  <h2>
                    <Ch c={open.c} /> {wlabel(open.w)}
                  </h2>
                </div>
                <dl className="ledger">
                  <dt>판매액 ({list.filter((o) => o.status !== "취소").length}건)</dt>
                  <dd>{won(sales)}</dd>
                  <dt>수수료 {(chan(open.c).fee * 100).toFixed(1)}%</dt>
                  <dd>− {won(fee)}</dd>
                  <dt className="sum">예상 정산액</dt>
                  <dd className="sum">{won(exp)}</dd>
                  <dt>실제 입금액</dt>
                  <dd>{p.paid === null ? "아직 입금 전" : won(p.paid)}</dd>
                  {p.paid !== null && p.paid !== exp && (
                    <>
                      <dt className="bad">차이</dt>
                      <dd className="bad">{won(p.paid - exp)}</dd>
                    </>
                  )}
                </dl>
                {p.paid !== null && p.paid !== exp && (
                  <p className="note">
                    입금액이 예상보다 {won(Math.abs(p.paid - exp))} {p.paid < exp ? "적습니다" : "많습니다"}. 이 주의 반품·추가 수수료 내역을 채널 정산서와 비교해 보세요.
                  </p>
                )}
                {p.paid === null && (
                  <form
                    className="form inline"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const v = Number(typed.replace(/[^0-9]/g, ""));
                      if (!v) return say("입금액을 숫자로 입력하세요");
                      setPayouts((all) => all.map((x) => (x.channel === open.c && x.week === open.w ? { ...x, paid: v } : x)));
                      say(v === exp ? "입금액이 예상 정산액과 일치합니다" : "입금액을 기록했습니다. 차이를 확인하세요");
                    }}
                  >
                    <label>
                      입금액 기록
                      <input inputMode="numeric" placeholder={num(exp)} value={typed} onChange={(e) => setTyped(e.target.value)} />
                    </label>
                    <button className="primary">기록</button>
                  </form>
                )}
                <h3>이 주의 주문 {list.length}건</h3>
                <ul className="mini-list">
                  {list.slice(0, 40).map((o) => (
                    <li key={o.id} className={o.status === "취소" ? "cut" : ""}>
                      <span className="mono">{o.id}</span>
                      <span className="grow">{prod(o.sku)?.name} × {o.qty}</span>
                      <span>{num(o.amount)}</span>
                    </li>
                  ))}
                </ul>
              </>
            );
          })()
        )}
      </div>
    </div>
  );
}
const Row = ({ children }: { children: React.ReactNode }) => <>{children}</>;

/* ---------------- 엑셀 올리기 ---------------- */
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

function parseCsv(text: string) {
  return text
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => l.split(",").map((x) => x.trim().replace(/^"|"$/g, "")));
}

function Upload({ close, add, existing }: { close: () => void; add: (rows: Order[]) => void; existing: Order[] }) {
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
      return {
        id: `${chan(c).short.slice(0, 1)}-${get("id")}`,
        channel: c,
        date: date || ymd(dayOffset(0)),
        time,
        buyer: get("buyer"),
        sku,
        qty,
        amount: Number(get("amount")) || (prod(sku)?.price ?? 0) * qty,
        status: "신규",
      };
    });
  return (
    <div className="modal-bg" onClick={close}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="채널 주문 엑셀 올리기" onClick={(e) => e.stopPropagation()}>
        <div className="panel-head">
          <h2>채널 주문 엑셀 올리기</h2>
          <button className="link" onClick={close}>
            닫기
          </button>
        </div>
        <p className="muted">채널마다 다른 열 이름을 통합 주문 형식에 자동으로 맞춥니다.</p>
        <div className="seg">
          {CHANNELS.map((x) => (
            <button key={x.id} className={c === x.id ? "on" : ""} onClick={() => (setC(x.id), setSheet(null), setFileName(""))}>
              {x.id}
            </button>
          ))}
        </div>
        <div className="drop">
          <label className="file">
            CSV 파일 고르기
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setFileName(f.name);
                setSheet(parseCsv(await f.text()));
              }}
            />
          </label>
          <span>또는</span>
          <button
            onClick={() => {
              setSheet(sampleSheet(c, existing));
              setFileName(`${c}_주문내역_${ymd(dayOffset(0)).replace(/-/g, "")}.csv`);
            }}
          >
            오늘 내려받은 {c} 주문 파일 불러오기
          </button>
        </div>
        {sheet && (
          <>
            <h3>
              {fileName} · {sheet.length - 1}건
            </h3>
            <div className="mapping">
              {head.map((h) => (
                <div key={h} className={map[h] ? "" : "miss"}>
                  <span>{h}</span>
                  <b>{map[h] ? LABEL[map[h] as string] : "쓰지 않음"}</b>
                </div>
              ))}
            </div>
            <div className="table-wrap short">
              <table className="grid compact">
                <thead>
                  <tr>
                    {head.map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sheet.slice(1, 6).map((r, i) => (
                    <tr key={i}>
                      {r.map((v, j) => (
                        <td key={j}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="actions end">
              <span className="muted">
                {matched.length}/{Object.keys(map).length}개 열을 맞췄습니다
              </span>
              <button className="primary" disabled={matched.length < 3} onClick={() => add(toOrders())}>
                통합 주문에 {sheet.length - 1}건 넣기
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
const LABEL: Record<string, string> = { id: "주문번호", date: "주문 시각", buyer: "받는 분", sku: "품목코드", qty: "수량", amount: "금액" };
