import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Bell, BookOpen, Check, CheckCircle2, ClipboardCheck, Lock, Megaphone, Pause, Play, PlayCircle, Users } from "lucide-react";
import { md, useHashRoute, useStored, wd, won, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input, Textarea } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, Stat, TD, TH, THead, Toast, Wrap } from "../shared/ui/layout";
import hero from "./img/hero.webp";
import lecture from "./img/lecture.webp";
import sutra from "./img/sutra.webp";
import meditate from "./img/meditate.webp";
import { COURSES, LESSONS, lessonDate, ME, seedApplicants, seedNotices, seedStudents, WEEK_NOW, type Applicant, type Mark, type Notice, type Student } from "./data";

const IMG = { hero, sutra, meditate };
const dl = (d: Date) => `${d.getMonth() + 1}월 ${d.getDate()}일(${wd(d)})`;
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const attended = (m: Mark) => m === "현장" || m === "온라인";

export default function App() {
  const [route, go] = useHashRoute("home");
  const [students, setStudents, r1] = useStored<Student[]>("malgeun:students:v2", seedStudents);
  const [apps, setApps, r2] = useStored<Applicant[]>("malgeun:apps:v2", seedApplicants);
  const [notices, setNotices, r3] = useStored<Notice[]>("malgeun:notices:v2", seedNotices);
  const [watch, setWatch, r4] = useStored<Record<number, number>>("malgeun:watch:v2", () => ({ 9: 35 }));
  const [seg, arg] = route.split("/");
  useEffect(() => window.scrollTo(0, 0), [seg, arg]);
  return (
    <>
      <Toast />
      {seg === "admin" ? (
        <Admin tab={arg || "roll"} students={students} setStudents={setStudents} apps={apps} setApps={setApps} notices={notices} setNotices={setNotices} reset={() => (r1(), r2(), r3(), r4(), toast("처음 데이터로 되돌렸습니다."))} />
      ) : (
        <div className="min-h-dvh">
          <Header seg={seg} go={go} />
          {seg === "class" ? (
            <Classroom students={students} setStudents={setStudents} notices={notices} watch={watch} setWatch={setWatch} />
          ) : seg === "apply" ? (
            <Apply cid={arg} go={go} setApps={setApps} />
          ) : (
            <Home go={go} />
          )}
          <footer className="mt-24 border-t py-10 text-[13px] text-muted-foreground">
            <Wrap className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <span className="font-display text-[15px] font-bold text-foreground">맑은숲 불교대학</span>
              <span>종무소 평일 09:00–17:00</span>
              <button onClick={() => go("admin")} className="ml-auto cursor-pointer hover:text-foreground">
                교무 화면
              </button>
            </Wrap>
          </footer>
        </div>
      )}
    </>
  );
}

function Header({ seg, go }: { seg: string; go: (r: string) => void }) {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
      <Wrap className="flex h-16 items-center gap-6">
        <button onClick={() => go("home")} className="flex cursor-pointer items-center gap-2.5">
          <svg viewBox="0 0 24 24" className="size-6 text-accent" aria-hidden>
            <path fill="currentColor" d="M12 3c1.6 2.2 2.4 4.4 2.4 6.6 0 1.7-.6 3.2-1.6 4.4 2.5-.9 4.9-2.6 6.7-5-.1 5.6-4 10-9.5 10.5C4.5 19 .6 14.6.5 9c1.8 2.4 4.2 4.1 6.7 5-1-1.2-1.6-2.7-1.6-4.4C5.6 7.4 6.4 5.2 8 3c.9 1.9 2.2 3.4 4 4.4 0 0 0-2.6 0-4.4z" transform="translate(2 0) scale(.85)" />
          </svg>
          <span className="font-display text-[18px] font-bold">맑은숲 불교대학</span>
        </button>
        <nav className="ml-auto flex items-center gap-1">
          <button onClick={() => go("home")} className={cn("hidden cursor-pointer rounded-md px-3 py-1.5 text-[14px] font-medium sm:block", seg !== "class" ? "text-foreground" : "text-muted-foreground")}>
            과정 안내
          </button>
          <Button size="sm" variant={seg === "class" ? "default" : "outline"} onClick={() => go("class")}>
            <BookOpen /> 내 강의실
          </Button>
        </nav>
      </Wrap>
    </header>
  );
}

