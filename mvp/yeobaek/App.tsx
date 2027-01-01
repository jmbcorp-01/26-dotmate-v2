import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Camera, Check, ClipboardList, Frame, Monitor, Palette, Receipt, Truck, Store } from "lucide-react";
import { md, useHashRoute, useStored, wd, won, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input, Textarea } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, Stat, TD, TH, THead, Toast } from "../shared/ui/layout";
import { Logo } from "../shared/ui/logo";
import officeImg from "./img/office.webp";
import clinicImg from "./img/clinic.webp";
import installImg from "./img/install.webp";
import { CLIENTS, ME, MOODS, NEXT_PICKS, WORKS, seedRequests, seedVisits, type Mood, type Request, type Visit, type Work } from "./data";

const TODAY = ymd(new Date());
const parse = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dl = (s: string) => `${md(parse(s))}(${wd(parse(s))})`;
const dday = (s: string) => Math.round((parse(s).getTime() - parse(TODAY).getTime()) / 86400000);
const C = Object.fromEntries(CLIENTS.map((c) => [c.id, c]));
const size = (w: Work) => `${w.w}×${w.h}cm`;

type Ctx = {
  works: Work[];
  setWorks: (f: Work[] | ((p: Work[]) => Work[])) => void;
  reqs: Request[];
  setReqs: (f: Request[] | ((p: Request[]) => Request[])) => void;
  visits: Visit[];
  setVisits: (f: Visit[] | ((p: Visit[]) => Visit[])) => void;
  go: (r: string) => void;
};

