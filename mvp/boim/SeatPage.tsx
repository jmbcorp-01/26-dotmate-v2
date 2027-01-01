import { useMemo, useState } from "react";
import { ArrowLeft, Check, Ruler, MoveVertical, Eye, X } from "lucide-react";
import type { Ctx } from "./App";
import { CANCEL_RULES, ME, perfsOf, seatsFor, showById, soloSeats, VIEW_LABEL, type Grade, type Seat } from "./data";
import { mdw, Photo, ViewDot, won } from "./parts";
import SeatView from "./SeatView";
import { repeatInfo } from "./ShowPage";

const GRADE_FILL: Record<Grade, string> = { VIP: "#141414", R: "#5b5750", S: "#9a958b", A: "#c9c4ba" };
const seatName = (s: Seat) => `${s.floor}층 ${s.block}구역 ${s.row}열 ${s.no}번`;

export default function SeatPage({ ctx, perfId }: { ctx: Ctx; perfId: string }) {
  const showId = perfId.split("-")[0];
  const show = showById(showId);
  const perf = useMemo(() => perfsOf(show).find((p) => p.id === perfId) ?? perfsOf(show)[0], [show, perfId]);
  const seats = useMemo(() => seatsFor(perf.id), [perf.id]);
  const solo = useMemo(() => soloSeats(seats), [seats]);
  const [floor, setFloor] = useState<1 | 2>(1);
  const [mode, setMode] = useState<"view" | "grade">("view");
  const [onlySolo, setOnlySolo] = useState(false);
  const [onlyClear, setOnlyClear] = useState(false);
  const [hover, setHover] = useState<Seat | null>(null);
  const [picked, setPicked] = useState<Seat[]>([]);
  const [checkout, setCheckout] = useState(false);

  const fallback = seats.find((s) => s.floor === 1 && s.row === 12 && s.no === 16)!;
  const focus = hover ?? picked[picked.length - 1] ?? fallback;
  const floorSeats = seats.filter((s) => s.floor === floor);
  const vip = seats.filter((s) => s.grade === "VIP");
  const vipPartial = vip.filter((s) => s.view !== "clear").length;

  const toggle = (s: Seat) => {
    if (s.sold) return;
    setPicked((p) => (p.some((x) => x.id === s.id) ? p.filter((x) => x.id !== s.id) : [...p, s].slice(-2)));
  };
  const dimmed = (s: Seat) => (onlySolo && !solo.has(s.id)) || (onlyClear && s.view !== "clear");

  return (
    <div className="mx-auto max-w-[1240px] px-5 md:px-8">
      {/* 회차 정보 */}
      <div className="pt-6 pb-5 flex flex-wrap items-center gap-x-6 gap-y-3 border-b rule">
        <button onClick={() => ctx.go(`show/${show.id}`)} className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center hover:bg-line-2">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="serif font-semibold text-[24px] leading-tight">{show.title}</h1>
          <p className="text-[14px] text-ink-2 num mt-0.5">
            {mdw(perf.date)} {perf.time} · {show.venue} {show.hall}
            {perf.cast.length > 0 && <span className="text-ink-3"> · {perf.cast.join(", ")}</span>}
          </p>
        </div>
        <ol className="ml-auto flex items-center gap-2 text-[13px]">
          <li className="flex items-center gap-1.5 font-semibold"><span className="w-5 h-5 rounded-full bg-ink text-white flex items-center justify-center text-[11px]">1</span>좌석</li>
          <li className="w-6 h-px bg-line" />
          <li className={`flex items-center gap-1.5 ${checkout ? "font-semibold" : "text-ink-3"}`}><span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] ${checkout ? "bg-ink text-white" : "border border-line"}`}>2</span>결제</li>
        </ol>
      </div>

      <div className="mt-6 grid lg:grid-cols-[1fr_400px] gap-8 items-start">
        {/* 좌석도 */}
        <section>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex p-1 rounded-full bg-line-2">
              {([1, 2] as const).map((f) => (
                <button key={f} onClick={() => setFloor(f)} className={`h-8 px-4 rounded-full text-sm ${floor === f ? "bg-sheet font-semibold shadow-sm" : "text-ink-2"}`}>
                  {f}층
                </button>
              ))}
            </div>
            <div className="flex p-1 rounded-full bg-line-2">
              {(
                [
                  ["view", "시야로 보기"],
                  ["grade", "가격 등급으로 보기"],
                ] as const
              ).map(([k, l]) => (
                <button key={k} onClick={() => setMode(k)} className={`h-8 px-4 rounded-full text-sm ${mode === k ? "bg-sheet font-semibold shadow-sm" : "text-ink-2"}`}>
                  {l}
                </button>
              ))}
            </div>
            <span className="w-px h-6 bg-line mx-1 hidden sm:block" />
            <Chip on={onlySolo} set={setOnlySolo}>혼자 보기 좋은 자리 <span className="num opacity-60">{solo.size}</span></Chip>
            <Chip on={onlyClear} set={setOnlyClear}>트인 시야만</Chip>
          </div>

          <div className="mt-4 bg-sheet hairline rounded-md p-4 md:p-6">
            <svg viewBox={`0 0 1000 ${floor === 1 ? 600 : 330}`} className="w-full select-none">
              {/* 무대 */}
              <path d="M300 18 H700 L680 58 H320 Z" fill="#141414" />
              <text x="500" y="44" textAnchor="middle" fill="#fff" fontSize="15" letterSpacing="6">STAGE</text>
              {floor === 2 && <text x="500" y="82" textAnchor="middle" fill="#8b877f" fontSize="13">2층 난간 ─ 1층 객석 위</text>}
              {floorSeats.map((s) => {
                const sel = picked.some((p) => p.id === s.id);
                const dim = dimmed(s);
                const r = 8.4;
                let el;
                if (s.sold) el = <circle r={4.2} fill="#e3dfd6" />;
                else if (sel) el = <circle r={r + 1.5} fill="#c63d1d" />;
                else if (mode === "grade") el = <circle r={r} fill={GRADE_FILL[s.grade]} />;
                else if (s.view === "clear") el = <circle r={r} fill="#141414" />;
                else if (s.view === "partial") el = <circle r={r - 0.9} fill="#fff" stroke="#141414" strokeWidth={1.8} />;
                else el = <circle r={r} fill="#b4afa5" />;
                return (
                  <g
                    key={s.id}
                    data-seat={s.id}
                    transform={`translate(${s.x} ${s.y})`}
                    opacity={dim && !s.sold ? 0.14 : 1}
                    onMouseEnter={() => !s.sold && setHover(s)}
                    onMouseLeave={() => setHover(null)}
                    onClick={() => toggle(s)}
                    className={s.sold ? "" : "cursor-pointer"}
                  >
                    {el}
                    {onlySolo && solo.has(s.id) && !sel && <circle r={12.5} fill="none" stroke="#c63d1d" strokeWidth={1.6} />}
                    {sel && <path d="M-3.6 0.2 L-1 2.8 L3.8 -2.6" stroke="#fff" strokeWidth="2" fill="none" />}
                  </g>
                );
              })}
              {/* 열 번호 */}
              {[...new Set(floorSeats.map((s) => s.row))].map((row) => {
                const first = floorSeats.find((s) => s.row === row && s.block === "A")!;
                return (
                  <text key={row} x={first.x - 26} y={first.y + 4} fontSize="11" fill="#8b877f" textAnchor="end" className="num">
                    {row}
                  </text>
                );
              })}
            </svg>

            <div className="mt-4 pt-4 border-t rule flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-ink-2">
              {mode === "view" ? (
                <>
                  <span className="flex items-center gap-1.5"><ViewDot view="clear" />트인 시야</span>
                  <span className="flex items-center gap-1.5"><ViewDot view="partial" />일부 가림</span>
                  <span className="flex items-center gap-1.5"><ViewDot view="side" />측면 제한</span>
                </>
              ) : (
                (Object.keys(GRADE_FILL) as Grade[]).filter((g) => show.prices[g]).map((g) => (
                  <span key={g} className="flex items-center gap-1.5 num">
                    <svg width="12" height="12"><circle cx="6" cy="6" r="5" fill={GRADE_FILL[g]} /></svg>
                    {g}석 {won(show.prices[g]!)}
                  </span>
                ))
              )}
              <span className="flex items-center gap-1.5"><svg width="12" height="12"><circle cx="6" cy="6" r="3" fill="#e3dfd6" /></svg>예매 완료</span>
            </div>
          </div>
          <p className="mt-4 text-[13px] text-ink-2 leading-relaxed">
            이 공연장 VIP석 <span className="num font-semibold text-ink">{vip.length}</span>석 중 <span className="num font-semibold text-ink">{vipPartial}</span>석은
            단차 없는 평지 열이거나 끝자리라 <b className="font-semibold text-ink">일부 가림·측면 제한</b>으로 표시했어요. 가격은 같아도 보이는 정도는 다를 수 있어요.
          </p>
        </section>

        {/* 시야 미리보기 */}
        <aside className="lg:sticky lg:top-24 space-y-4">
          <div className="bg-sheet hairline rounded-md overflow-hidden">
            <SeatView seat={focus} />
            <div className="p-5">
              <div className="flex items-center justify-between">
                <p className="eyebrow">{hover ? "이 자리에서 보이는 무대" : picked.length ? "고른 자리에서 보이는 무대" : "좌석에 올려 보세요"}</p>
                <span className="flex items-center gap-1.5 text-[13px] font-medium"><ViewDot view={focus.view} />{VIEW_LABEL[focus.view]}</span>
              </div>
              <p className="mt-2 text-[19px] font-semibold num">{seatName(focus)}</p>
              <p className="text-[14px] text-ink-2 num">{focus.grade}석 · {won(show.prices[focus.grade] ?? 0)}</p>
              <div className="mt-4 grid grid-cols-2 gap-px bg-line rounded overflow-hidden text-[13px]">
                <Fact icon={<Ruler size={14} />} k="무대까지" v={`${focus.dist.toFixed(1)}m`} />
                <Fact icon={<MoveVertical size={14} />} k="앞줄보다" v={focus.rise ? `${focus.rise}cm 높음` : "같은 높이"} />
              </div>
              <ul className="mt-4 space-y-2 text-[14px] leading-relaxed">
                {focus.reasons.map((r) => (
                  <li key={r} className="flex gap-2"><Eye size={15} className="mt-[3px] shrink-0 text-ink-3" />{r}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="bg-sheet hairline rounded-md p-5">
            <div className="flex items-baseline justify-between">
              <p className="font-semibold">고른 좌석</p>
              <p className="text-[12px] text-ink-3">한 번에 2석까지</p>
            </div>
            {picked.length === 0 ? (
              <p className="mt-3 text-[14px] text-ink-3">좌석도를 눌러 자리를 고르세요.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {picked.map((s) => (
                  <li key={s.id} className="flex items-center gap-2 text-[14px] num">
                    <ViewDot view={s.view} />
                    <span>{seatName(s)}</span>
                    <span className="ml-auto text-ink-2">{won(show.prices[s.grade] ?? 0)}</span>
                    <button onClick={() => toggle(s)} className="text-ink-3 hover:text-ink"><X size={15} /></button>
                  </li>
                ))}
              </ul>
            )}
            <button
              disabled={!picked.length}
              onClick={() => setCheckout(true)}
              className="mt-5 w-full h-12 rounded-full bg-ink text-white font-medium disabled:bg-line disabled:text-ink-3"
            >
              {picked.length ? `${picked.length}석 결제하기` : "좌석을 골라 주세요"}
            </button>
          </div>
        </aside>
      </div>

      {checkout && <Checkout ctx={ctx} show={show} perf={perf} seats={picked} onClose={() => setCheckout(false)} />}
    </div>
  );
}

function Chip({ on, set, children }: { on: boolean; set: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <button onClick={() => set(!on)} className={`h-10 px-4 rounded-full text-sm border flex items-center gap-1.5 ${on ? "bg-ink text-white border-ink" : "bg-sheet border-line text-ink-2 hover:border-ink-3"}`}>
      {on && <Check size={14} />}
      {children}
    </button>
  );
}

function Fact({ icon, k, v }: { icon: React.ReactNode; k: string; v: string }) {
  return (
    <div className="bg-paper/60 px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-ink-3">{icon}{k}</div>
      <div className="font-semibold num mt-0.5">{v}</div>
    </div>
  );
}

function Checkout({ ctx, show, perf, seats, onClose }: { ctx: Ctx; show: ReturnType<typeof showById>; perf: ReturnType<typeof perfsOf>[number]; seats: Seat[]; onClose: () => void }) {
  const [pay, setPay] = useState("카드");
  const [agree, setAgree] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const { seen, rate } = show.repeatDiscount ? repeatInfo(show.id) : { seen: 0, rate: 0 };
  const base = seats.reduce((a, s) => a + (show.prices[s.grade] ?? 0), 0);
  const firstPrice = show.prices[seats[0].grade] ?? 0;
  const discount = rate ? Math.round((firstPrice * rate) / 100) * 100 : 0; // 재관람 할인은 본인 1매
  const fee = 2000 * seats.length;
  const total = base - discount + fee;

  const submit = () => {
    const id = `T-${String(Date.now()).slice(-6)}`;
    ctx.setTickets((t) => [
      { id, show: show.id, perf: perf.id, date: perf.date.toISOString(), time: perf.time, seats: seats.map(seatName), cast: perf.cast, price: total, holder: ME.name, status: "ready" },
      ...t,
    ]);
    setDone(id);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <div className="w-full max-w-[520px] h-full bg-paper overflow-y-auto rise" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-paper/95 backdrop-blur px-7 h-16 flex items-center border-b rule">
          <p className="font-semibold">{done ? "예매 완료" : "결제"}</p>
          <button onClick={onClose} className="ml-auto w-9 h-9 rounded-full hover:bg-line-2 flex items-center justify-center"><X size={18} /></button>
        </div>

        {done ? (
          <div className="px-7 py-10">
            <div className="w-12 h-12 rounded-full bg-ink text-white flex items-center justify-center"><Check size={22} /></div>
            <h2 className="serif font-semibold text-[30px] mt-6 leading-snug">{show.title}<br />{mdw(perf.date)} {perf.time}</h2>
            <p className="mt-4 text-ink-2 leading-relaxed">
              {seats.map(seatName).join(", ")}
              <br />예매번호 <span className="num text-ink">{done}</span>
            </p>
            <p className="mt-6 text-[14px] text-ink-2 leading-relaxed p-4 bg-sheet hairline rounded-md">
              입장 QR은 공연 3시간 전에 앱에서 열려요. 공연 하루 전에 다시 알려 드릴게요.
            </p>
            <div className="mt-8 grid grid-cols-2 gap-3">
              <button onClick={() => ctx.go("app")} className="h-12 rounded-full bg-ink text-white font-medium">앱에서 티켓 보기</button>
              <button onClick={() => ctx.go("my")} className="h-12 rounded-full border border-line bg-sheet font-medium">내 티켓</button>
            </div>
          </div>
        ) : (
          <div className="px-7 py-7 space-y-8">
            <div className="flex gap-4">
              <div className="w-20 aspect-[3/4] rounded-[3px] overflow-hidden shrink-0"><Photo src={show.img} /></div>
              <div className="text-[14px]">
                <p className="serif font-semibold text-[20px]">{show.title}</p>
                <p className="text-ink-2 num mt-1">{mdw(perf.date)} {perf.time} · {show.hall}</p>
                {perf.cast.length > 0 && <p className="text-ink-3">{perf.cast.join(", ")}</p>}
                <ul className="mt-2 space-y-1">
                  {seats.map((s) => (
                    <li key={s.id} className="flex items-center gap-1.5 num"><ViewDot view={s.view} size={10} />{seatName(s)} · {VIEW_LABEL[s.view]}</li>
                  ))}
                </ul>
              </div>
            </div>

            <section>
              <p className="eyebrow">티켓 받는 사람</p>
              <div className="mt-2 p-4 bg-sheet hairline rounded-md text-[14px] leading-relaxed">
                <p className="font-semibold">{ME.name} <span className="font-normal text-ink-3 num">{ME.phone} · 본인 인증 완료</span></p>
                <p className="text-ink-2 mt-1">티켓은 이 이름으로 발권돼요. 함께 가는 분에게는 앱에서 <b className="font-semibold text-ink">정가 양도</b>로만 보낼 수 있고, 웃돈을 붙여 넘길 수 없어요.</p>
              </div>
            </section>

            <section>
              <p className="eyebrow">결제 금액</p>
              <dl className="mt-2 text-[15px] num">
                <Row k={`티켓 ${seats.length}매`} v={won(base)} />
                {discount > 0 && <Row k={`재관람 할인 ${Math.round(rate * 100)}% (${seen + 1}회차, 본인 1매)`} v={`−${won(discount)}`} red />}
                <Row k="예매 수수료" v={won(fee)} />
                <div className="flex justify-between pt-3 mt-3 border-t border-ink text-[18px] font-semibold">
                  <dt>합계</dt>
                  <dd>{won(total)}</dd>
                </div>
              </dl>
            </section>

            <section>
              <p className="eyebrow">결제 수단</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {["카드", "간편결제", "계좌이체"].map((p) => (
                  <button key={p} onClick={() => setPay(p)} className={`h-12 rounded-md text-sm border ${pay === p ? "border-ink bg-sheet font-semibold" : "border-line text-ink-2"}`}>{p}</button>
                ))}
              </div>
            </section>

            <section>
              <p className="eyebrow">취소 수수료</p>
              <table className="mt-2 w-full text-[13px]">
                <tbody>
                  {CANCEL_RULES.map((r) => (
                    <tr key={r.when} className="border-b rule">
                      <td className="py-2 text-ink-2">{r.when}</td>
                      <td className="py-2 text-right">{r.fee}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-[12px] text-ink-3">관람 당일에는 취소할 수 없어요. 예매 당일 밤 12시까지는 수수료 없이 취소돼요.</p>
            </section>

            <label className="flex items-start gap-3 text-[14px] cursor-pointer">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 accent-[#141414] w-4 h-4" />
              <span>좌석 시야 안내와 취소 수수료를 확인했어요.</span>
            </label>

            <button disabled={!agree} onClick={submit} className="w-full h-14 rounded-full bg-ink text-white font-semibold text-[16px] disabled:bg-line disabled:text-ink-3 num">
              {won(total)} 결제하기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ k, v, red }: { k: string; v: string; red?: boolean }) {
  return (
    <div className="flex justify-between py-1.5">
      <dt className="text-ink-2">{k}</dt>
      <dd className={red ? "text-red" : ""}>{v}</dd>
    </div>
  );
}