function Home({ go }: { go: (r: string) => void }) {
  return (
    <>
      <section className="relative">
        <img src={hero} alt="법당에서 강의를 듣는 수강생들" className="h-[62vh] min-h-[420px] w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/35 to-transparent" />
        <Wrap className="absolute inset-0 flex flex-col justify-center text-white">
          <p className="text-[15px] text-white/80">2027년 봄학기 입학 접수 중</p>
          <h1 className="mt-3 max-w-xl font-display text-[38px] leading-[1.25] font-bold sm:text-[52px]">
            부처님 가르침을
            <br />
            처음부터 차근차근
          </h1>
          <p className="mt-4 max-w-md text-[16px] leading-relaxed text-white/85">법당에서 직접 듣고, 못 온 날은 강의실에서 다시 봅니다. 다시 보기도 출석으로 인정합니다.</p>
          <div className="mt-7 flex gap-2">
            <Button size="lg" className="bg-accent text-white hover:bg-accent/90" onClick={() => go("apply/basic")}>
              입학 신청
            </Button>
            <Button size="lg" variant="outline" className="border-white/40 bg-transparent text-white hover:bg-white/10" onClick={() => go("class")}>
              재학생 강의실
            </Button>
          </div>
        </Wrap>
      </section>
      <Wrap className="pt-16">
        <h2 className="font-display text-[26px] font-bold">과정</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {COURSES.map((c) => (
            <Card key={c.id} className="flex flex-col overflow-hidden">
              <img src={IMG[c.img]} alt="" className="aspect-[16/10] w-full object-cover" />
              <div className="flex flex-1 flex-col p-5">
                <p className="text-[13px] text-accent">{c.term}</p>
                <h3 className="mt-1 font-display text-[20px] font-bold">{c.name}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-foreground/75">{c.intro}</p>
                <dl className="mt-4 space-y-1 text-[13px]">
                  <div className="flex gap-3">
                    <dt className="w-12 text-muted-foreground">강사</dt>
                    <dd>{c.teacher}</dd>
                  </div>
                  <div className="flex gap-3">
                    <dt className="w-12 text-muted-foreground">수업</dt>
                    <dd>{c.classes.map((x) => x.label).join(" / ")}</dd>
                  </div>
                  <div className="flex gap-3">
                    <dt className="w-12 text-muted-foreground">등록금</dt>
                    <dd>{won(c.fee)}</dd>
                  </div>
                </dl>
                <Button className="mt-5" variant="outline" onClick={() => go("apply/" + c.id)}>
                  이 과정 신청
                </Button>
              </div>
            </Card>
          ))}
        </div>
        <div className="mt-16 grid gap-8 rounded-xl bg-muted p-8 md:grid-cols-3">
          {[
            ["법당 수업 + 다시 보기", "매주 법당에서 강의하고, 그날 밤 강의실에 영상이 올라옵니다."],
            ["출석 인정", "현장 출석, 또는 다시 보기 80% 이상 시청하면 출석으로 셉니다."],
            ["수료와 수계", "출석 80% 이상이면 수료하고, 원하는 분은 수계 법회에 참여합니다."],
          ].map(([t, d]) => (
            <div key={t}>
              <p className="font-display text-[18px] font-bold">{t}</p>
              <p className="mt-2 text-[14px] leading-relaxed text-foreground/75">{d}</p>
            </div>
          ))}
        </div>
      </Wrap>
    </>
  );
}

