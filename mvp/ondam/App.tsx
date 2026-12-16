import { useState } from "react";
import { dayOffset, md, useHashRoute, useStored, wd, ymd } from "../shared/store";
import {
  CONSULT_TIMES,
  ME,
  RESIDENTS,
  seedConsults,
  seedEntries,
  seedVisits,
  VISIT_ROOMS,
  VISIT_TIMES,
  type Consult,
  type Entry,
  type Kind,
  type Visit,
} from "./data";

type Set<T> = (f: (p: T) => T) => void;

export default function App() {
  const [route, go] = useHashRoute("home");
  const [entries, setEntries, r1] = useStored<Entry[]>("ondam:entries", seedEntries);
  const [visits, setVisits, r2] = useStored<Visit[]>("ondam:visits", seedVisits);
  const [consults, setConsults, r3] = useStored<Consult[]>("ondam:consults", seedConsults);
  const [seg, sub] = route.split("/");
  const reset = () => (r1(), r2(), r3());
  const switcher = (
    <nav className="views" aria-label="화면 바꾸기">
      <a href="#/home" className={seg === "home" ? "on" : ""}>입소 상담 예약</a>
      <a href="#/family" className={seg === "family" ? "on" : ""}>보호자 앱</a>
      <a href="#/staff" className={seg === "staff" ? "on" : ""}>직원 기록</a>
    </nav>
  );
  return (
    <>
      {switcher}
      {seg === "home" && <Home consults={consults} setConsults={setConsults} go={go} />}
      {seg === "family" && <Family tab={sub || "today"} entries={entries} visits={visits} setVisits={setVisits} go={go} />}
      {seg === "staff" && <Staff tab={sub || "record"} entries={entries} setEntries={setEntries} consults={consults} setConsults={setConsults} visits={visits} reset={reset} go={go} />}
    </>
  );
}

