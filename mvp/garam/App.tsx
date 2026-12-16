import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Award, CalendarDays, Check, ClipboardList, Clock, Dices, Search, Type, Users } from "lucide-react";
import { dayOffset, md, num, useHashRoute, useStored, wd, won } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, Stat, TD, TH, THead, Toast, Wrap } from "../shared/ui/layout";
import { COURSES, DAYS, DEMO_PHONE, FIELDS, hero, LOTTERY_DAY, RUNNING, seedApps, seedRoll, SLOTS, START_DAY, type App as Application, type AppStatus, type Course, type Roll } from "./data";

const dl = (d: Date) => `${d.getMonth() + 1}월 ${d.getDate()}일(${wd(d)})`;
const LOTTERY = dayOffset(LOTTERY_DAY);
const START = dayOffset(START_DAY);
const active = (a: Application) => a.status !== "취소" && a.status !== "낙첨";

export default function App() {
  const [route, go] = useHashRoute("courses");
  const [apps, setApps, r1] = useStored<Application[]>("garam:apps:v2", seedApps);
  const [drawn, setDrawn, r2] = useStored<string[]>("garam:drawn:v2", () => []);
  const [roll, setRoll, r3] = useStored<Roll>("garam:roll:v2", seedRoll);
  const [done, setDone, r4] = useStored<Record<string, number>>("garam:done:v2", () => Object.fromEntries(RUNNING.map((c) => [c.id, c.done])));
  const [big, setBig] = useStored<boolean>("garam:big:v2", () => false);
  const [seg, arg] = route.split("/");
  useEffect(() => window.scrollTo(0, 0), [route]);
  return (
    <>
      <Toast />
      {seg === "admin" ? (
        <Admin
          tab={arg || "courses"}
          apps={apps}
          setApps={setApps}
          drawn={drawn}
          setDrawn={setDrawn}
          roll={roll}
          setRoll={setRoll}
          done={done}
          setDone={setDone}
          reset={() => (r1(), r2(), r3(), r4(), toast("처음 데이터로 되돌렸습니다."))}
        />
      ) : (
        <div className={cn("min-h-dvh bg-background", big && "[zoom:1.15]")}>
          <Header seg={seg} go={go} big={big} setBig={setBig} />
          {seg === "course" ? (
            <CourseDetail id={arg} apps={apps} setApps={setApps} drawn={drawn} go={go} />
          ) : seg === "my" ? (
            <My apps={apps} setApps={setApps} go={go} />
          ) : seg === "guide" ? (
            <Guide />
          ) : (
            <Courses apps={apps} drawn={drawn} go={go} />
          )}
          <footer className="mt-24 border-t bg-muted py-10 text-[15px] text-muted-foreground">
            <Wrap className="flex flex-wrap items-center gap-x-8 gap-y-2">
              <b className="text-foreground">가람평생학습관</b>
              <span>평일 09:00–21:00 · 토 09:00–13:00</span>
              <span>수강 문의 031-000-0000</span>
              <button onClick={() => go("admin")} className="ml-auto cursor-pointer hover:text-foreground">
                담당자 화면
              </button>
            </Wrap>
          </footer>
        </div>
      )}
    </>
  );
}

function Header({ seg, go, big, setBig }: { seg: string; go: (r: string) => void; big: boolean; setBig: (b: boolean) => void }) {
  const nav = [
    ["courses", "강좌 신청"],
    ["my", "내 신청 확인"],
    ["guide", "이용 안내"],
  ];
  return (
    <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur">
      <Wrap className="flex h-[68px] items-center gap-6">
        <button onClick={() => go("courses")} className="flex cursor-pointer items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-[10px] bg-primary text-[15px] font-bold text-white">가람</span>
          <b className="text-[19px]">가람평생학습관</b>
        </button>
        <nav className="hidden gap-1 md:flex">
          {nav.map(([id, l]) => (
            <button key={id} onClick={() => go(id)} className={cn("cursor-pointer rounded-lg px-3.5 py-2 text-[17px] font-semibold", seg === id || (id === "courses" && seg === "course") ? "text-primary" : "text-foreground/75 hover:text-foreground")}>
              {l}
            </button>
          ))}
        </nav>
        <button onClick={() => setBig(!big)} aria-pressed={big} className={cn("ml-auto flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-[15px] font-semibold", big ? "border-primary bg-primary text-white" : "hover:bg-muted")}>
          <Type className="size-4" /> 글자 크게
        </button>
      </Wrap>
      <Wrap className="flex gap-1 pb-2 md:hidden">
        {nav.map(([id, l]) => (
          <button key={id} onClick={() => go(id)} className={cn("flex-1 rounded-lg py-2 text-[16px] font-semibold", seg === id ? "bg-primary text-white" : "bg-muted")}>
            {l}
          </button>
        ))}
      </Wrap>
    </header>
  );
}