function Apply({ cid, go, setApps }: { cid?: string; go: (r: string) => void; setApps: (f: (p: Applicant[]) => Applicant[]) => void }) {
  const c = COURSES.find((x) => x.id === cid) ?? COURSES[0];
  const [cls, setCls] = useState(c.classes[0].id);
  const [done, setDone] = useState(false);
  if (done)
    return (
      <Wrap className="max-w-lg pt-20 text-center">
        <CheckCircle2 className="mx-auto size-12 text-accent" />
        <h1 className="mt-4 font-display text-[26px] font-bold">입학 신청을 받았습니다</h1>
        <p className="mt-2 text-[15px] text-muted-foreground">종무소에서 확인 후 입학 확정 문자를 보내 드립니다. 개강 전 오리엔테이션 일정도 함께 알려 드립니다.</p>
        <Button className="mt-6" onClick={() => go("home")}>
          처음으로
        </Button>
      </Wrap>
    );
  return (
    <Wrap className="grid max-w-4xl gap-10 pt-12 md:grid-cols-[minmax(0,1fr)_320px]">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setApps((p) => [{ id: "ap" + Date.now(), name: String(f.get("name")), dharma: String(f.get("dharma") || ""), phone: String(f.get("phone")), course: c.id, cls, at: ymd(new Date()), paid: true, status: "신청" }, ...p]);
          setDone(true);
          toast.success("등록금 결제가 끝났습니다.");
        }}
        className="space-y-5"
      >
        <h1 className="font-display text-[30px] font-bold">입학 신청</h1>
        <div>
          <p className="mb-2 text-[13px] font-medium">수업</p>
          <Segmented value={cls} onChange={setCls} options={c.classes.map((x) => ({ v: x.id, label: x.label }))} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="이름">
            <Input name="name" required />
          </Field>
          <Field label="법명" hint="없으면 비워 두세요">
            <Input name="dharma" />
          </Field>
        </div>
        <Field label="휴대폰 번호">
          <Input name="phone" required inputMode="tel" placeholder="010-0000-0000" />
        </Field>
        <Field label="신청 동기" hint="수업 준비에 참고합니다">
          <Textarea name="why" rows={3} placeholder="예: 절에 다닌 지는 오래됐지만 교리를 제대로 배운 적이 없어서" />
        </Field>
        <Button type="submit" size="lg" className="w-full">
          등록금 {won(c.fee)} 결제하고 신청
        </Button>
      </form>
      <Card className="h-fit overflow-hidden">
        <img src={IMG[c.img]} alt="" className="aspect-[16/10] w-full object-cover" />
        <div className="p-5">
          <p className="font-display text-[18px] font-bold">{c.name}</p>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {c.term} · {c.teacher}
          </p>
        </div>
      </Card>
    </Wrap>
  );
}

