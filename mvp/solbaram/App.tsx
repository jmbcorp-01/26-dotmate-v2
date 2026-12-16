import { useMemo, useState } from "react";
import { dayOffset, md, num, useHashRoute, useStored, wd, won, ymd } from "../shared/store";
import hero from "./img/hero.webp";
import berry from "./img/berry.webp";
import tofu from "./img/tofu.webp";
import straw from "./img/straw.webp";
import meju from "./img/meju.webp";
import room from "./img/room.webp";
import { PROGRAMS, ROOMS, roomPrice, roomTaken, seedBookings, usedSeats, type Booking, type Program } from "./data";

export default function App() {
  const [route, go] = useHashRoute("home");
  const [list, setList, reset] = useStored<Booking[]>("solbaram:bookings", seedBookings);
  const [seg, arg] = route.split("/");
  const add = (b: Omit<Booking, "id" | "status" | "createdAt">) => {
    const id = `S${1000 + list.length + Math.floor(Math.random() * 90)}`;
    setList((p) => [...p, { ...b, id, status: "대기", createdAt: ymd(dayOffset(0)) }]);
    go(`done/${id}`);
  };

  if (seg === "admin") return <Admin list={list} setList={setList} reset={reset} />;
  return (
    <div className="site">
      <header className="top">
        <a href="#/home" className="name">
          솔바람마을
        </a>
        <nav>
          <a href="#/home" className={seg === "home" || seg === "p" ? "on" : ""}>체험</a>
          <a href="#/stay" className={seg === "stay" ? "on" : ""}>숙박</a>
          <a href="#/check" className={seg === "check" || seg === "done" ? "on" : ""}>예약 확인</a>
        </nav>
      </header>
      <main className="app">
        {seg === "home" && <Home go={go} list={list} />}
        {seg === "p" && <ProgramPage p={PROGRAMS.find((x) => x.id === arg) ?? PROGRAMS[0]} list={list} add={add} go={go} />}
        {seg === "stay" && <Stay list={list} add={add} go={go} />}
        {seg === "check" && <Check list={list} setList={setList} go={go} />}
        {seg === "done" && <Done b={list.find((x) => x.id === arg)} go={go} />}
      </main>
      <footer className="foot">
        <p>솔바람마을 농촌체험휴양마을 · 예약 문의는 사무장이 오전 9시부터 오후 6시까지 받습니다.</p>
        <a href="#/admin">사무장 관리</a>
      </footer>
      <nav className="tabbar">
        <a href="#/home" className={seg === "home" || seg === "p" ? "on" : ""}>체험</a>
        <a href="#/stay" className={seg === "stay" ? "on" : ""}>숙박</a>
        <a href="#/check" className={seg === "check" || seg === "done" ? "on" : ""}>예약 확인</a>
      </nav>
    </div>
  );
}

const PHOTO: Record<Program["icon"], string> = { berry, tofu, straw, meju };

