import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CalendarClock, Camera, Check, ChevronRight, ClipboardList, MapPin, Monitor, Phone, Plus, Smartphone, Truck, Users, Wrench } from "lucide-react";
import { md, useHashRoute, useStored, wd, won, ymd, dayOffset } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input, Textarea } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, selectCls, Stat, TD, TH, THead, Toast } from "../shared/ui/layout";
import { Logo } from "../shared/ui/logo";
import techImg from "./img/tech.webp";
import vanImg from "./img/van.webp";
import { MACHINES, MY_SITE, SITES, TECHS, seedTickets, type Machine, type Ticket } from "./data";

const TODAY = ymd(new Date());
const parse = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dl = (s: string) => `${md(parse(s))}(${wd(parse(s))})`;
const M = Object.fromEntries(MACHINES.map((m) => [m.sn, m])) as Record<string, Machine>;
const S = Object.fromEntries(SITES.map((s) => [s.id, s]));
const T = Object.fromEntries(TECHS.map((t) => [t.id, t]));
const hm = (h: number) => `${String(Math.floor(h)).padStart(2, "0")}:${h % 1 ? "30" : "00"}`;
const TAGS = ["얼음 안 나옴", "누수", "온도 이상", "압력 이상", "에러 코드", "세척 불량", "배수", "스팀", "세제·린스", "소음"];
const tone = (s: Ticket["status"]) => (s === "접수" ? "danger" : s === "배정" ? "primary" : s === "방문 중" ? "warn" : "neutral");

type Ctx = { tickets: Ticket[]; setTickets: (f: Ticket[] | ((p: Ticket[]) => Ticket[])) => void; go: (r: string) => void };

