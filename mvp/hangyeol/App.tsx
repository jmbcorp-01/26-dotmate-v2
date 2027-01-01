import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowRight, Box, Check, ClipboardList, Download, Factory, FileText, Inbox, Paperclip, Plus, Settings2, Upload, X } from "lucide-react";
import { dayOffset, md, num, useHashRoute, useStored, wd, won, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input, Textarea } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, selectCls, Stat, TD, TH, THead, Toast, Wrap } from "../shared/ui/layout";
import { Logo } from "../shared/ui/logo";
import shop from "./img/shop.webp";
import { FINISHES, MATERIALS, ME, PROCS, SAMPLES, STAGES, guess, seedRates, seedRfqs, unitPrice, type ProcId, type Rates, type Rfq } from "./data";

const parse = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dday = (s: string) => Math.round((parse(s).getTime() - dayOffset(0).getTime()) / 864e5);
const dl = (s: string) => `${md(parse(s))}(${wd(parse(s))})`;
const procName = (p: ProcId) => PROCS.find((x) => x.id === p)!.name;
const nowStamp = () => {
  const n = new Date();
  return `${ymd(n)} ${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`;
};

type Ctx = {
  rfqs: Rfq[];
  setRfqs: (f: Rfq[] | ((p: Rfq[]) => Rfq[])) => void;
  rates: Rates;
  setRates: (f: Rates | ((p: Rates) => Rates)) => void;
  go: (r: string) => void;
};

