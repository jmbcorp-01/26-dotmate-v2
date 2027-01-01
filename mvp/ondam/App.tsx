import { useEffect, useState } from "react";
import { Toaster, toast } from "sonner";
import { Logo } from "../shared/ui/logo";
import {
  Bell,
  CalendarCheck,
  CalendarDays,
  Camera,
  Check,
  ChevronRight,
  ClipboardList,
  HeartPulse,
  Home as HomeIcon,
  LineChart,
  MessageSquareText,
  Palette,
  Pill,
  RotateCcw,
  Smartphone,
  Thermometer,
  Users,
  Utensils,
} from "lucide-react";
import heroImg from "./img/hero.webp";
import garden from "./img/garden.webp";
import art from "./img/art.webp";
import music from "./img/music.webp";
import exercise from "./img/exercise.webp";
import tea from "./img/tea.webp";
import roomImg from "./img/room.webp";
import diningImg from "./img/dining.webp";
import { dayOffset, md, useHashRoute, useStored, wd, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input, Separator, Textarea } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { CONSULT_TIMES, ME, RESIDENTS, seedConsults, seedEntries, seedVisits, VISIT_ROOMS, VISIT_TIMES, type Consult, type Entry, type Kind, type Visit } from "./data";

type Set<T> = (f: (p: T) => T) => void;
const dOf = (s: string) => new Date(s + "T00:00:00");
const dayLabel = (s: string) => `${md(dOf(s))}(${wd(dOf(s))})`;
const PHOTOS = { garden, art, music, exercise, tea };
const KIND_ICON: Record<Kind, typeof Utensils> = { 식사: Utensils, 투약: Pill, 활동: Palette, 건강: HeartPulse, 메모: MessageSquareText };
const select = "h-11 w-full rounded-[12px] border border-input bg-card px-3 text-[15px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20";

export default function App() {
  const [route, go] = useHashRoute("home");
  const [entries, setEntries, r1] = useStored<Entry[]>("ondam:entries:v3", seedEntries);
  const [visits, setVisits, r2] = useStored<Visit[]>("ondam:visits:v3", seedVisits);
  const [consults, setConsults, r3] = useStored<Consult[]>("ondam:consults:v3", seedConsults);
  const [seg, sub] = route.split("/");
  useEffect(() => { window.scrollTo(0, 0); }, [seg]);
  const reset = () => (r1(), r2(), r3(), toast("처음 데이터로 되돌렸어요."));

  return (
    <>
      <Toaster position="top-center" toastOptions={{ style: { fontFamily: "inherit" } }} />
      {seg === "home" && <Home consults={consults} setConsults={setConsults} entries={entries} />}
      {seg === "family" && <Family tab={sub || "today"} entries={entries} visits={visits} setVisits={setVisits} go={go} />}
      {seg === "staff" && <Staff tab={sub || "record"} entries={entries} setEntries={setEntries} consults={consults} setConsults={setConsults} visits={visits} reset={reset} go={go} />}
      <ViewSwitch seg={seg} />
    </>
  );
}

// 같은 서비스의 세 화면(홈페이지·보호자 앱·직원용)을 오가는 작은 전환기
function ViewSwitch({ seg }: { seg: string }) {
  const it = (href: string, label: string, Icon: typeof HomeIcon, on: boolean) => (
    <a href={href} className={cn("flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold", on ? "bg-white text-foreground" : "text-white/70 hover:text-white")}>
      <Icon className="size-3.5" />
      {label}
    </a>
  );
  return (
    <nav aria-label="화면 바꾸기" className={cn("fixed left-1/2 z-50 flex whitespace-nowrap", seg === "family" ? "bottom-[78px] md:bottom-4" : "bottom-4", " -translate-x-1/2 gap-0.5 rounded-full bg-primary/95 p-1 shadow-lg backdrop-blur md:left-auto md:right-5 md:translate-x-0")}>
      {it("#/home", "홈페이지", HomeIcon, seg === "home")}
      {it("#/family", "보호자 앱", Smartphone, seg === "family")}
      {it("#/staff", "직원용", ClipboardList, seg === "staff")}
    </nav>
  );
}

const Wrap = ({ children, className, id }: { children: React.ReactNode; className?: string; id?: string }) => (
  <div id={id} className={cn("mx-auto max-w-6xl px-5", className)}>
    {children}
  </div>
);

