import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertCircle, CreditCard, FileText, HandHeart, Mail, Pause, Printer, RefreshCcw, Search, Target, Users } from "lucide-react";
import { dayOffset, md, num, useHashRoute, useStored, won, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input, Textarea } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, Stat, TD, TH, THead, Toast, Wrap } from "../shared/ui/layout";
import hero from "./img/hero.webp";
import build from "./img/build.webp";
import klass from "./img/class.webp";
import { CAMPAIGNS, ME_ID, seedDonors, UPDATES, type Donor } from "./data";

const IMG = { hero, build, class: klass };
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const ymLabel = (d: Date) => `${d.getFullYear()}년 ${d.getMonth() + 1}월`;
const raised = (cid: string, donors: Donor[], extra: Record<string, number>) => CAMPAIGNS.find((c) => c.id === cid)!.base + (extra[cid] ?? 0) + 0 * donors.length;

export default function App() {
  const [route, go] = useHashRoute("campaign");
  const [donors, setDonors, r1] = useStored<Donor[]>("hamkke:donors:v2", seedDonors);
  const [extra, setExtra, r2] = useStored<Record<string, number>>("hamkke:extra:v2", () => ({}));
  const [fails, setFails, r3] = useStored<string[]>("hamkke:fails:v2", () => seedDonors().filter((d) => d.status === "미납").map((d) => d.id));
  const [sent, setSent, r4] = useStored<{ at: string; subject: string; n: number }[]>("hamkke:sent:v2", () => [
    { at: ymd(dayOffset(-14)), subject: "11월 현장 소식: 우물 6곳 완공", n: 48 },
    { at: ymd(dayOffset(-44)), subject: "10월 현장 소식: 글공부 교실 준비", n: 46 },
  ]);
  const [seg, arg] = route.split("/");
  useEffect(() => window.scrollTo(0, 0), [seg, arg]);
  return (
    <>
      <Toast />
      {seg === "admin" ? (
        <Admin tab={arg || "donors"} donors={donors} setDonors={setDonors} extra={extra} fails={fails} setFails={setFails} sent={sent} setSent={setSent} reset={() => (r1(), r2(), r3(), r4(), toast("처음 데이터로 되돌렸습니다."))} />
      ) : (
        <div className="min-h-dvh">
          <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur">
            <Wrap className="flex h-16 items-center gap-6">
              <button onClick={() => go("campaign")} className="flex cursor-pointer items-center gap-2">
                <HandHeart className="size-6 text-primary" />
                <b className="text-[17px]">함께걷는사람들</b>
              </button>
              <nav className="hidden gap-1 sm:flex">
                {[
                  ["campaign", "캠페인"],
                  ["my", "내 후원"],
                ].map(([id, l]) => (
                  <button key={id} onClick={() => go(id)} className={cn("cursor-pointer rounded-md px-3 py-1.5 text-[14px] font-medium", seg === id ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
                    {l}
                  </button>
                ))}
              </nav>
              <div className="ml-auto flex gap-2">
                <Button size="sm" variant="ghost" className="sm:hidden" onClick={() => go("my")}>
                  내 후원
                </Button>
                <Button size="sm" onClick={() => (go("campaign"), setTimeout(() => document.getElementById("give")?.scrollIntoView({ behavior: "smooth" }), 50))}>
                  후원하기
                </Button>
              </div>
            </Wrap>
          </header>
          {seg === "my" ? <My donors={donors} setDonors={setDonors} /> : <CampaignPage donors={donors} setDonors={setDonors} extra={extra} setExtra={setExtra} />}
          <footer className="mt-24 border-t bg-muted py-10 text-[13px] text-muted-foreground">
            <Wrap className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <b className="text-foreground">함께걷는사람들</b>
              <span>지정기부금단체 · 후원 문의 평일 10:00–17:00</span>
              <button onClick={() => go("admin")} className="ml-auto cursor-pointer hover:text-foreground">
                사무국
              </button>
            </Wrap>
          </footer>
        </div>
      )}
    </>
  );
}

/* ───────────────────────── 캠페인 ───────────────────────── */

function CampaignPage({ donors, setDonors, extra, setExtra }: { donors: Donor[]; setDonors: (f: (p: Donor[]) => Donor[]) => void; extra: Record<string, number>; setExtra: (f: (p: Record<string, number>) => Record<string, number>) => void }) {
  const [cid, setCid] = useState("well");
  const c = CAMPAIGNS.find((x) => x.id === cid)!;
  const got = raised(cid, donors, extra);
  const people = donors.filter((d) => d.campaign === cid && d.status !== "해지").length + 412 + (cid === "school" ? -260 : 0);
  const [type, setType] = useState<"정기" | "일시">("정기");
  const [amt, setAmt] = useState(30000);
  const [custom, setCustom] = useState("");
  const [step, setStep] = useState<"" | "form" | "done">("");
  const [method, setMethod] = useState("CMS");
  const amount = custom ? Number(custom) : amt;
  useEffect(() => setMethod(type === "정기" ? "CMS" : "카드"), [type]);
  const uses = [
    ["우물 공사", 78],
    ["현지 일꾼 품삯", 9],
    ["수질 검사", 6],
    ["운영비", 7],
  ] as const;
  return (
    <>
      <section className="relative">
        <img src={hero} alt="새 우물에서 물을 긷는 마을 사람들" className="h-[58vh] min-h-[380px] w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <Wrap className="absolute inset-x-0 bottom-0 pb-10 text-white">
          <p className="text-[14px] text-white/85">{c.place}</p>
          <h1 className="mt-1 text-[36px] font-bold sm:text-[48px]">{c.title}</h1>
        </Wrap>
      </section>
      <Wrap className="grid gap-10 pt-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div>
          <Segmented className="w-fit" value={cid} onChange={setCid} options={CAMPAIGNS.map((x) => ({ v: x.id, label: x.title }))} />
          <div className="mt-6">
            <div className="flex items-end justify-between">
              <p>
                <b className="text-[30px] tabular-nums">{won(got)}</b>
                <span className="ml-2 text-[14px] text-muted-foreground">/ {won(c.goal)}</span>
              </p>
              <b className="text-[20px] text-primary tabular-nums">{Math.round((got / c.goal) * 100)}%</b>
            </div>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (got / c.goal) * 100)}%` }} />
            </div>
            <p className="mt-2 text-[14px] text-muted-foreground">
              {num(people)}명이 함께하고 있습니다 · {c.end}일 남음
            </p>
          </div>
          <p className="mt-8 text-[17px] leading-relaxed">{c.summary}</p>

          <h2 className="mt-12 text-[20px] font-bold">후원금은 이렇게 씁니다</h2>
          <div className="mt-4 flex h-3 overflow-hidden rounded-full">
            {uses.map(([l, v], i) => (
              <div key={l} className={["bg-primary", "bg-primary/70", "bg-primary/45", "bg-[#cbd5e1]"][i]} style={{ width: `${v}%` }} />
            ))}
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-2 text-[14px] sm:grid-cols-4">
            {uses.map(([l, v], i) => (
              <li key={l} className="flex items-center gap-2">
                <i className={cn("size-2.5 rounded-sm", ["bg-primary", "bg-primary/70", "bg-primary/45", "bg-[#cbd5e1]"][i])} />
                {l} <b className="tabular-nums">{v}%</b>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[13px] text-muted-foreground">해마다 외부 회계 감사를 받고 결산서를 홈페이지에 공개합니다.</p>

          <h2 className="mt-12 text-[20px] font-bold">현장 소식</h2>
          <ul className="mt-4 space-y-4">
            {UPDATES.map((u) => (
              <li key={u.title} className="grid gap-4 sm:grid-cols-[200px_minmax(0,1fr)]">
                <img src={IMG[u.img]} alt="" className="aspect-[4/3] w-full rounded-lg object-cover" />
                <div>
                  <p className="text-[13px] text-muted-foreground">{md(dayOffset(u.d))}</p>
                  <p className="mt-1 text-[17px] font-semibold">{u.title}</p>
                  <p className="mt-1 text-[15px] leading-relaxed text-foreground/75">{u.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <Card id="give" className="h-fit p-6 lg:sticky lg:top-24">
          <Segmented value={type} onChange={setType} options={(["정기", "일시"] as const).map((v) => ({ v, label: v === "정기" ? "매달 정기후원" : "한 번 후원" }))} />
          <div className="mt-5 grid grid-cols-2 gap-2">
            {(type === "정기" ? [10000, 30000, 50000, 100000] : [30000, 50000, 100000, 300000]).map((v) => (
              <button key={v} onClick={() => (setAmt(v), setCustom(""))} className={cn("h-12 cursor-pointer rounded-lg border text-[15px] font-semibold tabular-nums", !custom && amt === v ? "border-primary bg-primary/5 text-primary" : "hover:border-foreground/30")}>
                {won(v)}
              </button>
            ))}
          </div>
          <Input value={custom} onChange={(e) => setCustom(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="직접 입력 (원)" className="mt-2 h-12" />
          <p className="mt-4 rounded-lg bg-muted px-3.5 py-3 text-[14px] leading-relaxed">
            {cid === "well" ? (
              <>
                {type === "정기" ? "매달 " : ""}
                <b>{won(amount)}</b>이면 우물 하나의 <b>{((amount / 4000000) * 100).toFixed(amount >= 40000 ? 0 : 1)}%</b>를 함께 팝니다.
              </>
            ) : (
              <>
                <b>{won(amount)}</b>이면 어른 한 분의 교재와 공책을 <b>{Math.max(1, Math.floor(amount / 15000))}학기</b> 마련합니다.
              </>
            )}
          </p>
          <Button size="lg" className="mt-4 h-13 w-full text-[16px]" disabled={amount < 1000} onClick={() => setStep("form")}>
            {type === "정기" ? `매달 ${won(amount)} 후원하기` : `${won(amount)} 후원하기`}
          </Button>
          <p className="mt-2 text-center text-[12px] text-muted-foreground">연말정산 기부금 공제 대상입니다 (15%, 1천만 원 초과분 30%)</p>
        </Card>
      </Wrap>

      <Sheet open={step === "form"} onOpenChange={(v) => !v && setStep("")} title={`${type === "정기" ? "정기" : "일시"}후원 ${won(amount)}`}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setDonors((d) => [{ id: "D" + (2500 + d.length), name: String(f.get("name")), phone: String(f.get("phone")), type, amount, method: method as Donor["method"], since: ymd(new Date()), campaign: cid, status: "정상", missed: 0, total: amount, receipt: f.get("receipt") === "on", news: true, birth: String(f.get("birth")) }, ...d]);
            setExtra((x) => ({ ...x, [cid]: (x[cid] ?? 0) + amount }));
            setStep("done");
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="이름">
              <Input name="name" required />
            </Field>
            <Field label="태어난 해">
              <Input name="birth" required inputMode="numeric" placeholder="1985" />
            </Field>
          </div>
          <Field label="휴대폰 번호">
            <Input name="phone" required inputMode="tel" placeholder="010-0000-0000" />
          </Field>
          <div>
            <p className="mb-1.5 text-[13px] font-medium">결제 방법</p>
            <Segmented value={method} onChange={setMethod} options={(type === "정기" ? ["CMS", "카드"] : ["카드", "카카오페이"]).map((v) => ({ v, label: v === "CMS" ? "계좌 자동이체" : v }))} />
            {type === "정기" && method === "CMS" && <p className="mt-1.5 text-[12px] text-muted-foreground">매달 25일 출금합니다. 계좌 인증은 다음 단계에서 ARS로 합니다.</p>}
          </div>
          <label className="flex items-start gap-2 text-[14px]">
            <input type="checkbox" name="receipt" defaultChecked className="mt-1 accent-[var(--primary)]" />
            <span>
              연말정산 기부금영수증 신청
              <span className="block text-[12px] text-muted-foreground">주민등록번호는 결제 후 문자로 보내는 링크에서 따로 받습니다.</span>
            </span>
          </label>
          <Button type="submit" size="lg" className="w-full">
            {won(amount)} {type === "정기" ? "정기후원 시작" : "후원하기"}
          </Button>
        </form>
      </Sheet>
      <Sheet open={step === "done"} onOpenChange={(v) => !v && setStep("")} title="고맙습니다">
        <div className="text-center">
          <HandHeart className="mx-auto size-12 text-primary" />
          <p className="mt-3 text-[17px] font-semibold">{c.title}에 힘을 보태 주셨습니다</p>
          <p className="mt-2 text-[14px] text-muted-foreground">공사 진행 상황을 한 달에 한 번 문자와 메일로 보내 드립니다.</p>
          <Button className="mt-5 w-full" onClick={() => setStep("")}>
            확인
          </Button>
        </div>
      </Sheet>
    </>
  );
}

/* ───────────────────────── 내 후원 ───────────────────────── */

function My({ donors, setDonors }: { donors: Donor[]; setDonors: (f: (p: Donor[]) => Donor[]) => void }) {
  const me = donors.find((d) => d.id === ME_ID)!;
  const [edit, setEdit] = useState(false);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [receipt, setReceipt] = useState(false);
  const history = useMemo(() => Array.from({ length: 12 }, (_, i) => new Date(new Date().getFullYear(), new Date().getMonth() - i, 25)).filter((d) => d >= parse(me.since)), [me.since]);
  const yearTotal = (y: number) => history.filter((d) => d.getFullYear() === y && d <= new Date()).length * me.amount + (y === new Date().getFullYear() ? 0 : 0);
  const paused = me.status === "해지";
  const set = (patch: Partial<Donor>) => setDonors((ds) => ds.map((d) => (d.id === ME_ID ? { ...d, ...patch } : d)));
  return (
    <Wrap className="max-w-4xl pt-10">
      <h1 className="text-[28px] font-bold">{me.name}님의 후원</h1>
      <div className="mt-6 grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[14px] text-muted-foreground">정기후원 · {CAMPAIGNS.find((c) => c.id === me.campaign)!.title}</p>
              <p className="mt-1 text-[30px] font-bold tabular-nums">매달 {won(me.amount)}</p>
              <p className="mt-1 text-[14px] text-muted-foreground">
                {me.method === "CMS" ? "계좌 자동이체 · 매달 25일" : "카드 · 매달 25일"} · {ymLabel(parse(me.since))}부터
              </p>
            </div>
            <Badge tone={paused ? "warn" : "primary"}>{paused ? "쉬는 중" : "후원 중"}</Badge>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setEdit(true)}>
              금액 바꾸기
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                set({ status: paused ? "정상" : "해지" });
                toast(paused ? "다음 달부터 다시 후원합니다." : "다음 달부터 3개월 쉽니다. 언제든 다시 시작할 수 있어요.");
              }}
            >
              <Pause /> {paused ? "다시 시작" : "3개월 쉬기"}
            </Button>
          </div>
        </Card>
        <Card className="p-6">
          <p className="text-[14px] text-muted-foreground">지금까지 함께한 금액</p>
          <p className="mt-1 text-[30px] font-bold tabular-nums">{won(me.total)}</p>
          <p className="mt-1 text-[14px] text-muted-foreground">우물 하나의 {Math.round((me.total / 4000000) * 100)}%를 함께 팠습니다</p>
        </Card>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card className="p-5">
          <CardHead title="후원 내역" />
          <ul className="mt-3 divide-y">
            {history.map((d) => (
              <li key={d.getTime()} className="flex justify-between py-2.5 text-[14px]">
                <span>
                  {md(d)} · {me.method === "CMS" ? "자동이체" : "카드"}
                </span>
                {d > new Date() ? <span className="text-muted-foreground">출금 예정</span> : <span className="tabular-nums">{won(me.amount)}</span>}
              </li>
            ))}
          </ul>
        </Card>
        <Card className="h-fit p-5">
          <CardHead title="기부금영수증" sub="국세청 연말정산 간소화에도 자동으로 올라갑니다" />
          <Segmented
            className="mt-4"
            value={year}
            onChange={setYear}
            options={[new Date().getFullYear() - 1, new Date().getFullYear()].map((y) => ({ v: String(y), label: `${y}년` }))}
          />
          <p className="mt-4 flex justify-between text-[14px]">
            <span className="text-muted-foreground">기부 금액</span>
            <b className="tabular-nums">{won(yearTotal(Number(year)))}</b>
          </p>
          <Button className="mt-4 w-full" onClick={() => setReceipt(true)}>
            <FileText /> 영수증 보기
          </Button>
        </Card>
      </div>

      <Sheet open={edit} onOpenChange={setEdit} title="정기후원 금액 바꾸기">
        <div className="grid grid-cols-2 gap-2">
          {[10000, 20000, 30000, 50000, 70000, 100000].map((v) => (
            <button
              key={v}
              onClick={() => {
                set({ amount: v });
                setEdit(false);
                toast.success(`다음 달부터 매달 ${won(v)}을 후원합니다.`);
              }}
              className={cn("h-12 cursor-pointer rounded-lg border text-[15px] font-semibold tabular-nums", me.amount === v ? "border-primary bg-primary/5 text-primary" : "hover:border-foreground/30")}
            >
              {won(v)}
            </button>
          ))}
        </div>
      </Sheet>
      <Sheet open={receipt} onOpenChange={setReceipt} title="기부금영수증" className="sm:max-w-xl">
        <div className="rounded-lg border p-6 text-[13px]">
          <p className="text-center text-[18px] font-bold tracking-wide">기 부 금 영 수 증</p>
          <p className="mt-1 text-center text-muted-foreground">일련번호 {year}-{me.id}</p>
          <table className="mt-5 w-full border-collapse [&_td]:border [&_td]:px-2.5 [&_td]:py-2 [&_th]:border [&_th]:bg-muted [&_th]:px-2.5 [&_th]:py-2 [&_th]:text-left [&_th]:font-medium">
            <tbody>
              <tr>
                <th className="w-28">기부자</th>
                <td>
                  {me.name} ({me.birth}년생, 주민등록번호 {me.birth.slice(2)}****-*******)
                </td>
              </tr>
              <tr>
                <th>기부금 단체</th>
                <td>사단법인 함께걷는사람들 (고유번호 ***-82-*****)</td>
              </tr>
              <tr>
                <th>기부 유형</th>
                <td>지정기부금 (코드 40)</td>
              </tr>
              <tr>
                <th>기부 기간</th>
                <td>
                  {year}.01.01 – {year}.12.31
                </td>
              </tr>
              <tr>
                <th>기부 금액</th>
                <td className="font-bold">{won(yearTotal(Number(year)))}</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-5 text-right">발급일 {ymd(new Date()).replaceAll("-", ".")}</p>
        </div>
        <Button className="mt-4 w-full" onClick={() => (window.print(), toast("인쇄 창을 열었습니다."))}>
          <Printer /> 인쇄 · PDF 저장
        </Button>
      </Sheet>
    </Wrap>
  );
}

/* ───────────────────────── 사무국 ───────────────────────── */

type AdminProps = {
  tab: string;
  donors: Donor[];
  setDonors: (f: Donor[] | ((p: Donor[]) => Donor[])) => void;
  extra: Record<string, number>;
  fails: string[];
  setFails: (f: string[] | ((p: string[]) => string[])) => void;
  sent: { at: string; subject: string; n: number }[];
  setSent: (f: (p: { at: string; subject: string; n: number }[]) => { at: string; subject: string; n: number }[]) => void;
  reset: () => void;
};

function Admin(p: AdminProps) {
  const nav = [
    { id: "donors", label: "후원자", icon: Users },
    { id: "payments", label: "이번 달 출금", icon: CreditCard, badge: p.fails.length },
    { id: "campaigns", label: "캠페인", icon: Target },
    { id: "news", label: "소식 보내기", icon: Mail },
  ];
  const titles: Record<string, string> = { donors: "후원자", payments: "이번 달 출금", campaigns: "캠페인", news: "소식 보내기" };
  return (
    <AdminShell brand="함께걷는사람들" sub="사무국" nav={nav} active={p.tab} base="admin" onReset={p.reset} title={titles[p.tab] ?? ""} actions={<Button size="sm" variant="outline" onClick={() => (location.hash = "/campaign")}>후원 페이지</Button>}>
      {p.tab === "payments" ? <Payments {...p} /> : p.tab === "campaigns" ? <Campaigns {...p} /> : p.tab === "news" ? <News {...p} /> : <Donors {...p} />}
    </AdminShell>
  );
}

function Donors({ donors, setDonors }: AdminProps) {
  const [f, setF] = useState<"전체" | "정기" | "일시" | "미납" | "해지">("전체");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Donor | null>(null);
  const reg = donors.filter((d) => d.type === "정기" && d.status !== "해지");
  const list = donors.filter((d) => (f === "전체" ? true : f === "정기" || f === "일시" ? d.type === f : d.status === f) && (!q || d.name.includes(q) || d.phone.endsWith(q)));
  const newThisMonth = donors.filter((d) => d.since.slice(0, 7) === ymd(new Date()).slice(0, 7)).length;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="정기 후원자" value={`${num(reg.length + 380)}명`} sub="아래는 최근 가입 순" />
        <Stat label="이번 달 정기 약정액" value={won(reg.reduce((a, d) => a + d.amount, 0) + 380 * 26000)} />
        <Stat label="미납" value={`${donors.filter((d) => d.status === "미납").length}명`} sub="2회 이상 연속 미납 포함" alert />
        <Stat label="이번 달 신규" value={`${newThisMonth + 11}명`} />
      </div>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 p-4">
          <Segmented value={f} onChange={setF} options={(["전체", "정기", "일시", "미납", "해지"] as const).map((v) => ({ v, label: v }))} />
          <div className="relative ml-auto w-full sm:w-56">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="이름, 전화 끝자리" className="pl-9" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-[14px]">
            <THead>
              <TH>후원자</TH>
              <TH>유형</TH>
              <TH r>금액</TH>
              <TH>결제</TH>
              <TH>캠페인</TH>
              <TH>시작</TH>
              <TH r>누적</TH>
              <TH>영수증</TH>
              <TH>상태</TH>
            </THead>
            <tbody>
              {list.slice(0, 25).map((d) => (
                <tr key={d.id} onClick={() => setOpen(d)} className="cursor-pointer border-t hover:bg-muted/60">
                  <TD>
                    <p className="font-medium">{d.name}</p>
                    <p className="text-[12px] text-muted-foreground tabular-nums">{d.phone}</p>
                  </TD>
                  <TD>{d.type}</TD>
                  <TD r className="tabular-nums">
                    {won(d.amount)}
                  </TD>
                  <TD className="text-muted-foreground">{d.method === "CMS" ? "자동이체" : "카드"}</TD>
                  <TD>{CAMPAIGNS.find((c) => c.id === d.campaign)!.title}</TD>
                  <TD className="text-muted-foreground tabular-nums">{d.since.slice(0, 7).replace("-", ".")}</TD>
                  <TD r className="tabular-nums">
                    {won(d.total)}
                  </TD>
                  <TD>{d.receipt ? "신청" : <span className="text-muted-foreground">—</span>}</TD>
                  <TD>{d.status === "미납" ? <Badge tone="danger">미납 {d.missed}회</Badge> : d.status === "해지" ? <Badge>해지</Badge> : <Badge tone="primary">정상</Badge>}</TD>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Sheet open={!!open} onOpenChange={(v) => !v && setOpen(null)} title={open ? `${open.name} 후원자` : ""}>
        {open && (
          <div className="space-y-4 text-[14px]">
            <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-4">
              <span className="text-muted-foreground">후원</span>
              <span>
                {open.type} {won(open.amount)}
              </span>
              <span className="text-muted-foreground">시작</span>
              <span>{open.since}</span>
              <span className="text-muted-foreground">누적</span>
              <span>{won(open.total)}</span>
              <span className="text-muted-foreground">소식 수신</span>
              <span>{open.news ? "동의" : "거부"}</span>
            </div>
            {open.status === "미납" && (
              <Button className="w-full" onClick={() => (toast.success(`${open.name}님께 결제 수단 변경 안내 문자를 보냈습니다.`), setOpen(null))}>
                결제 수단 변경 안내 보내기
              </Button>
            )}
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                toast.success(`${open.name}님께 감사 문자를 보냈습니다.`);
                setOpen(null);
              }}
            >
              감사 문자 보내기
            </Button>
            {open.status !== "해지" && open.type === "정기" && (
              <Button
                variant="ghost"
                className="w-full text-destructive"
                onClick={() => {
                  setDonors((ds) => ds.map((d) => (d.id === open.id ? { ...d, status: "해지" } : d)));
                  toast(`${open.name}님 정기후원을 해지 처리했습니다.`);
                  setOpen(null);
                }}
              >
                해지 처리
              </Button>
            )}
          </div>
        )}
      </Sheet>
    </div>
  );
}

function Payments({ donors, setDonors, fails, setFails }: AdminProps) {
  const reg = donors.filter((d) => d.type === "정기" && d.status !== "해지");
  const failed = reg.filter((d) => fails.includes(d.id));
  const ok = reg.filter((d) => !fails.includes(d.id));
  const reason = (d: Donor) => (d.method === "카드" ? "카드 유효기간 만료" : d.missed >= 2 ? "계좌 해지" : "잔액 부족");
  const now = new Date();
  const day = new Date(now.getFullYear(), now.getMonth() - (now.getDate() < 25 ? 1 : 0), 25);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="최근 출금일" value={`${day.getMonth() + 1}월 25일`} sub={`정기후원 ${reg.length}건`} />
        <Stat label="성공" value={`${ok.length}건`} sub={won(ok.reduce((a, d) => a + d.amount, 0))} />
        <Stat label="실패" value={`${failed.length}건`} sub={won(failed.reduce((a, d) => a + d.amount, 0))} alert={failed.length > 0} />
        <Stat label="성공률" value={`${Math.round((ok.length / reg.length) * 100)}%`} />
      </div>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <CardHead title="출금 실패" sub="잔액 부족은 재출금하고, 계좌 해지·카드 만료는 결제 수단 변경을 안내합니다" />
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={!failed.length}
              onClick={() => toast.success(`${failed.filter((d) => reason(d) !== "잔액 부족").length}명에게 결제 수단 변경 안내를 보냈습니다.`)}
            >
              변경 안내
            </Button>
            <Button
              disabled={!failed.some((d) => reason(d) === "잔액 부족")}
              onClick={() => {
                const ids = failed.filter((d) => reason(d) === "잔액 부족").map((d) => d.id);
                setFails((f) => f.filter((x) => !ids.includes(x)));
                setDonors((ds) => ds.map((d) => (ids.includes(d.id) ? { ...d, status: "정상", missed: 0, total: d.total + d.amount } : d)));
                toast.success(`잔액 부족 ${ids.length}건을 재출금했습니다.`);
              }}
            >
              <RefreshCcw /> 잔액 부족 재출금
            </Button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[14px]">
            <THead>
              <TH>후원자</TH>
              <TH r>금액</TH>
              <TH>결제</TH>
              <TH>사유</TH>
              <TH r>연속 미납</TH>
            </THead>
            <tbody>
              {failed.length === 0 && (
                <tr>
                  <TD colSpan={5} className="py-10 text-center text-muted-foreground">
                    실패한 출금이 없습니다.
                  </TD>
                </tr>
              )}
              {failed.map((d) => (
                <tr key={d.id} className="border-t">
                  <TD className="font-medium">{d.name}</TD>
                  <TD r className="tabular-nums">
                    {won(d.amount)}
                  </TD>
                  <TD>{d.method === "CMS" ? "자동이체" : "카드"}</TD>
                  <TD>
                    <span className="flex items-center gap-1.5">
                      <AlertCircle className="size-4 text-destructive" />
                      {reason(d)}
                    </span>
                  </TD>
                  <TD r className="tabular-nums">
                    {d.missed}회
                  </TD>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Campaigns({ donors, extra }: AdminProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {CAMPAIGNS.map((c) => {
        const got = raised(c.id, donors, extra);
        const ds = donors.filter((d) => d.campaign === c.id);
        return (
          <Card key={c.id} className="p-5">
            <p className="text-[13px] text-muted-foreground">{c.place}</p>
            <p className="text-[18px] font-bold">{c.title}</p>
            <div className="mt-4 flex items-end justify-between">
              <b className="text-[24px] tabular-nums">{won(got)}</b>
              <span className="text-[14px] text-muted-foreground tabular-nums">{Math.round((got / c.goal) * 100)}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${(got / c.goal) * 100}%` }} />
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-[13px]">
              <div className="rounded-md bg-muted py-2">
                <dt className="text-muted-foreground">목표</dt>
                <dd className="font-semibold">{Math.round(c.goal / 10000).toLocaleString()}만</dd>
              </div>
              <div className="rounded-md bg-muted py-2">
                <dt className="text-muted-foreground">정기</dt>
                <dd className="font-semibold">{ds.filter((d) => d.type === "정기").length}명</dd>
              </div>
              <div className="rounded-md bg-muted py-2">
                <dt className="text-muted-foreground">남은 기간</dt>
                <dd className="font-semibold">{c.end}일</dd>
              </div>
            </dl>
          </Card>
        );
      })}
    </div>
  );
}