function Classroom({ students, setStudents, notices, watch, setWatch }: { students: Student[]; setStudents: (f: (p: Student[]) => Student[]) => void; notices: Notice[]; watch: Record<number, number>; setWatch: (f: (p: Record<number, number>) => Record<number, number>) => void }) {
  const me = students.find((s) => s.id === "me")!;
  const [play, setPlay] = useState<number | null>(null);
  const total = LESSONS.length;
  const att = me.marks.filter(attended).length;
  const need = Math.ceil(total * 0.8);
  const markOnline = (no: number) => {
    setStudents((ss) =>
      ss.map((s) => {
        if (s.id !== "me") return s;
        const marks = [...s.marks];
        while (marks.length < no) marks.push("");
        if (!attended(marks[no - 1])) marks[no - 1] = "온라인";
        return { ...s, marks };
      }),
    );
  };
  return (
    <Wrap className="grid gap-6 pt-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[13px] text-muted-foreground">
              {COURSES[0].name} · 수요 저녁반 · 학번 {ME.no}
            </p>
            <h1 className="mt-1 font-display text-[28px] font-bold">
              {ME.dharma}({ME.name}) 님의 강의실
            </h1>
          </div>
        </div>
        <Card className="mt-6 overflow-hidden">
          <div className="grid md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <button onClick={() => setPlay(WEEK_NOW)} className="group relative cursor-pointer">
              <img src={lecture} alt="" className="aspect-video size-full object-cover" />
              <span className="absolute inset-0 grid place-items-center bg-black/20 transition-colors group-hover:bg-black/30">
                <PlayCircle className="size-16 text-white drop-shadow" strokeWidth={1.4} />
              </span>
            </button>
            <div className="flex flex-col p-6">
              <Badge tone="solid" className="w-fit">
                이번 주 · {WEEK_NOW}강
              </Badge>
              <h2 className="mt-3 font-display text-[24px] font-bold">{LESSONS[WEEK_NOW - 1].title}</h2>
              <p className="mt-1 text-[14px] text-muted-foreground">
                {LESSONS[WEEK_NOW - 1].teacher} · {dl(lessonDate(WEEK_NOW))} 19:30 · {LESSONS[WEEK_NOW - 1].min}분
              </p>
              <div className="mt-auto pt-5">
                <div className="flex justify-between text-[13px]">
                  <span>시청</span>
                  <span className="tabular-nums">{watch[WEEK_NOW] ?? 0}%</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${watch[WEEK_NOW] ?? 0}%` }} />
                </div>
                <Button className="mt-4 w-full" onClick={() => setPlay(WEEK_NOW)}>
                  <Play /> {(watch[WEEK_NOW] ?? 0) > 0 ? "이어 보기" : "강의 보기"}
                </Button>
              </div>
            </div>
          </div>
        </Card>
        <h2 className="mt-10 mb-3 text-[18px] font-bold">전체 강의</h2>
        <Card className="divide-y">
          {LESSONS.map((l) => {
            const mark = me.marks[l.no - 1] ?? "";
            const open = l.no <= WEEK_NOW;
            const d = lessonDate(l.no);
            return (
              <div key={l.no} className={cn("flex items-center gap-4 px-5 py-3.5", !open && "opacity-55")}>
                <span className="w-8 text-[14px] text-muted-foreground tabular-nums">{l.no}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium">{l.title}</p>
                  <p className="text-[12px] text-muted-foreground">
                    {md(d)} · {l.teacher} · {l.min}분
                  </p>
                </div>
                {attended(mark) ? (
                  <Badge tone={mark === "현장" ? "solid" : "neutral"}>
                    <Check /> {mark} 출석
                  </Badge>
                ) : open && l.no < WEEK_NOW ? (
                  <Badge tone="danger">결석</Badge>
                ) : null}
                {open ? (
                  <Button size="sm" variant="ghost" onClick={() => setPlay(l.no)} aria-label={`${l.no}강 보기`}>
                    <Play />
                  </Button>
                ) : (
                  <span className="flex w-9 justify-center">
                    <Lock className="size-4 text-muted-foreground" />
                  </span>
                )}
              </div>
            );
          })}
        </Card>
      </div>
      <aside className="space-y-5 lg:pt-[68px]">
        <Card className="p-5">
          <CardHead title="출석" />
          <div className="mt-4 flex items-center gap-4">
            <Ring value={att / total} />
            <div className="text-[14px]">
              <p>
                <b className="text-[20px] tabular-nums">{att}</b> / {total}강
              </p>
              <p className="text-muted-foreground">수료까지 {Math.max(0, need - att)}강 더</p>
            </div>
          </div>
          <p className="mt-4 text-[12px] leading-relaxed text-muted-foreground">현장 출석, 또는 다시 보기를 80% 이상 보면 출석으로 셉니다. 전체 {need}강 이상이면 수료합니다.</p>
        </Card>
        <Card className="p-5">
          <CardHead title="공지" />
          <ul className="mt-3 space-y-4">
            {notices.map((n) => (
              <li key={n.id}>
                <p className="text-[12px] text-muted-foreground">{md(parse(n.date))}</p>
                <p className="text-[15px] font-semibold">{n.title}</p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-foreground/75">{n.body}</p>
              </li>
            ))}
          </ul>
        </Card>
      </aside>
      <Player no={play} close={() => setPlay(null)} pct={play ? (watch[play] ?? (me.marks[play - 1] ? 100 : 0)) : 0} setPct={(v) => play && setWatch((w) => ({ ...w, [play]: v }))} onDone={(no) => markOnline(no)} />
    </Wrap>
  );
}

function Ring({ value }: { value: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 64 64" className="size-16 -rotate-90">
      <circle cx="32" cy="32" r={r} fill="none" stroke="var(--muted)" strokeWidth="7" />
      <circle cx="32" cy="32" r={r} fill="none" stroke="var(--accent)" strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value)} />
    </svg>
  );
}

function Player({ no, close, pct, setPct, onDone }: { no: number | null; close: () => void; pct: number; setPct: (v: number) => void; onDone: (no: number) => void }) {
  const [on, setOn] = useState(false);
  const cur = useRef(pct);
  cur.current = pct;
  useEffect(() => {
    if (!on || !no) return;
    const t = setInterval(() => {
      const v = Math.min(100, cur.current + 3);
      setPct(v);
      if (v >= 80 && cur.current < 80) {
        onDone(no);
        toast.success(`${no}강 출석으로 인정되었습니다.`);
      }
      if (v >= 100) setOn(false);
    }, 250);
    return () => clearInterval(t);
  }, [on, no]); // eslint-disable-line
  useEffect(() => {
    if (!no) setOn(false);
  }, [no]);
  const l = no ? LESSONS[no - 1] : null;
  return (
    <Sheet open={!!no} onOpenChange={(v) => !v && close()} title={l ? `${l.no}강 · ${l.title}` : ""} className="sm:max-w-3xl">
      {l && (
        <>
          <div className="relative overflow-hidden rounded-lg bg-black">
            <img src={lecture} alt="" className={cn("aspect-video w-full object-cover transition-opacity", on ? "opacity-100" : "opacity-70")} />
            {!on && (
              <button onClick={() => setOn(true)} className="absolute inset-0 grid cursor-pointer place-items-center" aria-label="재생">
                <PlayCircle className="size-16 text-white" strokeWidth={1.4} />
              </button>
            )}
            <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-gradient-to-t from-black/80 to-transparent px-4 pt-8 pb-3 text-white">
              <button onClick={() => setOn(!on)} className="cursor-pointer" aria-label={on ? "일시 정지" : "재생"}>
                {on ? <Pause className="size-5" /> : <Play className="size-5" />}
              </button>
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
                <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
              </div>
              <span className="text-[12px] tabular-nums">
                {Math.round((l.min * pct) / 100)}:00 / {l.min}:00
              </span>
            </div>
          </div>
          <p className="mt-3 text-[13px] text-muted-foreground">
            {l.teacher} · {dl(lessonDate(l.no))} 법당 강의 녹화 · 80% 이상 보면 출석 인정
          </p>
        </>
      )}
    </Sheet>
  );
}

/* ───────────────────────── 교무 ───────────────────────── */

type AdminProps = {
  tab: string;
  students: Student[];
  setStudents: (f: Student[] | ((p: Student[]) => Student[])) => void;
  apps: Applicant[];
  setApps: (f: Applicant[] | ((p: Applicant[]) => Applicant[])) => void;
  notices: Notice[];
  setNotices: (f: Notice[] | ((p: Notice[]) => Notice[])) => void;
  reset: () => void;
};

function Admin(p: AdminProps) {
  const pending = p.apps.filter((a) => a.status === "신청").length;
  const nav = [
    { id: "roll", label: "출석부", icon: ClipboardCheck },
    { id: "apps", label: "입학 신청", icon: Users, badge: pending },
    { id: "notice", label: "공지 보내기", icon: Megaphone },
  ];
  const titles: Record<string, string> = { roll: "출석부", apps: "입학 신청", notice: "공지 보내기" };
  return (
    <AdminShell brand="맑은숲 불교대학" sub="교무" nav={nav} active={p.tab} base="admin" onReset={p.reset} title={titles[p.tab] ?? ""} actions={<Button size="sm" variant="outline" onClick={() => (location.hash = "/class")}>강의실 보기</Button>}>
      {p.tab === "apps" ? <Apps {...p} /> : p.tab === "notice" ? <Notices {...p} /> : <Roll {...p} />}
    </AdminShell>
  );
}

const CYCLE: Mark[] = ["현장", "온라인", "결석"];
function Roll({ students, setStudents }: AdminProps) {
  const [cls, setCls] = useState("wed");
  const list = students.filter((s) => s.cls === cls);
  const weeks = WEEK_NOW;
  const rate = (s: Student) => s.marks.slice(0, weeks - 1).filter(attended).length / (weeks - 1);
  const risk = list.filter((s) => rate(s) < 0.8);
  const todayCount = list.filter((s) => attended(s.marks[weeks - 1] ?? "")).length;
  const set = (id: string, w: number) =>
    setStudents((ss) =>
      ss.map((s) => {
        if (s.id !== id) return s;
        const marks = [...s.marks];
        while (marks.length < w + 1) marks.push("");
        const i = CYCLE.indexOf(marks[w]);
        marks[w] = CYCLE[(i + 1) % CYCLE.length];
        return { ...s, marks };
      }),
    );
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          value={cls}
          onChange={setCls}
          options={[
            { v: "wed", label: "기본 · 수요 저녁반" },
            { v: "sat", label: "기본 · 토요 오전반" },
          ]}
        />
        <span className="text-[13px] text-muted-foreground">
          {WEEK_NOW}강 {LESSONS[WEEK_NOW - 1].title} · {dl(lessonDate(WEEK_NOW))}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="재학생" value={`${list.length}명`} />
        <Stat label={`오늘 ${WEEK_NOW}강 출석`} value={`${todayCount}명`} sub="칸을 눌러 표시" />
        <Stat label="평균 출석률" value={`${Math.round((list.reduce((a, s) => a + rate(s), 0) / list.length) * 100)}%`} sub={`1–${weeks - 1}강`} />
        <Stat label="출석 80% 미만" value={`${risk.length}명`} sub="안부 문자 대상" alert onClick={() => toast.success(`${risk.length}분께 다시 보기 안내 문자를 보냈습니다.`)} />
      </div>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[14px]">
            <THead>
              <TH>이름 (법명)</TH>
              {Array.from({ length: weeks }, (_, w) => (
                <TH key={w} className={cn("w-11 px-0 text-center", w === weeks - 1 && "bg-primary text-white")}>
                  {w + 1}
                </TH>
              ))}
              <TH r>출석률</TH>
            </THead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id} className="border-t">
                  <TD>
                    <span className="font-medium">{s.name}</span> <span className="text-muted-foreground">{s.dharma}</span>
                  </TD>
                  {Array.from({ length: weeks }, (_, w) => {
                    const m = s.marks[w] ?? "";
                    const today = w === weeks - 1;
                    return (
                      <td key={w} className={cn("px-0 py-2 text-center", today && "bg-primary/5")}>
                        <button
                          onClick={() => set(s.id, w)}
                          aria-label={`${s.name} ${w + 1}강`}
                          title={m || "미표시"}
                          className={cn(
                            "mx-auto grid size-7 cursor-pointer place-items-center rounded-md text-[11px] font-semibold",
                            m === "현장" ? "bg-primary text-white" : m === "온라인" ? "bg-accent/15 text-accent" : m === "결석" ? "text-destructive" : today ? "border border-dashed border-foreground/30" : "",
                          )}
                        >
                          {m === "현장" ? "현" : m === "온라인" ? "온" : m === "결석" ? "결" : ""}
                        </button>
                      </td>
                    );
                  })}
                  <TD r className={cn("tabular-nums", rate(s) < 0.8 && "font-semibold text-destructive")}>
                    {Math.round(rate(s) * 100)}%
                  </TD>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center gap-4 border-t px-4 py-3 text-[12px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <i className="size-3 rounded-sm bg-primary" /> 현장
          </span>
          <span className="flex items-center gap-1.5">
            <i className="size-3 rounded-sm bg-accent/30" /> 온라인 다시 보기 80% 이상
          </span>
          <span>결 = 결석</span>
          <span className="ml-auto">다시 보기 출석은 시청 기록으로 자동 표시됩니다</span>
        </div>
      </Card>
    </div>
  );
}

function Apps({ apps, setApps, setStudents }: AdminProps) {
  const [f, setF] = useState<"신청" | "입학 확정">("신청");
  const list = apps.filter((a) => a.status === f);
  return (
    <Card className="overflow-hidden">
      <div className="p-4">
        <Segmented
          className="w-fit"
          value={f}
          onChange={setF}
          options={[
            { v: "신청", label: `확인 필요 ${apps.filter((a) => a.status === "신청").length}` },
            { v: "입학 확정", label: `입학 확정 ${apps.filter((a) => a.status === "입학 확정").length}` },
          ]}
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-[14px]">
          <THead>
            <TH>신청일</TH>
            <TH>이름</TH>
            <TH>법명</TH>
            <TH>과정 · 반</TH>
            <TH>연락처</TH>
            <TH>등록금</TH>
            <TH />
          </THead>
          <tbody>
            {list.map((a) => {
              const c = COURSES.find((x) => x.id === a.course)!;
              return (
                <tr key={a.id} className="border-t">
                  <TD className="text-muted-foreground tabular-nums">{md(parse(a.at))}</TD>
                  <TD className="font-medium">{a.name}</TD>
                  <TD>{a.dharma || <span className="text-muted-foreground">—</span>}</TD>
                  <TD>
                    {c.name}
                    <span className="block text-[12px] text-muted-foreground">{c.classes.find((x) => x.id === a.cls)?.label}</span>
                  </TD>
                  <TD className="tabular-nums">{a.phone}</TD>
                  <TD>{a.paid ? <Badge tone="primary">납부</Badge> : <Badge tone="warn">미납</Badge>}</TD>
                  <TD r>
                    {a.status === "신청" ? (
                      <div className="flex justify-end gap-1">
                        {!a.paid && (
                          <Button size="sm" variant="ghost" onClick={() => toast.success(`${a.name}님께 등록금 납부 안내를 보냈습니다.`)}>
                            납부 안내
                          </Button>
                        )}
                        <Button
                          size="sm"
                          disabled={!a.paid}
                          onClick={() => {
                            setApps((p) => p.map((x) => (x.id === a.id ? { ...x, status: "입학 확정" } : x)));
                            if (a.course === "basic") setStudents((ss) => [...ss, { id: "n" + a.id, name: a.name, dharma: a.dharma || "—", cls: a.cls, phone: a.phone, marks: [] }]);
                            toast.success(`${a.name}님 입학을 확정하고 학번과 강의실 안내를 보냈습니다.`);
                          }}
                        >
                          입학 확정
                        </Button>
                      </div>
                    ) : (
                      <Badge>확정</Badge>
                    )}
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

function Notices({ notices, setNotices, students }: AdminProps) {
  const [to, setTo] = useState("all");
  const n = to === "all" ? students.length : students.filter((s) => s.cls === to).length;
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card className="p-5">
        <CardHead title="새 공지" />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setNotices((p) => [{ id: "n" + Date.now(), date: ymd(new Date()), title: String(f.get("title")), body: String(f.get("body")) }, ...p]);
            e.currentTarget.reset();
            toast.success(`강의실에 올리고 ${n}명에게 문자로 보냈습니다.`);
          }}
          className="mt-4 space-y-4"
        >
          <div>
            <p className="mb-1.5 text-[13px] font-medium">받는 사람</p>
            <Segmented
              value={to}
              onChange={setTo}
              options={[
                { v: "all", label: "기본과정 전체" },
                { v: "wed", label: "수요반" },
                { v: "sat", label: "토요반" },
              ]}
            />
          </div>
          <Field label="제목">
            <Input name="title" required placeholder="예: 다음 주 수업 장소 안내" />
          </Field>
          <Field label="내용">
            <Textarea name="body" required rows={5} />
          </Field>
          <Button type="submit" className="w-full">
            <Bell /> {n}명에게 보내기
          </Button>
        </form>
      </Card>
      <Card className="p-5">
        <CardHead title="보낸 공지" />
        <ul className="mt-3 divide-y">
          {notices.map((x) => (
            <li key={x.id} className="py-3">
              <p className="text-[12px] text-muted-foreground">{md(parse(x.date))}</p>
              <p className="font-semibold">{x.title}</p>
              <p className="text-[13px] text-foreground/75">{x.body}</p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