/* ================= 홈페이지 + 입소 상담 예약 ================= */
function Home({ consults, setConsults, entries }: { consults: Consult[]; setConsults: Set<Consult[]>; entries: Entry[] }) {
  const today = ymd(dayOffset(0));
  const preview = entries.filter((e) => e.rid === ME.id && e.date === today).sort((a, b) => b.time.localeCompare(a.time)).slice(0, 3);
  return (
    <div className="pb-20">
      <header className="sticky top-0 z-40 border-b bg-white/90 backdrop-blur">
        <Wrap className="flex h-16 items-center justify-between">
          <a href="#/home" className="flex items-center">
            <Logo v="frame" label="온담 레지던스" />
          </a>
          <nav className="hidden items-center gap-7 text-[15px] font-medium text-muted-foreground md:flex">
            <a href="#app" className="hover:text-foreground">보호자 앱</a>
            <a href="#life" className="hover:text-foreground">생활 공간</a>
            <a href="#day" className="hover:text-foreground">하루 일과</a>
          </nav>
          <Button asChild size="sm">
            <a href="#consult">입소 상담 예약</a>
          </Button>
        </Wrap>
      </header>

      <Wrap className="grid items-center gap-10 pt-12 md:grid-cols-[1fr_1.1fr] md:pt-16">
        <div>
          <h1 className="text-[36px] leading-[1.2] font-bold tracking-tight md:text-[50px]">
            부모님의 하루를
            <br />
            매일 보여 드립니다
          </h1>
          <p className="mt-5 max-w-md text-[17px] leading-relaxed text-muted-foreground">정원 80명의 노인요양시설입니다. 식사, 건강, 활동 기록과 사진을 보호자 앱으로 하루 세 번 이상 전해 드립니다.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <a href="#consult">입소 상담 예약</a>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <a href="#/family">보호자 앱 둘러보기</a>
            </Button>
          </div>
          <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t pt-6">
            {[
              ["정원", "80명"],
              ["방", "1·2인실"],
              ["간호사실", "층마다"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-[13px] text-muted-foreground">{k}</dt>
                <dd className="mt-0.5 text-lg font-bold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <figure className="relative">
          <img src={heroImg} alt="수채화 시간에 그림을 그리는 어르신과 요양보호사" className="aspect-[4/3.6] w-full rounded-[28px] object-cover" />
          <figcaption className="absolute bottom-5 left-5 right-5 flex items-center gap-3 rounded-[18px] bg-white/95 p-4 shadow-xl backdrop-blur md:right-auto md:w-[340px]">
            <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-primary text-white">
              <Bell className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs text-muted-foreground">온담 보호자 앱 · 오전 10:30</span>
              <span className="block text-[14px] font-semibold">어머님이 수채화 교실에서 소나무를 그리셨어요.</span>
            </span>
          </figcaption>
        </figure>
      </Wrap>

      <section id="app" className="mt-28 bg-muted py-20">
        <Wrap className="grid items-center gap-12 md:grid-cols-2">
          <div>
            <h2 className="text-[30px] leading-tight font-bold tracking-tight">요양보호사가 기록하면, 보호자 휴대폰에 바로 뜹니다</h2>
            <ul className="mt-8 space-y-6">
              {[
                [Utensils, "식사량", "끼니마다 드신 양을 25% 단위로 남깁니다."],
                [HeartPulse, "혈압·체온·투약", "간호사가 아침마다 재고, 약 복용을 확인합니다."],
                [Camera, "프로그램 사진", "원예, 미술, 음악 시간에 찍은 사진을 그날 보내 드립니다."],
                [CalendarCheck, "면회 예약", "면회실과 시간을 앱에서 골라 예약합니다."],
              ].map(([I, t, d]) => {
                const Icon = I as typeof Utensils;
                return (
                  <li key={t as string} className="flex gap-4">
                    <Icon className="mt-0.5 size-5 shrink-0 text-accent" />
                    <div>
                      <p className="font-bold">{t as string}</p>
                      <p className="mt-0.5 text-[15px] text-muted-foreground">{d as string}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="mx-auto w-full max-w-[340px] rounded-[40px] border-[10px] border-primary bg-muted p-3 shadow-2xl">
            <p className="px-2 pt-2 text-xs text-muted-foreground">오늘</p>
            <p className="px-2 text-[17px] font-bold">{ME.name} 어르신</p>
            <div className="mt-3 space-y-2">
              {preview.map((e) => (
                <FeedCard key={e.id} e={e} compact />
              ))}
            </div>
          </div>
        </Wrap>
      </section>

      <Wrap id="life" className="mt-28">
        <h2 className="text-[30px] font-bold tracking-tight">생활 공간</h2>
        <p className="mt-2 text-[16px] text-muted-foreground">모든 방에 개별 화장실이 있고, 층마다 간호사실과 가족 면회실이 있습니다.</p>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {[
            [roomImg, "1인실", "전동 침대, 개인 수납장, 정원 쪽 창"],
            [diningImg, "식당", "영양사가 짠 식단을 세 끼 모두 시설에서 조리"],
          ].map(([src, t, d]) => (
            <figure key={t}>
              <img src={src} alt="" className="aspect-[4/3] w-full rounded-[20px] object-cover" />
              <figcaption className="mt-3">
                <b className="text-[17px]">{t}</b>
                <span className="ml-2 text-[15px] text-muted-foreground">{d}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </Wrap>

      <Wrap id="day" className="mt-28">
        <h2 className="text-[30px] font-bold tracking-tight">하루 일과</h2>
        <div className="mt-8 grid gap-8 md:grid-cols-[1fr_1.4fr]">
          <ol className="border-l">
            {[
              ["07:30", "아침 식사"],
              ["09:30", "건강 체크 (혈압·체온)"],
              ["10:30", "오전 프로그램"],
              ["12:00", "점심 식사"],
              ["14:00", "산책·물리치료"],
              ["15:30", "다과 모임"],
              ["17:30", "저녁 식사"],
            ].map(([t, d]) => (
              <li key={t} className="relative py-2.5 pl-6">
                <span className="absolute top-[18px] -left-[4.5px] size-2 rounded-full bg-primary" />
                <span className="inline-block w-14 text-[15px] font-semibold tabular-nums">{t}</span>
                <span className="text-[15px] text-muted-foreground">{d}</span>
              </li>
            ))}
          </ol>
          <div className="grid grid-cols-3 gap-2.5">
            {[garden, art, music, exercise, tea, diningImg].map((src, i) => (
              <img key={i} src={src} alt="" className={cn("h-full w-full rounded-[14px] object-cover", i === 0 && "col-span-2 row-span-2")} />
            ))}
          </div>
        </div>
      </Wrap>

      <ConsultForm consults={consults} setConsults={setConsults} />

      <footer className="mt-24 border-t">
        <Wrap className="py-10 text-sm text-muted-foreground">
          <p className="font-bold text-foreground">온담 레지던스</p>
          <p className="mt-1">노인요양시설 · 입소 상담 평일·토요일 오전 10시 ~ 오후 5시</p>
        </Wrap>
      </footer>
    </div>
  );
}

function ConsultForm({ consults, setConsults }: { consults: Consult[]; setConsults: Set<Consult[]> }) {
  const days = Array.from({ length: 12 }, (_, i) => dayOffset(i + 1)).filter((d) => d.getDay() !== 0);
  const [date, setDate] = useState(ymd(days[0]));
  const [time, setTime] = useState("");
  const [f, setF] = useState({ name: "", phone: "", relation: "딸", grade: "3등급", note: "" });
  const [done, setDone] = useState<Consult | null>(null);
  const [err, setErr] = useState("");
  const taken = (t: string) => consults.some((c) => c.date === date && c.time === t && c.status !== "상담 완료");

  return (
    <Wrap id="consult" className="mt-28 scroll-mt-20">
      <Card className="grid overflow-hidden md:grid-cols-[1fr_1.4fr]">
        <div className="bg-primary p-8 text-white md:p-10">
          <h2 className="text-[28px] font-bold tracking-tight">입소 상담 예약</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-white/75">상담은 40분 정도 걸리며, 상담 뒤 생활 공간을 함께 둘러봅니다.</p>
          <ul className="mt-8 space-y-3 text-[15px] text-white/85">
            {["장기요양 등급이 없어도 상담할 수 있습니다", "1층 상담실, 주차 2시간 무료", "상담 하루 전 안내 문자를 드립니다"].map((x) => (
              <li key={x} className="flex gap-2.5">
                <Check className="mt-0.5 size-4 shrink-0" /> {x}
              </li>
            ))}
          </ul>
        </div>
        <div className="p-6 md:p-10">
          {done ? (
            <div className="py-10 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-muted">
                <CalendarCheck className="size-7 text-accent" />
              </span>
              <h3 className="mt-4 text-xl font-bold">상담 예약을 받았습니다</h3>
              <p className="mt-2 text-[15px] text-muted-foreground">
                {dayLabel(done.date)} {done.time}, 1층 상담실에서 뵙겠습니다.
                <br />
                하루 전에 {done.phone}로 안내 문자를 드립니다.
              </p>
              <Button variant="outline" className="mt-6" onClick={() => setDone(null)}>
                다른 시간 예약하기
              </Button>
            </div>
          ) : (
            <form
              className="grid gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (!time) return setErr("상담 시간을 골라 주세요.");
                if (f.name.trim().length < 2 || f.phone.replace(/\D/g, "").length < 10) return setErr("보호자 이름과 연락처를 적어 주세요.");
                const c: Consult = { id: `c${Date.now()}`, date, time, ...f, status: "새 신청" };
                setConsults((p) => [...p, c]);
                setDone(c);
                setTime("");
                setErr("");
                toast.success("상담 예약을 보냈어요.");
              }}
            >
              <div>
                <p className="mb-2.5 text-[13px] font-semibold text-foreground/80">날짜</p>
                <div className="scroll-x flex gap-2 overflow-x-auto pb-1">
                  {days.map((d) => {
                    const on = date === ymd(d);
                    return (
                      <button
                        key={ymd(d)}
                        type="button"
                        onClick={() => (setDate(ymd(d)), setTime(""))}
                        className={cn("flex w-[58px] shrink-0 cursor-pointer flex-col items-center rounded-[12px] border py-2", on ? "border-primary bg-primary text-white" : "hover:border-foreground/30")}
                      >
                        <span className={cn("text-[11px] font-semibold", on ? "text-white/70" : "text-muted-foreground")}>{wd(d)}</span>
                        <span className="text-[15px] font-bold tabular-nums">{md(d)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <p className="mb-2.5 text-[13px] font-semibold text-foreground/80">시간</p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {CONSULT_TIMES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      disabled={taken(t)}
                      onClick={() => (setTime(t), setErr(""))}
                      className={cn(
                        "h-11 cursor-pointer rounded-[12px] border text-[15px] font-semibold tabular-nums disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground/60 disabled:line-through",
                        time === t ? "border-primary ring-1 ring-primary" : "hover:border-foreground/30",
                      )}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="보호자 이름">
                  <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" />
                </Field>
                <Field label="연락처">
                  <Input value={f.phone} inputMode="tel" placeholder="010-0000-0000" onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" />
                </Field>
                <Field label="어르신과의 관계">
                  <select className={select} value={f.relation} onChange={(e) => setF({ ...f, relation: e.target.value })}>
                    {["딸", "아들", "며느리", "사위", "배우자", "손자녀", "기타"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </Field>
                <Field label="장기요양 등급">
                  <select className={select} value={f.grade} onChange={(e) => setF({ ...f, grade: e.target.value })}>
                    {["1등급", "2등급", "3등급", "4등급", "5등급", "인지지원등급", "등급 신청 중"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field label="어르신 상태나 궁금한 점 (선택)">
                <Textarea rows={3} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="예: 치매 초기, 낮에는 혼자 걸으세요" />
              </Field>
              {err && (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {err}
                </p>
              )}
              <Button size="lg">{time ? `${dayLabel(date)} ${time} 상담 예약` : "상담 예약하기"}</Button>
            </form>
          )}
        </div>
      </Card>
    </Wrap>
  );
}

/* ================= 보호자 앱 ================= */
function FeedCard({ e, compact }: { e: Entry; compact?: boolean }) {
  const Icon = KIND_ICON[e.kind];
  return (
    <article className={cn("rounded-[18px] bg-white", compact ? "p-3.5" : "p-4")}>
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-full bg-muted text-foreground">
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold">{e.title}</p>
        </div>
        <time className="text-[13px] text-muted-foreground tabular-nums">{e.time}</time>
      </div>
      {e.photo && <img src={PHOTOS[e.photo]} alt="활동 사진" loading="lazy" className={cn("mt-3 w-full rounded-[12px] object-cover", compact ? "aspect-[16/9]" : "aspect-[4/3]")} />}
      {e.meal !== undefined && (
        <div className="mt-3 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${e.meal}%` }} />
          </div>
          <span className="text-[13px] font-semibold">{e.meal === 0 ? "거르셨어요" : e.meal === 100 ? "다 드셨어요" : `${e.meal}% 드셨어요`}</span>
        </div>
      )}
      {e.bp && (
        <p className="mt-2.5 flex gap-4 text-[14px]">
          <span>
            혈압 <b className="tabular-nums">{e.bp}</b>
          </span>
          <span>
            체온 <b className="tabular-nums">{e.temp}°</b>
          </span>
        </p>
      )}
      {e.detail && !compact && <p className="mt-2.5 text-[15px] leading-relaxed text-foreground/80">{e.detail}</p>}
      {!compact && <p className="mt-2 text-xs text-muted-foreground">{e.by}</p>}
    </article>
  );
}

function Family({ tab, entries, visits, setVisits, go }: { tab: string; entries: Entry[]; visits: Visit[]; setVisits: Set<Visit[]>; go: (r: string) => void }) {
  const today = ymd(dayOffset(0));
  const mine = entries.filter((e) => e.rid === ME.id);
  const t = (k: string, label: string, Icon: typeof HomeIcon) => (
    <button onClick={() => go(`family/${k}`)} className={cn("flex flex-1 cursor-pointer flex-col items-center gap-1 py-2.5 text-[11px] font-semibold", tab === k ? "text-foreground" : "text-muted-foreground/70")}>
      <Icon className="size-5" />
      {label}
    </button>
  );
  return (
    <div className="min-h-dvh bg-[#e9ecef] md:grid md:place-items-center md:py-10">
      <div className="relative mx-auto flex h-dvh w-full max-w-[420px] flex-col overflow-hidden bg-muted md:h-[820px] md:rounded-[44px] md:border-[10px] md:border-primary md:shadow-2xl">
        <header className="flex items-center gap-3 bg-muted px-5 pt-6 pb-3">
          <span className="grid size-11 place-items-center rounded-full bg-primary text-[17px] font-bold text-white">순</span>
          <div className="flex-1">
            <p className="text-[17px] font-bold">{ME.name} 어르신</p>
            <p className="text-[13px] text-muted-foreground">{ME.room}호 · 담당 오미숙 요양보호사</p>
          </div>
          <Bell className="size-5 text-muted-foreground" />
        </header>
        <div className="flex-1 overflow-y-auto px-4 pb-24">
          {tab === "today" && <FamilyToday list={mine.filter((e) => e.date === today)} />}
          {tab === "week" && <FamilyWeek list={mine} />}
          {tab === "visit" && <FamilyVisit visits={visits} setVisits={setVisits} />}
        </div>
        <nav className="absolute inset-x-0 bottom-0 flex border-t bg-white pb-[env(safe-area-inset-bottom)]">
          {t("today", "오늘", HomeIcon)}
          {t("week", "2주 기록", LineChart)}
          {t("visit", "면회 예약", CalendarDays)}
        </nav>
      </div>
    </div>
  );
}

function FamilyToday({ list }: { list: Entry[] }) {
  const sorted = list.slice().sort((a, b) => b.time.localeCompare(a.time));
  const meals = list.filter((e) => e.kind === "식사");
  const health = list.slice().reverse().find((e) => e.kind === "건강");
  const d = dayOffset(0);
  const avg = meals.length ? Math.round(meals.reduce((s, m) => s + (m.meal ?? 0), 0) / meals.length) : null;
  return (
    <>
      <p className="mt-2 mb-2.5 px-1 text-[13px] font-semibold text-muted-foreground">
        {d.getMonth() + 1}월 {d.getDate()}일 {wd(d)}요일
      </p>
      <div className="grid grid-cols-3 gap-2">
        {[
          [Utensils, "식사", avg === null ? "-" : `${avg}%`, `${meals.length}끼 평균`],
          [HeartPulse, "혈압", health?.bp ?? "-", health ? `${health.time} 측정` : "측정 전"],
          [Thermometer, "체온", health ? `${health.temp}°` : "-", "정상 범위"],
        ].map(([I, k, v, s]) => {
          const Icon = I as typeof Utensils;
          return (
            <div key={k as string} className="rounded-[18px] bg-white p-3.5">
              <p className="flex items-center gap-1 text-[12px] font-semibold text-muted-foreground">
                <Icon className="size-3.5" /> {k as string}
              </p>
              <p className="mt-1.5 text-[19px] font-bold tracking-tight tabular-nums">{v as string}</p>
              <p className="text-[11px] text-muted-foreground">{s as string}</p>
            </div>
          );
        })}
      </div>
      <p className="mt-6 mb-2.5 px-1 text-[15px] font-bold">오늘 소식 {sorted.length}개</p>
      <div className="space-y-2.5">
        {sorted.map((e) => (
          <FeedCard key={e.id} e={e} />
        ))}
        {!sorted.length && <p className="rounded-[18px] bg-white p-8 text-center text-[15px] text-muted-foreground">아직 오늘 기록이 없습니다. 아침 식사 후 첫 소식을 보내 드려요.</p>}
      </div>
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
  const avgMeal = Math.round(rows.reduce((s, r) => s + r.meal, 0) / rows.length);
  const sysVals = rows.map((r) => r.sys).filter(Boolean);
  return (
    <div className="space-y-3 pt-2">
      <section className="rounded-[18px] bg-white p-4">
        <p className="text-[13px] font-semibold text-muted-foreground">2주 평균 식사량</p>
        <p className="text-[24px] font-bold tabular-nums">{avgMeal}%</p>
        <div className="mt-4 flex h-28 items-end gap-1.5" role="img" aria-label={`2주 식사량, 평균 ${avgMeal}%`}>
          {rows.map((r, i) => (
            <div key={ymd(r.d)} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <div className={cn("w-full shrink-0 rounded-[4px]", i === rows.length - 1 ? "bg-primary" : "bg-primary/25")} style={{ height: `${Math.max(4, r.meal) * 0.9}px` }} />
              <span className="text-[10px] text-muted-foreground tabular-nums">{r.d.getDate()}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="rounded-[18px] bg-white p-4">
        <p className="text-[13px] font-semibold text-muted-foreground">아침 혈압 (수축기)</p>
        <p className="text-[24px] font-bold tabular-nums">
          {Math.min(...sysVals)}~{Math.max(...sysVals)}
        </p>
        <svg viewBox="0 0 280 90" className="mt-3 w-full" role="img" aria-label="2주 혈압 추이">
          <rect x="0" y={90 - ((140 - 100) / 50) * 90} width="280" height={((140 - 120) / 50) * 90} fill="#f2f4f6" />
          <polyline
            fill="none"
            stroke="var(--primary)"
            strokeWidth="2"
            strokeLinejoin="round"
            points={rows.map((r, i) => `${(i / (rows.length - 1)) * 270 + 5},${90 - ((r.sys - 100) / 50) * 90}`).join(" ")}
          />
          {rows.map((r, i) => (
            <circle key={i} cx={(i / (rows.length - 1)) * 270 + 5} cy={90 - ((r.sys - 100) / 50) * 90} r={i === rows.length - 1 ? 4 : 2.5} fill="var(--primary)" />
          ))}
        </svg>
        <p className="mt-1 text-[11px] text-muted-foreground">회색 띠는 120~140 구간입니다.</p>
      </section>
      <section className="rounded-[18px] bg-white p-4">
        <p className="mb-2 text-[13px] font-semibold text-muted-foreground">참여한 프로그램</p>
        <ul className="divide-y">
          {rows
            .filter((r) => r.act.length)
            .reverse()
            .map((r) => (
              <li key={ymd(r.d)} className="flex items-center gap-3 py-2.5">
                {r.act[0].photo && <img src={PHOTOS[r.act[0].photo]} alt="" className="size-10 rounded-[10px] object-cover" />}
                <span className="flex-1 text-[15px] font-semibold">{r.act.map((a) => a.title).join(", ")}</span>
                <span className="text-[13px] text-muted-foreground tabular-nums">
                  {md(r.d)} {wd(r.d)}
                </span>
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}

function FamilyVisit({ visits, setVisits }: { visits: Visit[]; setVisits: Set<Visit[]> }) {
  const days = Array.from({ length: 10 }, (_, i) => dayOffset(i + 1));
  const [date, setDate] = useState(ymd(days[0]));
  const [time, setTime] = useState("");
  const [people, setPeople] = useState(2);
  const [cancel, setCancel] = useState<Visit | null>(null);
  const left = (t: string) => VISIT_ROOMS - visits.filter((v) => v.date === date && v.time === t && v.status === "예약").length;
  const mine = visits.filter((v) => v.rid === ME.id && v.status === "예약").sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className="space-y-3 pt-2">
      {mine.map((v) => (
        <section key={v.id} className="flex items-center gap-3 rounded-[18px] bg-primary p-4 text-white">
          <CalendarCheck className="size-6 shrink-0" />
          <div className="flex-1">
            <p className="text-[12px] text-white/70">다가오는 면회</p>
            <p className="text-[16px] font-bold">
              {dayLabel(v.date)} {v.time} · {v.people}명
            </p>
          </div>
          <button className="cursor-pointer text-[13px] text-white/70 underline-offset-4 hover:underline" onClick={() => setCancel(v)}>
            취소
          </button>
        </section>
      ))}
      <section className="rounded-[18px] bg-white p-4">
        <p className="text-[15px] font-bold">새 면회 예약</p>
        <div className="scroll-x mt-3 flex gap-2 overflow-x-auto">
          {days.map((d) => {
            const on = date === ymd(d);
            return (
              <button
                key={ymd(d)}
                onClick={() => (setDate(ymd(d)), setTime(""))}
                className={cn("flex w-[52px] shrink-0 cursor-pointer flex-col items-center rounded-[12px] border py-1.5", on ? "border-primary bg-primary text-white" : "")}
              >
                <span className={cn("text-[11px]", on ? "text-white/70" : "text-muted-foreground")}>{wd(d)}</span>
                <span className="text-[14px] font-bold tabular-nums">{md(d)}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 grid gap-2">
          {VISIT_TIMES.map((t) => {
            const l = left(t);
            const on = time === t;
            return (
              <button
                key={t}
                disabled={l <= 0}
                onClick={() => setTime(t)}
                className={cn("flex cursor-pointer items-center justify-between rounded-[12px] border px-4 py-3 disabled:cursor-not-allowed disabled:opacity-40", on ? "border-primary ring-1 ring-primary" : "")}
              >
                <b className="text-[15px] tabular-nums">{t}</b>
                <span className="text-[13px] text-muted-foreground">{l <= 0 ? "가득 참" : `면회실 ${l}곳 비어 있음`}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-between">
          <span className="text-[15px] font-semibold">방문 인원</span>
          <div className="flex rounded-[12px] bg-muted p-1">
            {[1, 2, 3, 4].map((n) => (
              <button key={n} onClick={() => setPeople(n)} className={cn("h-8 w-11 cursor-pointer rounded-[9px] text-[14px] font-semibold", people === n ? "bg-white shadow-sm" : "text-muted-foreground")}>
                {n}명
              </button>
            ))}
          </div>
        </div>
        <Button
          size="lg"
          className="mt-4 w-full"
          disabled={!time}
          onClick={() => {
            setVisits((p) => [...p, { id: `v${Date.now()}`, rid: ME.id, date, time, who: "이정미", people, status: "예약" }]);
            toast.success(`${dayLabel(date)} ${time} 면회를 예약했어요.`);
            setTime("");
          }}
        >
          {time ? `${dayLabel(date)} ${time} 예약하기` : "시간을 골라 주세요"}
        </Button>
      </section>
      <Sheet open={!!cancel} onOpenChange={(v) => !v && setCancel(null)} title="면회 예약을 취소할까요?">
        {cancel && (
          <>
            <p className="text-[15px] text-muted-foreground">
              {dayLabel(cancel.date)} {cancel.time} 면회를 취소합니다.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Button variant="outline" size="lg" onClick={() => setCancel(null)}>
                돌아가기
              </Button>
              <Button
                size="lg"
                onClick={() => {
                  setVisits((p) => p.map((x) => (x.id === cancel.id ? { ...x, status: "취소" } : x)));
                  setCancel(null);
                  toast("면회 예약을 취소했어요.");
                }}
              >
                취소하기
              </Button>
            </div>
          </>
        )}
      </Sheet>
    </div>
  );
}

/* ================= 직원용 ================= */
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
  const today = ymd(dayOffset(0));
  const res = RESIDENTS.find((r) => r.id === rid)!;
  const countToday = (id: string) => entries.filter((e) => e.rid === id && e.date === today).length;
  const newConsults = consults.filter((c) => c.status === "새 신청").length;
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
    toast.success(`${res.name} 어르신 보호자에게 보냈어요`, { description: `${kind} 기록이 보호자 앱 오늘 탭에 올라갔습니다.` });
  };
  const pickKind = (k: Kind) => {
    setKind(k);
    setTitle(k === "식사" ? "점심 식사" : k === "활동" ? "오후 프로그램" : k === "투약" ? "점심 약 복용" : k === "메모" ? "담당 보호사 메모" : "건강 체크");
  };
  const nav = (k: string, label: string, Icon: typeof HomeIcon, n?: number) => (
    <button
      onClick={() => go(`staff/${k}`)}
      className={cn("flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-left text-[15px] font-semibold", tab === k ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}
    >
      <Icon className="size-4" />
      <span className="flex-1">{label}</span>
      {!!n && <span className="rounded-full bg-primary px-2 text-xs leading-5 text-white">{n}</span>}
    </button>
  );

  return (
    <div className="min-h-dvh bg-[#f7f8fa] pb-20 md:grid md:grid-cols-[220px_1fr]">
      <aside className="flex flex-col border-r bg-white p-4 md:min-h-dvh">
        <p className="px-3 py-2 text-[17px] font-bold">온담 레지던스</p>
        <p className="px-3 text-xs text-muted-foreground">직원용 · 오미숙 요양보호사</p>
        <nav className="mt-6 flex gap-1 md:block md:space-y-1">
          {nav("record", "생활 기록", ClipboardList)}
          {nav("desk", "상담·면회", Users, newConsults)}
        </nav>
        <button onClick={reset} className="mt-auto hidden cursor-pointer items-center gap-2 rounded-[10px] px-3 py-2 text-left text-sm text-muted-foreground hover:text-foreground md:flex">
          <RotateCcw className="size-4" /> 데이터 초기화
        </button>
      </aside>

      {tab === "record" ? (
        <main className="grid gap-5 p-5 md:p-8 lg:grid-cols-[260px_1fr]">
          <div>
            <div className="mb-3 flex rounded-[12px] bg-white p-1 shadow-[0_0_0_1px_var(--border)]">
              {[3, 4].map((f) => (
                <button key={f} onClick={() => setFloor(f)} className={cn("h-9 flex-1 cursor-pointer rounded-[9px] text-[14px] font-semibold", floor === f ? "bg-primary text-white" : "text-muted-foreground")}>
                  {f}층
                </button>
              ))}
            </div>
            <ul className="space-y-1.5">
              {RESIDENTS.filter((r) => r.floor === floor).map((r) => {
                const on = rid === r.id;
                return (
                  <li key={r.id}>
                    <button
                      onClick={() => setRid(r.id)}
                      className={cn("flex w-full cursor-pointer items-center gap-3 rounded-[14px] border bg-white p-3 text-left", on ? "border-primary ring-1 ring-primary" : "hover:border-foreground/25")}
                    >
                      <span className="grid size-10 place-items-center rounded-full bg-muted text-[15px] font-bold">{r.name[0]}</span>
                      <span className="flex-1">
                        <b className="block text-[15px]">{r.name}</b>
                        <span className="text-[12px] text-muted-foreground">
                          {r.room}호 · {r.grade} · {r.age}세
                        </span>
                      </span>
                      <Badge>{countToday(r.id)}</Badge>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
            <Card className="h-fit p-5 md:p-6">
              <div className="flex items-baseline gap-2">
                <h1 className="text-xl font-bold">{res.name} 어르신</h1>
                <span className="text-[13px] text-muted-foreground">보호자 {res.family}</span>
              </div>
              <div className="mt-5 grid grid-cols-5 gap-2">
                {(["식사", "투약", "활동", "건강", "메모"] as Kind[]).map((k) => {
                  const Icon = KIND_ICON[k];
                  const on = kind === k;
                  return (
                    <button
                      key={k}
                      onClick={() => pickKind(k)}
                      className={cn("flex cursor-pointer flex-col items-center gap-1.5 rounded-[12px] border py-3 text-[14px] font-semibold", on ? "border-primary bg-primary text-white" : "hover:border-foreground/30")}
                    >
                      <Icon className="size-5" />
                      {k}
                    </button>
                  );
                })}
              </div>
              <div className="mt-5 grid gap-4">
                {kind !== "건강" && (
                  <Field label="제목">
                    <Input value={title} onChange={(e) => setTitle(e.target.value)} />
                  </Field>
                )}
                {kind === "식사" && (
                  <div>
                    <p className="mb-2 text-[13px] font-semibold text-foreground/80">드신 양</p>
                    <div className="grid grid-cols-5 gap-2">
                      {[0, 25, 50, 75, 100].map((m) => (
                        <button key={m} onClick={() => setMeal(m)} className={cn("h-11 cursor-pointer rounded-[12px] border text-[15px] font-semibold", meal === m ? "border-primary ring-1 ring-primary" : "hover:border-foreground/30")}>
                          {m === 0 ? "거르심" : `${m}%`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {kind === "건강" && (
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="혈압">
                      <Input value={bp} onChange={(e) => setBp(e.target.value)} />
                    </Field>
                    <Field label="체온">
                      <Input value={temp} inputMode="decimal" onChange={(e) => setTemp(e.target.value)} />
                    </Field>
                  </div>
                )}
                {kind === "활동" && (
                  <div>
                    <p className="mb-2 text-[13px] font-semibold text-foreground/80">사진 첨부</p>
                    <div className="grid grid-cols-5 gap-2">
                      {(["garden", "art", "music", "exercise", "tea"] as const).map((p) => (
                        <button key={p} onClick={() => setPhoto(photo === p ? undefined : p)} aria-label="사진 고르기" className={cn("relative cursor-pointer overflow-hidden rounded-[12px]", photo === p && "ring-[3px] ring-primary")}>
                          <img src={PHOTOS[p]} alt="" className="aspect-square w-full object-cover" />
                          {photo === p && (
                            <span className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full bg-primary text-white">
                              <Check className="size-3" strokeWidth={3} />
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <Field label="보호자에게 남길 말 (선택)">
                  <Textarea rows={3} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="예: 오늘은 국을 특히 맛있게 드셨어요." />
                </Field>
                <Button size="lg" onClick={save}>
                  보호자에게 기록 보내기
                </Button>
              </div>
            </Card>

            <Card className="h-fit overflow-hidden">
              <div className="flex items-center justify-between border-b px-5 py-3.5">
                <b className="text-[15px]">오늘 남긴 기록</b>
                <a href="#/family" className="inline-flex items-center text-[13px] text-muted-foreground hover:text-foreground">
                  보호자 화면 <ChevronRight className="size-3.5" />
                </a>
              </div>
              <ul className="divide-y">
                {entries
                  .filter((e) => e.rid === rid && e.date === today)
                  .sort((a, b) => b.time.localeCompare(a.time))
                  .map((e) => {
                    const Icon = KIND_ICON[e.kind];
                    return (
                      <li key={e.id} className="flex items-center gap-3 px-5 py-3 text-[14px]">
                        <time className="w-11 text-muted-foreground tabular-nums">{e.time}</time>
                        <Icon className="size-4 text-muted-foreground" />
                        <span className="flex-1 truncate">{e.title}</span>
                        <span className="text-muted-foreground tabular-nums">{e.meal !== undefined ? `${e.meal}%` : e.bp ?? ""}</span>
                      </li>
                    );
                  })}
              </ul>
            </Card>
          </div>
        </main>
      ) : (
        <main className="space-y-6 p-5 md:p-8">
          <h1 className="text-2xl font-bold tracking-tight">상담·면회</h1>
          <Card className="overflow-hidden">
            <div className="border-b px-5 py-3.5">
              <b>입소 상담</b>
              <span className="ml-2 text-sm text-muted-foreground">새 신청 {newConsults}건</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-[14px]">
                <thead className="bg-muted/60 text-left text-[13px] text-muted-foreground">
                  <tr>
                    <th className="px-5 py-2.5 font-semibold">일시</th>
                    <th className="px-3 py-2.5 font-semibold">보호자</th>
                    <th className="px-3 py-2.5 font-semibold">관계·등급</th>
                    <th className="px-3 py-2.5 font-semibold">내용</th>
                    <th className="px-5 py-2.5 font-semibold">상태</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {consults
                    .slice()
                    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
                    .map((c) => (
                      <tr key={c.id}>
                        <td className="px-5 py-3 whitespace-nowrap tabular-nums">
                          {dayLabel(c.date)} {c.time}
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-semibold">{c.name}</p>
                          <p className="text-[12px] text-muted-foreground">{c.phone}</p>
                        </td>
                        <td className="px-3 py-3">
                          {c.relation} · {c.grade}
                        </td>
                        <td className="max-w-[260px] px-3 py-3 text-muted-foreground">{c.note || "-"}</td>
                        <td className="px-5 py-3">
                          <select
                            className="h-9 rounded-[10px] border border-input bg-white px-2 text-[13px] font-semibold"
                            value={c.status}
                            onChange={(e) => {
                              setConsults((p) => p.map((x) => (x.id === c.id ? { ...x, status: e.target.value as Consult["status"] } : x)));
                              toast(`${c.name}님 상담을 '${e.target.value}'(으)로 바꿨어요.`);
                            }}
                          >
                            <option>새 신청</option>
                            <option>상담 확정</option>
                            <option>상담 완료</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Card>
          <Card className="overflow-hidden">
            <div className="border-b px-5 py-3.5">
              <b>다가오는 면회</b>
            </div>
            <ul className="divide-y">
              {visits
                .filter((v) => v.status === "예약")
                .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
                .map((v) => {
                  const r = RESIDENTS.find((x) => x.id === v.rid)!;
                  return (
                    <li key={v.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 px-5 py-3 text-[14px]">
                      <span className="w-28 font-semibold tabular-nums">
                        {dayLabel(v.date)} {v.time}
                      </span>
                      <span className="flex-1">
                        {r.name} 어르신 · {r.room}호
                      </span>
                      <span className="text-muted-foreground">
                        {v.who} {v.people > 1 ? `외 ${v.people - 1}명` : ""}
                      </span>
                    </li>
                  );
                })}
            </ul>
          </Card>
          <Separator className="hidden" />
        </main>
      )}
    </div>
  );
}
