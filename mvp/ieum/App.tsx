import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Briefcase, Building2, Check, ClipboardList, FileText, MapPin, Monitor, NotebookPen, Smartphone, Users } from "lucide-react";
import { md, useHashRoute, useStored, wd, won, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Textarea } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, Stat, TD, TH, THead, Toast } from "../shared/ui/layout";
import { Logo } from "../shared/ui/logo";
import factoryImg from "./img/factory.webp";
import labImg from "./img/lab.webp";
import internImg from "./img/intern.webp";
import { ME, ORGS, POSTS, seedApps, seedInterns, type App as Ap, type Intern, type Post } from "./data";

const TODAY = ymd(new Date());
const parse = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dl = (s: string) => `${md(parse(s))}(${wd(parse(s))})`;
const dday = (s: string) => Math.round((parse(s).getTime() - parse(TODAY).getTime()) / 86400000);
const O = Object.fromEntries(ORGS.map((o) => [o.id, o]));
const P = Object.fromEntries(POSTS.map((p) => [p.id, p]));
const IMG = { factory: factoryImg, lab: labImg, intern: internImg };
const stTone = (s: Ap["status"]) => (s === "확정" ? "primary" : s === "서류 통과" ? "warn" : s === "불합격" ? "neutral" : "neutral");

type Ctx = { apps: Ap[]; setApps: (f: Ap[] | ((p: Ap[]) => Ap[])) => void; interns: Intern[]; setInterns: (f: Intern[] | ((p: Intern[]) => Intern[])) => void; go: (r: string) => void };

export default function App() {
  const [route, go] = useHashRoute("");
  const [apps, setApps, r1] = useStored<Ap[]>(`ieum:apps:${TODAY}`, seedApps);
  const [interns, setInterns, r2] = useStored<Intern[]>(`ieum:in:${TODAY}`, seedInterns);
  const [seg, arg] = route.split("/");
  useEffect(() => { window.scrollTo(0, 0); }, [seg, arg]);
  const admin = seg === "admin";
  const c: Ctx = { apps, setApps, interns, setInterns, go };
  return (
    <>
      <Toast />
      {admin ? <Admin tab={arg || "posts"} {...c} reset={() => (r1(), r2(), toast("처음 데이터로 되돌렸습니다."))} /> : <Student view={seg || "home"} id={arg} {...c} />}
      <nav aria-label="화면 바꾸기" className={cn("fixed left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-[#0b2530]/95 p-1 whitespace-nowrap shadow-lg backdrop-blur md:right-5 md:left-auto md:translate-x-0", admin ? "bottom-4" : "bottom-[96px] md:bottom-4")}>
        {(
          [
            ["", "학생 앱", Smartphone],
            ["admin/posts", "현장실습지원센터", Monitor],
          ] as const
        ).map(([r, l, Icon]) => (
          <button key={r} onClick={() => go(r)} className={cn("flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold", (r === "") === !admin ? "bg-white text-foreground" : "text-white/75 hover:text-white")}>
            <Icon className="size-3.5" /> {l}
          </button>
        ))}
      </nav>
    </>
  );
}

/* ───────────────────────── 학생 앱 ───────────────────────── */

