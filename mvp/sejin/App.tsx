import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Camera, Check, ChevronRight, Download, History, Kanban, ListChecks, Monitor, Repeat, Smartphone } from "lucide-react";
import { dayOffset, md, num, useHashRoute, useStored, wd, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input, Textarea } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, selectCls, Stat, TD, TH, THead, Toast } from "../shared/ui/layout";
import { Logo } from "../shared/ui/logo";
import { PARTS, PEOPLE, STEPS, TYPES, seedIssues, type Issue } from "./data";

const TODAY = ymd(new Date());
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dday = (s: string) => Math.round((parse(s).getTime() - dayOffset(0).getTime()) / 864e5);
const dl = (s: string) => `${md(parse(s))}(${wd(parse(s))})`;
const P = Object.fromEntries(PARTS.map((p) => [p.pno, p]));
// 같은 품번 + 같은 유형이 최근 30일 안에 몇 번째인지
const repeatOf = (all: Issue[], i: Issue) => all.filter((x) => x.pno === i.pno && x.type === i.type && x.found <= i.found && dday(x.found) >= -30).length;

type Ctx = { issues: Issue[]; setIssues: (f: Issue[] | ((p: Issue[]) => Issue[])) => void; go: (r: string) => void };

export default function App() {
  const [route, go] = useHashRoute("");
  const [issues, setIssues, r1] = useStored<Issue[]>(`sejin:issues:${TODAY}`, seedIssues);
  const [seg, arg] = route.split("/");
  useEffect(() => { window.scrollTo(0, 0); }, [seg, arg]);
  const admin = seg === "admin";
  const c: Ctx = { issues, setIssues, go };
  return (
    <>
      <Toast />
      {admin ? <Admin tab={arg || "board"} {...c} reset={() => (r1(), toast("처음 데이터로 되돌렸습니다."))} /> : <Report {...c} />}
      <nav aria-label="화면 바꾸기" className={cn("fixed left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-[#111827]/95 p-1 whitespace-nowrap shadow-lg backdrop-blur md:right-5 md:left-auto md:translate-x-0", admin ? "bottom-4" : "bottom-[96px] md:bottom-4")}>
        {(
          [
            ["", "현장 불량 등록", Smartphone],
            ["admin/board", "품질팀 화면", Monitor],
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

/* ───────────────────────── 현장 불량 등록 (모바일) ───────────────────────── */

function Report({ issues, setIssues }: Ctx) {
  const [pno, setPno] = useState(PARTS[0].pno);
  const [type, setType] = useState(TYPES[0]);
  const [qty, setQty] = useState("1");
  const [src, setSrc] = useState<Issue["src"]>("사내 발견");
  const [where, setWhere] = useState("");
  const [desc, setDesc] = useState("");
  const [photo, setPhoto] = useState(false);
  const [sent, setSent] = useState<Issue | null>(null);
  const mineToday = issues.filter((i) => i.found === TODAY);
  const submit = () => {
    if (!photo) return toast.error("불량 사진을 찍어 주세요.");
    const id = `NC-${TODAY.slice(5).replace("-", "")}-${String(mineToday.length + 1).padStart(2, "0")}`;
    const it: Issue = { id, src, pno, type, qty: Number(qty) || 1, found: TODAY, where: where || "생산 현장", desc: desc || "-", step: 0, owner: PEOPLE[0], due: ymd(dayOffset(3)), log: [{ at: TODAY, text: `${src} 접수 · ${qty}개` }], img: P[pno].img };
    setIssues((p) => [it, ...p]);
    setSent(it);
    setPhoto(false);
    setDesc("");
  };
  const rep = sent ? repeatOf([...issues], sent) : 0;
  return (
    <div className="min-h-dvh bg-[#e5e7eb] md:grid md:place-items-center md:py-8">
      <div className="relative mx-auto flex h-dvh w-full max-w-[420px] flex-col overflow-hidden bg-[#f5f6f8] md:h-[820px] md:rounded-[36px] md:border md:border-black/10 md:shadow-2xl">
        <header className="flex items-center gap-2.5 bg-white px-5 pt-5 pb-3">
          <Logo v="shield" label="세진부품" className="size-7" />
          <p className="flex-1 text-[16px] font-bold">불량 등록</p>
          <span className="text-[12.5px] text-muted-foreground">이태준 · 생산 2반</span>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-8">
          {sent ? (
            <div className="space-y-3">
              <Card className="p-5 text-center">
                <span className="mx-auto grid size-12 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                  <Check className="size-6" />
                </span>
                <p className="mt-3 text-[17px] font-bold">품질팀에 넘겼어요</p>
                <p className="mt-1 text-[13.5px] text-muted-foreground">
                  {sent.id} · 담당 {sent.owner}
                </p>
              </Card>
              {rep >= 2 && (
                <Card className="flex gap-3 border-red-200 bg-red-50 p-4">
                  <Repeat className="mt-0.5 size-5 shrink-0 text-red-600" />
                  <p className="text-[13.5px] text-red-900">
                    최근 30일 같은 품번·같은 유형 <b>{rep}번째</b> 불량입니다. 품질팀에 재발 건으로 표시됐어요.
                  </p>
                </Card>
              )}
              <Button size="lg" className="w-full" onClick={() => setSent(null)}>
                하나 더 등록
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <button onClick={() => setPhoto(true)} className={cn("relative block w-full cursor-pointer overflow-hidden rounded-[12px] border", !photo && "border-dashed border-input bg-white")}>
                {photo ? (
                  <img src={P[pno].img} alt="찍은 불량 사진" className="aspect-[4/3] w-full object-cover" />
                ) : (
                  <span className="flex aspect-[4/3] flex-col items-center justify-center gap-2 text-muted-foreground">
                    <Camera className="size-8" />
                    <span className="text-[14px] font-semibold">불량 사진 찍기</span>
                  </span>
                )}
              </button>
              <Segmented
                value={src}
                onChange={setSrc}
                options={[
                  { v: "사내 발견", label: "사내 발견" },
                  { v: "수입 검사", label: "수입 검사" },
                  { v: "고객 클레임", label: "고객 클레임" },
                ]}
                className="bg-white"
              />
              <Field label="품번">
                <select value={pno} onChange={(e) => setPno(e.target.value)} className={cn(selectCls, "h-11 w-full")}>
                  {PARTS.map((p) => (
                    <option key={p.pno} value={p.pno}>
                      {p.pno} · {p.part}
                    </option>
                  ))}
                </select>
              </Field>
              <div>
                <p className="mb-1.5 text-[13px] font-semibold text-foreground/80">불량 유형</p>
                <div className="flex flex-wrap gap-1.5">
                  {TYPES.map((t) => (
                    <button key={t} onClick={() => setType(t)} className={cn("cursor-pointer rounded-full border px-3 py-1.5 text-[13px] font-semibold", type === t ? "border-primary bg-primary text-white" : "bg-white")}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-[100px_1fr] gap-3">
                <Field label="수량">
                  <Input value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ""))} inputMode="numeric" />
                </Field>
                <Field label="발견 위치">
                  <Input value={where} onChange={(e) => setWhere(e.target.value)} placeholder="예: 사출 2호기 포장 전" />
                </Field>
              </div>
              <Field label="내용">
                <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="어디에 어떤 모양으로 났는지" className="min-h-16" />
              </Field>
              <Button size="lg" className="w-full" onClick={submit}>
                품질팀에 등록
              </Button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

/* ───────────────────────── 품질팀 화면 ───────────────────────── */

function Admin({ tab, issues, setIssues, reset }: Ctx & { tab: string; reset: () => void }) {
  const open = issues.filter((i) => i.step < 5);
  const late = open.filter((i) => dday(i.due) <= 1 && i.step < 4);
  const nav = [
    { id: "board", label: "처리 보드", icon: Kanban, badge: late.length },
    { id: "list", label: "전체 목록", icon: ListChecks },
    { id: "repeat", label: "반복 불량", icon: History },
  ];
  const titles: Record<string, string> = { board: "처리 보드", list: "전체 목록", repeat: "반복 불량 · 최근 30일" };
  const [sel, setSel] = useState<string | null>(null);
  const cur = issues.find((i) => i.id === sel);
  return (
    <AdminShell brand="세진부품" logo="shield" sub="품질 관리" nav={nav} active={tab} base="admin/" onReset={reset} title={titles[tab] ?? ""}>
      {tab === "list" ? <ListTab issues={issues} onOpen={setSel} /> : tab === "repeat" ? <RepeatTab issues={issues} onOpen={setSel} /> : <BoardTab issues={issues} onOpen={setSel} late={late} />}
      <Sheet open={!!cur} onOpenChange={(v) => !v && setSel(null)} title={cur ? cur.id : ""} className="sm:w-[min(640px,94vw)]">
        {cur && <Detail key={cur.id} i={cur} all={issues} setIssues={setIssues} />}
      </Sheet>
    </AdminShell>
  );
}

function IssueCard({ i, all, onOpen }: { i: Issue; all: Issue[]; onOpen: (id: string) => void }) {
  const rep = repeatOf(all, i);
  const d = dday(i.due);
  return (
    <Card className="cursor-pointer p-3 transition-colors hover:border-foreground/25" onClick={() => onOpen(i.id)}>
      <div className="flex gap-2.5">
        <img src={i.img} alt="" className="size-11 rounded object-cover" />
        <div className="min-w-0 flex-1">
          <p className="text-[11.5px] text-muted-foreground num">{i.id}</p>
          <p className="truncate text-[13.5px] font-semibold">{P[i.pno].part}</p>
          <p className="truncate text-[12px] text-muted-foreground">
            {i.type} · {i.qty}개
          </p>
        </div>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {i.src === "고객 클레임" && <Badge tone="danger">고객</Badge>}
        {rep >= 2 && (
          <Badge tone="warn">
            <Repeat /> {rep}회째
          </Badge>
        )}
        {i.step < 5 && <span className={cn("ml-auto text-[12px] font-semibold num", d <= 1 ? "text-destructive" : "text-muted-foreground")}>{d < 0 ? `회신 ${-d}일 지남` : d === 0 ? "오늘 회신" : `회신 D-${d}`}</span>}
      </div>
    </Card>
  );
}

function BoardTab({ issues, onOpen, late }: { issues: Issue[]; onOpen: (id: string) => void; late: Issue[] }) {
  const month = TODAY.slice(0, 7);
  const thisMonth = issues.filter((i) => i.found.startsWith(month));
  const claims = thisMonth.filter((i) => i.src === "고객 클레임");
  const closed = issues.filter((i) => i.step === 5);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="처리 중" value={`${issues.filter((i) => i.step < 5).length}건`} />
        <Stat label="회신 기한 임박·지남" value={`${late.length}건`} alert={late.length > 0} sub="원인·대책 아직 미완료" />
        <Stat label="이번 달 고객 클레임" value={`${claims.length}건`} sub={`${num(claims.reduce((a, i) => a + i.qty, 0))}개`} />
        <Stat label="종결" value={`${closed.length}건`} sub="최근 30일" />
      </div>
      <div className="scroll-x -mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
        {STEPS.map((s, k) => {
          const col = issues.filter((i) => i.step === k).sort((a, b) => a.due.localeCompare(b.due));
          return (
            <div key={s} className="w-[248px] shrink-0 rounded-[10px] bg-muted/80 p-2.5">
              <p className="flex items-center justify-between px-1.5 pb-2 text-[13px] font-semibold">
                {s} <span className="text-muted-foreground num">{col.length}</span>
              </p>
              <div className="space-y-2">
                {(k === 5 ? col.slice(0, 3) : col).map((i) => (
                  <IssueCard key={i.id} i={i} all={issues} onOpen={onOpen} />
                ))}
                {!col.length && <p className="py-6 text-center text-[12px] text-muted-foreground">없음</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ListTab({ issues, onOpen }: { issues: Issue[]; onOpen: (id: string) => void }) {
  const [f, setF] = useState<"all" | "claim" | "open">("all");
  const list = issues.filter((i) => (f === "claim" ? i.src === "고객 클레임" : f === "open" ? i.step < 5 : true));
  return (
    <Card className="overflow-hidden">
      <CardHead
        title="불량·클레임"
        right={
          <Segmented
            value={f}
            onChange={setF}
            options={[
              { v: "all", label: "전체" },
              { v: "open", label: "처리 중" },
              { v: "claim", label: "고객 클레임" },
            ]}
          />
        }
      />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-[14px]">
          <THead>
            <TH>번호</TH>
            <TH>품목</TH>
            <TH>유형</TH>
            <TH>출처</TH>
            <TH r>수량</TH>
            <TH>담당</TH>
            <TH>단계</TH>
            <TH>발견일</TH>
          </THead>
          <tbody className="divide-y">
            {list.map((i) => (
              <tr key={i.id} className="cursor-pointer hover:bg-muted/30" onClick={() => onOpen(i.id)}>
                <TD className="text-muted-foreground num">{i.id}</TD>
                <TD>
                  <b>{P[i.pno].part}</b>
                  <span className="block text-[12.5px] text-muted-foreground">
                    {i.pno} · {P[i.pno].customer}
                  </span>
                </TD>
                <TD>{i.type}</TD>
                <TD>{i.src === "고객 클레임" ? <Badge tone="danger">고객 클레임</Badge> : <span className="text-muted-foreground">{i.src}</span>}</TD>
                <TD r>{i.qty}</TD>
                <TD className="text-[13px]">{i.owner.split(" (")[0]}</TD>
                <TD>
                  <Badge tone={i.step === 5 ? "solid" : "primary"}>{STEPS[i.step]}</Badge>
                </TD>
                <TD className="num">{dl(i.found)}</TD>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function RepeatTab({ issues, onOpen }: { issues: Issue[]; onOpen: (id: string) => void }) {
  const groups = useMemo(() => {
    const m: Record<string, Issue[]> = {};
    for (const i of issues.filter((x) => dday(x.found) >= -30)) (m[`${i.pno}|${i.type}`] ??= []).push(i);
    return Object.entries(m)
      .map(([k, v]) => ({ k, pno: k.split("|")[0], type: k.split("|")[1], list: v.sort((a, b) => b.found.localeCompare(a.found)) }))
      .sort((a, b) => b.list.length - a.list.length);
  }, [issues]);
  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <Card key={g.k} className={cn("overflow-hidden", g.list.length >= 3 && "border-red-200")}>
          <div className="flex flex-wrap items-center gap-3 px-5 py-4">
            <img src={P[g.pno].img} alt="" className="size-12 rounded object-cover" />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-bold">
                {P[g.pno].part} · {g.type}
              </p>
              <p className="text-[13px] text-muted-foreground">
                {g.pno} · {P[g.pno].customer} · 누적 {num(g.list.reduce((a, i) => a + i.qty, 0))}개
              </p>
            </div>
            <span className={cn("text-[22px] font-bold num", g.list.length >= 3 ? "text-destructive" : "")}>{g.list.length}회</span>
          </div>
          <ul className="divide-y border-t">
            {g.list.map((i) => (
              <li key={i.id}>
                <button onClick={() => onOpen(i.id)} className="flex w-full cursor-pointer items-center gap-4 px-5 py-2.5 text-left text-[13.5px] hover:bg-muted/30">
                  <span className="w-20 text-muted-foreground num">{dl(i.found)}</span>
                  <span className="min-w-0 flex-1 truncate">{i.cause ?? "원인 분석 중"}</span>
                  <Badge tone={i.step === 5 ? "solid" : "primary"}>{STEPS[i.step]}</Badge>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ul>
          {g.list.length >= 3 && (
            <p className="flex items-center gap-2 border-t bg-red-50 px-5 py-2.5 text-[13px] text-red-900">
              <AlertTriangle className="size-4" /> 대책을 세웠는데도 같은 불량이 다시 났습니다. 이전 대책이 지켜지고 있는지 확인하세요.
            </p>
          )}
        </Card>
      ))}
    </div>
  );
}

function Detail({ i, all, setIssues }: { i: Issue; all: Issue[]; setIssues: Ctx["setIssues"] }) {
  const [cause, setCause] = useState(i.cause ?? "");
  const [contain, setContain] = useState(i.contain ?? "");
  const [prevent, setPrevent] = useState(i.prevent ?? "");
  const [owner, setOwner] = useState(i.owner);
  const rep = repeatOf(all, i);
  const need = [null, cause, contain, prevent, "ok", null][i.step];
  const advance = () => {
    if (need !== null && need !== undefined && !need) return toast.error(`${STEPS[i.step]} 내용을 적어 주세요.`);
    const next = Math.min(5, i.step + 1);
    const text = i.step === 1 ? `원인: ${cause}` : i.step === 2 ? `임시 조치: ${contain}` : i.step === 3 ? `재발 방지: ${prevent}` : i.step === 4 ? "고객 회신서 발송" : `${STEPS[next]} 단계로`;
    setIssues((p) => p.map((x) => (x.id === i.id ? { ...x, cause, contain, prevent, owner, step: next, log: [...x.log, { at: TODAY, text }] } : x)));
    toast.success(next === 5 ? "종결 처리했습니다." : `${STEPS[next]} 단계로 넘겼습니다.`);
  };
  return (
    <div className="space-y-5">
      <div className="flex gap-4">
        <img src={i.img} alt="불량 사진" className="size-28 rounded-[8px] object-cover" />
        <div className="min-w-0 flex-1 text-[13.5px]">
          <p className="text-[16px] font-bold">{P[i.pno].part}</p>
          <p className="text-muted-foreground">
            {i.pno} · {P[i.pno].customer} · {i.src}
          </p>
          <p className="mt-1.5">
            {i.type} · <b>{i.qty}개</b> · {i.where}
          </p>
          <p className="mt-1 text-muted-foreground">{i.desc}</p>
          {rep >= 2 && (
            <p className="mt-2 inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[12px] font-semibold text-amber-900">
              <Repeat className="size-3" /> 최근 30일 같은 불량 {rep}회째
            </p>
          )}
        </div>
      </div>
      <ol className="grid grid-cols-6 gap-1">
        {STEPS.map((s, k) => (
          <li key={s}>
            <div className={cn("h-1.5 rounded-full", k < i.step || i.step === 5 ? "bg-primary" : k === i.step ? "bg-accent" : "bg-muted")} />
            <p className={cn("mt-1 truncate text-[11.5px]", k <= i.step ? "font-semibold" : "text-muted-foreground")}>{s}</p>
          </li>
        ))}
      </ol>
      <div className="grid gap-3">
        <Field label="담당자">
          <select value={owner} onChange={(e) => setOwner(e.target.value)} className={cn(selectCls, "h-10")}>
            {PEOPLE.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </Field>
        <Field label="원인">
          <Textarea value={cause} onChange={(e) => setCause(e.target.value)} placeholder="왜 났는지 (예: 그리퍼 패드 마모)" className="min-h-14" disabled={i.step < 1} />
        </Field>
        <Field label="임시 조치 (재고·출하분)">
          <Textarea value={contain} onChange={(e) => setContain(e.target.value)} placeholder="선별, 재작업, 반품 등" className="min-h-14" disabled={i.step < 2} />
        </Field>
        <Field label="재발 방지 대책">
          <Textarea value={prevent} onChange={(e) => setPrevent(e.target.value)} placeholder="설비·표준서·점검표 변경" className="min-h-14" disabled={i.step < 3} />
        </Field>
      </div>
      <div>
        <p className="mb-2 text-[13px] font-semibold text-muted-foreground">처리 기록</p>
        <ul className="space-y-1.5 text-[13px]">
          {i.log.map((l, k) => (
            <li key={k} className="flex gap-3">
              <span className="w-16 shrink-0 text-muted-foreground num">{dl(l.at)}</span>
              <span>{l.text}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex gap-2">
        {i.step >= 3 && (
          <Button variant="outline" onClick={() => toast("고객 회신서(8D 양식) PDF를 만들었습니다.")}>
            <Download /> 회신서
          </Button>
        )}
        {i.step < 5 && (
          <Button className="flex-1" onClick={advance}>
            {i.step === 4 ? "회신 완료 · 종결" : `${STEPS[i.step + 1]} 단계로`}
          </Button>
        )}
      </div>
    </div>
  );
}

