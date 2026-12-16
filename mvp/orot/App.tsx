import { useState } from "react";
import { dayOffset, md, num, rng, useHashRoute, useStored, won, ymd } from "../shared/store";

type Color = "graphite" | "silver" | "black";
const COLORS: { id: Color; name: string; body: string; stock: number }[] = [
  { id: "graphite", name: "그래파이트", body: "#3a3d42", stock: 46 },
  { id: "silver", name: "알루미늄", body: "#c7cbd0", stock: 18 },
  { id: "black", name: "매트 블랙", body: "#1b1c1e", stock: 0 },
];
const PRICE = 189000;
const SUPPORTER = 159000;
const PREORDER_SHIP = "1월 셋째 주";

type Order = { id: string; date: string; name: string; color: Color; qty: number; type: "일반" | "서포터가" | "예약"; amount: number; status: "결제 완료" | "배송 중" | "배송 완료" | "출고 대기" };
type Alert = { id: string; color: Color; phone: string; date: string; sent?: boolean };
type State = { orders: Order[]; alerts: Alert[]; members: number; stock: Record<Color, number> };

const SUPPORTER_IDS = ["W2408-1182", "W2408-2210", "W2408-3391", "W2408-0457"];

function seed(): State {
  const r = rng(91);
  const names = ["김도현", "이서진", "박나래", "최우식", "정하린", "강태오", "윤아름", "조민호", "한별", "신지우", "오승현", "서다온"];
  const orders: Order[] = [];
  for (let d = -20; d <= 0; d++) {
    const n = Math.floor(2 + r() * 5);
    for (let i = 0; i < n; i++) {
      const type = r() < 0.46 ? "서포터가" : r() < 0.8 ? "일반" : "예약";
      const color: Color = type === "예약" ? "black" : r() < 0.7 ? "graphite" : "silver";
      const qty = r() < 0.9 ? 1 : 2;
      orders.push({
        id: `OR${ymd(dayOffset(d)).replace(/-/g, "").slice(4)}${String(i + 1).padStart(2, "0")}`,
        date: ymd(dayOffset(d)),
        name: names[Math.floor(r() * names.length)],
        color,
        qty,
        type,
        amount: (type === "서포터가" ? SUPPORTER : PRICE) * qty,
        status: type === "예약" ? "출고 대기" : d > -2 ? "결제 완료" : d > -5 ? "배송 중" : "배송 완료",
      });
    }
  }
  const alerts: Alert[] = Array.from({ length: 37 }, (_, i) => ({ id: `al${i}`, color: i < 29 ? "black" : "silver", phone: `010-****-${String(1000 + Math.floor(r() * 8999))}`, date: ymd(dayOffset(-Math.floor(r() * 14))) }));
  return { orders: orders.reverse(), alerts, members: 412, stock: { graphite: 46, silver: 18, black: 0 } };
}

export default function App() {
  const [route, go] = useHashRoute("shop");
  const [st, setSt, reset] = useStored<State>("orot:state", seed);
  const [supporter, setSupporter] = useStored<string | null>("orot:supporter", () => null);
  return route.startsWith("admin") ? <Admin st={st} setSt={setSt} reset={reset} /> : <Shop st={st} setSt={setSt} supporter={supporter} setSupporter={setSupporter} go={go} done={route.startsWith("done") ? route.split("/")[1] : ""} />;
}

/* ---------------- 그라인더 도면 ---------------- */
function Grinder({ body }: { body: string }) {
  return (
    <svg viewBox="0 0 520 560" className="drawing" role="img" aria-label="오롯 그라인더 도면">
      <defs>
        <linearGradient id="g" x1="0" x2="1">
          <stop offset="0" stopColor={body} />
          <stop offset=".45" stopColor="#ffffff" stopOpacity=".18" />
          <stop offset="1" stopColor={body} />
        </linearGradient>
      </defs>
      {/* 손잡이 */}
      <path d="M260 70 h120" stroke="#e8e8e6" strokeWidth="10" strokeLinecap="round" />
      <circle cx="390" cy="70" r="18" fill="#7a5b3d" />
      <rect x="248" y="60" width="24" height="40" rx="4" fill="#9aa0a6" />
      {/* 몸체 */}
      <rect x="190" y="100" width="140" height="300" rx="14" fill={body} />
      <rect x="190" y="100" width="140" height="300" rx="14" fill="url(#g)" />
      <rect x="190" y="210" width="140" height="22" fill="#000" opacity=".18" />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x={196 + i * 11} y="214" width="5" height="14" rx="1" fill="#fff" opacity=".35" />
      ))}
      <rect x="182" y="400" width="156" height="70" rx="10" fill={body} opacity=".92" />
      <rect x="200" y="470" width="120" height="10" rx="3" fill="#000" opacity=".25" />
      {/* 치수선 */}
      <g stroke="#f2c230" strokeWidth="1.4" fill="none">
        <path d="M150 100 v380 M144 100 h12 M144 480 h12" />
        <path d="M330 221 L420 180 h50" />
        <path d="M260 300 L420 330 h50" />
        <path d="M190 435 L100 470 h-40" />
      </g>
      <g fill="#f2c230" fontFamily="Gothic A1" fontSize="15" fontWeight="600">
        <text x="120" y="296" transform="rotate(-90 120 296)" textAnchor="middle">
          높이 190mm
        </text>
        <text x="424" y="172">48단계 분쇄 조절</text>
        <text x="424" y="322">38mm 스테인리스 버</text>
        <text x="40" y="490">원두 35g 용기</text>
      </g>
    </svg>
  );
}