/* ================= 입소 상담 예약 (웹) ================= */
function Home({ consults, setConsults, go }: { consults: Consult[]; setConsults: Set<Consult[]>; go: (r: string) => void }) {
  const days = Array.from({ length: 10 }, (_, i) => dayOffset(i + 1)).filter((d) => d.getDay() !== 0);
  const [date, setDate] = useState(ymd(days[0]));
  const [time, setTime] = useState("");
  const [f, setF] = useState({ name: "", phone: "", relation: "딸", grade: "3등급", note: "" });
  const [done, setDone] = useState<Consult | null>(null);
  const [err, setErr] = useState("");
  const taken = (t: string) => consults.some((c) => c.date === date && c.time === t && c.status !== "상담 완료");
  return (
    <div className="web">
      <header className="web-head">
        <span className="logo">
          온담<small>레지던스</small>
        </span>
        <a href="#consult">상담 예약</a>
      </header>
      <section className="lead-wrap">
      <section className="lead">
        <h1>
          부모님의 하루를,
          <br />
          매일 보여 드립니다.
        </h1>
        <p>
          온담 레지던스는 정원 80명의 노인요양시설입니다. 식사, 건강, 활동 기록과 사진을 보호자 앱으로 하루 세 번 이상 전해 드립니다.
        </p>
        <div className="lead-actions">
          <a className="btn-dark" href="#consult">입소 상담 예약</a>
          <button className="btn-line" onClick={() => go("family")}>
            보호자 앱 둘러보기
          </button>
        </div>
      </section>
      <aside className="lead-card" aria-label="보호자 앱 알림 예시">
        <div className="note-card">
          <small>온담 레지던스 · 10:30</small>
          <b>어머님이 수채화 교실에 참여하셨어요</b>
          <Photo k="art" />
          <p>창밖 소나무를 그리셨어요. 색을 고르실 때 오래 고민하셨습니다.</p>
        </div>
        <div className="note-card small">
          <small>12:10</small>
          <b>점심 식사를 다 드셨어요</b>
        </div>
        <div className="note-card small">
          <small>09:30</small>
          <b>혈압 126/78 · 체온 36.5°</b>
        </div>
      </aside>
      </section>
      <section className="pillars">
        <div>
          <h3>보호자 앱</h3>
          <p>식사량, 약 복용, 혈압·체온, 프로그램 사진을 기록하는 즉시 받아 보십니다.</p>
        </div>
        <div>
          <h3>1인실 · 2인실</h3>
          <p>층마다 간호사실과 가족 면회실을 두었고, 모든 방에 개별 화장실이 있습니다.</p>
        </div>
        <div>
          <h3>면회 예약</h3>
          <p>앱에서 면회실과 시간을 골라 예약하고, 도착하시면 바로 안내받습니다.</p>
        </div>
      </section>
      <section className="consult" id="consult">
        {done ? (
          <div className="consult-done">
            <h2>상담 예약을 받았습니다</h2>
            <p>
              {md(new Date(done.date + "T00:00:00"))}({wd(new Date(done.date + "T00:00:00"))}) {done.time}, 1층 상담실에서 뵙겠습니다. 하루 전에 {done.phone}로 안내 문자를 드립니다.
            </p>
            <button className="btn-line" onClick={() => setDone(null)}>
              다른 시간 예약하기
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!time) return setErr("상담 시간을 골라 주세요.");
              if (f.name.trim().length < 2 || f.phone.replace(/\D/g, "").length < 10) return setErr("보호자 이름과 연락처를 적어 주세요.");
              const c: Consult = { id: `c${Date.now()}`, date, time, ...f, status: "새 신청" };
              setConsults((p) => [...p, c]);
              setDone(c);
              setTime("");
            }}
          >
            <h2>입소 상담 예약</h2>
            <p className="muted">상담은 40분 정도 걸리며, 상담 뒤 생활 공간을 함께 둘러봅니다.</p>
            <div className="row-label">날짜</div>
            <div className="chips">
              {days.map((d) => (
                <button type="button" key={ymd(d)} className={date === ymd(d) ? "on" : ""} onClick={() => (setDate(ymd(d)), setTime(""))}>
                  {md(d)} <small>{wd(d)}</small>
                </button>
              ))}
            </div>
            <div className="row-label">시간</div>
            <div className="chips">
              {CONSULT_TIMES.map((t) => (
                <button type="button" key={t} disabled={taken(t)} className={time === t ? "on" : ""} onClick={() => (setTime(t), setErr(""))}>
                  {t}
                  {taken(t) && <small> 예약됨</small>}
                </button>
              ))}
            </div>
            <div className="grid2">
              <label>
                보호자 이름
                <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
              </label>
              <label>
                연락처
                <input value={f.phone} inputMode="tel" placeholder="010-0000-0000" onChange={(e) => setF({ ...f, phone: e.target.value })} />
              </label>
              <label>
                어르신과의 관계
                <select value={f.relation} onChange={(e) => setF({ ...f, relation: e.target.value })}>
                  {["딸", "아들", "며느리", "사위", "배우자", "손자녀", "기타"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                장기요양 등급
                <select value={f.grade} onChange={(e) => setF({ ...f, grade: e.target.value })}>
                  {["1등급", "2등급", "3등급", "4등급", "5등급", "인지지원등급", "등급 신청 중"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="full">
              어르신 상태나 궁금한 점 (선택)
              <textarea rows={3} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
            </label>
            {err && (
              <p className="err" role="alert">
                {err}
              </p>
            )}
            <button className="btn-dark">상담 예약하기</button>
          </form>
        )}
      </section>
      <footer className="web-foot">온담 레지던스 · 노인요양시설 · 상담 평일·토요일 오전 10시 ~ 오후 5시</footer>
    </div>
  );
}

/* ================= 보호자 앱 ================= */
const KIND_COLOR: Record<Kind, string> = { 식사: "#B08D57", 투약: "#6F8F8A", 활동: "#1E3B36", 건강: "#8A5A6B", 메모: "#4F6D8F" };

function Photo({ k }: { k: NonNullable<Entry["photo"]> }) {
  const art: Record<string, React.ReactNode> = {
    garden: (
      <>
        <rect width="320" height="180" fill="#DCE5DA" />
        <path d="M120 180 l12 -60 h56 l12 60z" fill="#9C6B4E" />
        <path d="M160 120 C150 90 120 80 110 60 C140 66 156 86 160 120 C164 86 180 62 214 58 C200 82 170 92 160 120" fill="#4E7A5A" />
        <circle cx="160" cy="58" r="12" fill="#E9B44C" />
      </>
    ),
    art: (
      <>
        <rect width="320" height="180" fill="#EAE6DF" />
        <rect x="70" y="30" width="180" height="120" fill="#fff" stroke="#C9C2B4" />
        <path d="M90 130 C120 80 150 120 180 70 C200 100 220 90 230 130z" fill="#7FA08C" opacity=".8" />
        <circle cx="200" cy="60" r="12" fill="#E2A65B" opacity=".8" />
      </>
    ),
    music: (
      <>
        <rect width="320" height="180" fill="#E5E1EA" />
        <path d="M130 50 v70 a14 14 0 1 1 -8 -12 V60 l70 -14 v62 a14 14 0 1 1 -8 -12 V54z" fill="#5B4A6B" />
      </>
    ),
    exercise: (
      <>
        <rect width="320" height="180" fill="#DDE6EA" />
        <circle cx="160" cy="52" r="14" fill="#2F4F5A" />
        <path d="M160 68 v44 M130 82 l30 10 l30 -10 M146 150 l14 -38 l14 38" stroke="#2F4F5A" strokeWidth="8" strokeLinecap="round" fill="none" />
      </>
    ),
    tea: (
      <>
        <rect width="320" height="180" fill="#EFE7DA" />
        <path d="M110 80 h90 v30 a45 45 0 0 1 -90 0z" fill="#fff" stroke="#B08D57" strokeWidth="3" />
        <path d="M200 90 a14 14 0 0 1 0 28" stroke="#B08D57" strokeWidth="3" fill="none" />
        <ellipse cx="155" cy="80" rx="45" ry="7" fill="#E3B04B" />
        <path d="M140 60 c-6 -8 6 -12 0 -22 M165 60 c-6 -8 6 -12 0 -22" stroke="#B9AC98" strokeWidth="2" fill="none" />
      </>
    ),
  };
  return (
    <svg className="photo" viewBox="0 0 320 180" role="img" aria-label="활동 사진">
      {art[k]}
    </svg>
  );
}

function Family({ tab, entries, visits, setVisits, go }: { tab: string; entries: Entry[]; visits: Visit[]; setVisits: Set<Visit[]>; go: (r: string) => void }) {
  const today = ymd(dayOffset(0));
  const mine = entries.filter((e) => e.rid === ME.id);
  return (
    <div className="device-stage">
      <div className="device">
        <header className="app-head">
          <div className="who">
            <span className="avatar" aria-hidden>
              순
            </span>
            <div>
              <b>{ME.name} 어르신</b>
              <small>
                {ME.room}호 · 담당 오미숙 보호사
              </small>
            </div>
          </div>
        </header>
        <div className="app-body">
          {tab === "today" && <FamilyToday list={mine.filter((e) => e.date === today)} />}
          {tab === "week" && <FamilyWeek list={mine} />}
          {tab === "visit" && <FamilyVisit visits={visits} setVisits={setVisits} />}
        </div>
        <nav className="app-tabs">
          <button className={tab === "today" ? "on" : ""} onClick={() => go("family/today")}>오늘</button>
          <button className={tab === "week" ? "on" : ""} onClick={() => go("family/week")}>2주 기록</button>
          <button className={tab === "visit" ? "on" : ""} onClick={() => go("family/visit")}>면회 예약</button>
        </nav>
      </div>
      <aside className="device-note">
        <p>딸 이정미 님이 보는 화면입니다.</p>
        <p>직원 기록 화면에서 남긴 기록이 이곳 오늘 탭에 바로 나타납니다.</p>
        <button className="btn-line" onClick={() => go("staff")}>직원 기록 화면 열기</button>
      </aside>
    </div>
  );
}

function FamilyToday({ list }: { list: Entry[] }) {
  const sorted = list.slice().sort((a, b) => b.time.localeCompare(a.time));
  const meals = list.filter((e) => e.kind === "식사");
  const health = list.find((e) => e.kind === "건강");
  const d = dayOffset(0);
  return (
    <>
      <section className="summary">
        <p className="date">
          {d.getMonth() + 1}월 {d.getDate()}일 {wd(d)}요일
        </p>
        <div className="sum-row">
          <div>
            <small>식사</small>
            <b>{meals.length ? Math.round(meals.reduce((s, m) => s + (m.meal ?? 0), 0) / meals.length) : "-"}%</b>
            <span>{meals.length}끼 평균</span>
          </div>
          <div>
            <small>혈압</small>
            <b>{health?.bp ?? "-"}</b>
            <span>{health ? health.time : "측정 전"}</span>
          </div>
          <div>
            <small>체온</small>
            <b>{health?.temp ?? "-"}°</b>
            <span>정상 범위</span>
          </div>
        </div>
      </section>
      <ol className="feed">
        {sorted.map((e) => (
          <li key={e.id} style={{ ["--k" as string]: KIND_COLOR[e.kind] }}>
            <div className="feed-meta">
              <span className="kind">{e.kind}</span>
              <time>{e.time}</time>
            </div>
            <b>{e.title}</b>
            {e.photo && <Photo k={e.photo} />}
            {e.detail && <p>{e.detail}</p>}
            {e.meal !== undefined && (
              <div className="meal">
                <span className="meal-bar">
                  <span style={{ width: `${e.meal}%` }} />
                </span>
                {e.meal === 100 ? "다 드셨어요" : `${e.meal}% 드셨어요`}
              </div>
            )}
            {e.bp && (
              <p>
                혈압 {e.bp} · 체온 {e.temp}°
              </p>
            )}
            <small className="by">{e.by}</small>
          </li>
        ))}
        {!sorted.length && <li className="empty">아직 오늘 기록이 없습니다.</li>}
      </ol>
    </>
  );
}

function FamilyWeek({ list }: { list: Entry[] }) {
  const days = Array.from({ length: 14 }, (_, i) => dayOffset(i - 13));
  const rows = days.map((d) => {
    const ds = ymd(d);
    const meals = list.filter((e) => e.date === ds && e.kind === "식사");
    const h = list.find((e) => e.date === ds && e.kind === "건강");
    const act = list.filter((e) => e.date === ds && e.kind === "활동");
    return { d, meal: meals.length ? meals.reduce((s, m) => s + (m.meal ?? 0), 0) / meals.length : 0, sys: h?.bp ? Number(h.bp.split("/")[0]) : 0, act };
  });
  return (
    <section className="week-view">
      <h2>식사량</h2>
      <div className="spark" role="img" aria-label="2주 식사량 막대">
        {rows.map((r) => (
          <div key={ymd(r.d)}>
            <span style={{ height: `${r.meal}%` }} />
            <small>{r.d.getDate()}</small>
          </div>
        ))}
      </div>
      <h2>아침 혈압 (수축기)</h2>
      <div className="spark line" role="img" aria-label="2주 혈압">
        {rows.map((r) => (
          <div key={ymd(r.d)}>
            <i style={{ bottom: `${((r.sys - 100) / 50) * 100}%` }} title={`${r.sys}`} />
            <small>{r.d.getDate()}</small>
          </div>
        ))}
      </div>
      <h2>참여한 프로그램</h2>
      <ul className="acts">
        {rows
          .filter((r) => r.act.length)
          .reverse()
          .map((r) => (
            <li key={ymd(r.d)}>
              <span>
                {md(r.d)} {wd(r.d)}
              </span>
              {r.act.map((a) => a.title).join(", ")}
            </li>
          ))}
      </ul>
    </section>
  );
}

function FamilyVisit({ visits, setVisits }: { visits: Visit[]; setVisits: Set<Visit[]> }) {
  const days = Array.from({ length: 10 }, (_, i) => dayOffset(i + 1));
  const [date, setDate] = useState(ymd(days[0]));
  const [time, setTime] = useState("");
  const [people, setPeople] = useState(2);
  const left = (t: string) => VISIT_ROOMS - visits.filter((v) => v.date === date && v.time === t && v.status === "예약").length;
  const mine = visits.filter((v) => v.rid === ME.id && v.status === "예약");
  return (
    <section className="visit">
      {mine.map((v) => (
        <div key={v.id} className="upcoming">
          <small>다가오는 면회</small>
          <b>
            {md(new Date(v.date + "T00:00:00"))}({wd(new Date(v.date + "T00:00:00"))}) {v.time} · {v.people}명
          </b>
          <button className="text-btn" onClick={() => setVisits((p) => p.map((x) => (x.id === v.id ? { ...x, status: "취소" } : x)))}>
            예약 취소
          </button>
        </div>
      ))}
      <h2>새 면회 예약</h2>
      <div className="chips">
        {days.map((d) => (
          <button key={ymd(d)} className={date === ymd(d) ? "on" : ""} onClick={() => (setDate(ymd(d)), setTime(""))}>
            {md(d)} <small>{wd(d)}</small>
          </button>
        ))}
      </div>
      <div className="slots">
        {VISIT_TIMES.map((t) => (
          <button key={t} disabled={left(t) <= 0} className={time === t ? "on" : ""} onClick={() => setTime(t)}>
            {t}
            <small>{left(t) <= 0 ? "가득 참" : `면회실 ${left(t)}곳`}</small>
          </button>
        ))}
      </div>
      <div className="people">
        방문 인원
        <div>
          {[1, 2, 3, 4].map((n) => (
            <button key={n} className={people === n ? "on" : ""} onClick={() => setPeople(n)}>
              {n}명
            </button>
          ))}
        </div>
      </div>
      <button
        className="btn-dark wide"
        disabled={!time}
        onClick={() => {
          setVisits((p) => [...p, { id: `v${Date.now()}`, rid: ME.id, date, time, who: "이정미", people, status: "예약" }]);
          setTime("");
        }}
      >
        {time ? `${md(new Date(date + "T00:00:00"))} ${time} 면회 예약` : "시간을 골라 주세요"}
      </button>
    </section>
  );
}

/* ================= 직원 기록 (태블릿) ================= */
function Staff({
  tab,
  entries,
  setEntries,
  consults,
  setConsults,
  visits,
  reset,
  go,
}: {
  tab: string;
  entries: Entry[];
  setEntries: Set<Entry[]>;
  consults: Consult[];
  setConsults: Set<Consult[]>;
  visits: Visit[];
  reset: () => void;
  go: (r: string) => void;
}) {
  const [floor, setFloor] = useState(3);
  const [rid, setRid] = useState(ME.id);
  const [kind, setKind] = useState<Kind>("식사");
  const [meal, setMeal] = useState(100);
  const [title, setTitle] = useState("점심 식사");
  const [detail, setDetail] = useState("");
  const [bp, setBp] = useState("124/78");
  const [temp, setTemp] = useState("36.5");
  const [photo, setPhoto] = useState<Entry["photo"] | undefined>();
  const [saved, setSaved] = useState("");
  const today = ymd(dayOffset(0));
  const res = RESIDENTS.find((r) => r.id === rid)!;
  const countToday = (id: string) => entries.filter((e) => e.rid === id && e.date === today).length;
  const now = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  };
  const save = () => {
    const e: Entry = {
      id: `e${Date.now()}`,
      rid,
      date: today,
      time: now(),
      kind,
      title: kind === "건강" ? "건강 체크" : title || kind,
      detail: detail || undefined,
      meal: kind === "식사" ? meal : undefined,
      bp: kind === "건강" ? bp : undefined,
      temp: kind === "건강" ? Number(temp) : undefined,
      photo: kind === "활동" ? photo : undefined,
      by: "요양보호사 오미숙",
    };
    setEntries((p) => [...p, e]);
    setDetail("");
    setPhoto(undefined);
    setSaved(`${res.name} 어르신 보호자에게 ${kind} 기록을 보냈습니다`);
    setTimeout(() => setSaved(""), 3000);
  };
  const pickKind = (k: Kind) => {
    setKind(k);
    setTitle(k === "식사" ? "점심 식사" : k === "활동" ? "오후 프로그램" : k === "투약" ? "점심 약 복용" : k === "메모" ? "담당 보호사 메모" : "건강 체크");
  };

  return (
    <div className="staff">
      <header className="staff-head">
        <span className="logo light">
          온담<small>직원</small>
        </span>
        <div className="staff-tabs">
          <button className={tab === "record" ? "on" : ""} onClick={() => go("staff/record")}>생활 기록</button>
          <button className={tab === "desk" ? "on" : ""} onClick={() => go("staff/desk")}>
            상담·면회
            <em>{consults.filter((c) => c.status === "새 신청").length}</em>
          </button>
        </div>
        <button className="text-btn light" onClick={reset}>데이터 초기화</button>
      </header>
      {tab === "record" ? (
        <div className="staff-body">
          <aside className="res-list">
            <div className="floor">
              {[3, 4].map((f) => (
                <button key={f} className={floor === f ? "on" : ""} onClick={() => setFloor(f)}>
                  {f}층
                </button>
              ))}
            </div>
            <ul>
              {RESIDENTS.filter((r) => r.floor === floor).map((r) => (
                <li key={r.id}>
                  <button className={rid === r.id ? "on" : ""} onClick={() => setRid(r.id)}>
                    <b>{r.name}</b>
                    <small>
                      {r.room}호 · {r.grade} · {r.age}세
                    </small>
                    <em>오늘 기록 {countToday(r.id)}</em>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
          <section className="rec">
            <h2>
              {res.name} 어르신 <small>보호자 {res.family}</small>
            </h2>
            <div className="kinds">
              {(["식사", "투약", "활동", "건강", "메모"] as Kind[]).map((k) => (
                <button key={k} className={kind === k ? "on" : ""} style={{ ["--k" as string]: KIND_COLOR[k] }} onClick={() => pickKind(k)}>
                  {k}
                </button>
              ))}
            </div>
            {kind !== "건강" && (
              <label>
                제목
                <input value={title} onChange={(e) => setTitle(e.target.value)} />
              </label>
            )}
            {kind === "식사" && (
              <div className="meal-pick">
                <span>드신 양</span>
                {[0, 25, 50, 75, 100].map((m) => (
                  <button key={m} className={meal === m ? "on" : ""} onClick={() => setMeal(m)}>
                    {m === 0 ? "거르심" : `${m}%`}
                  </button>
                ))}
              </div>
            )}
            {kind === "건강" && (
              <div className="vitals">
                <label>
                  혈압
                  <input value={bp} onChange={(e) => setBp(e.target.value)} />
                </label>
                <label>
                  체온
                  <input value={temp} inputMode="decimal" onChange={(e) => setTemp(e.target.value)} />
                </label>
              </div>
            )}
            {kind === "활동" && (
              <div className="photo-pick">
                <span>사진 첨부</span>
                {(["garden", "art", "music", "exercise", "tea"] as const).map((p) => (
                  <button key={p} className={photo === p ? "on" : ""} onClick={() => setPhoto(photo === p ? undefined : p)} aria-label={`사진 ${p}`}>
                    <Photo k={p} />
                  </button>
                ))}
              </div>
            )}
            <label>
              보호자에게 남길 말 (선택)
              <textarea rows={3} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="예: 오늘은 국을 특히 맛있게 드셨어요." />
            </label>
            <div className="rec-actions">
              {saved && <span className="saved" role="status">{saved}</span>}
              <button className="btn-dark" onClick={save}>
                기록 남기기
              </button>
            </div>
            <h3>오늘 남긴 기록</h3>
            <ul className="today-log">
              {entries
                .filter((e) => e.rid === rid && e.date === today)
                .sort((a, b) => b.time.localeCompare(a.time))
                .map((e) => (
                  <li key={e.id}>
                    <time>{e.time}</time>
                    <span className="kind" style={{ ["--k" as string]: KIND_COLOR[e.kind] }}>{e.kind}</span>
                    {e.title}
                    {e.meal !== undefined && ` · ${e.meal}%`}
                    {e.bp && ` · ${e.bp}`}
                  </li>
                ))}
            </ul>
          </section>
        </div>
      ) : (
        <div className="desk">
          <section>
            <h2>입소 상담</h2>
            <table>
              <thead>
                <tr>
                  <th>일시</th>
                  <th>보호자</th>
                  <th>관계 · 등급</th>
                  <th>내용</th>
                  <th>상태</th>
                </tr>
              </thead>
              <tbody>
                {consults
                  .slice()
                  .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
                  .map((c) => (
                    <tr key={c.id}>
                      <td>
                        {md(new Date(c.date + "T00:00:00"))}({wd(new Date(c.date + "T00:00:00"))}) {c.time}
                      </td>
                      <td>
                        {c.name}
                        <small>{c.phone}</small>
                      </td>
                      <td>
                        {c.relation} · {c.grade}
                      </td>
                      <td className="note">{c.note}</td>
                      <td>
                        <select value={c.status} onChange={(e) => setConsults((p) => p.map((x) => (x.id === c.id ? { ...x, status: e.target.value as Consult["status"] } : x)))}>
                          <option>새 신청</option>
                          <option>상담 확정</option>
                          <option>상담 완료</option>
                        </select>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </section>
          <section>
            <h2>다가오는 면회</h2>
            <table>
              <tbody>
                {visits
                  .filter((v) => v.status === "예약")
                  .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
                  .map((v) => {
                    const r = RESIDENTS.find((x) => x.id === v.rid)!;
                    return (
                      <tr key={v.id}>
                        <td>
                          {md(new Date(v.date + "T00:00:00"))}({wd(new Date(v.date + "T00:00:00"))}) {v.time}
                        </td>
                        <td>
                          {r.name} 어르신 · {r.room}호
                        </td>
                        <td>
                          {v.who} 외 {v.people - 1}명
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </div>
  );
}