function Student({ view, id, apps, setApps, go }: Ctx & { view: string; id?: string }) {
  const mine = apps.filter((a) => a.student === ME.name);
  const [onlyMine, setOnlyMine] = useState(true);
  const list = POSTS.filter((p) => !onlyMine || p.dept.includes(ME.dept)).concat(onlyMine ? [] : []);
  const post = view === "post" && id ? P[id] : undefined;
  return (
    <div className="min-h-dvh bg-[#dfe7ea] md:grid md:place-items-center md:py-8">
      <div className="relative mx-auto flex h-dvh w-full max-w-[420px] flex-col overflow-hidden bg-[#f5f8f9] md:h-[820px] md:rounded-[36px] md:border md:border-black/10 md:shadow-2xl">
        {post ? (
          <PostView p={post} applied={mine.find((a) => a.post === post.id)} back={() => go("")} apply={(motive) => (setApps((x) => [...x, { id: `a${Date.now()}`, post: post.id, student: ME.name, dept: ME.dept, year: ME.year, gpa: ME.gpa, at: TODAY, status: "지원", motive }]), toast.success("지원했습니다. 서류 결과는 앱 알림으로 알려드려요."), go("mine"))} />
        ) : (
          <>
            <header className="flex items-center justify-between px-5 pt-5">
              <Logo v="bridge" label="한누리대학교" />
              <span className="text-[12.5px] text-muted-foreground">
                {ME.dept} {ME.year}학년 {ME.name}
              </span>
            </header>
            <main className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-6">
              {view === "mine" ? (
                <>
                  <p className="mb-3 px-1 text-[18px] font-bold">내 지원</p>
                  {mine.length ? (
                    <div className="space-y-3">
                      {mine.map((a) => {
                        const p = P[a.post];
                        const steps = ["지원", "서류 통과", "확정"];
                        const idx = steps.indexOf(a.status);
                        return (
                          <Card key={a.id} className="p-4">
                            <p className="text-[12.5px] text-muted-foreground">{O[p.org].name}</p>
                            <p className="text-[15.5px] font-semibold">{p.title}</p>
                            <ol className="mt-3 flex items-center gap-1">
                              {steps.map((s, i) => (
                                <li key={s} className="flex flex-1 flex-col gap-1">
                                  <span className={cn("h-1.5 rounded-full", i <= idx ? "bg-primary" : "bg-muted")} />
                                  <span className={cn("text-[12px]", i === idx ? "font-semibold" : "text-muted-foreground")}>{s}</span>
                                </li>
                              ))}
                            </ol>
                            <p className="mt-2 text-[12.5px] text-muted-foreground">
                              {dl(a.at)} 지원 · 서류 발표 {dl(p.deadline)} 이후
                            </p>
                          </Card>
                        );
                      })}
                    </div>
                  ) : (
                    <Card className="p-6 text-center text-[14px] text-muted-foreground">
                      아직 지원한 공고가 없어요.
                      <Button className="mt-3 w-full" onClick={() => go("")}>
                        공고 보러 가기
                      </Button>
                    </Card>
                  )}
                  <Card className="mt-4 p-4 text-[13.5px]">
                    <p className="font-bold">학점 인정 안내</p>
                    <p className="mt-1 text-muted-foreground">8주(320시간) 실습은 전공선택 6학점, 6주(240시간)는 4학점으로 인정됩니다. 실습 기간 동안 매주 금요일까지 실습일지를 올려 주세요.</p>
                  </Card>
                </>
              ) : (
                <>
                  <div className="overflow-hidden rounded-[16px] bg-primary text-white">
                    <div className="p-5">
                      <p className="text-[13px] text-white/70">2027 동계 현장실습</p>
                      <p className="mt-1 text-[20px] leading-snug font-bold">
                        모집 중 {POSTS.length}개 기관
                        <br />
                        {POSTS.reduce((a, p) => a + p.seats, 0)}명 선발
                      </p>
                      <p className="mt-2 text-[12.5px] text-white/70">1월 5일부터 · 실습지원금 월 200만 원 이상</p>
                    </div>
                  </div>
                  <div className="mt-5 mb-2 flex items-center justify-between px-1">
                    <p className="text-[15px] font-bold">공고</p>
                    <Segmented
                      value={onlyMine ? "mine" : "all"}
                      onChange={(v) => setOnlyMine(v === "mine")}
                      options={[
                        { v: "mine", label: "내 전공" },
                        { v: "all", label: "전체" },
                      ]}
                    />
                  </div>
                  <div className="space-y-3">
                    {list.map((p) => {
                      const n = apps.filter((a) => a.post === p.id).length;
                      const applied = mine.some((a) => a.post === p.id);
                      return (
                        <button key={p.id} onClick={() => go(`post/${p.id}`)} className="flex w-full cursor-pointer gap-3 overflow-hidden rounded-[14px] bg-white p-3 text-left shadow-sm ring-1 ring-black/5">
                          <img src={IMG[p.img]} alt="" className="size-20 shrink-0 rounded-[10px] object-cover" />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                              {O[p.org].name} · {O[p.org].city}
                              {applied && <Badge tone="primary">지원함</Badge>}
                            </span>
                            <b className="mt-0.5 block text-[14.5px] leading-snug">{p.title}</b>
                            <span className="mt-1 block text-[12px] text-muted-foreground">
                              {p.weeks}주 · {p.seats}명 · 지원 {n}명 · <span className={cn(dday(p.deadline) <= 2 && "font-semibold text-destructive")}>마감 D-{dday(p.deadline)}</span>
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </main>
            <nav className="grid shrink-0 grid-cols-2 border-t bg-white pb-2">
              {(
                [
                  ["", "공고", Briefcase],
                  ["mine", "내 지원", FileText],
                ] as const
              ).map(([r, l, Icon]) => (
                <button key={r} onClick={() => go(r)} className={cn("flex cursor-pointer flex-col items-center gap-0.5 pt-2.5 text-[11.5px]", (view === "home" ? "" : view) === r ? "font-semibold text-primary" : "text-muted-foreground")}>
                  <Icon className="size-5" /> {l}
                </button>
              ))}
            </nav>
          </>
        )}
      </div>
    </div>
  );
}

function PostView({ p, applied, back, apply }: { p: Post; applied?: Ap; back: () => void; apply: (motive: string) => void }) {
  const [open, setOpen] = useState(false);
  const [motive, setMotive] = useState("");
  const o = O[p.org];
  return (
    <>
      <main className="min-h-0 flex-1 overflow-y-auto pb-28">
        <div className="relative h-52">
          <img src={IMG[p.img]} alt="" className="absolute inset-0 size-full object-cover" />
          <button onClick={back} aria-label="뒤로" className="absolute top-4 left-4 grid size-9 cursor-pointer place-items-center rounded-full bg-black/40 text-white">
            <ArrowLeft className="size-5" />
          </button>
        </div>
        <div className="space-y-4 px-5 pt-5">
          <div>
            <p className="text-[13px] text-muted-foreground">
              {o.name} · {o.kind}
            </p>
            <h1 className="mt-1 text-[21px] leading-snug font-bold">{p.title}</h1>
          </div>
          <dl className="grid grid-cols-2 gap-3 rounded-[12px] bg-white p-4 text-[13.5px] ring-1 ring-black/5">
            {[
              ["기간", `${dl(p.start)}부터 ${p.weeks}주`],
              ["선발", `${p.seats}명`],
              ["지원금", `월 ${won(p.pay)}`],
              ["근무지", o.city],
              ["대상", p.dept.join(", ")],
              ["마감", `${dl(p.deadline)} (D-${dday(p.deadline)})`],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-[12px] text-muted-foreground">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <div>
            <p className="text-[15px] font-bold">하게 되는 일</p>
            <ul className="mt-2 space-y-1.5 text-[14px]">
              {p.tasks.map((t) => (
                <li key={t} className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" /> {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[12px] bg-white p-4 text-[13.5px] ring-1 ring-black/5">
            <p className="font-bold">현장 지도자</p>
            <p className="mt-1 text-muted-foreground">{o.mentor}</p>
            <p className="mt-2 flex items-center gap-1 text-muted-foreground">
              <MapPin className="size-3.5" /> {o.city} · 통근버스 운행
            </p>
          </div>
        </div>
      </main>
      <div className="absolute inset-x-0 bottom-0 border-t bg-white p-4">
        {applied ? (
          <Button size="lg" variant="outline" className="w-full" disabled>
            지원 완료 · {applied.status}
          </Button>
        ) : (
          <Button size="lg" className="w-full" onClick={() => setOpen(true)}>
            지원하기
          </Button>
        )}
      </div>
      <Sheet open={open} onOpenChange={setOpen} title="지원서">
        <div className="space-y-4 text-[14px]">
          <div className="rounded-md bg-muted p-3">
            <p className="font-semibold">
              {ME.name} · {ME.dept} {ME.year}학년
            </p>
            <p className="text-[12.5px] text-muted-foreground">학번 {ME.no} · 평점 {ME.gpa} · 학사 정보에서 자동으로 들어갑니다</p>
          </div>
          <Field label="지원 동기">
            <Textarea value={motive} onChange={(e) => setMotive(e.target.value)} placeholder="이 실습에서 해 보고 싶은 일, 관련 수업이나 프로젝트" className="min-h-28" />
          </Field>
          <Button size="lg" className="w-full" onClick={() => (motive.length < 10 ? toast.error("지원 동기를 조금 더 적어 주세요.") : (setOpen(false), apply(motive)))}>
            지원서 보내기
          </Button>
        </div>
      </Sheet>
    </>
  );
}

/* ───────────────────────── 현장실습지원센터 ───────────────────────── */

function Admin({ tab, apps, setApps, interns, setInterns, reset }: Ctx & { tab: string; reset: () => void }) {
  const pendingLogs = interns.filter((i) => i.logs.includes("제출")).length;
  const nav = [
    { id: "posts", label: "공고·선발", icon: ClipboardList },
    { id: "logs", label: "실습 중", icon: NotebookPen, badge: pendingLogs },
    { id: "orgs", label: "실습기관", icon: Building2 },
  ];
  const titles: Record<string, string> = { posts: "2027 동계 현장실습 · 공고·선발", logs: "2학기 학기제 현장실습 · 14주차", orgs: "실습기관" };
  return (
    <AdminShell brand="한누리대학교" logo="bridge" sub="현장실습지원센터" nav={nav} active={tab} base="admin/" onReset={reset} title={titles[tab] ?? ""}>
      {tab === "logs" ? <Logs interns={interns} setInterns={setInterns} /> : tab === "orgs" ? <Orgs apps={apps} interns={interns} /> : <Posts apps={apps} setApps={setApps} />}
    </AdminShell>
  );
}

function Posts({ apps, setApps }: Pick<Ctx, "apps" | "setApps">) {
  const [sel, setSel] = useState<string>(POSTS[0].id);
  const p = P[sel];
  const list = apps.filter((a) => a.post === sel).sort((a, b) => b.gpa - a.gpa);
  const set = (id: string, status: Ap["status"]) => setApps((x) => x.map((a) => (a.id === id ? { ...a, status } : a)));
  const confirmed = list.filter((a) => a.status === "확정").length;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="모집 인원" value={`${POSTS.reduce((a, x) => a + x.seats, 0)}명`} sub={`${POSTS.length}개 기관`} />
        <Stat label="지원자" value={`${apps.length}명`} sub={`경쟁률 ${(apps.length / POSTS.reduce((a, x) => a + x.seats, 0)).toFixed(1)} : 1`} />
        <Stat label="확정" value={`${apps.filter((a) => a.status === "확정").length}명`} />
        <Stat label="마감 임박" value={`${POSTS.filter((x) => dday(x.deadline) <= 2).length}건`} alert sub="2일 이내" />
      </div>
      <div className="grid gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card className="overflow-hidden">
          <CardHead title="공고" />
          <ul className="divide-y">
            {POSTS.map((x) => {
              const n = apps.filter((a) => a.post === x.id);
              return (
                <li key={x.id}>
                  <button onClick={() => setSel(x.id)} className={cn("w-full cursor-pointer px-5 py-3 text-left", sel === x.id ? "bg-primary/5" : "hover:bg-muted/30")}>
                    <p className="text-[12.5px] text-muted-foreground">
                      {O[x.org].name} · 마감 {dl(x.deadline)}
                    </p>
                    <p className="text-[14.5px] font-semibold">{x.title}</p>
                    <div className="mt-1.5 flex items-center gap-2 text-[12.5px]">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <div className="h-full bg-primary" style={{ width: `${(n.filter((a) => a.status === "확정").length / x.seats) * 100}%` }} />
                      </div>
                      <span className="text-muted-foreground">
                        확정 {n.filter((a) => a.status === "확정").length}/{x.seats} · 지원 {n.length}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card className="overflow-hidden">
          <CardHead title={`${O[p.org].name} · ${p.title}`} sub={`확정 ${confirmed}/${p.seats}`} />
          <table className="w-full text-[14px]">
            <THead>
              <TH>학생</TH>
              <TH>학과</TH>
              <TH r>평점</TH>
              <TH>지원일</TH>
              <TH>상태</TH>
              <TH />
            </THead>
            <tbody className="divide-y">
              {list.map((a) => (
                <tr key={a.id}>
                  <TD className="font-semibold">{a.student}</TD>
                  <TD className="text-muted-foreground">
                    {a.dept} {a.year}
                  </TD>
                  <TD r>{a.gpa.toFixed(2)}</TD>
                  <TD className="text-muted-foreground num">{dl(a.at)}</TD>
                  <TD>
                    <Badge tone={stTone(a.status)}>{a.status}</Badge>
                  </TD>
                  <TD r>
                    {a.status === "지원" && (
                      <span className="flex justify-end gap-1">
                        <Button size="sm" variant="outline" onClick={() => set(a.id, "불합격")}>
                          불합격
                        </Button>
                        <Button size="sm" onClick={() => (set(a.id, "서류 통과"), toast(`${a.student} 서류 통과. 기관 면접 명단에 올렸습니다.`))}>
                          서류 통과
                        </Button>
                      </span>
                    )}
                    {a.status === "서류 통과" && (
                      <Button size="sm" disabled={confirmed >= p.seats} onClick={() => (set(a.id, "확정"), toast.success(`${a.student} 확정. 학생과 기관에 알림을 보냈습니다.`))}>
                        확정
                      </Button>
                    )}
                  </TD>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}

function Logs({ interns, setInterns }: Pick<Ctx, "interns" | "setInterns">) {
  const W = 14;
  const missing = interns.filter((i) => i.logs.slice(0, W).some((l) => l === null || l === "반려"));
  const approve = (id: string) => setInterns((x) => x.map((i) => (i.id === id ? { ...i, logs: i.logs.map((l) => (l === "제출" ? "승인" : l)) } : i)));
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="실습생" value={`${interns.length}명`} sub={`${ORGS.length}개 기관`} />
        <Stat label="14주차 일지 제출" value={`${interns.filter((i) => i.logs[W - 1]).length} / ${interns.length}`} />
        <Stat label="승인 대기" value={`${interns.filter((i) => i.logs.includes("제출")).length}건`} />
        <Stat label="미제출·반려 있음" value={`${missing.length}명`} alert={missing.length > 0} />
      </div>
      <Card className="overflow-hidden">
        <CardHead title="주간 실습일지" sub="16주 · 매주 금요일 마감" right={<Button size="sm" variant="outline" onClick={() => toast(`미제출 ${missing.length}명에게 알림을 보냈습니다.`)}>미제출 알림</Button>} />
        <div className="overflow-x-auto p-5">
          <table className="text-[13px]">
            <thead>
              <tr>
                <th className="w-44" />
                {Array.from({ length: 16 }, (_, w) => (
                  <th key={w} className={cn("w-8 pb-2 text-center text-[11px] font-semibold", w === W - 1 ? "text-primary" : "text-muted-foreground")}>
                    {w + 1}
                  </th>
                ))}
                <th />
              </tr>
            </thead>
            <tbody>
              {interns.map((i) => (
                <tr key={i.id}>
                  <td className="py-1 pr-3 whitespace-nowrap">
                    <b>{i.name}</b> <span className="text-[12px] text-muted-foreground">{O[i.org].name}</span>
                  </td>
                  {i.logs.map((l, w) => (
                    <td key={w} className="p-0.5">
                      <span title={l ?? (w < W ? "미제출" : "")} className={cn("block size-6 rounded-[5px]", l === "승인" ? "bg-primary/75" : l === "제출" ? "bg-amber-400" : l === "반려" ? "bg-red-500" : w < W ? "border-2 border-dashed border-red-300" : "bg-muted")} />
                    </td>
                  ))}
                  <td className="pl-3">
                    {i.logs.includes("제출") && (
                      <Button size="sm" variant="outline" onClick={() => (approve(i.id), toast(`${i.name} 14주차 일지를 승인했습니다.`))}>
                        승인
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4 flex flex-wrap gap-4 text-[12.5px] text-muted-foreground">
            {[
              ["bg-primary/75", "승인"],
              ["bg-amber-400", "제출 · 승인 대기"],
              ["bg-red-500", "반려"],
              ["border-2 border-dashed border-red-300", "미제출"],
            ].map(([c, l]) => (
              <span key={l} className="flex items-center gap-1.5">
                <span className={cn("size-3 rounded-sm", c)} /> {l}
              </span>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}

function Orgs({ apps, interns }: { apps: Ap[]; interns: Intern[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {ORGS.map((o) => {
        const posts = POSTS.filter((p) => p.org === o.id);
        const p = posts[0];
        return (
          <Card key={o.id} className="overflow-hidden">
            <img src={IMG[p.img]} alt="" className="aspect-[16/7] w-full object-cover" />
            <div className="p-4">
              <p className="text-[16px] font-bold">{o.name}</p>
              <p className="text-[13px] text-muted-foreground">
                {o.kind} · {o.city}
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-[13px]">
                <Users className="size-3.5 text-muted-foreground" /> {o.mentor}
              </p>
              <dl className="mt-3 grid grid-cols-3 gap-2 border-t pt-3 text-[12.5px]">
                <div>
                  <dt className="text-muted-foreground">실습 중</dt>
                  <dd className="text-[16px] font-bold">{interns.filter((i) => i.org === o.id).length}명</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">동계 선발</dt>
                  <dd className="text-[16px] font-bold">{posts.reduce((a, x) => a + x.seats, 0)}명</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">지원</dt>
                  <dd className="text-[16px] font-bold">{apps.filter((a) => posts.some((x) => x.id === a.post)).length}명</dd>
                </div>
              </dl>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