export default function App() {
  const [route, go] = useHashRoute("");
  const [works, setWorks, r1] = useStored<Work[]>(`yeobaek:w:${TODAY}`, () => WORKS);
  const [reqs, setReqs, r2] = useStored<Request[]>(`yeobaek:r:${TODAY}`, seedRequests);
  const [visits, setVisits, r3] = useStored<Visit[]>(`yeobaek:v:${TODAY}`, seedVisits);
  const [seg, arg] = route.split("/");
  useEffect(() => { window.scrollTo(0, 0); }, [seg, arg]);
  const admin = seg === "admin";
  const c: Ctx = { works, setWorks, reqs, setReqs, visits, setVisits, go };
  return (
    <>
      <Toast />
      {admin ? <Admin tab={arg || "requests"} {...c} reset={() => (r1(), r2(), r3(), toast("처음 데이터로 되돌렸습니다."))} /> : <Site view={seg || "home"} id={arg} {...c} />}
      <nav aria-label="화면 바꾸기" className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-[#1c1b19]/95 p-1 whitespace-nowrap shadow-lg backdrop-blur md:right-5 md:left-auto md:translate-x-0">
        {(
          [
            ["", "고객 사이트", Store],
            ["admin/requests", "큐레이터·운영", Monitor],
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

/* ───────────────────────── 고객 사이트 ───────────────────────── */

function Site({ view, id, works, reqs, setReqs, go }: Ctx & { view: string; id?: string }) {
  return (
    <div className="min-h-dvh bg-[#f7f5f1] pb-20 text-foreground">
      <header className="sticky top-0 z-30 border-b border-black/5 bg-[#f7f5f1]/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-5">
          <button onClick={() => go("")} className="cursor-pointer">
            <Logo v="corner" label="여백" />
          </button>
          <nav className="hidden gap-6 text-[14.5px] sm:flex">
            {[
              ["works", "작품"],
              ["space", "우리 공간"],
            ].map(([r, l]) => (
              <button key={r} onClick={() => go(r)} className={cn("cursor-pointer", view === r ? "font-semibold" : "text-muted-foreground hover:text-foreground")}>
                {l}
              </button>
            ))}
          </nav>
          <Button className="ml-auto" onClick={() => go("apply")}>
            공간 상담 신청
          </Button>
        </div>
      </header>
      {view === "works" ? <Catalog works={works} id={id} go={go} /> : view === "apply" ? <Apply submit={(r) => (setReqs((p) => [r, ...p]), toast.success("상담 신청을 받았습니다. 큐레이터가 2일 안에 작품 제안서를 보내 드려요."), go(""))} /> : view === "space" ? <MySpace works={works} /> : <Home works={works} go={go} reqs={reqs} />}
    </div>
  );
}

function Home({ works, go }: Pick<Ctx, "works" | "go" | "reqs">) {
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-10 pb-14 lg:grid-cols-[1fr_1.25fr]">
        <div>
          <h1 className="text-[40px] leading-[1.2] font-bold tracking-tight">
            빈 벽에
            <br />
            작가의 원화를 걸어 드립니다
          </h1>
          <p className="mt-5 max-w-md text-[16px] leading-relaxed text-muted-foreground">공간 사진과 벽 크기를 보내 주시면 큐레이터가 어울리는 작품 3점을 골라 제안합니다. 설치와 교체는 저희가 하고, 마음에 드는 작품은 그동안 낸 대여료 일부를 빼고 살 수 있어요.</p>
          <div className="mt-7 flex gap-2">
            <Button size="lg" onClick={() => go("apply")}>
              공간 상담 신청
            </Button>
            <Button size="lg" variant="outline" onClick={() => go("works")}>
              작품 보기
            </Button>
          </div>
        </div>
        <img src={officeImg} alt="사무실 라운지에 걸린 대여 작품" className="aspect-[16/10] w-full rounded-[var(--radius)] object-cover" />
      </section>
      <section className="border-y border-black/5 bg-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 md:grid-cols-4">
          {[
            ["공간 상담", "벽 사진, 크기, 원하는 분위기와 월 예산을 알려 주세요."],
            ["작품 제안", "큐레이터가 공간에 맞춰 3점을 골라 벽에 걸린 모습으로 보여 드려요."],
            ["설치", "전문 설치팀이 액자, 조명 각도, 높이까지 맞춰 겁니다."],
            ["교체·구매", "3개월마다 다른 작품으로 바꾸거나, 마음에 들면 구매하세요."],
          ].map(([t, b], i) => (
            <div key={t}>
              <p className="text-[13px] font-semibold text-primary">{i + 1}단계</p>
              <p className="mt-1 text-[17px] font-bold">{t}</p>
              <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{b}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 py-14">
        <div className="flex items-end justify-between">
          <h2 className="text-[24px] font-bold">지금 대여할 수 있는 작품</h2>
          <button onClick={() => go("works")} className="cursor-pointer text-[14px] text-muted-foreground hover:text-foreground">
            전체 작품
          </button>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-4">
          {works
            .filter((w) => w.status === "보관")
            .slice(0, 4)
            .map((w) => (
              <WorkCard key={w.id} w={w} onClick={() => go(`works/${w.id}`)} />
            ))}
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-5 px-5 pb-10 md:grid-cols-2">
        {[
          [clinicImg, "병원 대기실", "환자가 기다리는 동안 머무는 벽. 차분한 풍경과 정물이 많이 선택됩니다."],
          [installImg, "설치와 교체", "설치팀이 수평, 높이, 조명을 맞추고, 교체 날에는 이전 작품을 회수해 갑니다."],
        ].map(([img, t, b]) => (
          <div key={t} className="overflow-hidden rounded-[var(--radius)] bg-white">
            <img src={img} alt="" className="aspect-[16/9] w-full object-cover" />
            <div className="p-5">
              <p className="text-[17px] font-bold">{t}</p>
              <p className="mt-1 text-[14px] text-muted-foreground">{b}</p>
            </div>
          </div>
        ))}
      </section>
    </>
  );
}

function WorkCard({ w, onClick, selected }: { w: Work; onClick?: () => void; selected?: boolean }) {
  return (
    <button onClick={onClick} className={cn("group block cursor-pointer text-left", selected && "outline-2 outline-offset-4 outline-primary")}>
      <div className="grid aspect-square place-items-center bg-[#ebe8e2] p-5">
        <img src={w.img} alt={w.title} className="max-h-full max-w-full object-contain shadow-[0_6px_18px_rgba(0,0,0,.18)] transition group-hover:scale-[1.02]" />
      </div>
      <p className="mt-2.5 text-[14.5px] font-semibold">{w.title}</p>
      <p className="text-[13px] text-muted-foreground">
        {w.artist} · {size(w)}
      </p>
      <p className="mt-0.5 text-[13px]">월 {won(w.rent)}</p>
    </button>
  );
}

function Catalog({ works, id, go }: Pick<Ctx, "works" | "go"> & { id?: string }) {
  const [mood, setMood] = useState<Mood | "">("");
  const [maxW, setMaxW] = useState("");
  const list = works.filter((w) => w.status !== "판매됨" && (!mood || w.moods.includes(mood)) && (!maxW || w.w <= Number(maxW)));
  const cur = id ? works.find((w) => w.id === id) : undefined;
  return (
    <main className="mx-auto max-w-6xl px-5 pt-8">
      <h1 className="text-[28px] font-bold">작품</h1>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {(["", ...MOODS] as const).map((m) => (
          <button key={m} onClick={() => setMood(m)} className={cn("h-9 cursor-pointer rounded-full border px-4 text-[13.5px]", mood === m ? "border-foreground bg-foreground text-white" : "border-black/15 bg-white")}>
            {m || "전체"}
          </button>
        ))}
        <span className="ml-3 text-[13.5px] text-muted-foreground">가로</span>
        <Input value={maxW} onChange={(e) => setMaxW(e.target.value.replace(/\D/g, ""))} placeholder="최대 cm" className="h-9 w-24 bg-white" />
      </div>
      <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4">
        {list.map((w) => (
          <div key={w.id} className="relative">
            <WorkCard w={w} onClick={() => go(`works/${w.id}`)} />
            {w.status === "대여 중" && <span className="absolute top-2 left-2 bg-white/90 px-2 py-0.5 text-[11.5px]">대여 중</span>}
          </div>
        ))}
      </div>
      <Sheet open={!!cur} onOpenChange={(v) => !v && go("works")} title={cur?.title ?? ""}>
        {cur && (
          <div className="space-y-4 text-[14px]">
            <div className="grid place-items-center bg-[#ebe8e2] p-6">
              <img src={cur.img} alt={cur.title} className="max-h-72 object-contain shadow-lg" />
            </div>
            <dl className="grid grid-cols-2 gap-3">
              {[
                ["작가", cur.artist],
                ["제작", `${cur.year} · ${cur.medium}`],
                ["크기", size(cur)],
                ["분위기", cur.moods.join(", ")],
                ["월 대여료", won(cur.rent)],
                ["구매가", won(cur.price)],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[12px] text-muted-foreground">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            <Button size="lg" className="w-full" onClick={() => go("apply")} disabled={cur.status !== "보관"}>
              {cur.status === "보관" ? "이 작품으로 상담 신청" : "지금은 다른 공간에 걸려 있어요"}
            </Button>
          </div>
        )}
      </Sheet>
    </main>
  );
}

function Apply({ submit }: { submit: (r: Request) => void }) {
  const [kind, setKind] = useState("사무실");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [ww, setWw] = useState("");
  const [wh, setWh] = useState("");
  const [moods, setMoods] = useState<Mood[]>([]);
  const [budget, setBudget] = useState(150000);
  const [photo, setPhoto] = useState(0);
  const [note, setNote] = useState("");
  return (
    <main className="mx-auto grid max-w-5xl gap-10 px-5 pt-10 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <h1 className="text-[28px] font-bold">공간 상담 신청</h1>
        <Field label="어떤 공간인가요">
          <div className="flex flex-wrap gap-2">
            {["사무실", "병원", "카페", "호텔", "매장", "집"].map((k) => (
              <button key={k} onClick={() => setKind(k)} className={cn("h-10 cursor-pointer rounded-full border px-4 text-[14px]", kind === k ? "border-foreground bg-foreground text-white" : "border-black/15 bg-white")}>
                {k}
              </button>
            ))}
          </div>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="공간 이름">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="예: ○○치과 대기실" className="bg-white" />
          </Field>
          <Field label="연락처">
            <Input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="이름 · 전화번호" className="bg-white" />
          </Field>
        </div>
        <Field label="벽 사진">
          <button onClick={() => setPhoto((p) => p + 1)} className="flex h-28 w-full cursor-pointer items-center justify-center gap-2 rounded-[var(--radius)] border-2 border-dashed border-black/15 bg-white text-[14px] text-muted-foreground">
            {photo ? <Check className="size-5 text-primary" /> : <Camera className="size-5" />} {photo ? `사진 ${photo}장 올림 · 더 올리기` : "벽 전체가 보이게 찍어 올려 주세요"}
          </button>
        </Field>
        <Field label="벽 크기 (cm)" hint="가구 위라면 가구 윗면부터 천장까지">
          <div className="flex items-center gap-2">
            <Input value={ww} onChange={(e) => setWw(e.target.value.replace(/\D/g, ""))} placeholder="가로" className="w-28 bg-white" />
            ×
            <Input value={wh} onChange={(e) => setWh(e.target.value.replace(/\D/g, ""))} placeholder="세로" className="w-28 bg-white" />
          </div>
        </Field>
        <Field label="원하는 분위기">
          <div className="flex flex-wrap gap-2">
            {MOODS.map((m) => (
              <button key={m} onClick={() => setMoods(moods.includes(m) ? moods.filter((x) => x !== m) : [...moods, m])} className={cn("h-10 cursor-pointer rounded-full border px-4 text-[14px]", moods.includes(m) ? "border-primary bg-primary text-white" : "border-black/15 bg-white")}>
                {m}
              </button>
            ))}
          </div>
        </Field>
        <Field label={`월 예산 · ${won(budget)}`}>
          <input type="range" min={50000} max={500000} step={10000} value={budget} onChange={(e) => setBudget(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
        </Field>
        <Field label="더 알려 주실 것">
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="인테리어 톤, 조명, 피하고 싶은 그림" className="min-h-20 bg-white" />
        </Field>
        <Button
          size="lg"
          className="w-full sm:w-auto"
          onClick={() => {
            if (!name || !contact) return toast.error("공간 이름과 연락처를 적어 주세요.");
            const n = new Date();
            submit({ id: `RQ-${TODAY.slice(5).replace("-", "")}-${n.getSeconds()}`, at: `${TODAY} ${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`, name, kind, contact, wall: ww && wh ? `${ww}×${wh}cm` : "크기 미입력", moods, budget, note, status: "새 요청" });
          }}
        >
          상담 신청하기
        </Button>
      </div>
      <aside className="h-fit space-y-3 rounded-[var(--radius)] bg-white p-5 text-[14px]">
        <p className="font-bold">대여 안내</p>
        <ul className="space-y-2 text-muted-foreground">
          <li>최소 계약 6개월, 3개월마다 무료 교체</li>
          <li>설치·교체·회수 비용 포함 (서울·경기)</li>
          <li>작품 파손은 작품 보험으로 처리</li>
          <li>구매 시 낸 대여료의 50%를 구매가에서 빼 드려요</li>
        </ul>
      </aside>
    </main>
  );
}

function MySpace({ works }: Pick<Ctx, "works">) {
  const c = C[ME];
  const W = Object.fromEntries(works.map((w) => [w.id, w]));
  const picks = NEXT_PICKS[ME].map((id) => W[id]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [sent, setSent] = useState(false);
  const months = Math.max(1, Math.round((parse(TODAY).getTime() - parse(c.since).getTime()) / (30 * 86400000)));
  const [buy, setBuy] = useState<Work | null>(null);
  return (
    <main className="mx-auto max-w-6xl px-5 pt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[13px] text-muted-foreground">{c.contact}님의 공간</p>
          <h1 className="text-[28px] font-bold">{c.name}</h1>
        </div>
        <p className="text-[14px]">
          다음 교체 <b>{dl(c.nextSwap)}</b> <span className="text-muted-foreground">· D-{dday(c.nextSwap)}</span>
        </p>
      </div>
      <h2 className="mt-8 text-[17px] font-bold">지금 걸린 작품</h2>
      <div className="mt-3 grid gap-5 md:grid-cols-2">
        {c.walls.map((wall) => {
          const w = wall.work ? W[wall.work] : undefined;
          return (
            <div key={wall.name} className="flex gap-5 rounded-[var(--radius)] bg-white p-5">
              <div className="grid size-40 shrink-0 place-items-center bg-[#ebe8e2] p-3">{w && <img src={w.img} alt={w.title} className="max-h-full max-w-full object-contain shadow" />}</div>
              <div className="min-w-0 text-[14px]">
                <p className="text-[12.5px] text-muted-foreground">
                  {wall.name} · 벽 {wall.w}×{wall.h}cm
                </p>
                {w && (
                  <>
                    <p className="mt-1 text-[16px] font-bold">{w.title}</p>
                    <p className="text-muted-foreground">
                      {w.artist} · {size(w)}
                    </p>
                    <p className="mt-2">월 {won(w.rent)}</p>
                    <button onClick={() => setBuy(w)} className="mt-3 cursor-pointer text-[13.5px] font-semibold text-primary">
                      이 작품 구매 상담
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <h2 className="mt-10 text-[17px] font-bold">다음 교체 때 걸 작품을 골라 주세요</h2>
      <p className="mt-1 text-[14px] text-muted-foreground">큐레이터가 지금 공간과 계절에 맞춰 3점을 골랐어요. 벽이 {c.walls.length}곳이라 {c.walls.length}점까지 고를 수 있어요.</p>
      <div className="mt-4 grid grid-cols-2 gap-6 md:grid-cols-3">
        {picks.map((w) => (
          <div key={w.id} className="relative">
            <WorkCard w={w} selected={chosen.includes(w.id)} onClick={() => !sent && setChosen(chosen.includes(w.id) ? chosen.filter((x) => x !== w.id) : chosen.length < c.walls.length ? [...chosen, w.id] : chosen)} />
            {chosen.includes(w.id) && (
              <span className="absolute top-2 right-2 grid size-7 place-items-center rounded-full bg-primary text-white">
                <Check className="size-4" />
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="mt-6 flex items-center gap-3">
        <Button size="lg" disabled={!chosen.length || sent} onClick={() => (setSent(true), toast.success(`${chosen.length}점을 골랐어요. ${dl(c.nextSwap)} 교체 때 설치합니다.`))}>
          {sent ? "선택 완료" : `${chosen.length}점 선택 완료`}
        </Button>
        <span className="text-[13px] text-muted-foreground">고르지 않으면 큐레이터 추천 순서대로 걸어요.</span>
      </div>
      <Sheet open={!!buy} onOpenChange={(v) => !v && setBuy(null)} title="구매 상담">
        {buy && (
          <div className="space-y-3 text-[14px]">
            <p>
              <b>{buy.title}</b> · {buy.artist}
            </p>
            <dl className="space-y-1.5 rounded-md bg-muted p-4">
              <div className="flex justify-between">
                <dt>작품가</dt>
                <dd className="num">{won(buy.price)}</dd>
              </div>
              <div className="flex justify-between text-primary">
                <dt>낸 대여료 {months}개월분의 50%</dt>
                <dd className="num">-{won(Math.round((buy.rent * months) / 2))}</dd>
              </div>
              <div className="flex justify-between border-t pt-1.5 font-bold">
                <dt>구매가</dt>
                <dd className="num">{won(buy.price - Math.round((buy.rent * months) / 2))}</dd>
              </div>
            </dl>
            <Button className="w-full" size="lg" onClick={() => (setBuy(null), toast.success("구매 상담을 요청했습니다. 담당 큐레이터가 연락드릴게요."))}>
              구매 상담 요청
            </Button>
          </div>
        )}
      </Sheet>
    </main>
  );
}

/* ───────────────────────── 큐레이터·운영 ───────────────────────── */

function Admin({ tab, reset, ...c }: Ctx & { tab: string; reset: () => void }) {
  const nav = [
    { id: "requests", label: "상담·제안", icon: ClipboardList, badge: c.reqs.filter((r) => r.status === "새 요청").length },
    { id: "visits", label: "설치·교체 일정", icon: Truck },
    { id: "works", label: "작품", icon: Frame },
    { id: "clients", label: "고객 공간", icon: Palette },
    { id: "settle", label: "작가 정산", icon: Receipt },
  ];
  const titles: Record<string, string> = { requests: "상담·제안", visits: "설치·교체 일정", works: "작품", clients: "고객 공간", settle: "12월 작가 정산" };
  return (
    <AdminShell brand="여백" logo="corner" sub="큐레이터" nav={nav} active={tab} base="admin/" onReset={reset} title={titles[tab] ?? ""}>
      {tab === "visits" ? <Visits {...c} /> : tab === "works" ? <Works works={c.works} /> : tab === "clients" ? <Clients works={c.works} /> : tab === "settle" ? <Settle works={c.works} /> : <Requests {...c} />}
    </AdminShell>
  );
}

function Requests({ reqs, setReqs, works }: Ctx) {
  const [sel, setSel] = useState<string>(reqs[0]?.id);
  const r = reqs.find((x) => x.id === sel) ?? reqs[0];
  const [pick, setPick] = useState<string[]>(r?.proposal ?? []);
  useEffect(() => setPick(r?.proposal ?? []), [r?.id]);
  const maxW = Number(r?.wall.match(/(\d+)×/)?.[1] ?? 999);
  const ranked = useMemo(
    () =>
      r
        ? works
            .filter((w) => w.status === "보관")
            .map((w) => ({ w, score: w.moods.filter((m) => r.moods.includes(m)).length * 2 + (w.rent <= r.budget ? 1 : -2) + (w.w <= maxW * 0.6 ? 1 : 0) }))
            .sort((a, b) => b.score - a.score)
        : [],
    [r, works, maxW],
  );
  if (!r) return null;
  return (
    <div className="grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
      <Card className="h-fit overflow-hidden">
        <CardHead title="상담 요청" sub={`${reqs.length}건`} />
        <ul className="divide-y">
          {reqs.map((x) => (
            <li key={x.id}>
              <button onClick={() => setSel(x.id)} className={cn("w-full cursor-pointer px-5 py-3 text-left", x.id === r.id ? "bg-primary/5" : "hover:bg-muted/40")}>
                <div className="flex items-center justify-between gap-2">
                  <b className="truncate text-[14px]">{x.name}</b>
                  <Badge tone={x.status === "새 요청" ? "danger" : x.status === "계약" ? "primary" : "neutral"}>{x.status}</Badge>
                </div>
                <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                  {x.kind} · {x.moods.join(", ") || "분위기 미선택"} · 월 {won(x.budget)}
                </p>
              </button>
            </li>
          ))}
        </ul>
      </Card>
      <div className="space-y-5">
        <Card className="p-5 text-[14px]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[12.5px] text-muted-foreground">
                {r.id} · {dl(r.at)} {r.at.slice(11)}
              </p>
              <p className="text-[18px] font-bold">{r.name}</p>
              <p className="text-muted-foreground">{r.contact}</p>
            </div>
            <dl className="grid grid-cols-3 gap-5 text-[13px]">
              <div>
                <dt className="text-muted-foreground">벽</dt>
                <dd className="font-semibold">{r.wall}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">분위기</dt>
                <dd className="font-semibold">{r.moods.join(", ") || "-"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">월 예산</dt>
                <dd className="font-semibold">{won(r.budget)}</dd>
              </div>
            </dl>
          </div>
          {r.note && <p className="mt-3 rounded-md bg-muted p-3">{r.note}</p>}
        </Card>
        <Card className="overflow-hidden">
          <CardHead title="제안할 작품 고르기" sub="분위기, 예산, 벽 크기가 맞는 순서 · 최대 3점" right={<span className="text-[13px]">선택 {pick.length}/3 · 월 {won(pick.reduce((a, id) => a + works.find((w) => w.id === id)!.rent, 0))}</span>} />
          <div className="grid grid-cols-2 gap-5 p-5 md:grid-cols-4">
            {ranked.map(({ w, score }) => (
              <div key={w.id} className="relative">
                <WorkCard w={w} selected={pick.includes(w.id)} onClick={() => r.status === "새 요청" && setPick(pick.includes(w.id) ? pick.filter((x) => x !== w.id) : pick.length < 3 ? [...pick, w.id] : pick)} />
                {score >= 4 && <span className="absolute top-2 left-2 bg-primary px-2 py-0.5 text-[11px] text-white">잘 맞음</span>}
                {w.rent > r.budget && <span className="absolute top-2 right-2 bg-white/90 px-2 py-0.5 text-[11px] text-destructive">예산 초과</span>}
              </div>
            ))}
          </div>
          <div className="flex items-center justify-end gap-2 border-t px-5 py-3">
            {r.status === "새 요청" ? (
              <Button disabled={!pick.length} onClick={() => (setReqs((p) => p.map((x) => (x.id === r.id ? { ...x, status: "제안 발송", proposal: pick } : x))), toast.success(`${r.name}에 작품 ${pick.length}점 제안서를 보냈습니다.`))}>
                제안서 보내기
              </Button>
            ) : r.status === "제안 발송" ? (
              <Button onClick={() => (setReqs((p) => p.map((x) => (x.id === r.id ? { ...x, status: "계약" } : x))), toast.success("계약으로 바꿨습니다. 설치 일정을 잡아 주세요."))}>계약 완료 처리</Button>
            ) : (
              <Badge tone="primary">계약</Badge>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Visits({ visits, setVisits, works, setWorks }: Ctx) {
  const W = Object.fromEntries(works.map((w) => [w.id, w]));
  const up = visits.filter((v) => !v.done).sort((a, b) => a.date.localeCompare(b.date));
  const done = visits.filter((v) => v.done);
  const finish = (v: Visit) => {
    setVisits((p) => p.map((x) => (x.id === v.id ? { ...x, done: true } : x)));
    setWorks((p) => p.map((w) => (v.out?.includes(w.id) ? { ...w, status: "보관", site: undefined } : v.in?.includes(w.id) ? { ...w, status: "대여 중", site: v.client, rentals: w.rentals + 1 } : w)));
    toast.success("완료 처리했습니다. 작품 위치와 고객 공간에 반영됐어요.");
  };
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="이번 주 방문" value={`${up.filter((v) => dday(v.date) <= 7).length}건`} />
        <Stat label="교체 지난 고객" value={`${CLIENTS.filter((c) => dday(c.nextSwap) < 0).length}곳`} alert={CLIENTS.some((c) => dday(c.nextSwap) < 0)} />
        <Stat label="대여 중 작품" value={`${works.filter((w) => w.status === "대여 중").length}점`} />
        <Stat label="보관 중" value={`${works.filter((w) => w.status === "보관").length}점`} />
      </div>
      <Card className="overflow-hidden">
        <CardHead title="다가오는 방문" />
        <ul className="divide-y">
          {up.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
              <div className="w-24">
                <p className="text-[15px] font-bold">{dl(v.date)}</p>
                <p className="text-[12.5px] text-muted-foreground">
                  {v.time} · D-{dday(v.date)}
                </p>
              </div>
              <div className="min-w-48 flex-1">
                <p className="text-[14.5px] font-semibold">
                  {C[v.client].name} <Badge>{v.type}</Badge>
                </p>
                <p className="text-[12.5px] text-muted-foreground">
                  {C[v.client].addr} · {v.team}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {v.out?.map((id) => <img key={id} src={W[id].img} title={`회수: ${W[id].title}`} className="size-11 object-cover opacity-50 grayscale" />)}
                {v.out?.length || v.in?.length ? <span className="text-muted-foreground">→</span> : null}
                {v.in?.map((id) => <img key={id} src={W[id].img} title={`설치: ${W[id].title}`} className="size-11 object-cover" />)}
                {!v.in?.length && <span className="text-[12.5px] text-amber-700">걸 작품 미정</span>}
              </div>
              <Button size="sm" variant="outline" onClick={() => finish(v)}>
                완료
              </Button>
            </li>
          ))}
        </ul>
      </Card>
      <Card className="overflow-hidden">
        <CardHead title="지난 방문" />
        <ul className="divide-y text-[14px]">
          {done.map((v) => (
            <li key={v.id} className="flex items-center gap-4 px-5 py-3 text-muted-foreground">
              <span className="w-24">{dl(v.date)}</span>
              <span className="flex-1 text-foreground">{C[v.client].name}</span>
              <span>
                {v.type} · {v.team}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function Works({ works }: { works: Work[] }) {
  const [f, setF] = useState<"all" | "보관" | "대여 중">("all");
  const list = works.filter((w) => f === "all" || w.status === f);
  return (
    <Card className="overflow-hidden">
      <CardHead
        title="작품"
        sub={`${works.length}점`}
        right={
          <Segmented
            value={f}
            onChange={setF}
            options={[
              { v: "all", label: "전체" },
              { v: "보관", label: "보관" },
              { v: "대여 중", label: "대여 중" },
            ]}
          />
        }
      />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-[14px]">
          <THead>
            <TH>작품</TH>
            <TH>크기</TH>
            <TH>분위기</TH>
            <TH r>월 대여료</TH>
            <TH r>구매가</TH>
            <TH r>대여 횟수</TH>
            <TH>위치</TH>
          </THead>
          <tbody className="divide-y">
            {list.map((w) => (
              <tr key={w.id}>
                <TD>
                  <div className="flex items-center gap-3">
                    <img src={w.img} alt="" className="size-12 object-cover" />
                    <div>
                      <b>{w.title}</b>
                      <span className="block text-[12.5px] text-muted-foreground">
                        {w.artist} · {w.id}
                      </span>
                    </div>
                  </div>
                </TD>
                <TD className="text-muted-foreground">{size(w)}</TD>
                <TD className="text-muted-foreground">{w.moods.join(", ")}</TD>
                <TD r>{won(w.rent)}</TD>
                <TD r>{won(w.price)}</TD>
                <TD r>{w.rentals}</TD>
                <TD>{w.status === "대여 중" ? <span>{C[w.site!].name}</span> : <Badge>{w.status === "보관" ? "파주 수장고" : w.status}</Badge>}</TD>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Clients({ works }: { works: Work[] }) {
  const W = Object.fromEntries(works.map((w) => [w.id, w]));
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {CLIENTS.map((c) => {
        const fee = c.walls.reduce((a, wl) => a + (wl.work ? W[wl.work].rent : 0), 0);
        return (
          <Card key={c.id} className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[16px] font-bold">{c.name}</p>
                <p className="text-[12.5px] text-muted-foreground">
                  {c.kind} · {c.contact}
                </p>
              </div>
              <Badge tone={dday(c.nextSwap) < 0 ? "danger" : dday(c.nextSwap) <= 14 ? "warn" : "neutral"}>{dday(c.nextSwap) < 0 ? `교체 ${-dday(c.nextSwap)}일 지남` : `교체 D-${dday(c.nextSwap)}`}</Badge>
            </div>
            <div className="mt-4 flex gap-2">
              {c.walls.map((wl) => (
                <div key={wl.name} className="flex-1">
                  <div className="grid aspect-square place-items-center bg-[#ebe8e2] p-2">{wl.work && <img src={W[wl.work].img} alt="" className="max-h-full max-w-full object-contain" />}</div>
                  <p className="mt-1 truncate text-[12px] text-muted-foreground">{wl.name}</p>
                </div>
              ))}
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-2 border-t pt-3 text-[12.5px]">
              <div>
                <dt className="text-muted-foreground">월 대여료</dt>
                <dd className="font-semibold">{won(fee)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">교체 주기</dt>
                <dd className="font-semibold">{c.cycle}개월</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">계약일</dt>
                <dd className="font-semibold">{c.since.slice(2).replace(/-/g, ".")}</dd>
              </div>
            </dl>
          </Card>
        );
      })}
    </div>
  );
}

function Settle({ works }: { works: Work[] }) {
  const rows = [...new Set(works.map((w) => w.artist))]
    .map((a) => {
      const mine = works.filter((w) => w.artist === a);
      const renting = mine.filter((w) => w.status === "대여 중");
      const fee = renting.reduce((s, w) => s + w.rent, 0);
      return { a, n: mine.length, renting: renting.length, fee, share: Math.round(fee * 0.4) };
    })
    .sort((x, y) => y.fee - x.fee);
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="12월 대여 매출" value={won(rows.reduce((s, r) => s + r.fee, 0))} />
        <Stat label="작가 지급 (40%)" value={won(rows.reduce((s, r) => s + r.share, 0))} sub="1월 10일 지급" />
        <Stat label="위탁 작가" value={`${rows.length}명`} />
      </div>
      <Card className="overflow-hidden">
        <CardHead title="작가별 정산" sub="대여료의 40%를 작가에게, 판매 시 작품가의 60%" right={<Button size="sm" variant="outline" onClick={() => toast("작가별 정산서 7건을 메일로 보냈습니다.")}>정산서 보내기</Button>} />
        <table className="w-full text-[14px]">
          <THead>
            <TH>작가</TH>
            <TH r>위탁 작품</TH>
            <TH r>대여 중</TH>
            <TH r>대여 매출</TH>
            <TH r>작가 지급</TH>
          </THead>
          <tbody className="divide-y">
            {rows.map((r) => (
              <tr key={r.a}>
                <TD className="font-semibold">{r.a}</TD>
                <TD r>{r.n}</TD>
                <TD r>{r.renting}</TD>
                <TD r>{won(r.fee)}</TD>
                <TD r className="font-semibold">
                  {won(r.share)}
                </TD>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