export default function App() {
  const [route, go] = useHashRoute("");
  const [rfqs, setRfqs, r1] = useStored<Rfq[]>("hangyeol:rfqs:v1", seedRfqs);
  const [rates, setRates, r2] = useStored<Rates>("hangyeol:rates:v1", seedRates);
  const [seg, arg] = route.split("/");
  useEffect(() => { window.scrollTo(0, 0); }, [seg, arg]);
  const c: Ctx = { rfqs, setRfqs, rates, setRates, go };
  const admin = seg === "admin";
  return (
    <>
      <Toast />
      {admin ? <Admin tab={arg || "inbox"} {...c} reset={() => (r1(), r2(), toast("처음 데이터로 되돌렸습니다."))} /> : <Portal seg={seg || "new"} {...c} />}
      <nav aria-label="화면 바꾸기" className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-[#111827]/95 p-1 whitespace-nowrap shadow-lg backdrop-blur md:right-5 md:left-auto md:translate-x-0">
        {(
          [
            ["", "고객 포털", Box],
            ["admin/inbox", "공장 관리", Factory],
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

/* ───────────────────────── 고객 포털 ───────────────────────── */

function statusOf(r: Rfq): { label: string; tone: "neutral" | "primary" | "warn" | "danger" | "solid" } {
  if (r.status === "검토 대기") return { label: "견적 검토 중", tone: "neutral" };
  if (r.status === "견적 발송") return { label: "견적 도착", tone: "warn" };
  if (r.status === "보류") return { label: "보류", tone: "neutral" };
  if ((r.stage ?? 0) >= 5) return { label: "출하 완료", tone: "solid" };
  return { label: STAGES[r.stage ?? 0], tone: "primary" };
}

function Portal({ seg, rfqs, setRfqs, rates, go }: Ctx & { seg: string }) {
  const mine = rfqs.filter((r) => r.mine);
  const waitingQuote = mine.filter((r) => r.status === "견적 발송").length;
  return (
    <div className="min-h-dvh bg-[#f6f7f9] pb-24">
      <header className="sticky top-0 z-30 border-b bg-white">
        <Wrap className="flex h-16 items-center gap-8">
          <button onClick={() => go("new")} className="cursor-pointer">
            <Logo v="bolt" label="한결정밀" />
          </button>
          <nav className="flex gap-1">
            {(
              [
                ["new", "견적 요청"],
                ["orders", "견적·주문"],
              ] as const
            ).map(([id, l]) => (
              <button key={id} onClick={() => go(id)} className={cn("relative cursor-pointer rounded-md px-3 py-2 text-[15px] font-semibold", seg === id ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
                {l}
                {id === "orders" && waitingQuote > 0 && <span className="ml-1.5 rounded-full bg-primary px-1.5 text-[11px] text-white">{waitingQuote}</span>}
                {seg === id && <span className="absolute inset-x-3 -bottom-[13px] h-0.5 bg-primary" />}
              </button>
            ))}
          </nav>
          <div className="ml-auto hidden text-right leading-tight sm:block">
            <p className="text-[14px] font-semibold">{ME.company}</p>
            <p className="text-xs text-muted-foreground">
              {ME.dept} {ME.person}
            </p>
          </div>
        </Wrap>
      </header>
      {seg === "orders" ? <Orders mine={mine} setRfqs={setRfqs} /> : <NewRfq rfqs={rfqs} setRfqs={setRfqs} rates={rates} go={go} />}
    </div>
  );
}

function NewRfq({ rfqs, setRfqs, go }: Pick<Ctx, "rfqs" | "setRfqs" | "rates" | "go">) {
  const [file, setFile] = useState<(typeof SAMPLES)[number] | null>(null);
  const [pick, setPick] = useState(false);
  const [proc, setProc] = useState<ProcId>("mill");
  const [material, setMaterial] = useState("AL6061");
  const [qty, setQty] = useState("20");
  const [finish, setFinish] = useState("아노다이징 흑색");
  const [due, setDue] = useState(ymd(dayOffset(14)));
  const [note, setNote] = useState("");
  const [part, setPart] = useState("");
  const days = Array.from({ length: 6 }, (_, i) => dayOffset(7 + i * 3));

  const submit = () => {
    if (!file) return toast.error("도면 파일을 올려 주세요.");
    const n = Number(qty);
    if (!n || n < 1) return toast.error("수량을 입력해 주세요.");
    const today = rfqs.filter((r) => r.at.startsWith(ymd(new Date()))).length;
    const id = `Q-${String(new Date().getMonth() + 1).padStart(2, "0")}${String(new Date().getDate()).padStart(2, "0")}-${String(today + 1).padStart(2, "0")}`;
    setRfqs((p) => [{ id, company: ME.company, person: ME.person, part: part || file.part, file: file.file, img: file.img, proc, material, qty: n, finish, due, note, at: nowStamp(), status: "검토 대기", mine: true }, ...p]);
    toast.success(`견적 요청 ${id} 접수됐습니다. 담당자가 도면을 보고 회신합니다.`);
    go("orders");
  };

  return (
    <>
      <section className="relative overflow-hidden border-b bg-[#0f1a2a] text-white">
        <img src={shop} alt="CNC 머시닝센터 옆에서 가공품을 측정하는 작업자" className="absolute inset-0 size-full object-cover opacity-45" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0f1a2a] via-[#0f1a2a]/85 to-transparent" />
        <Wrap className="relative py-12 md:py-16">
          <h1 className="max-w-[560px] text-[30px] leading-[1.3] font-bold tracking-tight md:text-[36px]">도면을 올리면 가공 방법과 단가를 정리해 회신합니다</h1>
          <p className="mt-3 max-w-[520px] text-[15px] leading-relaxed text-white/75">시제품 1개부터 양산 500개까지. 견적부터 출하까지 진행 상황을 이 화면에서 그대로 확인하실 수 있어요.</p>
          <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-3 text-[14px]">
            {[
              ["머시닝센터", "5대"],
              ["CNC 선반", "3대"],
              ["레이저·절곡", "각 1대"],
              ["3차원 측정기", "보유"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-white/55">{k}</dt>
                <dd className="mt-0.5 font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </Wrap>
      </section>

      <Wrap className="grid gap-6 py-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="p-6 md:p-7">
          <h2 className="text-[18px] font-bold">새 견적 요청</h2>
          <div className="mt-5 grid gap-5">
            <div>
              <p className="mb-1.5 text-[13px] font-semibold text-foreground/80">도면</p>
              {file ? (
                <div className="flex items-center gap-4 rounded-[8px] border p-3">
                  <img src={file.img} alt="" className="size-16 rounded-md bg-muted object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate text-[14px] font-semibold">
                      <Paperclip className="size-3.5 text-muted-foreground" /> {file.file}
                    </p>
                    <p className="mt-0.5 text-[13px] text-muted-foreground">3D 미리보기 생성됨 · {procName(file.proc)}로 추정</p>
                  </div>
                  <button onClick={() => setFile(null)} aria-label="파일 빼기" className="grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted">
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <button onClick={() => setPick(true)} className="grid-paper flex w-full cursor-pointer flex-col items-center gap-2 rounded-[8px] border border-dashed border-input py-9 text-center hover:border-primary">
                  <Upload className="size-6 text-primary" />
                  <span className="text-[15px] font-semibold">도면 파일 올리기</span>
                  <span className="text-[13px] text-muted-foreground">STEP · IGES · DWG · DXF · PDF, 여러 개 가능</span>
                </button>
              )}
            </div>
            <Field label="품명">
              <Input value={part} onChange={(e) => setPart(e.target.value)} placeholder={file?.part ?? "예: 그리퍼 브래킷"} />
            </Field>
            <div>
              <p className="mb-1.5 text-[13px] font-semibold text-foreground/80">가공 방식</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {PROCS.map((p) => (
                  <button key={p.id} onClick={() => setProc(p.id)} className={cn("cursor-pointer rounded-[8px] border px-4 py-3 text-left", proc === p.id ? "border-primary bg-primary/[0.04] ring-1 ring-primary" : "hover:border-foreground/30")}>
                    <b className="text-[14px]">{p.name}</b>
                    <p className="text-[12.5px] text-muted-foreground">{p.desc}</p>
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="소재">
                <select value={material} onChange={(e) => setMaterial(e.target.value)} className={cn(selectCls, "h-11")}>
                  {MATERIALS.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </Field>
              <Field label="수량 (개)">
                <Input inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ""))} />
              </Field>
              <Field label="후처리">
                <select value={finish} onChange={(e) => setFinish(e.target.value)} className={cn(selectCls, "h-11")}>
                  {FINISHES.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </Field>
            </div>
            <div>
              <p className="mb-1.5 text-[13px] font-semibold text-foreground/80">희망 납기</p>
              <div className="flex flex-wrap gap-2">
                {days.map((x) => (
                  <button key={ymd(x)} onClick={() => setDue(ymd(x))} className={cn("cursor-pointer rounded-[8px] border px-3.5 py-2 text-[14px] font-semibold num", due === ymd(x) ? "border-primary bg-primary text-white" : "hover:border-foreground/30")}>
                    {md(x)}({wd(x)})
                  </button>
                ))}
              </div>
            </div>
            <Field label="요청 사항" hint="공차, 표면 조도, 검사 성적서 필요 여부 등">
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="예: 표시된 구멍만 ±0.02, 나머지 일반공차" />
            </Field>
            <Button size="lg" onClick={submit} className="w-full sm:w-auto sm:justify-self-end">
              견적 요청 보내기 <ArrowRight />
            </Button>
          </div>
        </Card>
        <aside className="space-y-4">
          <Card className="p-5">
            <h3 className="text-[15px] font-bold">진행 순서</h3>
            <ol className="mt-3 space-y-3 text-[14px]">
              {["도면 검토 후 가공 방법·단가 회신", "견적 확인 후 이 화면에서 발주", "자재 입고 → 가공 → 후처리 → 검사", "검사 성적서와 함께 출하"].map((s, i) => (
                <li key={s} className="flex gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-[12px] font-bold">{i + 1}</span>
                  <span className="pt-0.5">{s}</span>
                </li>
              ))}
            </ol>
          </Card>
          <Card className="p-5">
            <h3 className="text-[15px] font-bold">최근 요청</h3>
            <ul className="mt-2 divide-y">
              {rfqs
                .filter((r) => r.mine)
                .slice(0, 4)
                .map((r) => (
                  <li key={r.id}>
                    <button onClick={() => go("orders")} className="flex w-full cursor-pointer items-center gap-3 py-2.5 text-left">
                      <img src={r.img} alt="" className="size-10 rounded-md bg-muted object-cover" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-semibold">{r.part}</span>
                        <span className="text-[12px] text-muted-foreground num">
                          {r.id} · {r.qty}개
                        </span>
                      </span>
                      <Badge tone={statusOf(r).tone}>{statusOf(r).label}</Badge>
                    </button>
                  </li>
                ))}
            </ul>
          </Card>
        </aside>
      </Wrap>

      <Sheet open={pick} onOpenChange={setPick} title="도면 파일 선택">
        <p className="mb-3 text-[14px] text-muted-foreground">최근 사용한 파일</p>
        <ul className="divide-y rounded-[8px] border">
          {SAMPLES.map((s) => (
            <li key={s.file}>
              <button
                onClick={() => {
                  setFile(s);
                  setProc(s.proc);
                  if (s.proc === "sheet") (setMaterial("SPCC"), setFinish("분체도장"));
                  else if (s.proc === "lathe") (setMaterial("SUS304"), setFinish("없음"));
                  setPick(false);
                }}
                className="flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-left hover:bg-muted/50"
              >
                <FileText className="size-5 text-muted-foreground" />
                <span className="flex-1 text-[14px] font-medium">{s.file}</span>
                <span className="text-[12px] text-muted-foreground">{procName(s.proc)}</span>
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}

function Timeline({ r }: { r: Rfq }) {
  const st = r.stage ?? -1;
  return (
    <ol className="grid grid-cols-5 gap-1">
      {STAGES.map((s, i) => {
        const done = i < st || st >= 5;
        const now = i === st && st < 5;
        return (
          <li key={s} className="min-w-0">
            <div className={cn("h-1.5 rounded-full", done ? "bg-primary" : now ? "bg-primary/45" : "bg-muted")} />
            <p className={cn("mt-1.5 truncate text-[12px]", done || now ? "font-semibold text-foreground" : "text-muted-foreground")}>{s}</p>
            <p className="text-[11px] text-muted-foreground num">{r.stageAt?.[i] ? md(parse(r.stageAt[i])) : " "}</p>
          </li>
        );
      })}
    </ol>
  );
}

function Orders({ mine, setRfqs }: { mine: Rfq[]; setRfqs: Ctx["setRfqs"] }) {
  const [filter, setFilter] = useState<"all" | "quote" | "run" | "done">("all");
  const [open, setOpen] = useState<string | null>(null);
  const list = mine.filter((r) => (filter === "all" ? true : filter === "quote" ? r.status === "검토 대기" || r.status === "견적 발송" : filter === "run" ? r.status === "발주" && (r.stage ?? 0) < 5 : (r.stage ?? 0) >= 5));
  const cur = mine.find((r) => r.id === open);
  const order = (id: string) => {
    setRfqs((p) => p.map((r) => (r.id === id ? { ...r, status: "발주", stage: 0, stageAt: [ymd(new Date())] } : r)));
    toast.success("발주가 접수됐습니다. 자재 입고부터 진행 상황을 알려 드릴게요.");
    setOpen(null);
  };
  return (
    <Wrap className="py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold">견적·주문</h1>
          <p className="mt-1 text-[14px] text-muted-foreground">{ME.company} 전체 요청 {mine.length}건</p>
        </div>
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { v: "all", label: "전체" },
            { v: "quote", label: "견적" },
            { v: "run", label: "진행 중" },
            { v: "done", label: "출하 완료" },
          ]}
        />
      </div>
      <div className="mt-5 space-y-3">
        {list.map((r) => {
          const s = statusOf(r);
          const d = dday(r.due);
          return (
            <Card key={r.id} className="cursor-pointer p-4 transition-colors hover:border-foreground/25 md:p-5" onClick={() => setOpen(r.id)}>
              <div className="flex flex-wrap items-center gap-4">
                <img src={r.img} alt="" className="size-16 rounded-md bg-muted object-cover" />
                <div className="min-w-[180px] flex-1">
                  <p className="text-[12px] text-muted-foreground num">{r.id}</p>
                  <p className="text-[16px] font-bold">{r.part}</p>
                  <p className="text-[13px] text-muted-foreground">
                    {procName(r.proc)} · {r.material} · {r.finish} · {num(r.qty)}개
                  </p>
                </div>
                <div className="w-full md:w-[360px]">{r.status === "발주" ? <Timeline r={r} /> : <p className="text-[13px] text-muted-foreground">{r.status === "견적 발송" ? `견적 ${won(r.quote!.unit * r.qty)} · 납기 ${r.quote!.lead}일` : r.status === "보류" ? r.quote?.note : "담당자가 도면을 검토하고 있습니다."}</p>}</div>
                <div className="ml-auto flex flex-col items-end gap-1.5">
                  <Badge tone={s.tone}>{s.label}</Badge>
                  {r.status === "발주" && (r.stage ?? 0) < 5 && <span className={cn("text-[12px] font-semibold num", d <= 3 ? "text-destructive" : "text-muted-foreground")}>납기 {dl(r.due)}</span>}
                </div>
              </div>
            </Card>
          );
        })}
        {!list.length && <p className="rounded-[8px] border border-dashed py-14 text-center text-[14px] text-muted-foreground">해당하는 요청이 없습니다.</p>}
      </div>

      <Sheet open={!!cur} onOpenChange={(v) => !v && setOpen(null)} title={cur ? `${cur.part} · ${cur.id}` : ""} className="sm:w-[min(560px,94vw)]">
        {cur && (
          <div className="space-y-5">
            <div className="flex gap-4">
              <img src={cur.img} alt="" className="size-24 rounded-md bg-muted object-cover" />
              <dl className="grid flex-1 grid-cols-2 gap-x-4 gap-y-1.5 text-[13px]">
                {[
                  ["도면", cur.file],
                  ["가공", procName(cur.proc)],
                  ["소재", cur.material],
                  ["후처리", cur.finish],
                  ["수량", `${num(cur.qty)}개`],
                  ["희망 납기", dl(cur.due)],
                ].map(([k, v]) => (
                  <div key={k} className="min-w-0">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="truncate font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            {cur.quote && cur.status !== "검토 대기" && (
              <div className="rounded-[8px] bg-muted/60 p-4">
                <p className="text-[13px] font-semibold text-muted-foreground">견적</p>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-[14px]">개당 {won(cur.quote.unit)} × {num(cur.qty)}개</span>
                  <b className="text-[22px] num">{won(cur.quote.unit * cur.qty)}</b>
                </div>
                <p className="mt-1 text-[13px] text-muted-foreground">부가세 별도 · 발주 후 {cur.quote.lead}일 안에 출하 · 검사 성적서 포함</p>
              </div>
            )}
            {cur.status === "발주" && (
              <div>
                <p className="mb-3 text-[13px] font-semibold text-muted-foreground">진행 상황</p>
                <Timeline r={cur} />
                {(cur.stage ?? 0) >= 4 && (
                  <button onClick={() => toast("검사 성적서를 내려받았습니다.")} className="mt-4 flex cursor-pointer items-center gap-2 rounded-[8px] border px-3 py-2 text-[14px] font-semibold hover:bg-muted/50">
                    <Download className="size-4" /> 검사 성적서 {cur.id}.pdf
                  </button>
                )}
              </div>
            )}
            {cur.status === "검토 대기" && <p className="rounded-[8px] bg-muted/60 p-4 text-[14px]">도면을 검토하고 있습니다. 확인이 필요한 부분이 있으면 담당자가 연락드립니다.</p>}
            {cur.status === "견적 발송" && (
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => (toast("담당자에게 수정 요청을 보냈습니다."), setOpen(null))}>
                  수량·납기 조정 요청
                </Button>
                <Button className="flex-1" onClick={() => order(cur.id)}>
                  이 견적으로 발주
                </Button>
              </div>
            )}
          </div>
        )}
      </Sheet>
    </Wrap>
  );
}

/* ───────────────────────── 공장 관리 ───────────────────────── */

function Admin({ tab, rfqs, setRfqs, rates, setRates, reset }: Ctx & { tab: string; reset: () => void }) {
  const waiting = rfqs.filter((r) => r.status === "검토 대기").length;
  const running = rfqs.filter((r) => r.status === "발주" && (r.stage ?? 0) < 5);
  const nav = [
    { id: "inbox", label: "견적 요청", icon: Inbox, badge: waiting },
    { id: "production", label: "생산 진행", icon: ClipboardList, badge: running.filter((r) => dday(r.due) <= 3).length },
    { id: "rates", label: "단가표", icon: Settings2 },
  ];
  const titles: Record<string, string> = { inbox: "견적 요청", production: "생산 진행", rates: "단가표" };
  return (
    <AdminShell brand="한결정밀" logo="bolt" sub="견적·생산 관리" nav={nav} active={tab} base="admin/" onReset={reset} title={titles[tab] ?? ""}>
      {tab === "production" ? <Production rfqs={rfqs} setRfqs={setRfqs} /> : tab === "rates" ? <RatesTab rates={rates} setRates={setRates} /> : <InboxTab rfqs={rfqs} setRfqs={setRfqs} rates={rates} />}
    </AdminShell>
  );
}

function InboxTab({ rfqs, setRfqs, rates }: Pick<Ctx, "rfqs" | "setRfqs" | "rates">) {
  const [view, setView] = useState<"wait" | "sent" | "all">("wait");
  const list = rfqs.filter((r) => (view === "wait" ? r.status === "검토 대기" : view === "sent" ? r.status === "견적 발송" || r.status === "보류" : r.status !== "발주"));
  const [sel, setSel] = useState<string | null>(list[0]?.id ?? null);
  const cur = rfqs.find((r) => r.id === sel) ?? list[0];
  const today = ymd(new Date());
  const month = ymd(new Date()).slice(0, 7);
  const quotedThisMonth = rfqs.filter((r) => r.quote && r.quote.sentAt.startsWith(month));
  const won_ = quotedThisMonth.filter((r) => r.status === "발주").length;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="검토 대기" value={`${rfqs.filter((r) => r.status === "검토 대기").length}건`} sub="오래된 순으로 처리" />
        <Stat label="오늘 들어온 요청" value={`${rfqs.filter((r) => r.at.startsWith(today)).length}건`} />
        <Stat label="회신 기다리는 견적" value={`${rfqs.filter((r) => r.status === "견적 발송").length}건`} />
        <Stat label="이번 달 수주" value={`${won_} / ${quotedThisMonth.length}건`} sub="견적 낸 건 중 발주된 건" />
      </div>
      <div className="grid gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card className="overflow-hidden">
          <div className="border-b p-3">
            <Segmented
              value={view}
              onChange={(v) => (setView(v), setSel(null))}
              options={[
                { v: "wait", label: "검토 대기" },
                { v: "sent", label: "발송·보류" },
                { v: "all", label: "전체" },
              ]}
            />
          </div>
          <ul className="max-h-[620px] divide-y overflow-y-auto">
            {list.map((r) => (
              <li key={r.id}>
                <button onClick={() => setSel(r.id)} className={cn("flex w-full cursor-pointer gap-3 px-4 py-3 text-left", cur?.id === r.id ? "bg-primary/[0.05]" : "hover:bg-muted/40")}>
                  <img src={r.img} alt="" className="size-12 rounded-md bg-muted object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <b className="truncate text-[14px]">{r.part}</b>
                      {r.status !== "검토 대기" && <Badge tone={r.status === "보류" ? "neutral" : "warn"}>{r.status}</Badge>}
                    </span>
                    <span className="block truncate text-[13px] text-muted-foreground">
                      {r.company} · {num(r.qty)}개 · {r.material}
                    </span>
                    <span className="text-[12px] text-muted-foreground num">
                      {r.id} · {r.at.slice(5).replace("-", ".")}
                    </span>
                  </span>
                </button>
              </li>
            ))}
            {!list.length && <li className="py-14 text-center text-[14px] text-muted-foreground">대기 중인 요청이 없습니다.</li>}
          </ul>
        </Card>
        {cur ? <QuoteEditor key={cur.id} r={cur} rates={rates} setRfqs={setRfqs} /> : <Card className="grid place-items-center p-10 text-muted-foreground">요청을 고르세요.</Card>}
      </div>
    </div>
  );
}

function QuoteEditor({ r, rates, setRfqs }: { r: Rfq; rates: Rates; setRfqs: Ctx["setRfqs"] }) {
  const g = r.quote ?? { ...guess(r.proc, r.part), lead: r.proc === "sheet" ? 6 : 8 };
  const [kg, setKg] = useState(String(g.kg));
  const [machMin, setMach] = useState(String(g.machMin));
  const [setupMin, setSetup] = useState(String(g.setupMin));
  const [lead, setLead] = useState(String(g.lead));
  const [memo, setMemo] = useState(r.quote?.note ?? "");
  const p = useMemo(() => unitPrice(rates, { ...r, kg: Number(kg) || 0, machMin: Number(machMin) || 0, setupMin: Number(setupMin) || 0 }), [rates, r, kg, machMin, setupMin]);
  const late = Number(lead) > dday(r.due);
  const send = () => {
    setRfqs((x) => x.map((y) => (y.id === r.id ? { ...y, status: "견적 발송", quote: { kg: Number(kg), machMin: Number(machMin), setupMin: Number(setupMin), lead: Number(lead), unit: p.unit, note: memo, sentAt: nowStamp() } } : y)));
    toast.success(`${r.company}에 견적을 보냈습니다. 고객 포털에 바로 표시됩니다.`);
  };
  const row = (k: string, v: number) => (
    <div className="flex justify-between py-1.5 text-[14px]">
      <span className="text-muted-foreground">{k}</span>
      <span className="num">{won(Math.round(v))}</span>
    </div>
  );
  return (
    <Card className="overflow-hidden">
      <CardHead
        title={`${r.part}`}
        sub={`${r.id} · ${r.company} ${r.person}`}
        right={
          r.status === "검토 대기" ? (
            <Button size="sm" variant="outline" onClick={() => (setRfqs((x) => x.map((y) => (y.id === r.id ? { ...y, status: "보류" } : y))), toast("보류로 옮겼습니다."))}>
              보류
            </Button>
          ) : (
            <Badge tone="warn">{r.status}</Badge>
          )
        }
      />
      <div className="grid gap-6 p-5 lg:grid-cols-[220px_minmax(0,1fr)]">
        <div>
          <div className="grid-paper overflow-hidden rounded-[8px] border">
            <img src={r.img} alt={`${r.part} 3D 미리보기`} className="aspect-square w-full object-cover mix-blend-multiply" />
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[13px] font-medium">
            <Paperclip className="size-3.5 text-muted-foreground" /> {r.file}
          </p>
          <dl className="mt-3 space-y-1.5 text-[13px]">
            {[
              ["가공", procName(r.proc)],
              ["소재", r.material],
              ["후처리", r.finish],
              ["수량", `${num(r.qty)}개`],
              ["희망 납기", `${dl(r.due)} · D-${dday(r.due)}`],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          {r.note && <p className="mt-3 rounded-md bg-amber-50 p-2.5 text-[13px] text-amber-900">“{r.note}”</p>}
        </div>
        <div>
          <p className="text-[13px] font-semibold text-muted-foreground">도면 보고 입력</p>
          <div className="mt-2 grid grid-cols-2 gap-3 2xl:grid-cols-4">
            <Field label="소재 중량 (kg)">
              <Input value={kg} onChange={(e) => setKg(e.target.value)} inputMode="decimal" />
            </Field>
            <Field label="가공 시간 (분/개)">
              <Input value={machMin} onChange={(e) => setMach(e.target.value)} inputMode="numeric" />
            </Field>
            <Field label="셋업 (분)">
              <Input value={setupMin} onChange={(e) => setSetup(e.target.value)} inputMode="numeric" />
            </Field>
            <Field label="납기 (일)">
              <Input value={lead} onChange={(e) => setLead(e.target.value)} inputMode="numeric" aria-invalid={late} />
            </Field>
          </div>
          {late && <p className="mt-2 text-[13px] text-destructive">희망 납기(D-{dday(r.due)})보다 늦습니다. 메모에 사유를 적어 주세요.</p>}
          <div className="mt-5 rounded-[8px] border p-4">
            {row(`소재비 (${r.material} ${won(rates.material[r.material])}/kg, 로스 15%)`, p.mat)}
            {row(`가공비 (${procName(r.proc)} ${won(rates.machine[r.proc])}/h)`, p.mach)}
            {row(`셋업 분담 (${num(r.qty)}개 나눔)`, p.setup)}
            {row(`후처리 (${r.finish})`, p.fin)}
            <div className="flex justify-between py-1.5 text-[14px]">
              <span className="text-muted-foreground">이익률</span>
              <span className="num">{rates.margin}%</span>
            </div>
            <div className="mt-2 flex items-baseline justify-between border-t pt-3">
              <span className="text-[14px] font-semibold">개당 {won(p.unit)}</span>
              <b className="text-[24px] num">{won(p.unit * r.qty)}</b>
            </div>
          </div>
          <Field label="고객에게 남길 말" className="mt-4">
            <Textarea value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="예: 7075로 바꾸시면 개당 2,100원 올라갑니다." className="min-h-16" />
          </Field>
          <div className="mt-4 flex justify-end">
            <Button onClick={send}>
              <Check /> {r.status === "견적 발송" ? "수정 견적 다시 보내기" : "견적 보내기"}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

function Production({ rfqs, setRfqs }: Pick<Ctx, "rfqs" | "setRfqs">) {
  const orders = rfqs.filter((r) => r.status === "발주");
  const running = orders.filter((r) => (r.stage ?? 0) < 5);
  const risk = running.filter((r) => dday(r.due) <= 3);
  const next = (id: string) =>
    setRfqs((p) =>
      p.map((r) => {
        if (r.id !== id) return r;
        const st = (r.stage ?? 0) + 1;
        toast.success(st >= 5 ? `${r.part} 출하 처리했습니다. 고객에게 알림이 갑니다.` : `${r.part} → ${STAGES[st]}`);
        return { ...r, stage: st, stageAt: st < 5 ? [...(r.stageAt ?? []), ymd(new Date())] : r.stageAt };
      }),
    );
  const amount = running.reduce((a, r) => a + r.quote!.unit * r.qty, 0);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="진행 중 주문" value={`${running.length}건`} />
        <Stat label="납기 3일 이내" value={`${risk.length}건`} alert={risk.length > 0} />
        <Stat label="진행 중 금액" value={won(amount)} sub="부가세 별도" />
        <Stat label="이번 달 출하" value={`${orders.filter((r) => (r.stage ?? 0) >= 5).length}건`} />
      </div>
      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
        {STAGES.map((s, i) => {
          const col = running.filter((r) => (r.stage ?? 0) === i);
          return (
            <div key={s} className="rounded-[10px] bg-muted/70 p-2.5">
              <p className="flex items-center justify-between px-1.5 pb-2 text-[13px] font-semibold">
                {s} <span className="text-muted-foreground num">{col.length}</span>
              </p>
              <div className="space-y-2">
                {col.map((r) => {
                  const d = dday(r.due);
                  return (
                    <Card key={r.id} className="p-3">
                      <div className="flex gap-2.5">
                        <img src={r.img} alt="" className="size-10 rounded bg-muted object-cover" />
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-semibold">{r.part}</p>
                          <p className="truncate text-[12px] text-muted-foreground">
                            {r.company} · {num(r.qty)}개
                          </p>
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between">
                        <span className={cn("text-[12px] font-semibold num", d <= 3 ? "text-destructive" : "text-muted-foreground")}>{d < 0 ? `납기 ${-d}일 지남` : `납기 D-${d}`}</span>
                        <button onClick={() => next(r.id)} className="flex cursor-pointer items-center gap-0.5 rounded px-1.5 py-0.5 text-[12px] font-semibold text-primary hover:bg-primary/5">
                          {i === 4 ? "출하" : STAGES[i + 1]} <ArrowRight className="size-3" />
                        </button>
                      </div>
                    </Card>
                  );
                })}
                {!col.length && <p className="py-4 text-center text-[12px] text-muted-foreground">없음</p>}
              </div>
            </div>
          );
        })}
      </div>
      <Card className="overflow-hidden">
        <CardHead title="최근 출하" />
        <div className="overflow-x-auto">
          <table className="w-full text-[14px]">
            <THead>
              <TH>주문</TH>
              <TH>품명</TH>
              <TH>고객사</TH>
              <TH r>수량</TH>
              <TH r>금액</TH>
              <TH>출하일</TH>
            </THead>
            <tbody className="divide-y">
              {orders
                .filter((r) => (r.stage ?? 0) >= 5)
                .map((r) => (
                  <tr key={r.id}>
                    <TD className="num text-muted-foreground">{r.id}</TD>
                    <TD className="font-semibold">{r.part}</TD>
                    <TD>{r.company}</TD>
                    <TD r>{num(r.qty)}</TD>
                    <TD r>{won(r.quote!.unit * r.qty)}</TD>
                    <TD className="num">{r.stageAt?.[4] ? dl(r.stageAt[4]) : "-"}</TD>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function RatesTab({ rates, setRates }: Pick<Ctx, "rates" | "setRates">) {
  const [draft, setDraft] = useState(rates);
  const cell = (v: number, on: (n: number) => void) => <Input value={String(v)} onChange={(e) => on(Number(e.target.value.replace(/\D/g, "")) || 0)} className="h-9 w-32 text-right num" inputMode="numeric" />;
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Card className="overflow-hidden">
        <CardHead title="설비 시간당 가공비" />
        <table className="w-full text-[14px]">
          <tbody className="divide-y">
            {PROCS.map((p) => (
              <tr key={p.id}>
                <TD className="font-semibold">{p.name}</TD>
                <TD className="text-muted-foreground">{p.desc}</TD>
                <TD r>{cell(draft.machine[p.id], (n) => setDraft({ ...draft, machine: { ...draft.machine, [p.id]: n } }))}</TD>
              </tr>
            ))}
            <tr>
              <TD className="font-semibold">이익률 (%)</TD>
              <TD className="text-muted-foreground">모든 견적에 적용</TD>
              <TD r>{cell(draft.margin, (n) => setDraft({ ...draft, margin: n }))}</TD>
            </tr>
          </tbody>
        </table>
      </Card>
      <Card className="overflow-hidden">
        <CardHead title="소재 kg당 단가" sub="매입가 바뀌면 여기서 고칩니다" />
        <table className="w-full text-[14px]">
          <tbody className="divide-y">
            {MATERIALS.map((m) => (
              <tr key={m}>
                <TD className="font-semibold">{m}</TD>
                <TD r>{cell(draft.material[m], (n) => setDraft({ ...draft, material: { ...draft.material, [m]: n } }))}</TD>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card className="overflow-hidden xl:col-span-2">
        <CardHead
          title="후처리 개당 단가"
          right={
            <Button size="sm" onClick={() => (setRates(draft), toast.success("단가표를 저장했습니다. 새 견적부터 적용됩니다."))}>
              <Plus className="size-3.5" /> 저장
            </Button>
          }
        />
        <div className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
          {FINISHES.filter((f) => f !== "없음").map((f) => (
            <div key={f} className="flex items-center justify-between border-b px-5 py-2.5 text-[14px]">
              <span className="font-semibold">{f}</span>
              {cell(draft.finish[f], (n) => setDraft({ ...draft, finish: { ...draft.finish, [f]: n } }))}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