function Courses({ apps, drawn, go }: { apps: Application[]; drawn: string[]; go: (r: string) => void }) {
  const [field, setField] = useState("전체");
  const [day, setDay] = useState("전체");
  const [slot, setSlot] = useState("전체");
  const [open, setOpen] = useState(false);
  const list = COURSES.filter((c) => (field === "전체" || c.field === field) && (day === "전체" || c.days.includes(day)) && (slot === "전체" || c.slot === slot)).filter((c) => !open || state(c, apps, drawn).tone !== "closed");
  return (
    <>
      <section className="border-b bg-muted">
        <Wrap className="grid items-center gap-8 py-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:py-14">
          <div>
            <Badge tone="primary" className="px-3 py-1 text-[14px]">
              2027년 1분기 접수 중
            </Badge>
            <h1 className="mt-4 text-[34px] leading-tight font-bold sm:text-[42px]">배우고 싶은 강좌를 골라 신청하세요</h1>
            <dl className="mt-7 grid max-w-md grid-cols-3 gap-4 text-[16px]">
              <div>
                <dt className="text-muted-foreground">추첨 발표</dt>
                <dd className="mt-1 font-bold">{dl(LOTTERY)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">개강</dt>
                <dd className="mt-1 font-bold">{dl(START)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">신청</dt>
                <dd className="mt-1 font-bold">1인 2강좌</dd>
              </div>
            </dl>
          </div>
          <img src={hero} alt="수채화 수업 모습" className="aspect-[16/10] w-full rounded-2xl object-cover" />
        </Wrap>
      </section>

      <Wrap className="pt-10">
        <div className="space-y-3 rounded-2xl border p-4 sm:p-5">
          <FilterRow label="분야" value={field} onChange={setField} options={["전체", ...FIELDS]} />
          <FilterRow label="요일" value={day} onChange={setDay} options={["전체", ...DAYS]} />
          <FilterRow label="시간" value={slot} onChange={setSlot} options={["전체", ...SLOTS]} />
          <label className="flex cursor-pointer items-center gap-2 pt-1 text-[16px]">
            <input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} className="size-5 accent-[var(--primary)]" />
            지금 신청할 수 있는 강좌만 보기
          </label>
        </div>
        <p className="mt-8 mb-4 text-[17px]">
          강좌 <b>{list.length}</b>개
        </p>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => (
            <CourseCard key={c.id} c={c} apps={apps} drawn={drawn} onClick={() => go("course/" + c.id)} />
          ))}
        </div>
        {list.length === 0 && <p className="rounded-2xl border p-10 text-center text-[17px] text-muted-foreground">조건에 맞는 강좌가 없습니다. 요일이나 시간을 바꿔 보세요.</p>}
      </Wrap>
    </>
  );
}