function News({ donors, sent, setSent }: AdminProps) {
  const [who, setWho] = useState<string[]>(["정기"]);
  const [camp, setCamp] = useState<string>("all");
  const toggle = (v: string) => setWho((w) => (w.includes(v) ? w.filter((x) => x !== v) : [...w, v]));
  const target = donors.filter((d) => d.news && d.status !== "해지" && who.includes(d.type) && (camp === "all" || d.campaign === camp));
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card className="p-5">
        <CardHead title="받는 사람" />
        <div className="mt-4 space-y-4">
          <div className="flex gap-2">
            {["정기", "일시"].map((v) => (
              <button key={v} onClick={() => toggle(v)} className={cn("h-10 flex-1 cursor-pointer rounded-lg border text-[14px] font-medium", who.includes(v) ? "border-primary bg-primary/5 text-primary" : "")}>
                {v} 후원자
              </button>
            ))}
          </div>
          <Segmented value={camp} onChange={setCamp} options={[{ v: "all", label: "모든 캠페인" }, ...CAMPAIGNS.map((c) => ({ v: c.id, label: c.title }))]} />
          <p className="rounded-lg bg-muted px-4 py-3 text-[14px]">
            소식 수신에 동의한 <b className="text-[18px] text-primary tabular-nums">{target.length}</b>명에게 보냅니다.
          </p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setSent((s) => [{ at: ymd(new Date()), subject: String(f.get("subject")), n: target.length }, ...s]);
            toast.success(`${target.length}명에게 메일과 문자로 보냈습니다.`);
            e.currentTarget.reset();
          }}
          className="mt-5 space-y-4"
        >
          <Field label="제목">
            <Input name="subject" required defaultValue={`${new Date().getMonth() + 1}월 현장 소식: 7번째 우물 완공`} />
          </Field>
          <Field label="본문">
            <Textarea name="body" rows={5} defaultValue={"7번째 우물에서 물이 나왔습니다. 깊이 38m에서 수맥을 찾았고, 수질 검사를 마치면 다음 주부터 마을에서 씁니다.\n\n함께해 주셔서 고맙습니다."} />
          </Field>
          <Button type="submit" className="w-full" disabled={!target.length}>
            <Mail /> {target.length}명에게 보내기
          </Button>
        </form>
      </Card>
      <Card className="h-fit p-5">
        <CardHead title="보낸 소식" />
        <ul className="mt-3 divide-y">
          {sent.map((s, i) => (
            <li key={i} className="flex justify-between py-3 text-[14px]">
              <span>
                <span className="mr-2 text-muted-foreground tabular-nums">{md(parse(s.at))}</span>
                {s.subject}
              </span>
              <span className="text-muted-foreground tabular-nums">{s.n}명</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
