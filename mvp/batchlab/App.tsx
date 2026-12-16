import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowRight, BarChart3, ClipboardCheck, FileText, Inbox, Presentation, TrendingUp } from "lucide-react";
import { dayOffset, md, num, useHashRoute, useStored, wd, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input, Textarea } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, selectCls, Stat, TD, TH, THead, Toast, Wrap } from "../shared/ui/layout";
import hero from "./img/hero.webp";
import demoday from "./img/demoday.webp";
import mentor from "./img/mentor.webp";
import { CRITERIA, FIELDS, JUDGES, seedApplicants, seedKpi, STAGES, type Applicant, type AppStatus, type Kpi } from "./data";

const DEADLINE = dayOffset(27);
const DEMO = dayOffset(68);
const dl = (d: Date) => `${d.getMonth() + 1}월 ${d.getDate()}일(${wd(d)})`;
const avg = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
const total = (a: Applicant) => avg(Object.values(a.scores).map((s) => avg(s)));
const man = (v: number) => (v >= 10000 ? `${(v / 10000).toFixed(1)}억` : `${num(v)}만`);

export default function App() {
  const [route, go] = useHashRoute("recruit");
  const [apps, setApps, r1] = useStored<Applicant[]>("batchlab:apps", seedApplicants);
  const selected = apps.filter((a) => a.status === "선정");
  const [kpi, setKpi, r2] = useStored<Record<string, Kpi[]>>("batchlab:kpi", () => seedKpi(seedApplicants().filter((a) => a.status === "선정").map((a) => a.id)));
  const [seg, arg] = route.split("/");
  useEffect(() => window.scrollTo(0, 0), [seg]);
  return (
    <>
      <Toast />
      {seg === "admin" ? (
        <Admin tab={arg || "apps"} apps={apps} setApps={setApps} kpi={kpi} setKpi={setKpi} reset={() => (r1(), r2(), toast("처음 데이터로 되돌렸습니다."))} />
      ) : (
        <Public seg={seg} apps={apps} setApps={setApps} selected={selected} kpi={kpi} go={go} />
      )}
    </>
  );
}

/* ================= 공개 페이지 ================= */
function Public({ seg, apps, setApps, selected, kpi, go }: { seg: string; apps: Applicant[]; setApps: (f: (p: Applicant[]) => Applicant[]) => void; selected: Applicant[]; kpi: Record<string, Kpi[]>; go: (r: string) => void }) {
  return (
    <div>
      <header className="sticky top-0 z-40 border-b bg-white/90 backdrop-blur">
        <Wrap className="flex h-16 items-center gap-7">
          <a href="#/recruit" className="flex items-center gap-2 text-[18px] font-extrabold tracking-tight">
            <span className="grid size-7 place-items-center rounded-[7px] bg-accent text-[13px] text-white">B</span>
            배치랩
          </a>
          <nav className="hidden gap-6 text-[14px] font-medium text-muted-foreground md:flex">
            <a href="#/recruit" className={cn("hover:text-foreground", seg === "recruit" && "text-foreground")}>
              7기 모집
            </a>
            <a href="#/demoday" className={cn("hover:text-foreground", seg === "demoday" && "text-foreground")}>
              6기 데모데이
            </a>
          </nav>
          <Button size="sm" className="ml-auto" onClick={() => (seg !== "recruit" ? (go("recruit"), setTimeout(() => document.getElementById("apply")?.scrollIntoView(), 50)) : document.getElementById("apply")?.scrollIntoView({ behavior: "smooth" }))}>
            지원하기
          </Button>
        </Wrap>
      </header>
      {seg === "demoday" ? <Demoday selected={selected} kpi={kpi} /> : <Recruit apps={apps} setApps={setApps} />}
      <footer className="mt-24 border-t">
        <Wrap className="flex flex-wrap items-end justify-between gap-4 py-10 text-[13px] text-muted-foreground">
          <div>
            <p className="font-bold text-foreground">배치랩</p>
            <p className="mt-1">초기 스타트업 액셀러레이팅 · 문의는 지원서 접수 기간 평일 오전 10시 ~ 오후 6시</p>
          </div>
          <a href="#/admin" className="hover:text-foreground">
            운영팀 관리
          </a>
        </Wrap>
      </footer>
    </div>
  );
}