/* ---------------- 쇼핑몰 ---------------- */
function Shop({ st, setSt, supporter, setSupporter, go, done }: { st: State; setSt: (f: (p: State) => State) => void; supporter: string | null; setSupporter: (v: string | null) => void; go: (r: string) => void; done: string }) {
  const [color, setColor] = useState<Color>("graphite");
  const [qty, setQty] = useState(1);
  const [verify, setVerify] = useState(false);
  const [code, setCode] = useState("");
  const [verr, setVerr] = useState("");
  const [alertPhone, setAlertPhone] = useState("");
  const [alertDone, setAlertDone] = useState(false);
  const [name, setName] = useState("");
  const c = COLORS.find((x) => x.id === color)!;
  const out = st.stock[color] <= 0;
  const unit = supporter ? SUPPORTER : PRICE;
  const doneOrder = st.orders.find((o) => o.id === done);

  const order = () => {
    if (name.trim().length < 2) return;
    const id = `OR${ymd(dayOffset(0)).replace(/-/g, "").slice(4)}${String(st.orders.length % 100).padStart(2, "0")}${Math.floor(Math.random() * 9)}`;
    const o: Order = { id, date: ymd(dayOffset(0)), name: name.trim(), color, qty, type: out ? "예약" : supporter ? "서포터가" : "일반", amount: unit * qty, status: out ? "출고 대기" : "결제 완료" };
    setSt((p) => ({ ...p, orders: [o, ...p.orders], stock: out ? p.stock : { ...p.stock, [color]: p.stock[color] - qty } }));
    go(`done/${id}`);
  };

  return (
    <div className="shop">
      <header className="bar">
        <a href="#/shop" className="wordmark">
          오롯<span>OROT</span>
        </a>
        <nav>
          <a href="#buy">구매</a>
          <a href="#changes">2차 생산에서 바뀐 점</a>
          {supporter ? <span className="sup-on">서포터 {supporter}</span> : <button onClick={() => setVerify(true)}>와디즈 서포터 인증</button>}
        </nav>
      </header>
      {doneOrder ? (
        <section className="done">
          <h1>{doneOrder.type === "예약" ? "예약 주문이 접수됐습니다" : "주문이 완료됐습니다"}</h1>
          <p>
            주문번호 {doneOrder.id} · {COLORS.find((x) => x.id === doneOrder.color)!.name} {doneOrder.qty}대 · {won(doneOrder.amount)}
          </p>
          <p className="muted">{doneOrder.type === "예약" ? `${PREORDER_SHIP}에 순서대로 출고하고, 출고 전날 문자로 알려 드립니다.` : "오늘 오후 3시 전 주문은 오늘 출고합니다."}</p>
          <button className="btn" onClick={() => go("shop")}>
            계속 둘러보기
          </button>
        </section>
      ) : (
        <>
          <section className="hero">
            <div className="hero-copy">
              <h1>
                손으로 갈아도
                <br />
                고르게.
              </h1>
              <p>펀딩에서 1,284명이 먼저 써 본 수동 그라인더. 서포터 의견을 반영한 2차 생산분을 자사몰에서 판매합니다.</p>
            </div>
            <Grinder body={c.body} />
          </section>
          {!supporter && (
            <section className="sup-band">
              <p>
                와디즈에서 후원하셨나요? 후원 번호로 인증하면 <b>서포터 전용가 {won(SUPPORTER)}</b>로 구매할 수 있습니다.
              </p>
              <button onClick={() => setVerify(true)}>서포터 인증하기</button>
            </section>
          )}
          <section className="buy" id="buy">
            <div className="buy-left">
              <h2>오롯 핸드 그라인더 2차 생산분</h2>
              <div className="price">
                {supporter && <s>{won(PRICE)}</s>}
                <b>{won(unit)}</b>
                {supporter && <em>서포터 전용가</em>}
              </div>
              <div className="colors" role="radiogroup" aria-label="색상">
                {COLORS.map((x) => (
                  <button key={x.id} role="radio" aria-checked={color === x.id} className={color === x.id ? "on" : ""} onClick={() => (setColor(x.id), setAlertDone(false))}>
                    <i style={{ background: x.body }} />
                    {x.name}
                    <small>{st.stock[x.id] > 0 ? `${st.stock[x.id]}대 남음` : "품절 · 예약 가능"}</small>
                  </button>
                ))}
              </div>
              <div className="qty">
                수량
                <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="수량 줄이기">
                  −
                </button>
                <b>{qty}</b>
                <button onClick={() => setQty(Math.min(3, qty + 1))} aria-label="수량 늘리기">
                  +
                </button>
              </div>
              <label className="field">
                받는 분
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="이름" />
              </label>
              <button className="btn wide" disabled={name.trim().length < 2} onClick={order}>
                {out ? `${PREORDER_SHIP} 출고분 예약 주문 · ${won(unit * qty)}` : `구매하기 · ${won(unit * qty)}`}
              </button>
              {out && (
                <div className="restock">
                  <p>지금 바로 받고 싶다면, 입고되는 날 문자로 알려 드립니다.</p>
                  {alertDone ? (
                    <b>입고 알림을 신청했습니다.</b>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (alertPhone.replace(/\D/g, "").length < 10) return;
                        setSt((p) => ({ ...p, alerts: [...p.alerts, { id: `al${Date.now()}`, color, phone: alertPhone, date: ymd(dayOffset(0)) }] }));
                        setAlertDone(true);
                      }}
                    >
                      <input value={alertPhone} onChange={(e) => setAlertPhone(e.target.value)} inputMode="tel" placeholder="010-0000-0000" aria-label="알림 받을 번호" />
                      <button>입고 알림 신청</button>
                    </form>
                  )}
                </div>
              )}
            </div>
            <dl className="spec">
              <dt>분쇄 방식</dt>
              <dd>38mm 스테인리스 코니컬 버</dd>
              <dt>조절</dt>
              <dd>48단계, 한 칸에 약 25μm</dd>
              <dt>용량</dt>
              <dd>원두 35g</dd>
              <dt>무게</dt>
              <dd>640g</dd>
              <dt>구성</dt>
              <dd>본체, 손잡이, 청소 솔, 파우치</dd>
              <dt>배송</dt>
              <dd>재고 상품은 오후 3시 전 주문 시 당일 출고</dd>
            </dl>
          </section>
          <section className="changes" id="changes">
            <h2>펀딩 의견에서 바뀐 점</h2>
            <ol>
              <li>
                <b>손잡이 길이 12mm 늘림</b>
                <span>원두를 곱게 갈 때 힘이 많이 든다는 의견이 가장 많았습니다.</span>
              </li>
              <li>
                <b>조절 다이얼에 숫자 각인</b>
                <span>지난 설정으로 되돌리기 어렵다는 의견을 반영했습니다.</span>
              </li>
              <li>
                <b>원두 용기 뚜껑 추가</b>
                <span>갈 때 원두가 튀는 문제를 줄였습니다.</span>
              </li>
            </ol>
          </section>
        </>
      )}
      <footer className="foot">
        오롯 · 수동 커피 그라인더 브랜드 <a href="#/admin">판매자 관리</a>
      </footer>
      {verify && (
        <div className="modal-bg" onClick={() => setVerify(false)}>
          <form
            className="modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              const v = code.trim().toUpperCase();
              if (!/^W2408-\d{4}$/.test(v)) return setVerr("후원 번호는 W2408-0000 형식입니다. 와디즈 후원 내역에서 확인할 수 있어요.");
              setSupporter(v);
              setSt((p) => ({ ...p, members: p.members + 1 }));
              setVerify(false);
            }}
          >
            <h2>와디즈 서포터 인증</h2>
            <p className="muted">후원 내역의 후원 번호를 넣어 주세요. 예: {SUPPORTER_IDS[0]}</p>
            <input value={code} onChange={(e) => (setCode(e.target.value), setVerr(""))} placeholder="W2408-0000" aria-label="후원 번호" />
            {verr && <p className="err">{verr}</p>}
            <button className="btn wide">인증하고 서포터가 받기</button>
          </form>
        </div>
      )}
    </div>
  );
}