/* ---------- 홈 ---------- */
function Home({ go, list }: { go: (r: string) => void; list: Booking[] }) {
  const today = dayOffset(0);
  const week = Array.from({ length: 7 }, (_, i) => dayOffset(i));
  return (
    <>
      <header className="hero" style={{ backgroundImage: `url(${hero})` }}>
        <div className="hero-text">
          <h1>솔바람마을</h1>
          <p>
            {today.getMonth() + 1}월에는 하우스 딸기가 익고, 처마 밑에 메주를 겁니다. 체험과 민박을 여기서 바로 예약하세요.
          </p>
        </div>
      </header>
      <section className="pad">
        <h2>이번 주 남은 자리</h2>
        <div className="week">
          {week.map((d) => {
            const ds = ymd(d);
            const open = PROGRAMS.filter((p) => p.days.includes(d.getDay()));
            const left = open.reduce((s, p) => s + p.times.reduce((a, t) => a + Math.max(0, p.seats - usedSeats(list, p.id, ds, t)), 0), 0);
            return (
              <div key={ds} className={`day ${d.getDay() === 0 ? "sun" : d.getDay() === 6 ? "sat" : ""} ${open.length ? "" : "off"}`}>
                <small>{wd(d)}</small>
                <b>{d.getDate()}</b>
                <span>{open.length ? `${left}석` : "쉼"}</span>
              </div>
            );
          })}
        </div>
      </section>
      <section className="pad">
        <h2>체험 고르기</h2>
        <ul className="programs">
          {PROGRAMS.map((p) => (
            <li key={p.id}>
              <button onClick={() => go(`p/${p.id}`)}>
                <img src={PHOTO[p.icon]} alt="" />
                <b>{p.name}</b>
                <small>
                  {p.minutes}분 · 어른 {won(p.price)} · {p.season}
                </small>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section className="pad info">
        <img src={room} alt="황토방 내부" />
        <div>
          <h2>하룻밤 묵어 가세요</h2>
          <p>황토방, 별채, 단체용 사랑채가 있습니다. 체험 전날 들어오시면 아침 일찍 딸기 하우스에 갈 수 있어요.</p>
          <button className="cta" onClick={() => go("stay")}>
            숙박 예약
          </button>
        </div>
      </section>
    </>
  );
}

/* ---------- 체험 예약 ---------- */
function Counter({ label, sub, v, set, min = 0 }: { label: string; sub: string; v: number; set: (n: number) => void; min?: number }) {
  return (
    <div className="counter">
      <span>
        {label}
        <small>{sub}</small>
      </span>
      <button type="button" aria-label={`${label} 줄이기`} onClick={() => set(Math.max(min, v - 1))}>
        −
      </button>
      <b aria-live="polite">{v}</b>
      <button type="button" aria-label={`${label} 늘리기`} onClick={() => set(v + 1)}>
        +
      </button>
    </div>
  );
}

function ProgramPage({ p, list, add, go }: { p: Program; list: Booking[]; add: (b: Omit<Booking, "id" | "status" | "createdAt">) => void; go: (r: string) => void }) {
  const days = Array.from({ length: 21 }, (_, i) => dayOffset(i + 1)).filter((d) => p.days.includes(d.getDay()));
  const [date, setDate] = useState(ymd(days[0]));
  const [time, setTime] = useState("");
  const [adults, setAdults] = useState(2);
  const [kids, setKids] = useState(1);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [memo, setMemo] = useState("");
  const [err, setErr] = useState("");
  const total = adults * p.price + kids * p.kidPrice;
  const left = (t: string) => p.seats - usedSeats(list, p.id, date, t);

  return (
    <>
      <header className="p-head" style={{ backgroundImage: `url(${PHOTO[p.icon]})` }}>
        <button className="back" onClick={() => go("home")} aria-label="체험 목록으로">
          ‹ 체험 목록
        </button>
        <h1>{p.name}</h1>
      </header>
      <div className="p-body">
      <section className="pad">
        <p className="desc">{p.desc}</p>
        <dl className="facts">
          <dt>시간</dt>
          <dd>{p.minutes}분</dd>
          <dt>장소</dt>
          <dd>{p.place}</dd>
          <dt>준비물</dt>
          <dd>{p.bring}</dd>
          <dt>요금</dt>
          <dd>
            어른 {won(p.price)} · 어린이 {won(p.kidPrice)}
          </dd>
        </dl>
      </section>
      <form
        className="pad book"
        onSubmit={(e) => {
          e.preventDefault();
          if (!time) return setErr("시간을 골라 주세요.");
          if (adults + kids > left(time)) return setErr(`이 시간은 ${left(time)}명까지 예약할 수 있어요.`);
          if (name.trim().length < 2) return setErr("예약자 이름을 적어 주세요.");
          if (phone.replace(/\D/g, "").length < 10) return setErr("연락받을 휴대폰 번호를 적어 주세요.");
          add({ kind: "체험", item: p.id, date, time, adults, kids, name: name.trim(), phone, memo, amount: total });
        }}
      >
        <h2>날짜</h2>
        <div className="dates" role="radiogroup" aria-label="날짜">
          {days.map((d) => {
            const ds = ymd(d);
            const full = p.times.every((t) => p.seats - usedSeats(list, p.id, ds, t) <= 0);
            return (
              <button type="button" role="radio" aria-checked={date === ds} key={ds} disabled={full} className={date === ds ? "on" : ""} onClick={() => (setDate(ds), setTime(""), setErr(""))}>
                <small>{wd(d)}</small>
                <b>{md(d)}</b>
                {full && <em>마감</em>}
              </button>
            );
          })}
        </div>
        <h2>시간</h2>
        <div className="times">
          {p.times.map((t) => {
            const l = left(t);
            return (
              <button type="button" key={t} disabled={l <= 0} className={time === t ? "on" : ""} onClick={() => (setTime(t), setErr(""))}>
                <b>{t}</b>
                <small>{l <= 0 ? "마감" : `${l}석 남음`}</small>
              </button>
            );
          })}
        </div>
        <h2>인원</h2>
        <Counter label="어른" sub="중학생 이상" v={adults} set={setAdults} min={1} />
        <Counter label="어린이" sub="36개월 ~ 초등학생" v={kids} set={setKids} />
        <h2>예약자</h2>
        <label className="field">
          이름
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </label>
        <label className="field">
          휴대폰 번호
          <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="010-0000-0000" autoComplete="tel" />
        </label>
        <label className="field">
          단체명·요청 (선택)
          <input value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="예: ○○초 3학년, 알레르기 있음" />
        </label>
        {err && (
          <p className="err" role="alert">
            {err}
          </p>
        )}
        <div className="pay-bar">
          <span>
            합계 <b>{won(total)}</b>
            <small>요금은 체험 당일 현장에서 냅니다</small>
          </span>
          <button className="cta">예약 신청</button>
        </div>
      </form>
      </div>
    </>
  );
}

/* ---------- 숙박 ---------- */
function Stay({ list, add, go }: { list: Booking[]; add: (b: Omit<Booking, "id" | "status" | "createdAt">) => void; go: (r: string) => void }) {
  const days = Array.from({ length: 21 }, (_, i) => dayOffset(i + 1));
  const [date, setDate] = useState(ymd(days[0]));
  const [nights, setNights] = useState(1);
  const [room, setRoom] = useState("");
  const [people, setPeople] = useState(2);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [err, setErr] = useState("");
  const r = ROOMS.find((x) => x.id === room);
  return (
    <>
      <header className="sub-head plain">
        <h1>숙박 예약</h1>
      </header>
      <form
        className="pad book"
        onSubmit={(e) => {
          e.preventDefault();
          if (!r) return setErr("객실을 골라 주세요.");
          if (people > r.maxPeople) return setErr(`${r.name}은 ${r.maxPeople}명까지 묵을 수 있어요.`);
          if (name.trim().length < 2 || phone.replace(/\D/g, "").length < 10) return setErr("이름과 휴대폰 번호를 적어 주세요.");
          add({ kind: "숙박", item: r.id, date, nights, adults: people, kids: 0, name: name.trim(), phone, amount: roomPrice(r, date, nights) });
        }}
      >
        <h2>들어오는 날</h2>
        <div className="dates">
          {days.map((d) => (
            <button type="button" key={ymd(d)} className={date === ymd(d) ? "on" : ""} onClick={() => (setDate(ymd(d)), setRoom(""))}>
              <small>{wd(d)}</small>
              <b>{md(d)}</b>
            </button>
          ))}
        </div>
        <Counter label="몇 박" sub="최대 3박" v={nights} set={(n) => (setNights(Math.min(3, n)), setRoom(""))} min={1} />
        <h2>객실</h2>
        <ul className="rooms">
          {ROOMS.map((x) => {
            const taken = roomTaken(list, x.id, date, nights);
            return (
              <li key={x.id}>
                <button type="button" disabled={taken} className={room === x.id ? "on" : ""} onClick={() => (setRoom(x.id), setErr(""))}>
                  <span>
                    <b>{x.name}</b>
                    <small>
                      {x.people} · {x.note}
                    </small>
                  </span>
                  <em>{taken ? "예약 마감" : won(roomPrice(x, date, nights))}</em>
                </button>
              </li>
            );
          })}
        </ul>
        <Counter label="인원" sub="어린이 포함" v={people} set={setPeople} min={1} />
        <label className="field">
          이름
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          휴대폰 번호
          <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="010-0000-0000" />
        </label>
        {err && (
          <p className="err" role="alert">
            {err}
          </p>
        )}
        <div className="pay-bar">
          <span>
            합계 <b>{r ? won(roomPrice(r, date, nights)) : "-"}</b>
            <small>금·토요일 밤은 주말 요금</small>
          </span>
          <button className="cta">예약 신청</button>
        </div>
      </form>
      <p className="pad foot-link">
        체험도 함께 하시나요? <button className="link" onClick={() => go("home")}>체험 고르기</button>
      </p>
    </>
  );
}

/* ---------- 신청 완료 / 확인 ---------- */
const itemName = (b: Booking) => (b.kind === "체험" ? PROGRAMS.find((p) => p.id === b.item)?.name : ROOMS.find((r) => r.id === b.item)?.name) ?? b.item;
const when = (b: Booking) => {
  const d = new Date(b.date + "T00:00:00");
  return b.kind === "체험" ? `${md(d)}(${wd(d)}) ${b.time}` : `${md(d)}(${wd(d)}) 입실 · ${b.nights}박`;
};

function Done({ b, go }: { b?: Booking; go: (r: string) => void }) {
  if (!b) return <section className="pad">예약을 찾을 수 없어요.</section>;
  return (
    <section className="pad done">
      <div className="stamp" aria-hidden>
        신청
      </div>
      <h1>예약 신청을 받았어요</h1>
      <p>사무장이 확인한 뒤 {b.phone}로 확정 문자를 보내 드립니다. 보통 반나절 안에 연락드려요.</p>
      <Ticket b={b} />
      <button className="cta wide" onClick={() => go("home")}>
        처음으로
      </button>
    </section>
  );
}

function Ticket({ b }: { b: Booking }) {
  return (
    <dl className="ticket">
      <dt>예약 번호</dt>
      <dd>{b.id}</dd>
      <dt>{b.kind}</dt>
      <dd>{itemName(b)}</dd>
      <dt>일시</dt>
      <dd>{when(b)}</dd>
      <dt>인원</dt>
      <dd>
        {b.kind === "체험" ? `어른 ${b.adults} · 어린이 ${b.kids}` : `${b.adults}명`}
      </dd>
      <dt>요금</dt>
      <dd>{won(b.amount)}</dd>
      <dt>상태</dt>
      <dd className={`s-${b.status}`}>{b.status === "대기" ? "확인 중" : b.status}</dd>
    </dl>
  );
}

function Check({ list, setList, go }: { list: Booking[]; setList: (f: (p: Booking[]) => Booking[]) => void; go: (r: string) => void }) {
  const [phone, setPhone] = useState("");
  const [q, setQ] = useState("");
  const mine = q ? list.filter((b) => b.phone.replace(/\D/g, "").endsWith(q) && b.date >= ymd(dayOffset(0))) : [];
  return (
    <>
      <header className="sub-head plain">
        <h1>예약 확인</h1>
      </header>
      <form
        className="pad book"
        onSubmit={(e) => {
          e.preventDefault();
          setQ(phone.replace(/\D/g, "").slice(-4));
        }}
      >
        <label className="field">
          휴대폰 번호 뒤 4자리
          <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="numeric" maxLength={4} placeholder="0000" />
        </label>
        <button className="cta wide">내 예약 찾기</button>
      </form>
      {q && (
        <section className="pad">
          {!mine.length && (
            <p className="muted">
              {q}로 끝나는 번호의 예약이 없어요. <button className="link" onClick={() => go("home")}>체험 예약하기</button>
            </p>
          )}
          {mine.map((b) => (
            <div key={b.id} className="mine">
              <Ticket b={b} />
              {b.status !== "취소" && (
                <button className="link danger" onClick={() => setList((p) => p.map((x) => (x.id === b.id ? { ...x, status: "취소" } : x)))}>
                  이 예약 취소하기
                </button>
              )}
            </div>
          ))}
        </section>
      )}
    </>
  );
}

/* ---------- 사무장 관리 ---------- */
function Admin({ list, setList, reset }: { list: Booking[]; setList: (f: (p: Booking[]) => Booking[]) => void; reset: () => void }) {
  const days = Array.from({ length: 14 }, (_, i) => dayOffset(i));
  const [date, setDate] = useState(ymd(days[0]));
  const [copied, setCopied] = useState("");
  const pending = list.filter((b) => b.status === "대기" && b.date >= ymd(dayOffset(0))).sort((a, b) => a.date.localeCompare(b.date));
  const dayList = useMemo(() => list.filter((b) => b.date === date && b.status !== "취소"), [list, date]);
  const set = (id: string, status: Booking["status"]) => setList((p) => p.map((x) => (x.id === id ? { ...x, status } : x)));
  const msg = (b: Booking) =>
    `[솔바람마을] ${b.name}님, ${when(b)} ${itemName(b)} 예약이 확정되었습니다. 인원 ${b.adults + b.kids}명, 요금 ${won(b.amount)}(현장 결제).`;
  const people = dayList.reduce((s, b) => s + b.adults + b.kids, 0);

  return (
    <div className="admin">
      <header className="admin-head">
        <div>
          <b>솔바람마을</b> 예약 관리
        </div>
        <a href="#/home">손님 화면 보기</a>
        <button className="link" onClick={reset}>
          데이터 초기화
        </button>
      </header>
      <div className="admin-body">
        <section className="col">
          <h2>
            확인 기다리는 예약 <em>{pending.length}</em>
          </h2>
          <ul className="pend">
            {pending.slice(0, 12).map((b) => (
              <li key={b.id}>
                <div>
                  <b>
                    {b.name} · {b.adults + b.kids}명
                  </b>
                  <span>
                    {itemName(b)} · {when(b)}
                  </span>
                  {b.memo && <small>{b.memo}</small>}
                </div>
                <div className="btns">
                  <button
                    className="ok"
                    onClick={() => {
                      set(b.id, "확정");
                      navigator.clipboard?.writeText(msg(b)).catch(() => {});
                      setCopied(b.id);
                    }}
                  >
                    확정
                  </button>
                  <button onClick={() => set(b.id, "취소")}>거절</button>
                </div>
              </li>
            ))}
            {!pending.length && <li className="muted">새로 들어온 예약을 모두 확인했어요.</li>}
          </ul>
          {copied && <p className="copied">확정 안내 문자를 복사했어요. 문자 앱에 붙여 넣어 보내세요.</p>}
        </section>
        <section className="col wide">
          <div className="day-tabs">
            {days.map((d) => (
              <button key={ymd(d)} className={date === ymd(d) ? "on" : ""} onClick={() => setDate(ymd(d))}>
                {md(d)}
                <small>{wd(d)}</small>
              </button>
            ))}
          </div>
          <div className="sheet-head">
            <h2>
              {md(new Date(date + "T00:00:00"))}({wd(new Date(date + "T00:00:00"))}) 명단 · 총 {num(people)}명
            </h2>
            <button onClick={() => print()}>명단 인쇄</button>
          </div>
          {PROGRAMS.filter((p) => p.days.includes(new Date(date + "T00:00:00").getDay())).map((p) =>
            p.times.map((t) => {
              const rows = dayList.filter((b) => b.kind === "체험" && b.item === p.id && b.time === t);
              const used = rows.reduce((s, b) => s + b.adults + b.kids, 0);
              return (
                <div key={p.id + t} className="slot">
                  <div className="slot-h">
                    <b>
                      {t} {p.short}
                    </b>
                    <span className="fill">
                      <span style={{ width: `${(used / p.seats) * 100}%` }} />
                    </span>
                    <small>
                      {used}/{p.seats}명
                    </small>
                  </div>
                  {rows.length ? (
                    <table>
                      <tbody>
                        {rows.map((b) => (
                          <tr key={b.id}>
                            <td>{b.name}</td>
                            <td>
                              어른 {b.adults} · 어린이 {b.kids}
                            </td>
                            <td>{b.phone}</td>
                            <td className="memo">{b.memo}</td>
                            <td className={`s-${b.status}`}>{b.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="muted">예약 없음</p>
                  )}
                </div>
              );
            }),
          )}
          <div className="slot">
            <div className="slot-h">
              <b>숙박</b>
            </div>
            <table>
              <tbody>
                {ROOMS.map((r) => {
                  const b = list.find((x) => x.kind === "숙박" && x.item === r.id && x.status !== "취소" && roomTaken([x], r.id, date, 1));
                  return (
                    <tr key={r.id}>
                      <td>{r.name}</td>
                      <td>{b ? `${b.name} · ${b.adults}명` : "빈 방"}</td>
                      <td>{b?.phone ?? ""}</td>
                      <td />
                      <td className={b ? `s-${b.status}` : ""}>{b?.status ?? ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