function Recruit({ apps, setApps }: { apps: Applicant[]; setApps: (f: (p: Applicant[]) => Applicant[]) => void }) {
  const [f, setF] = useState({ company: "", ceo: "", email: "", field: FIELDS[0], stage: STAGES[1], team: "3", mrr: "", oneLiner: "", deck: "" });
  const [done, setDone] = useState<Applicant | null>(null);
  const [err, setErr] = useState("");
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const left = Math.ceil((DEADLINE.getTime() - dayOffset(0).getTime()) / 86400000);
  const steps = [
    [dayOffset(0), "지원서 접수", `${dl(DEADLINE)} 자정까지`],
    [dayOffset(34), "서류 심사 결과", "통과 팀에게 메일로 안내"],
    [dayOffset(41), "대면 인터뷰", "팀당 30분, 판교 사무실"],
    [dayOffset(48), "최종 선정·투자 계약", "12팀 내외"],
    [DEMO, "데모데이", "12주 보육 후 투자자 앞 발표"],
  ] as const;

  return (
    <main>
      <Wrap className="grid items-center gap-10 pt-12 md:grid-cols-[1fr_1.15fr] md:pt-16">
        <div>
          <Badge tone="primary" className="bg-accent/10 text-accent">
            마감까지 {left}일
          </Badge>
          <h1 className="mt-4 text-[38px] leading-[1.2] font-bold tracking-tight md:text-[48px]">
            배치랩 7기
            <br />
            초기 스타트업 모집
          </h1>
          <p className="mt-5 max-w-md text-[17px] leading-relaxed text-muted-foreground">12주 동안 전담 파트너와 매주 지표를 보고, 데모데이에서 후속 투자자를 만납니다. 선정 팀에는 시드 투자와 판교 사무 공간을 드립니다.</p>
          <dl className="mt-8 grid max-w-md grid-cols-3 gap-4 border-t pt-6">
            {[
              ["시드 투자", "최대 1억 원"],
              ["선정 규모", "12팀 내외"],
              ["접수 마감", `${DEADLINE.getMonth() + 1}.${DEADLINE.getDate()}`],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-[13px] text-muted-foreground">{k}</dt>
                <dd className="mt-0.5 text-lg font-bold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <img src={hero} alt="회의 중인 스타트업 팀" className="aspect-[4/3] w-full rounded-[20px] object-cover" />
      </Wrap>

      <Wrap className="mt-24">
        <h2 className="text-[26px] font-bold tracking-tight">선발 일정</h2>
        <ol className="mt-8 grid gap-0 md:grid-cols-5">
          {steps.map(([d, t, s], i) => (
            <li key={t} className="relative border-l-2 py-3 pl-5 md:border-t-2 md:border-l-0 md:pt-5 md:pl-0">
              <span className={cn("absolute -left-[7px] top-4 size-3 rounded-full md:-top-[7px] md:left-0", i === 0 ? "bg-accent" : "bg-border")} />
              <p className="text-[13px] font-semibold text-muted-foreground tabular-nums">{dl(d)}</p>
              <p className="mt-1 text-[16px] font-bold">{t}</p>
              <p className="mt-0.5 text-[14px] text-muted-foreground">{s}</p>
            </li>
          ))}
        </ol>
      </Wrap>

      <Wrap className="mt-24 grid items-center gap-10 md:grid-cols-2">
        <img src={mentor} alt="파트너와의 1:1 미팅" className="aspect-[4/3] w-full rounded-[20px] object-cover" />
        <div>
          <h2 className="text-[26px] font-bold tracking-tight">12주 동안 받는 것</h2>
          <ul className="mt-6 divide-y border-y text-[15px]">
            {[
              ["주간 지표 리뷰", "전담 파트너와 매주 30분, 매출·사용자·채용 지표를 같이 봅니다."],
              ["분야별 멘토", "세무, 법무, 채용, 마케팅 실무자와 필요할 때 1:1로 만납니다."],
              ["판교 사무 공간", "보육 기간 동안 팀 전원이 쓸 자리와 회의실을 드립니다."],
              ["데모데이", "후속 투자사 40곳 이상을 초청해 발표 자리를 만듭니다."],
            ].map(([t, d]) => (
              <li key={t} className="py-4">
                <p className="font-bold">{t}</p>
                <p className="mt-1 text-muted-foreground">{d}</p>
              </li>
            ))}
          </ul>
        </div>
      </Wrap>

      <Wrap id="apply" className="mt-24 max-w-3xl scroll-mt-20">
        <Card className="p-6 md:p-10">
          {done ? (
            <div className="py-8 text-center">
              <FileText className="mx-auto size-10 text-accent" strokeWidth={1.5} />
              <h2 className="mt-4 text-2xl font-bold">지원서를 받았습니다</h2>
              <p className="mt-2 text-[15px] text-muted-foreground">
                {done.company} · 접수 번호 {done.id}
                <br />
                서류 심사 결과는 {dl(steps[1][0])}에 메일로 알려 드립니다.
              </p>
              <Button variant="outline" className="mt-6" onClick={() => setDone(null)}>
                새 지원서 쓰기
              </Button>
            </div>
          ) : (
            <form
              className="grid gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (f.company.trim().length < 2 || f.ceo.trim().length < 2) return setErr("회사 이름과 대표자 이름을 적어 주세요.");
                if (!/.+@.+\..+/.test(f.email)) return setErr("연락받을 메일 주소를 적어 주세요.");
                if (f.oneLiner.trim().length < 5) return setErr("무엇을 만드는지 한 줄로 적어 주세요.");
                const a: Applicant = {
                  id: `A${String(apps.length + 1).padStart(3, "0")}`,
                  company: f.company.trim(),
                  ceo: f.ceo.trim(),
                  field: f.field,
                  stage: f.stage,
                  team: Number(f.team) || 1,
                  mrr: Number(f.mrr) || 0,
                  oneLiner: f.oneLiner.trim(),
                  date: ymd(dayOffset(0)),
                  status: "접수",
                  scores: {},
                };
                setApps((p) => [...p, a]);
                setDone(a);
                setErr("");
                toast.success("지원서를 제출했습니다.");
              }}
            >
              <div>
                <h2 className="text-[24px] font-bold tracking-tight">7기 지원서</h2>
                <p className="mt-1 text-[14px] text-muted-foreground">10분 정도 걸립니다. 발표 자료는 링크로 받습니다.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="회사 이름">
                  <Input value={f.company} onChange={set("company")} />
                </Field>
                <Field label="대표자">
                  <Input value={f.ceo} onChange={set("ceo")} />
                </Field>
                <Field label="메일">
                  <Input value={f.email} onChange={set("email")} type="email" />
                </Field>
                <Field label="분야">
                  <select className={cn(selectCls, "h-11 w-full")} value={f.field} onChange={set("field")}>
                    {FIELDS.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </Field>
                <Field label="단계">
                  <select className={cn(selectCls, "h-11 w-full")} value={f.stage} onChange={set("stage")}>
                    {STAGES.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </Field>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="팀원 수">
                    <Input value={f.team} onChange={set("team")} inputMode="numeric" />
                  </Field>
                  <Field label="월 매출(만 원)">
                    <Input value={f.mrr} onChange={set("mrr")} inputMode="numeric" placeholder="0" />
                  </Field>
                </div>
              </div>
              <Field label="무엇을 만드나요 (한 줄)">
                <Input value={f.oneLiner} onChange={set("oneLiner")} placeholder="예: 동네 병원 비대면 재진 예약" />
              </Field>
              <Field label="발표 자료 링크 (선택)">
                <Input value={f.deck} onChange={set("deck")} placeholder="https://" />
              </Field>
              {err && <p className="text-sm font-medium text-destructive">{err}</p>}
              <Button size="lg">지원서 제출</Button>
            </form>
          )}
        </Card>
      </Wrap>
    </main>
  );
}

function Demoday({ selected, kpi }: { selected: Applicant[]; kpi: Record<string, Kpi[]> }) {
  return (
    <main>
      <section className="relative">
        <img src={demoday} alt="데모데이 발표 현장" className="h-[340px] w-full object-cover md:h-[420px]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-black/10" />
        <Wrap className="absolute inset-x-0 bottom-0 pb-10 text-white">
          <p className="text-sm font-semibold text-white/75">{dl(DEMO)} · 판교 배치랩 홀</p>
          <h1 className="mt-2 text-[34px] font-bold tracking-tight md:text-[44px]">6기 데모데이</h1>
          <p className="mt-2 text-white/80">12주 보육을 마친 {selected.length}팀이 발표합니다.</p>
        </Wrap>
      </section>
      <Wrap className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {selected.map((a) => {
          const k = kpi[a.id] ?? [];
          const first = k[0]?.mrr ?? 0;
          const last = k[k.length - 1]?.mrr ?? 0;
          const max = Math.max(...k.map((x) => x.mrr), 1);
          return (
            <Card key={a.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[18px] font-bold">{a.company}</p>
                  <p className="mt-0.5 text-[14px] text-muted-foreground">{a.oneLiner}</p>
                </div>
                <Badge>{a.field}</Badge>
              </div>
              <div className="mt-5 flex items-end justify-between gap-4">
                <div>
                  <p className="text-[12px] text-muted-foreground">월 매출</p>
                  <p className="text-[20px] font-bold tabular-nums">{man(last)}원</p>
                  <p className="text-[12px] font-semibold text-accent">6개월 {first ? `${(last / first).toFixed(1)}배` : "-"}</p>
                </div>
                <div className="flex h-12 items-end gap-1">
                  {k.map((x) => (
                    <span key={x.month} className="w-2.5 rounded-[2px] bg-accent/80" style={{ height: `${(x.mrr / max) * 100}%` }} />
                  ))}
                </div>
              </div>
              <p className="mt-4 border-t pt-3 text-[13px] text-muted-foreground">
                대표 {a.ceo} · 팀 {a.team}명
              </p>
            </Card>
          );
        })}
      </Wrap>
    </main>
  );
}

/* ================= 운영팀 관리 ================= */
const ST_TONE: Record<AppStatus, "neutral" | "primary" | "warn" | "danger" | "solid"> = { 접수: "neutral", "서류 통과": "primary", 인터뷰: "warn", 선정: "solid", 탈락: "danger" };

function Admin({
  tab,
  apps,
  setApps,
  kpi,
  setKpi,
  reset,
}: {
  tab: string;
  apps: Applicant[];
  setApps: (f: (p: Applicant[]) => Applicant[]) => void;
  kpi: Record<string, Kpi[]>;
  setKpi: (f: (p: Record<string, Kpi[]>) => Record<string, Kpi[]>) => void;
  reset: () => void;
}) {
  const nav = [
    { id: "apps", label: "지원서", icon: Inbox, badge: apps.filter((a) => a.status === "접수").length },
    { id: "review", label: "심사·순위", icon: ClipboardCheck },
    { id: "kpi", label: "보육 기업 지표", icon: TrendingUp },
  ];
  return (
    <AdminShell
      brand="배치랩"
      sub="7기 운영"
      nav={nav}
      active={tab}
      base="admin/"
      title={nav.find((n) => n.id === tab)?.label}
      onReset={reset}
      actions={
        <>
          <Button size="sm" variant="outline" asChild>
            <a href="#/demoday">
              <Presentation /> 데모데이 페이지
            </a>
          </Button>
          <Button size="sm" variant="outline" asChild className="hidden sm:inline-flex">
            <a href="#/recruit">모집 페이지</a>
          </Button>
        </>
      }
    >
      {tab === "apps" && <Apps apps={apps} setApps={setApps} />}
      {tab === "review" && <Review apps={apps} setApps={setApps} />}
      {tab === "kpi" && <KpiTab apps={apps.filter((a) => a.status === "선정")} kpi={kpi} setKpi={setKpi} />}
    </AdminShell>
  );
}

function Apps({ apps, setApps }: { apps: Applicant[]; setApps: (f: (p: Applicant[]) => Applicant[]) => void }) {
  const [filter, setFilter] = useState<AppStatus | "전체">("전체");
  const [open, setOpen] = useState<Applicant | null>(null);
  const rows = apps.filter((a) => filter === "전체" || a.status === filter).sort((a, b) => b.date.localeCompare(a.date));
  const counts = (s: AppStatus) => apps.filter((a) => a.status === s).length;
  const move = (a: Applicant, s: AppStatus) => {
    setApps((p) => p.map((x) => (x.id === a.id ? { ...x, status: s } : x)));
    setOpen({ ...a, status: s });
    toast(`${a.company}을(를) '${s}'(으)로 옮겼습니다.`);
  };
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="전체 지원" value={`${apps.length}팀`} sub={`마감까지 ${Math.ceil((DEADLINE.getTime() - Date.now()) / 86400000)}일`} />
        <Stat label="서류 검토 전" value={`${counts("접수")}팀`} />
        <Stat label="인터뷰 대상" value={`${counts("인터뷰")}팀`} />
        <Stat label="선정" value={`${counts("선정")}팀`} sub="목표 12팀" />
      </div>
      <Card className="overflow-hidden">
        <div className="scroll-x flex gap-1 overflow-x-auto border-b px-3 pt-2">
          {(["전체", "접수", "서류 통과", "인터뷰", "선정", "탈락"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={cn("flex shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-3 py-2.5 text-[14px] font-semibold", filter === s ? "border-foreground" : "border-transparent text-muted-foreground")}
            >
              {s}
              <span className="rounded-full bg-muted px-1.5 text-[11px] leading-[18px]">{s === "전체" ? apps.length : counts(s)}</span>
            </button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-[14px]">
            <THead>
              <TH>회사</TH>
              <TH>분야</TH>
              <TH>단계</TH>
              <TH r>팀</TH>
              <TH r>월 매출</TH>
              <TH>접수일</TH>
              <TH>상태</TH>
            </THead>
            <tbody className="divide-y">
              {rows.map((a) => (
                <tr key={a.id} onClick={() => setOpen(a)} className="cursor-pointer hover:bg-muted/40">
                  <TD>
                    <p className="font-semibold">{a.company}</p>
                    <p className="text-[13px] text-muted-foreground">{a.oneLiner}</p>
                  </TD>
                  <TD>{a.field}</TD>
                  <TD className="text-muted-foreground">{a.stage}</TD>
                  <TD r>{a.team}명</TD>
                  <TD r>{a.mrr ? `${man(a.mrr)}원` : "-"}</TD>
                  <TD className="text-muted-foreground tabular-nums">{md(new Date(a.date + "T00:00:00"))}</TD>
                  <TD>
                    <Badge tone={ST_TONE[a.status]}>{a.status}</Badge>
                  </TD>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Sheet open={!!open} onOpenChange={(v) => !v && setOpen(null)} title={open?.company ?? ""}>
        {open && (
          <div className="grid gap-4 text-[14px]">
            <p className="text-muted-foreground">{open.oneLiner}</p>
            <dl className="grid grid-cols-[80px_1fr] gap-y-2">
              <dt className="text-muted-foreground">대표</dt>
              <dd>{open.ceo}</dd>
              <dt className="text-muted-foreground">분야·단계</dt>
              <dd>
                {open.field} · {open.stage}
              </dd>
              <dt className="text-muted-foreground">팀·매출</dt>
              <dd>
                {open.team}명 · 월 {open.mrr ? `${man(open.mrr)}원` : "매출 전"}
              </dd>
              <dt className="text-muted-foreground">심사 평균</dt>
              <dd>{Object.keys(open.scores).length ? `${total(open).toFixed(2)}점 (${Object.keys(open.scores).length}명)` : "아직 없음"}</dd>
            </dl>
            <p className="text-[13px] font-semibold">상태 바꾸기</p>
            <div className="flex flex-wrap gap-2">
              {(["서류 통과", "인터뷰", "선정", "탈락"] as AppStatus[]).map((s) => (
                <Button key={s} size="sm" variant={open.status === s ? "default" : "outline"} onClick={() => move(open, s)}>
                  {s}
                </Button>
              ))}
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function Review({ apps, setApps }: { apps: Applicant[]; setApps: (f: (p: Applicant[]) => Applicant[]) => void }) {
  const [judge, setJudge] = useState(JUDGES[0]);
  const [edit, setEdit] = useState<Applicant | null>(null);
  const [draft, setDraft] = useState<number[]>([3, 3, 3, 3]);
  const [memo, setMemo] = useState("");
  const pool = useMemo(() => apps.filter((a) => a.status !== "접수").sort((a, b) => total(b) - total(a)), [apps]);
  const mine = pool.filter((a) => !a.scores[judge]).length;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-[14px] font-semibold">심사위원</span>
        <Segmented value={judge} onChange={setJudge} options={JUDGES.map((j) => ({ v: j, label: j }))} />
        <span className="text-[13px] text-muted-foreground">평가 안 한 팀 {mine}곳</span>
      </div>
      <Card className="overflow-hidden">
        <CardHead title="합산 순위" sub="심사위원 3명 평균, 항목당 5점" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-[14px]">
            <THead>
              <TH>순위</TH>
              <TH>회사</TH>
              {JUDGES.map((j) => (
                <TH key={j} r>
                  {j.split(" ")[0]}
                </TH>
              ))}
              <TH r>평균</TH>
              <TH>상태</TH>
              <TH />
            </THead>
            <tbody className="divide-y">
              {pool.map((a, i) => (
                <tr key={a.id} className={cn(i < 12 && "bg-accent/[0.03]")}>
                  <TD className="font-bold tabular-nums">{i + 1}</TD>
                  <TD>
                    <p className="font-semibold">{a.company}</p>
                    <p className="text-[12px] text-muted-foreground">{a.field}</p>
                  </TD>
                  {JUDGES.map((j) => (
                    <TD key={j} r className={cn(!a.scores[j] && "text-muted-foreground")}>
                      {a.scores[j] ? avg(a.scores[j]).toFixed(1) : "-"}
                    </TD>
                  ))}
                  <TD r className="font-bold">
                    {total(a).toFixed(2)}
                  </TD>
                  <TD>
                    <Badge tone={ST_TONE[a.status]}>{a.status}</Badge>
                  </TD>
                  <TD r>
                    <Button
                      size="sm"
                      variant={a.scores[judge] ? "ghost" : "outline"}
                      onClick={() => {
                        setEdit(a);
                        setDraft(a.scores[judge] ?? [3, 3, 3, 3]);
                        setMemo("");
                      }}
                    >
                      {a.scores[judge] ? "수정" : "평가하기"}
                    </Button>
                  </TD>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Sheet open={!!edit} onOpenChange={(v) => !v && setEdit(null)} title={`${edit?.company ?? ""} 평가`}>
        {edit && (
          <div className="grid gap-5">
            <p className="text-[14px] text-muted-foreground">
              {judge} · {edit.oneLiner}
            </p>
            {CRITERIA.map((c, i) => (
              <div key={c}>
                <p className="mb-2 text-[14px] font-semibold">{c}</p>
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      onClick={() => setDraft(draft.map((x, k) => (k === i ? n : x)))}
                      className={cn("h-10 cursor-pointer rounded-[9px] border text-[15px] font-semibold", draft[i] === n ? "border-accent bg-accent text-white" : "hover:border-foreground/30")}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <Field label="의견 (선택)">
              <Textarea value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="인터뷰 때 물어볼 점" />
            </Field>
            <Button
              size="lg"
              onClick={() => {
                setApps((p) => p.map((x) => (x.id === edit.id ? { ...x, scores: { ...x.scores, [judge]: draft } } : x)));
                setEdit(null);
                toast.success(`${edit.company} 평가를 저장했습니다. 평균 ${avg(draft).toFixed(1)}점`);
              }}
            >
              평가 저장
            </Button>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function KpiTab({ apps, kpi, setKpi }: { apps: Applicant[]; kpi: Record<string, Kpi[]>; setKpi: (f: (p: Record<string, Kpi[]>) => Record<string, Kpi[]>) => void }) {
  const [id, setId] = useState(apps[0]?.id ?? "");
  const [form, setForm] = useState({ mrr: "", users: "", hires: "0" });
  const a = apps.find((x) => x.id === id);
  const rows = kpi[id] ?? [];
  const max = Math.max(...rows.map((r) => r.mrr), 1);
  const growth = (k: Kpi[]) => (k.length > 1 ? (k[k.length - 1].mrr / k[k.length - 2].mrr - 1) * 100 : 0);
  return (
    <div className="grid gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
      <Card className="h-fit overflow-hidden">
        <CardHead title={`보육 기업 ${apps.length}곳`} sub="전월 대비 매출" />
        <ul className="divide-y">
          {apps
            .slice()
            .sort((x, y) => growth(kpi[y.id] ?? []) - growth(kpi[x.id] ?? []))
            .map((x) => {
              const k = kpi[x.id] ?? [];
              const g = growth(k);
              return (
                <li key={x.id}>
                  <button onClick={() => setId(x.id)} className={cn("flex w-full cursor-pointer items-center gap-3 px-5 py-3 text-left", id === x.id ? "bg-muted" : "hover:bg-muted/50")}>
                    <span className="flex-1">
                      <b className="block text-[14px]">{x.company}</b>
                      <span className="text-[12px] text-muted-foreground">월 {man(k[k.length - 1]?.mrr ?? 0)}원</span>
                    </span>
                    <span className={cn("text-[13px] font-semibold tabular-nums", g >= 10 ? "text-accent" : g < 3 ? "text-destructive" : "text-muted-foreground")}>
                      {g >= 0 ? "+" : ""}
                      {g.toFixed(0)}%
                    </span>
                  </button>
                </li>
              );
            })}
        </ul>
      </Card>
      {a && (
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <CardHead title={a.company} sub={a.oneLiner} right={<BarChart3 className="size-4 text-muted-foreground" />} />
            <div className="flex h-56 items-end gap-4 px-6 pt-6 pb-4">
              {rows.map((r) => (
                <div key={r.month} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-[11px] text-muted-foreground tabular-nums">{man(r.mrr)}</span>
                  <div className="w-full max-w-12 rounded-[5px] bg-accent" style={{ height: `${(r.mrr / max) * 75}%` }} />
                  <span className="text-[12px] text-muted-foreground">{Number(r.month.slice(5))}월</span>
                </div>
              ))}
            </div>
            <table className="w-full border-t text-[14px]">
              <THead>
                <TH>월</TH>
                <TH r>월 매출</TH>
                <TH r>사용자</TH>
                <TH r>채용</TH>
              </THead>
              <tbody className="divide-y">
                {rows
                  .slice()
                  .reverse()
                  .map((r) => (
                    <tr key={r.month}>
                      <TD className="tabular-nums">{r.month.replace("-", ".")}</TD>
                      <TD r>{man(r.mrr)}원</TD>
                      <TD r>{num(r.users)}</TD>
                      <TD r>{r.hires ? `${r.hires}명` : "-"}</TD>
                    </tr>
                  ))}
              </tbody>
            </table>
          </Card>
          <Card>
            <CardHead title="이번 달 지표 입력" sub="보육 기업이 매달 1일까지 입력합니다" />
            <form
              className="grid gap-4 p-5 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end"
              onSubmit={(e) => {
                e.preventDefault();
                const mrr = Number(form.mrr);
                if (!mrr) return toast.error("월 매출을 숫자로 적어 주세요.");
                const now = new Date();
                const month = `${now.getFullYear()}-${String(now.getMonth() + 2 > 12 ? 1 : now.getMonth() + 2).padStart(2, "0")}`;
                setKpi((p) => ({ ...p, [id]: [...(p[id] ?? []).slice(-5), { month, mrr, users: Number(form.users) || 0, hires: Number(form.hires) || 0 }] }));
                setForm({ mrr: "", users: "", hires: "0" });
                toast.success(`${a.company} 지표를 기록했습니다.`);
              }}
            >
              <Field label="월 매출(만 원)">
                <Input value={form.mrr} onChange={(e) => setForm({ ...form, mrr: e.target.value })} inputMode="numeric" />
              </Field>
              <Field label="사용자 수">
                <Input value={form.users} onChange={(e) => setForm({ ...form, users: e.target.value })} inputMode="numeric" />
              </Field>
              <Field label="채용">
                <Input value={form.hires} onChange={(e) => setForm({ ...form, hires: e.target.value })} inputMode="numeric" />
              </Field>
              <Button className="h-11">
                기록 <ArrowRight />
              </Button>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
