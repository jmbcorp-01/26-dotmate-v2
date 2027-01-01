import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Logo } from "../shared/ui/logo";
import { AlertTriangle, CalendarDays, Camera, Check, ClipboardList, Clock, FileText, HeartPulse, Home, MapPin, Phone, ReceiptText, Smartphone, UserRound, Users } from "lucide-react";
import { dayOffset, useHashRoute, useStored, wd, won } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input, Textarea } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Stat, TD, TH, THead, Toast } from "../shared/ui/layout";
import care from "./img/care.webp";
import walk from "./img/walk.webp";
import meal from "./img/meal.webp";
import { CAREGIVERS, CLIENTS, COPAY, DAYS, ITEMS, LIMIT, NOW, TODAY, TODAY_IDX, daysThisMonth, fee, hm, seedRecords, seedToday, type Client, type CareRecord as Rec, type Visit } from "./data";

const PHOTO = { care, walk, meal };
const cl = (id: string) => CLIENTS.find((c) => c.id === id)!;
const cgn = (id: string) => CAREGIVERS.find((c) => c.id === id)?.name ?? "—";
const ME = "CG01";
const MOM = "C01";
const nowMin = () => {
  const d = new Date();
  const m = d.getHours() * 60 + d.getMinutes();
  return m > 420 && m < 1320 ? m : NOW;
};
const dlabel = (d: Date) => `${d.getMonth() + 1}월 ${d.getDate()}일 ${wd(d)}요일`;
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const hours = (m: number) => (m % 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m / 60}시간`);

type S = {
  today: Visit[];
  setToday: (f: Visit[] | ((p: Visit[]) => Visit[])) => void;
  records: Rec[];
  setRecords: (f: Rec[] | ((p: Rec[]) => Rec[])) => void;
  ovr: Record<string, string>;
  setOvr: (f: Record<string, string> | ((p: Record<string, string>) => Record<string, string>)) => void;
  billed: boolean;
  setBilled: (b: boolean) => void;
};

export default function App() {
  const [route, go] = useHashRoute("admin/today");
  const [today, setToday, r1] = useStored<Visit[]>("neulgyeot:today:v2", seedToday);
  const [records, setRecords, r2] = useStored<Rec[]>("neulgyeot:records:v2", seedRecords);
  const [ovr, setOvr, r3] = useStored<Record<string, string>>("neulgyeot:ovr:v2", () => ({}));
  const [billed, setBilled, r4] = useStored<boolean>("neulgyeot:billed:v2", () => false);
  const [seg, arg] = route.split("/");
  useEffect(() => { window.scrollTo(0, 0); }, [seg, arg]);
  const s: S = { today, setToday, records, setRecords, ovr, setOvr, billed, setBilled };
  const phone = seg === "care" || seg === "family";
  return (
    <>
      <Toast />
      {seg === "care" ? <CareApp {...s} /> : seg === "family" ? <FamilyApp {...s} /> : <Admin tab={arg || "today"} {...s} reset={() => (r1(), r2(), r3(), r4(), toast("처음 데이터로 되돌렸습니다."))} />}
      <nav aria-label="화면 바꾸기" className={cn("fixed left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-[#10222b]/95 p-1 whitespace-nowrap shadow-lg backdrop-blur md:right-5 md:left-auto md:translate-x-0", phone ? "bottom-[84px] md:bottom-4" : "bottom-4")}>
        {(
          [
            ["care", "요양보호사 앱", Smartphone],
            ["family", "보호자 앱", HeartPulse],
            ["admin/today", "센터장 화면", ClipboardList],
          ] as const
        ).map(([r, l, Icon]) => (
          <button key={r} onClick={() => go(r)} className={cn("flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold", r.split("/")[0] === seg ? "bg-white text-foreground" : "text-white/75 hover:text-white")}>
            <Icon className="size-3.5" /> {l}
          </button>
        ))}
      </nav>
    </>
  );
}

function PhoneFrame({ children, tabs, tab, setTab }: { children: React.ReactNode; tabs: readonly (readonly [string, string, typeof Home])[]; tab: string; setTab: (t: string) => void }) {
  return (
    <div className="min-h-dvh bg-[#e7eef0] md:py-8">
      <div className="mx-auto flex min-h-dvh max-w-[430px] flex-col bg-background pb-28 md:h-[calc(100dvh-4rem)] md:min-h-0 md:overflow-y-auto md:rounded-[28px] md:pb-0 md:shadow-xl">
        {children}
        <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto grid max-w-[430px] grid-cols-3 border-t bg-white pb-[env(safe-area-inset-bottom)] md:sticky md:mt-auto md:w-full">
          {tabs.map(([id, l, Icon]) => (
            <button key={id} onClick={() => setTab(id)} className={cn("flex cursor-pointer flex-col items-center gap-1 py-3 text-[12px] font-semibold", tab === id ? "text-primary" : "text-muted-foreground")}>
              <Icon className="size-6" />
              {l}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}

const statusBadge = (v: Visit) => {
  const late = v.status === "예정" && v.start + 10 < NOW;
  return late ? <Badge tone="danger">시작 안 함</Badge> : v.status === "완료" ? <Badge>완료</Badge> : v.status === "진행" ? <Badge tone="primary">방문 중</Badge> : <Badge tone="neutral">예정</Badge>;
};

/* ───────────────────────── 요양보호사 앱 ───────────────────────── */

function CareApp({ today, setToday, setRecords }: S) {
  const [tab, setTab] = useState("today");
  const [startV, setStartV] = useState<Visit | null>(null);
  const [recV, setRecV] = useState<Visit | null>(null);
  const [items, setItems] = useState<string[]>([]);
  const [bp, setBp] = useState("");
  const [memo, setMemo] = useState("");
  const [photo, setPhoto] = useState(false);
  const mine = today.filter((v) => v.cg === ME);
  const me = CAREGIVERS.find((c) => c.id === ME)!;
  const myClients = CLIENTS.filter((c) => c.cg === ME);
  const monthMin = myClients.reduce((a, c) => a + daysThisMonth(c.days, true) * c.mins, 0);
  return (
    <PhoneFrame
      tab={tab}
      setTab={setTab}
      tabs={
        [
          ["today", "오늘 방문", Home],
          ["week", "이번 주", CalendarDays],
          ["me", "내 근무", UserRound],
        ] as const
      }
    >
      <header className="px-5 pt-6 pb-3">
        <p className="flex items-center gap-2 text-[13px] text-muted-foreground"><Logo v="home" label="늘곁 방문요양센터" className="size-5" />{dlabel(TODAY)}</p>
        <p className="mt-0.5 text-[21px] font-bold">{me.name} 선생님</p>
      </header>

      {tab === "today" && (
        <div className="space-y-3 px-4 pb-4">
          <p className="px-1 text-[14px] text-muted-foreground">
            오늘 방문 {mine.length}곳 · 완료 {mine.filter((v) => v.status === "완료").length}곳
          </p>
          {mine.map((v) => {
            const c = cl(v.client);
            return (
              <Card key={v.id} className={cn("p-4", v.status === "진행" && "border-primary ring-1 ring-primary")}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[13px] font-semibold text-muted-foreground tabular-nums">
                      {hm(v.start)} – {hm(v.start + v.mins)}
                    </p>
                    <p className="mt-1 text-[18px] font-bold">
                      {c.name} 어르신 <span className="text-[14px] font-medium text-muted-foreground">{c.age}세 · {c.grade}등급</span>
                    </p>
                  </div>
                  {statusBadge(v)}
                </div>
                <p className="mt-2 flex items-center gap-1 text-[14px] text-muted-foreground">
                  <MapPin className="size-4" /> 일산동구 {c.area}
                </p>
                {c.note && <p className="mt-2 rounded-md bg-muted px-3 py-2 text-[13.5px]">{c.note}</p>}
                {v.status === "완료" && (
                  <p className="mt-3 flex items-center gap-1.5 text-[14px] text-muted-foreground">
                    <Check className="size-4 text-primary" /> {hm(v.in!)} 시작 · {hm(v.out!)} 종료 · 기록 보냄
                  </p>
                )}
                {v.status === "진행" && (
                  <Button size="lg" className="mt-3 w-full" onClick={() => (setRecV(v), setItems([]), setBp(""), setMemo(""), setPhoto(false))}>
                    기록하고 방문 종료
                  </Button>
                )}
                {v.status === "예정" && (
                  <Button size="lg" variant="outline" className="mt-3 w-full" onClick={() => setStartV(v)}>
                    방문 시작
                  </Button>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {tab === "week" && (
        <div className="space-y-4 px-4 pb-4">
          {DAYS.map((d, i) => {
            const list = myClients.filter((c) => c.days.includes(i)).sort((a, b) => a.start - b.start);
            const date = dayOffset(i - TODAY_IDX);
            return (
              <div key={d}>
                <p className={cn("mb-1.5 px-1 text-[14px] font-semibold", i === TODAY_IDX && "text-primary")}>
                  {date.getMonth() + 1}.{date.getDate()} {d}요일 {i === TODAY_IDX && "· 오늘"}
                </p>
                <Card className="divide-y">
                  {list.map((c) => (
                    <div key={c.id} className="flex items-center justify-between px-4 py-3">
                      <span className="text-[15px] font-semibold">{c.name} 어르신</span>
                      <span className="text-[14px] text-muted-foreground tabular-nums">
                        {hm(c.start)} – {hm(c.start + c.mins)}
                      </span>
                    </div>
                  ))}
                </Card>
              </div>
            );
          })}
        </div>
      )}

      {tab === "me" && (
        <div className="space-y-3 px-4 pb-4">
          <Card className="p-5">
            <p className="text-[13px] text-muted-foreground">이번 달 근무 (오늘까지)</p>
            <p className="mt-1 text-[28px] font-bold tabular-nums">{hours(monthMin)}</p>
            <p className="mt-1 text-[14px] text-muted-foreground">어르신 {myClients.length}분 · 월 60시간 넘어 4대 보험 적용</p>
          </Card>
          <Card className="divide-y">
            {[
              ["자격", "요양보호사 1급 · 2017년 취득"],
              ["입사", me.since],
              ["보수교육", "2026년 이수 완료"],
              ["급여일", "매월 10일"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between px-4 py-3 text-[15px]">
                <span className="text-muted-foreground">{k}</span>
                <span className="font-medium">{v}</span>
              </div>
            ))}
          </Card>
        </div>
      )}

      <Sheet open={!!startV} onOpenChange={(o) => !o && setStartV(null)} title="방문 시작">
        {startV && (
          <div className="space-y-4">
            <div className="rounded-lg bg-muted p-4 text-[15px]">
              <b>{cl(startV.client).name} 어르신 댁</b>
              <p className="mt-1 text-muted-foreground">일산동구 {cl(startV.client).area}</p>
            </div>
            <p className="text-[14px] text-muted-foreground">어르신 댁에 붙은 태그에 휴대폰을 대면 시작 시각이 공단 기록으로 남습니다.</p>
            <Button
              size="lg"
              className="w-full"
              onClick={() => {
                const t = nowMin();
                setToday((p) => p.map((x) => (x.id === startV.id ? { ...x, status: "진행", in: t } : x)));
                setStartV(null);
                toast.success(`${hm(t)} 방문을 시작했습니다.`);
              }}
            >
              태그 찍고 시작
            </Button>
          </div>
        )}
      </Sheet>

      <Sheet open={!!recV} onOpenChange={(o) => !o && setRecV(null)} title={recV ? `${cl(recV.client).name} 어르신 오늘 기록` : ""} className="max-h-[92dvh] overflow-y-auto">
        {recV && (
          <div className="space-y-5">
            {ITEMS.map((g) => (
              <div key={g.group}>
                <p className="mb-2 text-[14px] font-semibold">{g.group}</p>
                <div className="flex flex-wrap gap-2">
                  {g.list.map((it) => {
                    const on = items.includes(it);
                    return (
                      <button key={it} onClick={() => setItems((p) => (on ? p.filter((x) => x !== it) : [...p, it]))} className={cn("cursor-pointer rounded-full border px-3.5 py-2 text-[14px] font-medium", on ? "border-primary bg-primary text-white" : "bg-white")}>
                        {it}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <Field label="혈압">
              <Input value={bp} onChange={(e) => setBp(e.target.value)} placeholder="예: 124/78" inputMode="numeric" />
            </Field>
            <Field label="보호자께 남길 말">
              <Textarea rows={3} value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="식사, 기분, 몸 상태, 챙겨야 할 일" />
            </Field>
            <button onClick={() => setPhoto((p) => !p)} className={cn("flex w-full cursor-pointer items-center gap-3 rounded-lg border border-dashed p-3 text-[14px]", photo && "border-solid border-primary")}>
              {photo ? <img src={meal} alt="" className="size-14 rounded-md object-cover" /> : <Camera className="size-5 text-muted-foreground" />}
              {photo ? "사진 1장 첨부됨" : "사진 첨부 (선택)"}
            </button>
            <Button
              size="lg"
              className="w-full"
              disabled={!items.length || !memo.trim()}
              onClick={() => {
                const t = Math.max(nowMin(), (recV.in ?? recV.start) + 30);
                setToday((p) => p.map((x) => (x.id === recV.id ? { ...x, status: "완료", out: t } : x)));
                setRecords((p) => [{ id: "R" + Date.now(), date: `${TODAY.getFullYear()}-${String(TODAY.getMonth() + 1).padStart(2, "0")}-${String(TODAY.getDate()).padStart(2, "0")}`, client: recV.client, cg: ME, in: recV.in ?? recV.start, out: t, items, bp: bp || undefined, memo, photo: photo ? "meal" : undefined }, ...p]);
                setRecV(null);
                toast.success("방문을 마쳤습니다. 기록이 보호자께 전달됐어요.");
              }}
            >
              방문 종료하고 기록 보내기
            </Button>
            {(!items.length || !memo.trim()) && <p className="-mt-3 text-center text-[13px] text-muted-foreground">한 일을 하나 이상 고르고 보호자께 남길 말을 적어 주세요.</p>}
          </div>
        )}
      </Sheet>
    </PhoneFrame>
  );
}

/* ───────────────────────── 보호자 앱 ───────────────────────── */

function FamilyApp({ today, records }: S) {
  const [tab, setTab] = useState("feed");
  const [req, setReq] = useState(false);
  const mom = cl(MOM);
  const v = today.find((x) => x.client === MOM);
  const feed = records.filter((r) => r.client === MOM);
  const full = daysThisMonth(mom.days);
  const sofar = daysThisMonth(mom.days, true);
  const total = full * fee(mom.mins);
  const used = sofar * fee(mom.mins);
  return (
    <PhoneFrame
      tab={tab}
      setTab={setTab}
      tabs={
        [
          ["feed", "돌봄 기록", FileText],
          ["usage", "이용 내역", ReceiptText],
          ["center", "센터", Phone],
        ] as const
      }
    >
      <header className="relative">
        <img src={care} alt="" className="aspect-[16/9] w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute inset-x-5 bottom-4 text-white">
          <p className="text-[13px] text-white/80">{mom.guardian}님의 {mom.rel === "아들" || mom.rel === "딸" ? "어머님" : "시어머님"}</p>
          <p className="text-[22px] font-bold">{mom.name} 어르신</p>
        </div>
      </header>

      {tab === "feed" && (
        <div className="space-y-3 px-4 py-4">
          {v && (
            <Card className={cn("flex items-center gap-3 p-4", v.status === "진행" && "border-primary")}>
              <span className={cn("grid size-10 place-items-center rounded-full", v.status === "진행" ? "bg-primary text-white" : "bg-muted")}>
                <Clock className="size-5" />
              </span>
              <div className="text-[14.5px]">
                <b>오늘 {v.status === "완료" ? "방문을 마쳤어요" : v.status === "진행" ? `${cgn(v.cg)} 선생님이 계세요` : `${hm(v.start)}에 오실 예정이에요`}</b>
                <p className="text-muted-foreground tabular-nums">{v.status === "완료" ? `${hm(v.in!)} – ${hm(v.out!)} · ${cgn(v.cg)} 선생님` : v.status === "진행" ? `${hm(v.in!)} 도착` : `${cgn(v.cg)} 선생님`}</p>
              </div>
            </Card>
          )}
          {feed.map((r) => {
            const d = parse(r.date);
            return (
              <Card key={r.id} className="overflow-hidden">
                {r.photo && <img src={PHOTO[r.photo]} alt="" className="aspect-[16/10] w-full object-cover" />}
                <div className="p-4">
                  <div className="flex items-center justify-between text-[13px] text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      {d.getMonth() + 1}월 {d.getDate()}일 {wd(d)}
                    </span>
                    <span className="tabular-nums">
                      {hm(r.in)} – {hm(r.out)} · {cgn(r.cg)}
                    </span>
                  </div>
                  <p className="mt-2.5 text-[15px] leading-relaxed">{r.memo}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {r.items.map((it) => (
                      <span key={it} className="rounded-full bg-muted px-2.5 py-1 text-[12.5px]">
                        {it}
                      </span>
                    ))}
                    {r.bp && <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[12.5px] font-semibold text-primary">혈압 {r.bp}</span>}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {tab === "usage" && (
        <div className="space-y-3 px-4 py-4">
          <Card className="p-5">
            <p className="text-[13px] text-muted-foreground">{TODAY.getMonth() + 1}월 이용 (오늘까지)</p>
            <p className="mt-1 text-[26px] font-bold tabular-nums">
              {sofar}회 <span className="text-[16px] font-medium text-muted-foreground">/ 예정 {full}회</span>
            </p>
            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-primary" style={{ width: `${Math.min(100, (total / LIMIT[mom.grade]) * 100)}%` }} />
            </div>
            <p className="mt-2 text-[13px] text-muted-foreground">
              월 한도 {won(LIMIT[mom.grade])} 중 {Math.round((total / LIMIT[mom.grade]) * 100)}% 사용 예정 · {mom.grade}등급
            </p>
          </Card>
          <Card className="divide-y">
            {[
              ["1회 이용", `${hours(mom.mins)} · ${won(fee(mom.mins))}`],
              ["지금까지 급여", won(used)],
              ["공단 부담 (85%)", won(Math.round(used * (1 - COPAY[mom.copay])))],
              ["본인 부담 (15%)", won(Math.round(used * COPAY[mom.copay]))],
            ].map(([k, val]) => (
              <div key={k} className="flex justify-between px-4 py-3.5 text-[15px]">
                <span className="text-muted-foreground">{k}</span>
                <span className="font-semibold tabular-nums">{val}</span>
              </div>
            ))}
          </Card>
          <p className="px-1 text-[13px] text-muted-foreground">본인 부담금은 다음 달 5일에 문자로 안내하고 10일에 자동이체됩니다.</p>
        </div>
      )}

      {tab === "center" && (
        <div className="space-y-3 px-4 py-4">
          <Card className="p-5">
            <p className="text-[13px] text-muted-foreground">담당 요양보호사</p>
            <p className="mt-1 text-[19px] font-bold">{cgn(mom.cg)} 선생님</p>
            <p className="mt-1 text-[14px] text-muted-foreground">
              {mom.days.map((d) => DAYS[d]).join("·")} {hm(mom.start)} – {hm(mom.start + mom.mins)}
            </p>
          </Card>
          <Card className="divide-y">
            <a href="tel:0319000000" onClick={(e) => (e.preventDefault(), toast("센터로 전화를 연결합니다."))} className="flex items-center justify-between px-4 py-4 text-[15px] font-semibold">
              센터에 전화하기 <Phone className="size-5 text-primary" />
            </a>
            <button onClick={() => setReq(true)} className="flex w-full cursor-pointer items-center justify-between px-4 py-4 text-left text-[15px] font-semibold">
              방문 일정 바꾸기 요청 <CalendarDays className="size-5 text-primary" />
            </button>
          </Card>
        </div>
      )}

      <Sheet open={req} onOpenChange={setReq} title="방문 일정 바꾸기 요청">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setReq(false);
            toast.success("요청을 보냈습니다. 센터에서 오늘 안에 연락드려요.");
          }}
        >
          <Field label="바꿀 날짜">
            <Input type="date" required />
          </Field>
          <Field label="사유">
            <Textarea rows={3} required placeholder="예: 병원 정기 검진이 있어 오후로 옮기고 싶어요" />
          </Field>
          <Button size="lg" className="w-full">
            요청 보내기
          </Button>
        </form>
      </Sheet>
    </PhoneFrame>
  );
}

/* ───────────────────────── 센터장 화면 ───────────────────────── */

function Admin(p: S & { tab: string; reset: () => void }) {
  const late = p.today.filter((v) => v.status === "예정" && v.start + 10 < NOW).length;
  const need = CAREGIVERS.filter((c) => c.leaveDay !== undefined).flatMap((c) => CLIENTS.filter((x) => x.cg === c.id && x.start >= 780 && x.days.includes(c.leaveDay!) && !p.ovr[`${x.id}:${c.leaveDay}`])).length;
  const nav = [
    { id: "today", label: "오늘 방문", icon: Clock, badge: late },
    { id: "board", label: "배치표", icon: CalendarDays, badge: need },
    { id: "clients", label: "어르신", icon: Users },
    { id: "staff", label: "요양보호사", icon: UserRound },
    { id: "billing", label: "청구", icon: ReceiptText },
  ];
  const titles: Record<string, string> = { today: `오늘 방문 · ${dlabel(TODAY)}`, board: "주간 배치표", clients: "어르신", staff: "요양보호사", billing: `${TODAY.getMonth() + 1}월 청구` };
  return (
    <AdminShell brand="늘곁 방문요양센터" logo="home" sub="고양 일산동구" nav={nav} active={p.tab} base="admin" onReset={p.reset} title={titles[p.tab] ?? ""}>
      <div className="pb-16">{p.tab === "board" ? <Board {...p} /> : p.tab === "clients" ? <Clients /> : p.tab === "staff" ? <Staff /> : p.tab === "billing" ? <Billing {...p} /> : <Today {...p} />}</div>
    </AdminShell>
  );
}

function Today({ today, setToday }: S) {
  const late = today.filter((v) => v.status === "예정" && v.start + 10 < NOW);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="오늘 방문" value={`${today.length}곳`} sub={`요양보호사 ${new Set(today.map((v) => v.cg)).size}명`} />
        <Stat label="방문 중" value={`${today.filter((v) => v.status === "진행").length}곳`} sub={`${hm(NOW)} 기준`} />
        <Stat label="완료" value={`${today.filter((v) => v.status === "완료").length}곳`} />
        <Stat label="시작 안 함" value={`${late.length}곳`} sub="시작 10분 지남" alert={late.length > 0} />
      </div>
      {late.map((v) => (
        <div key={v.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-4">
          <AlertTriangle className="size-5 text-red-600" />
          <p className="flex-1 text-[14.5px]">
            <b>{cl(v.client).name} 어르신</b> {hm(v.start)} 방문이 아직 시작되지 않았습니다. 담당 {cgn(v.cg)} 선생님
          </p>
          <Button size="sm" variant="outline" onClick={() => toast(`${cgn(v.cg)} 선생님께 전화를 연결합니다.`)}>
            <Phone className="size-4" /> 선생님께 전화
          </Button>
          <Button size="sm" variant="outline" onClick={() => toast(`보호자 ${cl(v.client).guardian}님께 지연 안내 문자를 보냈습니다.`)}>
            보호자께 안내
          </Button>
          <Button size="sm" onClick={() => (setToday((p) => p.map((x) => (x.id === v.id ? { ...x, status: "진행", in: NOW } : x))), toast.success("도착 확인으로 바꿨습니다."))}>
            도착 확인
          </Button>
        </div>
      ))}
      <Card className="overflow-hidden">
        <table className="w-full text-[14px]">
          <THead>
            <TH>시간</TH>
            <TH>어르신</TH>
            <TH>요양보호사</TH>
            <TH>태그</TH>
            <TH>상태</TH>
          </THead>
          <tbody>
            {today.map((v) => {
              const c = cl(v.client);
              return (
                <tr key={v.id} className="border-t">
                  <TD className="tabular-nums">
                    {hm(v.start)} – {hm(v.start + v.mins)}
                  </TD>
                  <TD>
                    <b>{c.name}</b> <span className="text-muted-foreground">{c.grade}등급 · {c.area}</span>
                  </TD>
                  <TD>{cgn(v.cg)}</TD>
                  <TD className="text-muted-foreground tabular-nums">{v.in ? `${hm(v.in)}${v.out ? ` – ${hm(v.out)}` : ""}` : "—"}</TD>
                  <TD>{statusBadge(v)}</TD>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function Board({ ovr, setOvr }: S) {
  const [pick, setPick] = useState<{ c: Client; day: number } | null>(null);
  const who = (c: Client, d: number) => ovr[`${c.id}:${d}`] ?? c.cg;
  const blocks = (cg: string, d: number) => CLIENTS.filter((c) => c.days.includes(d) && who(c, d) === cg).sort((a, b) => a.start - b.start);
  const onLeave = (c: Client, d: number) => {
    const g = CAREGIVERS.find((x) => x.id === who(c, d))!;
    return g.leaveDay === d && c.start >= 780;
  };
  const free = (cg: string, c: Client, d: number) => {
    const g = CAREGIVERS.find((x) => x.id === cg)!;
    if (g.leaveDay === d && c.start >= 780) return false;
    return blocks(cg, d).every((b) => b.id === c.id || b.start + b.mins + 30 <= c.start || c.start + c.mins + 30 <= b.start);
  };
  return (
    <div className="space-y-4">
      <p className="text-[14px] text-muted-foreground">칸을 누르면 담당자를 바꿀 수 있습니다. 앞뒤 일정과 이동 시간 30분이 겹치지 않는 사람만 고를 수 있어요.</p>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[980px] table-fixed text-[13px]">
          <THead>
            <TH className="w-[120px]">요양보호사</TH>
            {DAYS.map((d, i) => {
              const dt = dayOffset(i - TODAY_IDX);
              return (
                <TH key={d} className={cn(i === TODAY_IDX && "text-primary")}>
                  {d} {dt.getMonth() + 1}.{dt.getDate()}
                </TH>
              );
            })}
          </THead>
          <tbody>
            {CAREGIVERS.map((g) => (
              <tr key={g.id} className="border-t align-top">
                <TD>
                  <b>{g.name}</b>
                  <p className="text-[12px] text-muted-foreground">{g.leaveDay !== undefined ? `${DAYS[g.leaveDay]} 오후 반차` : g.area}</p>
                </TD>
                {DAYS.map((_, d) => (
                  <td key={d} className={cn("space-y-1 px-1.5 py-2", d === TODAY_IDX && "bg-primary/[0.03]")}>
                    {blocks(g.id, d).map((c) => {
                      const bad = onLeave(c, d);
                      const moved = ovr[`${c.id}:${d}`];
                      return (
                        <button key={c.id} onClick={() => setPick({ c, day: d })} className={cn("block w-full cursor-pointer rounded-md border px-2 py-1.5 text-left hover:border-primary", bad ? "border-red-300 bg-red-50" : moved ? "border-primary/40 bg-primary/5" : "bg-white")}>
                          <span className="block font-semibold">{c.name}</span>
                          <span className={cn("block tabular-nums", bad ? "font-semibold text-red-600" : "text-muted-foreground")}>{bad ? "대체 필요" : `${hm(c.start)} · ${hours(c.mins)}`}</span>
                        </button>
                      );
                    })}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Sheet open={!!pick} onOpenChange={(o) => !o && setPick(null)} title={pick ? `${pick.c.name} 어르신 · ${DAYS[pick.day]}요일 ${hm(pick.c.start)}` : ""}>
        {pick && (
          <div className="space-y-3">
            <p className="text-[14px] text-muted-foreground">
              지금 담당 {cgn(who(pick.c, pick.day))} · {hours(pick.c.mins)} · {pick.c.area}
            </p>
            <div className="max-h-[50dvh] space-y-1.5 overflow-y-auto">
              {CAREGIVERS.filter((g) => g.id !== who(pick.c, pick.day)).map((g) => {
                const ok = free(g.id, pick.c, pick.day);
                return (
                  <button
                    key={g.id}
                    disabled={!ok}
                    onClick={() => {
                      setOvr((o) => ({ ...o, [`${pick.c.id}:${pick.day}`]: g.id }));
                      toast.success(`${g.name} 선생님으로 바꾸고 보호자께 알렸습니다.`);
                      setPick(null);
                    }}
                    className="flex w-full cursor-pointer items-center justify-between rounded-lg border px-4 py-3 text-left text-[14px] enabled:hover:border-primary disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span>
                      <b>{g.name}</b> <span className="text-muted-foreground">{g.area}</span>
                    </span>
                    <span className={ok ? "font-semibold text-primary" : "text-muted-foreground"}>{ok ? (g.area === pick.c.area ? "가능 · 같은 동네" : "가능") : "일정 겹침"}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function Clients() {
  const [open, setOpen] = useState<Client | null>(null);
  const rows = CLIENTS.map((c) => {
    const month = daysThisMonth(c.days) * fee(c.mins);
    const pct = Math.round((month / LIMIT[c.grade]) * 100);
    const dd = Math.round((parse(c.renew).getTime() - TODAY.getTime()) / 864e5);
    return { c, month, pct, dd };
  });
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="이용 어르신" value={`${CLIENTS.length}분`} />
        <Stat label="1·2등급" value={`${CLIENTS.filter((c) => c.grade <= 2).length}분`} />
        <Stat label="한도 넘을 예정" value={`${rows.filter((r) => r.pct > 100).length}분`} alert={rows.some((r) => r.pct > 100)} sub="이번 달 일정 기준" />
        <Stat label="등급 갱신 60일 안" value={`${rows.filter((r) => r.dd >= 0 && r.dd <= 60).length}분`} />
      </div>
      <Card className="overflow-hidden">
        <table className="w-full text-[14px]">
          <THead>
            <TH>어르신</TH>
            <TH>등급</TH>
            <TH>이용</TH>
            <TH>담당</TH>
            <TH className="w-[200px]">월 한도 사용 예정</TH>
            <TH>등급 갱신</TH>
          </THead>
          <tbody>
            {rows.map(({ c, pct, dd }) => (
              <tr key={c.id} className="cursor-pointer border-t hover:bg-muted/50" onClick={() => setOpen(c)}>
                <TD>
                  <b>{c.name}</b> <span className="text-muted-foreground">{c.age}세 {c.sex}</span>
                </TD>
                <TD>{c.grade}등급</TD>
                <TD className="text-muted-foreground">
                  {c.days.length === 6 ? "월–토" : c.days.length === 5 ? "월–금" : c.days.map((d) => DAYS[d]).join("·")} {hours(c.mins)}
                </TD>
                <TD>{cgn(c.cg)}</TD>
                <TD>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full", pct > 100 ? "bg-red-500" : "bg-primary")} style={{ width: `${Math.min(pct, 100)}%` }} />
                    </div>
                    <span className={cn("w-10 text-right tabular-nums", pct > 100 && "font-semibold text-red-600")}>{pct}%</span>
                  </div>
                </TD>
                <TD className={cn("tabular-nums", dd >= 0 && dd <= 60 ? "font-semibold text-amber-600" : "text-muted-foreground")}>{dd >= 0 ? `D-${dd}` : `${c.renew.slice(2).replaceAll("-", ".")} 갱신됨`}</TD>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Sheet open={!!open} onOpenChange={(o) => !o && setOpen(null)} title={open ? `${open.name} 어르신` : ""}>
        {open && (
          <div className="space-y-4 text-[14.5px]">
            <div className="divide-y rounded-lg border">
              {[
                ["등급", `${open.grade}등급 · 월 한도 ${won(LIMIT[open.grade])}`],
                ["본인 부담", `${open.copay} ${Math.round(COPAY[open.copay] * 100)}%`],
                ["이용", `${open.days.map((d) => DAYS[d]).join("·")} ${hm(open.start)} – ${hm(open.start + open.mins)}`],
                ["담당", cgn(open.cg)],
                ["보호자", `${open.guardian} (${open.rel})`],
                ["사는 곳", `일산동구 ${open.area}`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between px-4 py-2.5">
                  <span className="text-muted-foreground">{k}</span>
                  <span className="font-medium">{v}</span>
                </div>
              ))}
            </div>
            {open.note && <p className="rounded-lg bg-muted px-4 py-3">{open.note}</p>}
          </div>
        )}
      </Sheet>
    </div>
  );
}

function Staff() {
  const rows = CAREGIVERS.map((g) => {
    const mine = CLIENTS.filter((c) => c.cg === g.id);
    return { g, n: mine.length, min: mine.reduce((a, c) => a + daysThisMonth(c.days, true) * c.mins, 0) };
  });
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="요양보호사" value={`${CAREGIVERS.length}명`} />
        <Stat label="이번 달 근무" value={hours(rows.reduce((a, r) => a + r.min, 0)).split(" ")[0]} sub="오늘까지 합계" />
        <Stat label="오후 일정 여유" value={`${rows.filter((r) => r.n < 2).length}명`} sub="대체 투입 가능" />
        <Stat label="보수교육 기한 임박" value={`${CAREGIVERS.filter((g) => g.edu === "기한 임박").length}명`} alert />
      </div>
      <Card className="overflow-hidden">
        <table className="w-full text-[14px]">
          <THead>
            <TH>이름</TH>
            <TH>입사</TH>
            <TH>사는 곳</TH>
            <TH>담당 어르신</TH>
            <TH>이번 달 근무</TH>
            <TH>보수교육</TH>
            <TH>연락처</TH>
          </THead>
          <tbody>
            {rows.map(({ g, n, min }) => (
              <tr key={g.id} className="border-t">
                <TD>
                  <b>{g.name}</b> <span className="text-muted-foreground">{g.age}세</span>
                </TD>
                <TD className="tabular-nums">{g.since}</TD>
                <TD>{g.area}</TD>
                <TD>{n}분</TD>
                <TD className="tabular-nums">{hours(min)}</TD>
                <TD>{g.edu === "이수" ? <Badge>이수</Badge> : <Badge tone="warn">12월 31일까지</Badge>}</TD>
                <TD className="text-muted-foreground tabular-nums">{g.phone}</TD>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function Billing({ billed, setBilled }: S) {
  const rows = CLIENTS.map((c) => {
    const n = daysThisMonth(c.days);
    const total = n * fee(c.mins);
    const self = Math.round((total * COPAY[c.copay]) / 10) * 10;
    return { c, n, total, self, nhis: total - self };
  });
  const sum = (k: "total" | "self" | "nhis") => rows.reduce((a, r) => a + r[k], 0);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="급여 총액" value={won(sum("total"))} sub={`${rows.reduce((a, r) => a + r.n, 0)}회 방문`} />
        <Stat label="공단 청구" value={won(sum("nhis"))} />
        <Stat label="본인 부담" value={won(sum("self"))} sub="다음 달 10일 자동이체" />
        <Stat label="청구 상태" value={billed ? "파일 만듦" : "청구 전"} sub={billed ? "공단 포털에 올리면 끝" : "다음 달 10일까지"} />
      </div>
      <Card>
        <CardHead
          title="어르신별 청구"
          sub="이번 달 일정 기준. 태그 기록이 빠진 방문은 청구에서 빠집니다."
          right={
            <Button size="sm" disabled={billed} onClick={() => (setBilled(true), toast.success("공단 청구 파일을 만들었습니다."))}>
              <FileText className="size-4" /> {billed ? "청구 파일 만듦" : "공단 청구 파일 만들기"}
            </Button>
          }
        />
        <table className="w-full text-[14px]">
          <THead>
            <TH>어르신</TH>
            <TH>등급</TH>
            <TH>본인 부담 구분</TH>
            <TH className="text-right">방문</TH>
            <TH className="text-right">급여 총액</TH>
            <TH className="text-right">공단 청구</TH>
            <TH className="text-right">본인 부담</TH>
          </THead>
          <tbody>
            {rows.map(({ c, n, total, self, nhis }) => (
              <tr key={c.id} className="border-t">
                <TD>
                  <b>{c.name}</b>
                </TD>
                <TD>{c.grade}등급</TD>
                <TD>{c.copay === "일반" ? <span className="text-muted-foreground">일반 15%</span> : <Badge tone="primary">{c.copay} {Math.round(COPAY[c.copay] * 100)}%</Badge>}</TD>
                <TD className="text-right tabular-nums">{n}회</TD>
                <TD className="text-right tabular-nums">{won(total)}</TD>
                <TD className="text-right tabular-nums">{won(nhis)}</TD>
                <TD className="text-right font-semibold tabular-nums">{won(self)}</TD>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