export default function App() {
  const [route, go] = useHashRoute("");
  const [tickets, setTickets, reset] = useStored<Ticket[]>(`ongyeol:t:${TODAY}`, seedTickets);
  const [seg, arg] = route.split("/");
  useEffect(() => { window.scrollTo(0, 0); }, [seg, arg]);
  const admin = seg === "admin";
  return (
    <>
      <Toast />
      {admin ? <Admin tab={arg || "dispatch"} tickets={tickets} setTickets={setTickets} go={go} reset={() => (reset(), toast("처음 데이터로 되돌렸습니다."))} /> : <Customer view={seg || "home"} id={arg} tickets={tickets} setTickets={setTickets} go={go} />}
      <nav aria-label="화면 바꾸기" className={cn("fixed left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-[#141428]/95 p-1 whitespace-nowrap shadow-lg backdrop-blur md:right-5 md:left-auto md:translate-x-0", admin ? "bottom-4" : "bottom-[96px] md:bottom-4")}>
        {(
          [
            ["", "매장 AS 접수", Smartphone],
            ["admin/dispatch", "AS 센터", Monitor],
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

/* ───────────────────────── 매장 (고객) ───────────────────────── */

function Customer({ view, id, tickets, setTickets, go }: Ctx & { view: string; id?: string }) {
  const site = S[MY_SITE];
  const mine = MACHINES.filter((m) => m.site === MY_SITE);
  const myT = tickets.filter((t) => M[t.sn].site === MY_SITE);
  const active = myT.filter((t) => t.status !== "완료");
  return (
    <div className="min-h-dvh bg-[#e6e7ef] md:grid md:place-items-center md:py-8">
      <div className="relative mx-auto flex h-dvh w-full max-w-[420px] flex-col overflow-hidden bg-[#f6f6f9] md:h-[820px] md:rounded-[36px] md:border md:border-black/10 md:shadow-2xl">
        {view === "new" ? (
          <NewTicket sn={id} mine={mine} back={() => go("")} submit={(t) => (setTickets((p) => [t, ...p]), go(`t/${t.id}`), toast.success("접수했습니다. 기사 배정되면 알림으로 알려드려요."))} />
        ) : view === "t" && id ? (
          <TicketView t={tickets.find((x) => x.id === id)!} back={() => go("")} />
        ) : (
          <>
            <header className="flex items-center justify-between px-5 pt-5">
              <Logo v="pin" label="온결테크" />
              <span className="text-[12.5px] text-muted-foreground">{site.name}</span>
            </header>
            <main className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-6">
              {active.map((t) => (
                <button key={t.id} onClick={() => go(`t/${t.id}`)} className="mb-3 flex w-full cursor-pointer items-center gap-3 overflow-hidden rounded-[14px] bg-primary p-4 text-left text-white">
                  <Truck className="size-6 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <b className="block text-[15px]">{t.status === "접수" ? "접수 완료 · 기사 배정 중" : t.status === "방문 중" ? `${T[t.tech!].name} 기사 작업 중` : `${T[t.tech!].name} 기사 · ${dl(t.slot!.date)} ${hm(t.slot!.start)} 방문`}</b>
                    <span className="block truncate text-[13px] text-white/75">
                      {M[t.sn].model} · {t.symptom}
                    </span>
                  </span>
                  <ChevronRight className="size-5 text-white/70" />
                </button>
              ))}
              <Button size="lg" className="h-14 w-full text-[16px]" onClick={() => go("new")}>
                <Wrench /> AS 접수하기
              </Button>
              <p className="mt-6 mb-2 px-1 text-[14px] font-bold">우리 매장 장비</p>
              <div className="space-y-2">
                {mine.map((m) => {
                  const warr = m.warrantyTo >= TODAY;
                  return (
                    <Card key={m.sn} className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[15px] font-semibold">{m.model}</p>
                          <p className="text-[12.5px] text-muted-foreground num">S/N {m.sn}</p>
                        </div>
                        <Badge tone={warr ? "primary" : "neutral"}>{warr ? `무상 ~${dl(m.warrantyTo).slice(0, 5)}` : "유상"}</Badge>
                      </div>
                      <button onClick={() => go(`new/${m.sn}`)} className="mt-3 cursor-pointer text-[13px] font-semibold text-primary">
                        이 장비 AS 접수
                      </button>
                    </Card>
                  );
                })}
              </div>
              <p className="mt-6 mb-2 px-1 text-[14px] font-bold">지난 AS</p>
              <Card className="divide-y">
                {myT
                  .filter((t) => t.status === "완료")
                  .map((t) => (
                    <button key={t.id} onClick={() => go(`t/${t.id}`)} className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left">
                      <span className="w-14 text-[12.5px] text-muted-foreground num">{dl(t.at)}</span>
                      <span className="min-w-0 flex-1 truncate text-[14px]">{t.symptom}</span>
                      <span className="text-[13px] num">{t.report?.cost ? won(t.report.cost) : "무상"}</span>
                    </button>
                  ))}
              </Card>
            </main>
          </>
        )}
      </div>
    </div>
  );
}

function NewTicket({ sn: init, mine, back, submit }: { sn?: string; mine: Machine[]; back: () => void; submit: (t: Ticket) => void }) {
  const [sn, setSn] = useState(init ?? mine[0].sn);
  const [tags, setTags] = useState<string[]>([]);
  const [symptom, setSymptom] = useState("");
  const [photo, setPhoto] = useState(false);
  const [prefer, setPrefer] = useState("오늘 오후");
  return (
    <>
      <header className="flex items-center gap-3 px-5 pt-5 pb-3">
        <button onClick={back} className="cursor-pointer text-[14px] text-muted-foreground">
          취소
        </button>
        <b className="text-[17px]">AS 접수</b>
      </header>
      <main className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 pb-6">
        <Field label="어떤 장비인가요">
          <div className="space-y-2">
            {mine.map((m) => (
              <button key={m.sn} onClick={() => setSn(m.sn)} className={cn("flex w-full cursor-pointer items-center justify-between rounded-[10px] border bg-white px-4 py-3 text-left text-[14px]", sn === m.sn && "border-primary ring-2 ring-primary/20")}>
                {m.model}
                {sn === m.sn && <Check className="size-4 text-primary" />}
              </button>
            ))}
          </div>
        </Field>
        <Field label="증상">
          <div className="flex flex-wrap gap-1.5">
            {TAGS.map((t) => (
              <button key={t} onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])} className={cn("cursor-pointer rounded-full border px-3 py-1.5 text-[13px]", tags.includes(t) ? "border-primary bg-primary text-white" : "bg-white")}>
                {t}
              </button>
            ))}
          </div>
          <Textarea value={symptom} onChange={(e) => setSymptom(e.target.value)} placeholder="자세히 적어 주시면 맞는 부품을 챙겨 갑니다" className="mt-2 min-h-20" />
        </Field>
        <button onClick={() => setPhoto(true)} className={cn("flex h-20 w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] border-2 border-dashed text-[14px]", photo ? "border-primary bg-primary/5 text-primary" : "text-muted-foreground")}>
          {photo ? <Check className="size-5" /> : <Camera className="size-5" />} {photo ? "사진 1장 첨부됨" : "장비·에러 화면 사진 찍기"}
        </button>
        <Field label="방문 희망">
          <div className="grid grid-cols-2 gap-2">
            {["가능한 빨리", "오늘 오후", "내일 오전", "내일 오후"].map((p) => (
              <button key={p} onClick={() => setPrefer(p)} className={cn("h-11 cursor-pointer rounded-[10px] border bg-white text-[14px]", prefer === p && "border-primary font-semibold text-primary ring-2 ring-primary/20")}>
                {p}
              </button>
            ))}
          </div>
        </Field>
        <Button
          size="lg"
          className="h-13 w-full"
          onClick={() => {
            if (!tags.length && !symptom) return toast.error("증상을 골라 주세요.");
            const n = new Date();
            submit({ id: `AS-${TODAY.slice(5).replace("-", "")}-${String(n.getSeconds()).padStart(2, "0")}`, sn, tags, symptom: symptom || tags.join(", "), at: `${TODAY} ${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`, prefer, status: "접수" });
          }}
        >
          접수하기
        </Button>
      </main>
    </>
  );
}

function TicketView({ t, back }: { t: Ticket; back: () => void }) {
  const steps = ["접수", "배정", "방문 중", "완료"] as const;
  const idx = steps.indexOf(t.status);
  const tech = t.tech ? T[t.tech] : undefined;
  return (
    <>
      <header className="relative h-40 shrink-0">
        <img src={t.status === "완료" ? techImg : vanImg} alt="" className="absolute inset-0 size-full object-cover object-[50%_82%]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        <button onClick={back} className="absolute top-4 left-4 cursor-pointer rounded-full bg-black/40 px-3 py-1 text-[13px] text-white">
          ← 목록
        </button>
        <p className="absolute bottom-4 left-5 text-[20px] font-bold text-white">{M[t.sn].model}</p>
      </header>
      <main className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pt-4 pb-6">
        <Card className="p-4">
          <ol className="flex items-center">
            {steps.map((s, i) => (
              <li key={s} className="flex flex-1 flex-col items-center gap-1 text-[12px]">
                <span className={cn("grid size-7 place-items-center rounded-full text-[12px] font-bold", i <= idx ? "bg-primary text-white" : "bg-muted text-muted-foreground")}>{i < idx ? <Check className="size-4" /> : i + 1}</span>
                <span className={cn(i === idx ? "font-semibold" : "text-muted-foreground")}>{s}</span>
              </li>
            ))}
          </ol>
        </Card>
        {tech && t.slot && (
          <Card className="flex items-center gap-3 p-4">
            <span className="grid size-11 place-items-center rounded-full bg-primary/10 text-[15px] font-bold text-primary">{tech.name[0]}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold">{tech.name} 기사</p>
              <p className="text-[13px] text-muted-foreground">
                {dl(t.slot.date)} {hm(t.slot.start)}~{hm(t.slot.start + t.slot.len)} 방문
              </p>
            </div>
            <a href={`tel:${tech.phone}`} aria-label="전화" className="grid size-10 place-items-center rounded-full border">
              <Phone className="size-4" />
            </a>
          </Card>
        )}
        <Card className="p-4 text-[14px]">
          <p className="text-[12.5px] text-muted-foreground">
            {t.id} · {dl(t.at)} {t.at.slice(11)} 접수
          </p>
          <p className="mt-1 font-semibold">{t.symptom}</p>
        </Card>
        {t.report && (
          <Card className="space-y-2 p-4 text-[14px]">
            <p className="font-bold">작업 내역</p>
            <p>
              <span className="text-muted-foreground">원인 </span>
              {t.report.cause}
            </p>
            <p>
              <span className="text-muted-foreground">조치 </span>
              {t.report.work}
            </p>
            <p className="flex justify-between border-t pt-2 font-semibold">
              <span>청구 금액</span>
              <span className="num">{t.report.cost ? won(t.report.cost) : "무상 (보증 기간)"}</span>
            </p>
          </Card>
        )}
      </main>
    </>
  );
}

/* ───────────────────────── AS 센터 ───────────────────────── */

function Admin({ tab, tickets, setTickets, reset }: Ctx & { tab: string; reset: () => void }) {
  const open = tickets.filter((t) => t.status === "접수");
  const nav = [
    { id: "dispatch", label: "배차", icon: CalendarClock, badge: open.length },
    { id: "tickets", label: "AS 내역", icon: ClipboardList },
    { id: "machines", label: "설치 장비", icon: MapPin },
    { id: "techs", label: "기사", icon: Users },
  ];
  const titles: Record<string, string> = { dispatch: `배차 · ${dl(TODAY)}`, tickets: "AS 내역", machines: "설치 장비", techs: "기사" };
  return (
    <AdminShell brand="온결테크" logo="pin" sub="AS 센터" nav={nav} active={tab} base="admin/" onReset={reset} title={titles[tab] ?? ""}>
      {tab === "tickets" ? <Tickets tickets={tickets} setTickets={setTickets} /> : tab === "machines" ? <Machines tickets={tickets} /> : tab === "techs" ? <Techs tickets={tickets} /> : <Dispatch tickets={tickets} setTickets={setTickets} />}
    </AdminShell>
  );
}

const H0 = 9,
  H1 = 19;
function Dispatch({ tickets, setTickets }: Pick<Ctx, "tickets" | "setTickets">) {
  const [sel, setSel] = useState<string | null>(null);
  const cur = tickets.find((t) => t.id === sel);
  const open = tickets.filter((t) => t.status === "접수").sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent));
  const today = tickets.filter((t) => t.slot?.date === TODAY);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="배정 대기" value={`${open.length}건`} alert={open.length > 0} sub={`긴급 ${open.filter((t) => t.urgent).length}건`} />
        <Stat label="오늘 방문" value={`${today.length}건`} />
        <Stat label="완료" value={`${today.filter((t) => t.status === "완료").length}건`} />
        <Stat label="기사" value={`${TECHS.length}명`} sub="오늘 근무" />
      </div>
      <div className="grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
        <Card className="overflow-hidden">
          <CardHead title="배정 대기" sub={`${open.length}건`} />
          <ul className="divide-y">
            {open.map((t) => (
              <li key={t.id}>
                <button onClick={() => setSel(t.id)} className="w-full cursor-pointer px-5 py-3 text-left hover:bg-muted/30">
                  <div className="flex items-center gap-2">
                    {t.urgent && <Badge tone="danger">긴급</Badge>}
                    <b className="truncate text-[14px]">{S[M[t.sn].site].name}</b>
                  </div>
                  <p className="mt-0.5 truncate text-[13px]">{t.symptom}</p>
                  <p className="text-[12px] text-muted-foreground">
                    {M[t.sn].kind} · {S[M[t.sn].site].area} · 희망 {t.prefer}
                  </p>
                </button>
              </li>
            ))}
            {!open.length && <li className="py-10 text-center text-[13px] text-muted-foreground">모두 배정했습니다.</li>}
          </ul>
        </Card>
        <Card className="overflow-hidden">
          <CardHead title="기사별 일정" sub="09:00 ~ 19:00" />
          <div className="overflow-x-auto p-5">
            <div className="min-w-[680px]">
              <div className="ml-28 flex text-[11px] text-muted-foreground">
                {Array.from({ length: H1 - H0 }, (_, i) => (
                  <span key={i} className="flex-1">
                    {H0 + i}시
                  </span>
                ))}
              </div>
              {TECHS.map((tc) => (
                <div key={tc.id} className="mt-2 flex items-center">
                  <div className="w-28 shrink-0">
                    <p className="text-[14px] font-semibold">{tc.name}</p>
                    <p className="text-[11.5px] text-muted-foreground">{tc.area}</p>
                  </div>
                  <div className="relative h-14 flex-1 rounded-md bg-muted/60" style={{ backgroundImage: `repeating-linear-gradient(90deg, transparent 0 calc(${100 / (H1 - H0)}% - 1px), rgba(0,0,0,.06) calc(${100 / (H1 - H0)}% - 1px) ${100 / (H1 - H0)}%)` }}>
                    {today
                      .filter((t) => t.tech === tc.id)
                      .map((t) => (
                        <button key={t.id} onClick={() => setSel(t.id)} className={cn("absolute top-1 bottom-1 cursor-pointer overflow-hidden rounded-[6px] px-2 text-left text-[11.5px] leading-tight", t.status === "완료" ? "bg-zinc-300 text-zinc-700" : t.status === "방문 중" ? "bg-amber-500 text-white" : "bg-primary text-white")} style={{ left: `${((t.slot!.start - H0) / (H1 - H0)) * 100}%`, width: `calc(${(t.slot!.len / (H1 - H0)) * 100}% - 3px)` }}>
                          <b className="block truncate pt-1.5">{S[M[t.sn].site].name}</b>
                          <span className="block truncate opacity-80">{M[t.sn].kind}</span>
                        </button>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
      <Sheet open={!!cur} onOpenChange={(v) => !v && setSel(null)} title={cur ? `${S[M[cur.sn].site].name} · ${cur.id}` : ""}>
        {cur && <TicketEditor key={cur.id} t={cur} tickets={tickets} onSave={(nt) => (setTickets((p) => p.map((x) => (x.id === nt.id ? nt : x))), setSel(null))} />}
      </Sheet>
    </div>
  );
}

function TicketEditor({ t, tickets, onSave }: { t: Ticket; tickets: Ticket[]; onSave: (t: Ticket) => void }) {
  const m = M[t.sn];
  const site = S[m.site];
  const fit = TECHS.filter((x) => x.skills.includes(m.kind)).sort((a, b) => Number(b.area === site.area) - Number(a.area === site.area));
  const [tech, setTech] = useState(t.tech ?? fit[0]?.id ?? TECHS[0].id);
  const [start, setStart] = useState(t.slot?.start ?? 14);
  const [cause, setCause] = useState(t.report?.cause ?? "");
  const [work, setWork] = useState(t.report?.work ?? "");
  const [cost, setCost] = useState(String(t.report?.cost ?? (m.warrantyTo >= TODAY ? 0 : 55000)));
  const clash = tickets.some((x) => x.id !== t.id && x.tech === tech && x.slot?.date === TODAY && start < x.slot.start + x.slot.len && x.slot.start < start + 1.5);
  const past = tickets.filter((x) => x.sn === t.sn && x.id !== t.id);
  return (
    <div className="space-y-4 text-[14px]">
      <div className="rounded-md bg-muted p-3">
        <p className="font-semibold">{t.symptom}</p>
        <p className="mt-1 text-[12.5px] text-muted-foreground">
          {m.model} · S/N {m.sn} · {m.warrantyTo >= TODAY ? "보증 기간" : "보증 만료"}
        </p>
        <p className="text-[12.5px] text-muted-foreground">
          {site.addr} · {site.contact}
        </p>
        {past.length > 0 && <p className="mt-1 text-[12.5px] text-amber-700">이 장비 이전 AS {past.length}건 · 최근 {past[0].report?.cause ?? past[0].symptom}</p>}
      </div>
      {t.status !== "완료" && (
        <>
          <Field label="기사" hint="장비 종류를 다룰 수 있고 같은 권역인 기사를 위에 보여 줍니다">
            <select value={tech} onChange={(e) => setTech(e.target.value)} className={cn(selectCls, "h-10")}>
              {TECHS.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name} · {x.area} {x.skills.includes(m.kind) ? "" : "(담당 외)"}
                </option>
              ))}
            </select>
          </Field>
          <Field label="방문 시간 (오늘)">
            <select value={start} onChange={(e) => setStart(Number(e.target.value))} className={cn(selectCls, "h-10")}>
              {Array.from({ length: 17 }, (_, i) => H0 + i * 0.5).map((h) => (
                <option key={h} value={h}>
                  {hm(h)} ~ {hm(h + 1.5)}
                </option>
              ))}
            </select>
            {clash && <p className="mt-1 text-[12.5px] text-destructive">이 시간에 {T[tech].name} 기사 다른 일정이 있습니다.</p>}
          </Field>
        </>
      )}
      {t.status !== "접수" && (
        <>
          <Field label="원인">
            <Input value={cause} onChange={(e) => setCause(e.target.value)} disabled={t.status === "완료"} />
          </Field>
          <Field label="조치 내용">
            <Textarea value={work} onChange={(e) => setWork(e.target.value)} className="min-h-14" disabled={t.status === "완료"} />
          </Field>
          <Field label="청구 금액 (원)">
            <Input value={cost} onChange={(e) => setCost(e.target.value.replace(/\D/g, ""))} inputMode="numeric" disabled={t.status === "완료"} />
          </Field>
        </>
      )}
      {t.status === "접수" && (
        <Button className="w-full" size="lg" onClick={() => (onSave({ ...t, tech, slot: { date: TODAY, start, len: 1.5 }, status: "배정" }), toast.success(`${T[tech].name} 기사 ${hm(start)} 배정. 매장에 알림을 보냈습니다.`))}>
          배정하고 매장에 알리기
        </Button>
      )}
      {(t.status === "배정" || t.status === "방문 중") && (
        <div className="flex gap-2">
          {t.status === "배정" && (
            <Button variant="outline" className="flex-1" onClick={() => onSave({ ...t, tech, slot: { date: TODAY, start, len: 1.5 } })}>
              일정 변경
            </Button>
          )}
          <Button className="flex-1" onClick={() => (cause ? (onSave({ ...t, status: "완료", report: { cause, work, parts: "", cost: Number(cost) || 0 } }), toast.success("작업 완료 보고서를 매장에 보냈습니다.")) : toast.error("원인을 적어 주세요."))}>
            작업 완료
          </Button>
        </div>
      )}
    </div>
  );
}

function Tickets({ tickets, setTickets }: Pick<Ctx, "tickets" | "setTickets">) {
  const [f, setF] = useState<"all" | "open" | "done">("all");
  const [sel, setSel] = useState<string | null>(null);
  const cur = tickets.find((t) => t.id === sel);
  const list = tickets.filter((t) => (f === "all" ? true : f === "open" ? t.status !== "완료" : t.status === "완료"));
  return (
    <Card className="overflow-hidden">
      <CardHead
        title="AS 내역"
        right={
          <Segmented
            value={f}
            onChange={setF}
            options={[
              { v: "all", label: "전체" },
              { v: "open", label: "진행" },
              { v: "done", label: "완료" },
            ]}
          />
        }
      />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-[14px]">
          <THead>
            <TH>접수</TH>
            <TH>매장</TH>
            <TH>장비</TH>
            <TH>증상</TH>
            <TH>기사</TH>
            <TH r>청구</TH>
            <TH>상태</TH>
          </THead>
          <tbody className="divide-y">
            {list.map((t) => (
              <tr key={t.id} onClick={() => setSel(t.id)} className="cursor-pointer hover:bg-muted/30">
                <TD className="text-muted-foreground num">
                  {dl(t.at)} {t.at.slice(11)}
                </TD>
                <TD className="font-semibold">{S[M[t.sn].site].name}</TD>
                <TD>{M[t.sn].kind}</TD>
                <TD className="max-w-60 truncate">{t.symptom}</TD>
                <TD>{t.tech ? T[t.tech].name : "-"}</TD>
                <TD r>{t.report ? (t.report.cost ? won(t.report.cost) : "무상") : "-"}</TD>
                <TD>
                  <Badge tone={tone(t.status)}>{t.status}</Badge>
                </TD>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Sheet open={!!cur} onOpenChange={(v) => !v && setSel(null)} title={cur ? `${S[M[cur.sn].site].name} · ${cur.id}` : ""}>
        {cur && <TicketEditor key={cur.id} t={cur} tickets={tickets} onSave={(nt) => (setTickets((p) => p.map((x) => (x.id === nt.id ? nt : x))), setSel(null))} />}
      </Sheet>
    </Card>
  );
}

function Machines({ tickets }: { tickets: Ticket[] }) {
  return (
    <Card className="overflow-hidden">
      <CardHead title="설치 장비" sub={`${SITES.length}개 매장 · ${MACHINES.length}대`} right={<Button size="sm" variant="outline" onClick={() => toast("장비 등록 화면은 설치 기사 앱에서 열립니다.")}><Plus /> 장비 등록</Button>} />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-[14px]">
          <THead>
            <TH>매장</TH>
            <TH>장비</TH>
            <TH>S/N</TH>
            <TH>설치</TH>
            <TH>보증</TH>
            <TH r>AS</TH>
          </THead>
          <tbody className="divide-y">
            {MACHINES.map((m) => {
              const n = tickets.filter((t) => t.sn === m.sn).length;
              return (
                <tr key={m.sn}>
                  <TD className="font-semibold">{S[m.site].name}</TD>
                  <TD>{m.model}</TD>
                  <TD className="text-muted-foreground num">{m.sn}</TD>
                  <TD className="text-muted-foreground num">{m.installed.slice(0, 7).replace("-", ".")}</TD>
                  <TD>{m.warrantyTo >= TODAY ? <span className="text-primary">~{m.warrantyTo.slice(0, 7).replace("-", ".")}</span> : <span className="text-muted-foreground">만료</span>}</TD>
                  <TD r className={cn(n >= 2 && "font-semibold text-destructive")}>{n}</TD>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Techs({ tickets }: { tickets: Ticket[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {TECHS.map((tc) => {
        const mine = tickets.filter((t) => t.tech === tc.id);
        const today = mine.filter((t) => t.slot?.date === TODAY);
        return (
          <Card key={tc.id} className="p-5">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-full bg-primary/10 text-[16px] font-bold text-primary">{tc.name[0]}</span>
              <div>
                <p className="text-[16px] font-bold">{tc.name}</p>
                <p className="text-[12.5px] text-muted-foreground">{tc.area}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {tc.skills.map((s) => (
                <Badge key={s}>{s}</Badge>
              ))}
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-2 text-[13px]">
              <div>
                <dt className="text-muted-foreground">오늘 일정</dt>
                <dd className="text-[18px] font-bold">{today.length}건</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">오늘 완료</dt>
                <dd className="text-[18px] font-bold">{today.filter((t) => t.status === "완료").length}건</dd>
              </div>
            </dl>
          </Card>
        );
      })}
    </div>
  );
}

void dayOffset;