/* ---------------- 판매자 관리 ---------------- */
function Admin({ st, setSt, reset }: { st: State; setSt: (f: (p: State) => State) => void; reset: () => void }) {
  const [sent, setSent] = useState("");
  const funnel = [
    { label: "펀딩 서포터", v: 1284 },
    { label: "자사몰 서포터 인증", v: st.members },
    { label: "자사몰 첫 구매", v: new Set(st.orders.filter((o) => o.type === "서포터가").map((o) => o.name + o.date)).size + 96 },
  ];
  const pre = st.orders.filter((o) => o.type === "예약" && o.status === "출고 대기");
  const days = Array.from({ length: 14 }, (_, i) => ymd(dayOffset(i - 13)));
  const sales = days.map((d) => st.orders.filter((o) => o.date === d));
  const max = Math.max(...sales.map((s) => s.reduce((a, o) => a + o.amount, 0)), 1);
  return (
    <div className="admin">
      <header className="admin-bar">
        <span className="wordmark small">
          오롯<span>판매자 관리</span>
        </span>
        <a href="#/shop">쇼핑몰 보기</a>
        <button className="linkish" onClick={reset}>
          데이터 초기화
        </button>
      </header>
      <div className="admin-grid">
        <section className="card span2">
          <h2>펀딩 서포터가 자사몰 고객이 되기까지</h2>
          <div className="funnel">
            {funnel.map((f, i) => (
              <div key={f.label} style={{ width: `${Math.max(18, (f.v / funnel[0].v) * 100)}%` }}>
                <b>{num(f.v)}명</b>
                <span>{f.label}</span>
                {i > 0 && <small>{Math.round((f.v / funnel[i - 1].v) * 100)}%</small>}
              </div>
            ))}
          </div>
        </section>
        <section className="card">
          <h2>재고</h2>
          {COLORS.map((c) => (
            <div key={c.id} className="stock-row">
              <i style={{ background: c.body }} />
              {c.name}
              <b className={st.stock[c.id] <= 0 ? "zero" : ""}>{st.stock[c.id]}대</b>
            </div>
          ))}
          <button className="btn small" onClick={() => setSt((p) => ({ ...p, stock: { ...p.stock, black: p.stock.black + 60 } }))}>
            매트 블랙 60대 입고
          </button>
        </section>
        <section className="card span2">
          <h2>최근 14일 매출</h2>
          <div className="mini-bars">
            {sales.map((s, i) => {
              const a = s.reduce((x, o) => x + o.amount, 0);
              const sup = s.filter((o) => o.type === "서포터가").reduce((x, o) => x + o.amount, 0);
              return (
                <div key={days[i]} title={won(a)}>
                  <span style={{ height: `${(a / max) * 100}%` }}>
                    <i style={{ height: `${a ? (sup / a) * 100 : 0}%` }} />
                  </span>
                  <small>{md(new Date(days[i] + "T00:00:00"))}</small>
                </div>
              );
            })}
          </div>
          <p className="legend">
            <i className="a" /> 서포터가 주문 <i className="b" /> 일반·예약 주문
          </p>
        </section>
        <section className="card">
          <h2>입고 알림 신청</h2>
          {COLORS.map((c) => {
            const list = st.alerts.filter((a) => a.color === c.id && !a.sent);
            return list.length ? (
              <div key={c.id} className="alert-row">
                <span>
                  {c.name} <b>{list.length}명</b> 대기
                </span>
                <button
                  className="btn small"
                  disabled={st.stock[c.id] <= 0}
                  onClick={() => {
                    setSt((p) => ({ ...p, alerts: p.alerts.map((a) => (a.color === c.id ? { ...a, sent: true } : a)) }));
                    setSent(`${c.name} 입고 알림 ${list.length}건을 보냈습니다`);
                  }}
                >
                  {st.stock[c.id] <= 0 ? "입고 후 보내기" : "입고 알림 보내기"}
                </button>
              </div>
            ) : null;
          })}
          {sent && <p className="ok">{sent}</p>}
        </section>
        <section className="card span3">
          <h2>
            주문 <small>예약 {pre.length}건은 {PREORDER_SHIP} 출고</small>
          </h2>
          <table>
            <thead>
              <tr>
                <th>주문번호</th>
                <th>날짜</th>
                <th>받는 분</th>
                <th>색상</th>
                <th>구분</th>
                <th className="r">금액</th>
                <th>상태</th>
              </tr>
            </thead>
            <tbody>
              {st.orders.slice(0, 18).map((o) => (
                <tr key={o.id}>
                  <td>{o.id}</td>
                  <td>{md(new Date(o.date + "T00:00:00"))}</td>
                  <td>{o.name}</td>
                  <td>
                    {COLORS.find((c) => c.id === o.color)!.name} × {o.qty}
                  </td>
                  <td>
                    <span className={`tag t-${o.type}`}>{o.type}</span>
                  </td>
                  <td className="r">{num(o.amount)}</td>
                  <td>{o.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