function FilterRow({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: readonly string[] }) {
  return (
    <div className="flex items-start gap-4">
      <span className="w-10 shrink-0 pt-2 text-[16px] font-semibold">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o} onClick={() => onChange(o)} className={cn("h-10 cursor-pointer rounded-full border px-4 text-[16px]", value === o ? "border-primary bg-primary font-semibold text-white" : "bg-white hover:border-foreground/30")}>
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

function state(c: Course, apps: Application[], drawn: string[]) {
  const n = apps.filter((a) => a.cid === c.id && active(a)).length;
  if (c.method === "추첨") {
    if (drawn.includes(c.id)) return { n, label: "추첨 끝", tone: "closed" as const, note: "대기 신청만 받습니다" };
    return { n, label: "추첨 접수 중", tone: "open" as const, note: `경쟁 ${(n / c.cap).toFixed(1)} : 1` };
  }
  if (n < c.cap) return { n, label: c.cap - n <= 3 ? `${c.cap - n}자리 남음` : "접수 중", tone: "open" as const, note: `${c.cap - n}자리 남음` };
  return { n, label: "대기 접수", tone: "wait" as const, note: `대기 ${n - c.cap}명` };
}

function CourseCard({ c, apps, drawn, onClick }: { c: Course; apps: Application[]; drawn: string[]; onClick: () => void }) {
  const s = state(c, apps, drawn);
  return (
    <button onClick={onClick} className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border bg-card text-left transition-shadow hover:shadow-[0_6px_24px_rgba(15,40,35,.08)]">
      <img src={c.img} alt="" className="aspect-[16/9] w-full object-cover" />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={s.tone === "open" ? "primary" : s.tone === "wait" ? "warn" : "neutral"} className="text-[13px]">
            {s.label}
          </Badge>
          <Badge className="text-[13px]">{c.method}</Badge>
          <Badge className="text-[13px]">{c.field}</Badge>
        </div>
        <h3 className="mt-3 text-[20px] leading-snug font-bold">{c.title}</h3>
        <ul className="mt-3 space-y-1.5 text-[16px] text-foreground/80">
          <li className="flex items-center gap-2">
            <CalendarDays className="size-4 text-muted-foreground" />
            매주 {c.days.join("·")} · {c.weeks}주
          </li>
          <li className="flex items-center gap-2">
            <Clock className="size-4 text-muted-foreground" />
            {c.time}
          </li>
        </ul>
        <div className="mt-auto flex items-end justify-between pt-5">
          <span className="text-[18px] font-bold">{c.fee ? won(c.fee) : "무료"}</span>
          <span className="text-[15px] text-muted-foreground tabular-nums">
            신청 {s.n} / 정원 {c.cap}
          </span>
        </div>
      </div>
    </button>
  );
}

function CourseDetail({ id, apps, setApps, drawn, go }: { id?: string; apps: Application[]; setApps: (f: (p: Application[]) => Application[]) => void; drawn: string[]; go: (r: string) => void }) {
  const c = COURSES.find((x) => x.id === id);
  const [result, setResult] = useState<Application | null>(null);
  if (!c) return <Wrap className="py-24 text-[17px]">강좌를 찾을 수 없습니다.</Wrap>;
  const s = state(c, apps, drawn);
  const submit = (f: FormData) => {
    const phone = String(f.get("phone")).trim();
    const mine = apps.filter((a) => a.phone === phone && active(a));
    if (mine.some((a) => a.cid === c.id)) return toast.error("이미 이 강좌에 신청하셨습니다.");
    if (mine.length >= 2) return toast.error("한 분당 2강좌까지 신청할 수 있습니다.");
    const n = apps.filter((a) => a.cid === c.id && active(a)).length;
    const base = { id: "A" + (5000 + apps.length), cid: c.id, name: String(f.get("name")), phone, birth: Number(f.get("birth")), resident: f.get("res") === "in", at: Date.now() };
    let a: Application;
    if (c.method === "추첨" && !drawn.includes(c.id)) a = { ...base, status: "접수" };
    else if (c.method === "선착순" && n < c.cap) a = { ...base, status: "확정" };
    else a = { ...base, status: "대기", wait: apps.filter((x) => x.cid === c.id && x.status === "대기").length + 1 };
    setApps((p) => [...p, a]);
    setResult(a);
  };
  return (
    <Wrap className="pt-8">
      <button onClick={() => go("courses")} className="cursor-pointer text-[16px] text-muted-foreground hover:text-foreground">
        ← 강좌 목록
      </button>
      <div className="mt-4 grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div>
          <img src={c.img} alt="" className="aspect-[16/8] w-full rounded-2xl object-cover" />
          <div className="mt-6 flex flex-wrap gap-1.5">
            <Badge tone="primary" className="text-[14px]">
              {c.field}
            </Badge>
            <Badge className="text-[14px]">{c.method}</Badge>
          </div>
          <h1 className="mt-3 text-[32px] font-bold">{c.title}</h1>
          <p className="mt-4 text-[18px] leading-relaxed text-foreground/85">{c.intro}</p>
          <dl className="mt-8 grid grid-cols-[110px_minmax(0,1fr)] gap-y-3.5 border-y py-6 text-[17px]">
            <dt className="text-muted-foreground">강사</dt>
            <dd>{c.teacher}</dd>
            <dt className="text-muted-foreground">일정</dt>
            <dd>
              매주 {c.days.join("·")} {c.time} · {c.weeks}주
            </dd>
            <dt className="text-muted-foreground">개강</dt>
            <dd>{dl(START)}</dd>
            <dt className="text-muted-foreground">장소</dt>
            <dd>{c.room}</dd>
            <dt className="text-muted-foreground">대상</dt>
            <dd>{c.target}</dd>
            <dt className="text-muted-foreground">수강료</dt>
            <dd>
              {c.fee ? won(c.fee) : "무료"}
              {c.material && <span className="text-muted-foreground"> · {c.material}</span>}
            </dd>
          </dl>
          <h2 className="mt-10 text-[22px] font-bold">수업 계획</h2>
          <ol className="mt-4 space-y-2">
            {c.plan.map((p, i) => (
              <li key={i} className="flex gap-4 rounded-xl bg-muted px-4 py-3 text-[17px]">
                <span className="w-12 shrink-0 font-semibold text-primary">{i + 1}주</span>
                {p}
              </li>
            ))}
          </ol>
        </div>
        <Card className="h-fit p-6 lg:sticky lg:top-24">
          <h2 className="text-[22px] font-bold">수강 신청</h2>
          <div className="mt-3 rounded-xl bg-muted p-4 text-[16px]">
            <div className="flex justify-between">
              <span>신청 {s.n}명</span>
              <span>정원 {c.cap}명</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (s.n / c.cap) * 100)}%` }} />
            </div>
            <p className="mt-2 text-[15px] text-muted-foreground">
              {c.method === "추첨" ? `${dl(LOTTERY)} 추첨 · 관내 거주자 먼저 뽑습니다 · ${s.note}` : `먼저 신청한 순서로 확정 · ${s.note}`}
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(new FormData(e.currentTarget));
            }}
            className="mt-5 space-y-4"
          >
            <Field label="이름">
              <Input name="name" required className="h-12 text-[17px]" />
            </Field>
            <Field label="태어난 해">
              <Input name="birth" required inputMode="numeric" placeholder="예: 1958" pattern="(19|20)\d{2}" className="h-12 text-[17px]" />
            </Field>
            <Field label="휴대폰 번호" hint="결과를 문자로 보내 드립니다.">
              <Input name="phone" required inputMode="tel" placeholder="010-0000-0000" className="h-12 text-[17px]" />
            </Field>
            <fieldset>
              <legend className="mb-2 text-[14px] font-medium">사는 곳</legend>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ["in", "관내 거주·직장"],
                  ["out", "관외"],
                ].map(([v, l]) => (
                  <label key={v} className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border text-[16px] has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:checked]:font-semibold">
                    <input type="radio" name="res" value={v} defaultChecked={v === "in"} className="sr-only" />
                    {l}
                  </label>
                ))}
              </div>
            </fieldset>
            <Button type="submit" size="lg" className="h-14 w-full text-[18px]">
              {s.tone === "open" ? (c.method === "추첨" ? "추첨 신청하기" : "신청하기") : "대기 신청하기"}
            </Button>
          </form>
        </Card>
      </div>
      <Sheet open={!!result} onOpenChange={(v) => !v && setResult(null)} title="신청이 접수되었습니다">
        {result && (
          <div className="text-[17px]">
            <div className="rounded-xl bg-primary/8 p-5 text-center">
              <p className="text-[15px] text-muted-foreground">{c.title}</p>
              <p className="mt-1 text-[26px] font-bold text-primary">{result.status === "접수" ? "추첨 대기" : result.status === "확정" ? "수강 확정" : `대기 ${result.wait}번`}</p>
            </div>
            <p className="mt-4 leading-relaxed">
              {result.status === "접수"
                ? `${dl(LOTTERY)} 오후 2시에 추첨하고, 결과를 ${result.phone}로 문자 드립니다.`
                : result.status === "확정"
                  ? `${dl(START)} 첫 수업에 ${c.room}로 오시면 됩니다. 수강료는 첫 시간에 받습니다.`
                  : "자리가 나면 순서대로 문자로 연락드립니다. 하루 안에 답이 없으면 다음 분께 넘어갑니다."}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-2">
              <Button variant="outline" size="lg" onClick={() => (setResult(null), go("my"))}>
                내 신청 확인
              </Button>
              <Button size="lg" onClick={() => (setResult(null), go("courses"))}>
                다른 강좌 보기
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </Wrap>
  );
}

const label = (a: Application) => (a.status === "접수" ? "추첨 대기" : a.status === "확정" ? "수강 확정" : a.status === "대기" ? `대기 ${a.wait}번` : a.status);
const toneOf = (s: AppStatus) => (s === "확정" ? "primary" : s === "대기" ? "warn" : s === "접수" ? "solid" : "neutral");

function My({ apps, setApps, go }: { apps: Application[]; setApps: (f: (p: Application[]) => Application[]) => void; go: (r: string) => void }) {
  const [phone, setPhone] = useState("");
  const [q, setQ] = useState<string | null>(null);
  const mine = q ? apps.filter((a) => a.phone === q) : [];
  return (
    <Wrap className="max-w-2xl pt-12">
      <h1 className="text-[32px] font-bold">내 신청 확인</h1>
      <p className="mt-2 text-[17px] text-muted-foreground">신청할 때 적은 휴대폰 번호를 넣어 주세요.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setQ(phone.trim());
        }}
        className="mt-6 flex gap-2"
      >
        <Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="010-0000-0000" className="h-14 text-[18px]" />
        <Button type="submit" size="lg" className="h-14 px-6 text-[17px]">
          조회
        </Button>
      </form>
      <button onClick={() => (setPhone(DEMO_PHONE), setQ(DEMO_PHONE))} className="mt-2 cursor-pointer text-[15px] text-primary underline-offset-4 hover:underline">
        예시 번호로 조회해 보기
      </button>
      {q !== null && (
        <ul className="mt-8 space-y-3">
          {mine.length === 0 && <li className="rounded-2xl border p-8 text-center text-[17px] text-muted-foreground">이 번호로 신청한 강좌가 없습니다.</li>}
          {mine.map((a) => {
            const c = COURSES.find((x) => x.id === a.cid)!;
            return (
              <li key={a.id} className="rounded-2xl border p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[20px] font-bold">{c.title}</p>
                    <p className="mt-1 text-[16px] text-muted-foreground">
                      매주 {c.days.join("·")} {c.time}
                    </p>
                  </div>
                  <Badge tone={toneOf(a.status)} className="px-3 py-1 text-[15px]">
                    {label(a)}
                  </Badge>
                </div>
                {active(a) && (
                  <div className="mt-4 flex gap-2">
                    <Button variant="outline" onClick={() => go("course/" + c.id)}>
                      강좌 보기
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-destructive"
                      onClick={() => {
                        setApps((p) => p.map((x) => (x.id === a.id ? { ...x, status: "취소" } : x)));
                        toast("신청을 취소했습니다.");
                      }}
                    >
                      신청 취소
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Wrap>
  );
}

function Guide() {
  const items = [
    ["신청", "한 분당 2강좌까지 신청할 수 있습니다. 인터넷이 어려우시면 1층 안내데스크에서 대신 신청해 드립니다."],
    ["추첨", `추첨 강좌는 ${dl(LOTTERY)} 오후 2시에 뽑습니다. 관내에 살거나 일하는 분을 먼저 뽑고, 남는 자리를 관외 신청자 중에서 뽑습니다.`],
    ["대기", "확정된 분이 취소하면 대기 순서대로 문자를 드립니다. 하루 안에 답이 없으면 다음 분께 넘어갑니다."],
    ["수료", "전체 수업의 80% 이상 출석하면 마지막 시간에 수료증을 드립니다."],
    ["환불", "개강 전 취소는 전액, 개강 후에는 남은 횟수만큼 돌려 드립니다. 재료비는 돌려 드리지 않습니다."],
  ];
  return (
    <Wrap className="max-w-3xl pt-12">
      <h1 className="text-[32px] font-bold">이용 안내</h1>
      <dl className="mt-8 divide-y border-y">
        {items.map(([t, d]) => (
          <div key={t} className="grid gap-2 py-6 sm:grid-cols-[120px_minmax(0,1fr)]">
            <dt className="text-[19px] font-bold">{t}</dt>
            <dd className="text-[17px] leading-relaxed text-foreground/85">{d}</dd>
          </div>
        ))}
      </dl>
    </Wrap>
  );
}

/* ───────────────────────── 담당자 ───────────────────────── */

type AdminProps = {
  tab: string;
  apps: Application[];
  setApps: (f: Application[] | ((p: Application[]) => Application[])) => void;
  drawn: string[];
  setDrawn: (f: string[] | ((p: string[]) => string[])) => void;
  roll: Roll;
  setRoll: (f: Roll | ((p: Roll) => Roll)) => void;
  done: Record<string, number>;
  setDone: (f: Record<string, number> | ((p: Record<string, number>) => Record<string, number>)) => void;
  reset: () => void;
};

function Admin(p: AdminProps) {
  const pending = COURSES.filter((c) => c.method === "추첨" && !p.drawn.includes(c.id)).length;
  const nav = [
    { id: "courses", label: "강좌·신청자", icon: ClipboardList },
    { id: "lottery", label: "추첨", icon: Dices, badge: pending },
    { id: "roll", label: "출석·수료", icon: Award },
  ];
  const titles: Record<string, string> = { courses: "강좌·신청자", lottery: "추첨", roll: "출석·수료" };
  return (
    <AdminShell brand="가람평생학습관" sub="강좌 운영" nav={nav} active={p.tab} base="admin" onReset={p.reset} title={titles[p.tab] ?? ""} actions={<Button size="sm" variant="outline" onClick={() => (location.hash = "/courses")}>신청 화면 보기</Button>}>
      {p.tab === "lottery" ? <Lottery {...p} /> : p.tab === "roll" ? <RollBook {...p} /> : <CourseAdmin {...p} />}
    </AdminShell>
  );
}

function promote(list: Application[], cid: string, cancelledId: string): [Application[], Application | undefined] {
  const next = list.filter((a) => a.cid === cid && a.status === "대기").sort((a, b) => (a.wait ?? 0) - (b.wait ?? 0))[0];
  const out = list.map((a) => {
    if (a.id === cancelledId) return { ...a, status: "취소" as const, wait: undefined };
    if (next && a.id === next.id) return { ...a, status: "확정" as const, wait: undefined };
    if (next && a.cid === cid && a.status === "대기") return { ...a, wait: (a.wait ?? 1) - 1 };
    return a;
  });
  return [out, next];
}

function CourseAdmin({ apps, setApps, drawn }: AdminProps) {
  const [open, setOpen] = useState<Course | null>(null);
  const [q, setQ] = useState("");
  const all = apps.filter(active);
  const waiting = apps.filter((a) => a.status === "대기").length;
  const lotteryCourses = COURSES.filter((c) => c.method === "추첨");
  const ratio = lotteryCourses.reduce((s, c) => s + all.filter((a) => a.cid === c.id).length / c.cap, 0) / lotteryCourses.length;
  const list = open ? apps.filter((a) => a.cid === open.id && a.status !== "취소" && (!q || a.name.includes(q) || a.phone.endsWith(q))).sort((a, b) => "확정접수대기낙첨".indexOf(a.status) - "확정접수대기낙첨".indexOf(b.status) || (a.wait ?? 0) - (b.wait ?? 0)) : [];
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="이번 분기 강좌" value={`${COURSES.length}개`} sub={`추첨 ${lotteryCourses.length} · 선착순 ${COURSES.length - lotteryCourses.length}`} />
        <Stat label="신청" value={`${num(all.length)}건`} sub={`${new Set(all.map((a) => a.phone)).size}명`} />
        <Stat label="추첨 강좌 평균 경쟁" value={`${ratio.toFixed(1)} : 1`} sub={`${dl(LOTTERY)} 추첨`} />
        <Stat label="대기자" value={`${waiting}명`} sub="취소 시 자동 연락" />
      </div>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[14px]">
            <THead>
              <TH>강좌</TH>
              <TH>방식</TH>
              <TH>일정</TH>
              <TH>신청 / 정원</TH>
              <TH r>관외 비율</TH>
              <TH>상태</TH>
            </THead>
            <tbody>
              {COURSES.map((c) => {
                const cs = all.filter((a) => a.cid === c.id);
                const s = state(c, apps, drawn);
                return (
                  <tr key={c.id} onClick={() => (setOpen(c), setQ(""))} className="cursor-pointer border-t hover:bg-muted/60">
                    <TD>
                      <p className="font-medium">{c.title}</p>
                      <p className="text-[12px] text-muted-foreground">
                        {c.teacher} · {c.room}
                      </p>
                    </TD>
                    <TD>{c.method}</TD>
                    <TD className="text-muted-foreground">
                      {c.days.join("·")} {c.time}
                    </TD>
                    <TD className="w-48">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <div className={cn("h-full", cs.length > c.cap ? "bg-primary" : "bg-primary/60")} style={{ width: `${Math.min(100, (cs.length / c.cap) * 100)}%` }} />
                        </div>
                        <span className="w-14 text-right tabular-nums">
                          {cs.length}/{c.cap}
                        </span>
                      </div>
                    </TD>
                    <TD r className="tabular-nums">
                      {cs.length ? Math.round((cs.filter((a) => !a.resident).length / cs.length) * 100) : 0}%
                    </TD>
                    <TD>
                      <Badge tone={s.tone === "open" ? "primary" : s.tone === "wait" ? "warn" : "neutral"}>{s.label}</Badge>
                    </TD>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <Sheet open={!!open} onOpenChange={(v) => !v && setOpen(null)} title={open?.title ?? ""} className="sm:max-w-2xl">
        {open && (
          <>
            <div className="relative mb-3">
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="이름, 전화 끝자리" className="pl-9" />
            </div>
            <div className="max-h-[55vh] overflow-y-auto rounded-lg border">
              <table className="w-full text-[14px]">
                <THead>
                  <TH>이름</TH>
                  <TH>출생</TH>
                  <TH>연락처</TH>
                  <TH>거주</TH>
                  <TH>상태</TH>
                  <TH />
                </THead>
                <tbody>
                  {list.map((a) => (
                    <tr key={a.id} className="border-t">
                      <TD className="font-medium">{a.name}</TD>
                      <TD className="tabular-nums">{a.birth}</TD>
                      <TD className="tabular-nums">{a.phone}</TD>
                      <TD>{a.resident ? "관내" : "관외"}</TD>
                      <TD>
                        <Badge tone={toneOf(a.status)}>{label(a)}</Badge>
                      </TD>
                      <TD r>
                        {a.status === "확정" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              const [out, next] = promote(apps, a.cid, a.id);
                              setApps(out);
                              toast.success(next ? `${a.name}님 취소, 대기 1번 ${next.name}님을 수강 확정으로 올리고 문자를 보냈습니다.` : `${a.name}님 신청을 취소했습니다.`);
                            }}
                          >
                            취소 처리
                          </Button>
                        )}
                      </TD>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Sheet>
    </div>
  );
}

function Lottery({ apps, setApps, drawn, setDrawn }: AdminProps) {
  const courses = COURSES.filter((c) => c.method === "추첨");
  const [cid, setCid] = useState(courses[0].id);
  const c = courses.find((x) => x.id === cid)!;
  const pool = apps.filter((a) => a.cid === cid && a.status !== "취소");
  const isDrawn = drawn.includes(cid);
  const run = () => {
    const shuffle = <T,>(xs: T[]) => xs.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const cand = pool.filter((a) => a.status === "접수");
    const order = [...shuffle(cand.filter((a) => a.resident)), ...shuffle(cand.filter((a) => !a.resident))];
    const rank = new Map(order.map((a, i) => [a.id, i]));
    setApps((p) =>
      p.map((a) => {
        if (!rank.has(a.id)) return a;
        const i = rank.get(a.id)!;
        if (i < c.cap) return { ...a, status: "확정" };
        if (i < c.cap + 10) return { ...a, status: "대기", wait: i - c.cap + 1 };
        return { ...a, status: "낙첨" };
      }),
    );
    setDrawn((d) => [...d, cid]);
    toast.success(`${c.title} 추첨을 마쳤습니다. 확정 ${Math.min(c.cap, order.length)}명, 대기 ${Math.max(0, Math.min(10, order.length - c.cap))}명`);
  };
  const res = pool.filter((a) => a.resident).length;
  const sorted = [...pool].sort((a, b) => "확정대기낙첨접수".indexOf(a.status) - "확정대기낙첨접수".indexOf(b.status) || (a.wait ?? 0) - (b.wait ?? 0));
  return (
    <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
      <Card className="h-fit p-2">
        {courses.map((x) => {
          const n = apps.filter((a) => a.cid === x.id && a.status !== "취소").length;
          const d = drawn.includes(x.id);
          return (
            <button key={x.id} onClick={() => setCid(x.id)} className={cn("flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-3 text-left", cid === x.id ? "bg-muted" : "hover:bg-muted/60")}>
              <div>
                <p className="text-[14px] font-semibold">{x.title}</p>
                <p className="text-[12px] text-muted-foreground tabular-nums">
                  {n}명 신청 · 정원 {x.cap}
                </p>
              </div>
              {d ? <Badge>추첨 끝</Badge> : <Badge tone="primary">추첨 전</Badge>}
            </button>
          );
        })}
      </Card>
      <div className="space-y-5">
        <Card className="p-5">
          <CardHead title={c.title} sub={`${dl(LOTTERY)} 14:00 추첨 예정`} />
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            {[
              ["신청", pool.length],
              ["관내", res],
              ["정원", c.cap],
            ].map(([l, v]) => (
              <div key={l} className="rounded-lg bg-muted py-3">
                <p className="text-[12px] text-muted-foreground">{l}</p>
                <p className="text-[20px] font-bold tabular-nums">{v}</p>
              </div>
            ))}
          </div>
          <ul className="mt-4 space-y-1 text-[13px] text-muted-foreground">
            <li>· 관내 거주·직장인을 먼저 뽑고, 남은 자리를 관외 신청자에서 뽑습니다.</li>
            <li>· 정원 다음 10명은 대기 순번을 받습니다.</li>
            <li>· 결과는 신청자 모두에게 문자로 보냅니다.</li>
          </ul>
          <Button size="lg" className="mt-5 w-full" disabled={isDrawn} onClick={run}>
            <Dices /> {isDrawn ? "추첨을 마쳤습니다" : "지금 추첨하기"}
          </Button>
          {isDrawn && (
            <Button variant="outline" className="mt-2 w-full" onClick={() => toast.success(`${pool.length}명에게 결과 문자를 보냈습니다.`)}>
              결과 문자 보내기
            </Button>
          )}
        </Card>
        <Card className="overflow-hidden">
          <div className="max-h-[420px] overflow-y-auto">
            <table className="w-full text-[14px]">
              <THead>
                <TH>이름</TH>
                <TH>출생</TH>
                <TH>거주</TH>
                <TH>신청일</TH>
                <TH>결과</TH>
              </THead>
              <tbody>
                {sorted.map((a) => (
                  <tr key={a.id} className="border-t">
                    <TD className="font-medium">{a.name}</TD>
                    <TD className="tabular-nums">{a.birth}</TD>
                    <TD>{a.resident ? "관내" : "관외"}</TD>
                    <TD className="text-muted-foreground tabular-nums">{md(new Date(a.at))}</TD>
                    <TD>
                      <Badge tone={toneOf(a.status)}>{label(a)}</Badge>
                    </TD>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}

function RollBook({ roll, setRoll, done, setDone }: AdminProps) {
  const [rid, setRid] = useState(RUNNING[0].id);
  const c = RUNNING.find((x) => x.id === rid)!;
  const d = done[rid] ?? c.done;
  const rows = roll[rid];
  const today = d; // 오늘 체크할 회차 (0부터)
  const rate = (m: boolean[]) => m.filter(Boolean).length / c.sessions;
  const sofar = (m: boolean[]) => (d ? m.slice(0, d).filter(Boolean).length / d : 0);
  const canPass = (m: boolean[]) => m.filter(Boolean).length + (c.sessions - Math.min(c.sessions, d + (m[today] ? 1 : 0))) >= Math.ceil(c.sessions * 0.8);
  const toggle = (i: number) => setRoll((r) => ({ ...r, [rid]: r[rid].map((x, k) => (k === i ? { ...x, marks: x.marks.map((v, s) => (s === today ? !v : v)) } : x)) }));
  const finished = d >= c.sessions;
  const passCount = rows.filter((r) => rate(r.marks) >= 0.8).length;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented value={rid} onChange={setRid} options={RUNNING.map((x) => ({ v: x.id, label: x.title }))} />
        <span className="text-[13px] text-muted-foreground">
          {c.teacher} · {finished ? "모든 회차 끝" : `오늘 ${d + 1}회차 / 전체 ${c.sessions}회`}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="수강생" value={`${rows.length}명`} />
        <Stat label="오늘 출석" value={finished ? "—" : `${rows.filter((r) => r.marks[today]).length}명`} sub={finished ? undefined : "이름을 눌러 체크"} />
        <Stat label="평균 출석률" value={`${Math.round((rows.reduce((s, r) => s + sofar(r.marks), 0) / rows.length) * 100)}%`} sub={`${d}회 기준`} />
        <Stat label="수료 어려움" value={`${rows.filter((r) => !canPass(r.marks)).length}명`} sub="남은 회차를 다 나와도 80% 미만" alert />
      </div>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-[14px]">
            <THead>
              <TH className="sticky left-0 bg-muted">이름</TH>
              {Array.from({ length: c.sessions }, (_, s) => (
                <TH key={s} className={cn("w-9 px-0 text-center", s === today && !finished && "bg-primary text-white")}>
                  {s + 1}
                </TH>
              ))}
              <TH r>출석률</TH>
              <TH>수료</TH>
            </THead>
            <tbody>
              {rows.map((r, i) => {
                const ok = canPass(r.marks);
                return (
                  <tr key={r.name + i} className="border-t">
                    <TD className="sticky left-0 bg-card font-medium">
                      {finished ? (
                        r.name
                      ) : (
                        <button onClick={() => toggle(i)} className="cursor-pointer underline-offset-4 hover:underline">
                          {r.name}
                        </button>
                      )}
                    </TD>
                    {r.marks.map((m, s) => (
                      <td key={s} className={cn("px-0 py-2 text-center", s === today && !finished && "bg-primary/6")}>
                        {s < d || s === today ? (
                          s === today && !finished ? (
                            <button onClick={() => toggle(i)} aria-label={`${r.name} ${s + 1}회차 출석`} className={cn("mx-auto grid size-6 cursor-pointer place-items-center rounded-md border", m ? "border-primary bg-primary text-white" : "bg-white")}>
                              {m && <Check className="size-3.5" />}
                            </button>
                          ) : m ? (
                            <span className="mx-auto block size-2.5 rounded-full bg-primary" />
                          ) : (
                            <span className="mx-auto block size-2.5 rounded-full border border-foreground/25" />
                          )
                        ) : (
                          <span className="text-muted-foreground/40">·</span>
                        )}
                      </td>
                    ))}
                    <TD r className="tabular-nums">
                      {Math.round(sofar(r.marks) * 100)}%
                    </TD>
                    <TD>{finished ? rate(r.marks) >= 0.8 ? <Badge tone="primary">수료</Badge> : <Badge>미수료</Badge> : ok ? <span className="text-[13px] text-muted-foreground">가능</span> : <Badge tone="danger">어려움</Badge>}</TD>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t p-4">
          {finished ? (
            <Button onClick={() => toast.success(`수료증 ${passCount}장을 만들고, 수강생에게 문자로 보냈습니다.`)}>
              <Award /> 수료증 {passCount}장 발급
            </Button>
          ) : (
            <Button
              onClick={() => {
                setDone((x) => ({ ...x, [rid]: d + 1 }));
                toast.success(`${d + 1}회차 출석을 마감했습니다. 결석한 분께 안내 문자를 보냈습니다.`);
              }}
            >
              <Users /> {d + 1}회차 출석 마감
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}

