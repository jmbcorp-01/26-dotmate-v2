import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Archive, Eye, Inbox, Monitor, Receipt, Send, Users } from "lucide-react";
import { md, useHashRoute, useStored, wd, won, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input, Textarea } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, Stat, TD, TH, THead, Toast } from "../shared/ui/layout";
import { Logo } from "../shared/ui/logo";
import hallImg from "./img/hall.webp";
import studioImg from "./img/studio.webp";
import { ARTS, COLLECTORS, SHOW, seedInquiries, seedSales, type Art, type Inquiry, type Sale } from "./data";

const TODAY = ymd(new Date());
const parse = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dl = (s: string) => `${md(parse(s))}(${wd(parse(s))})`;
const K = Object.fromEntries(COLLECTORS.map((k) => [k.id, k]));
const fmtRange = () => `${SHOW.from.slice(0, 4)}. ${Number(SHOW.from.slice(5, 7))}. ${Number(SHOW.from.slice(8))} – ${Number(SHOW.to.slice(5, 7))}. ${Number(SHOW.to.slice(8))}`;

type Ctx = {
  arts: Art[];
  setArts: (f: Art[] | ((p: Art[]) => Art[])) => void;
  inq: Inquiry[];
  setInq: (f: Inquiry[] | ((p: Inquiry[]) => Inquiry[])) => void;
  sales: Sale[];
  setSales: (f: Sale[] | ((p: Sale[]) => Sale[])) => void;
  go: (r: string) => void;
};

export default function App() {
  const [route, go] = useHashRoute("");
  const [arts, setArts, r1] = useStored<Art[]>(`soyeon:a:${TODAY}`, () => ARTS);
  const [inq, setInq, r2] = useStored<Inquiry[]>(`soyeon:q:${TODAY}`, seedInquiries);
  const [sales, setSales, r3] = useStored<Sale[]>(`soyeon:s:${TODAY}`, seedSales);
  const [seg, arg] = route.split("/");
  useEffect(() => { window.scrollTo(0, 0); }, [seg]);
  const admin = seg === "admin";
  const c: Ctx = { arts, setArts, inq, setInq, sales, setSales, go };
  return (
    <>
      <Toast />
      {admin ? <Admin tab={arg || "inbox"} {...c} reset={() => (r1(), r2(), r3(), toast("처음 데이터로 되돌렸습니다."))} /> : <ViewingRoom id={seg === "w" ? arg : undefined} {...c} />}
      <nav aria-label="화면 바꾸기" className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-black/90 p-1 whitespace-nowrap shadow-lg backdrop-blur md:right-5 md:left-auto md:translate-x-0">
        {(
          [
            ["", "온라인 뷰잉룸", Eye],
            ["admin/inbox", "갤러리 운영", Monitor],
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

/* ───────────────────────── 온라인 뷰잉룸 ───────────────────────── */

function ViewingRoom({ id, arts, setArts, setInq, go }: Ctx & { id?: string }) {
  const show = arts.filter((a) => a.show);
  const cur = id ? arts.find((a) => a.id === id) : undefined;
  const [ask, setAsk] = useState<{ art: Art; kind: Inquiry["kind"] } | null>(null);
  return (
    <div className="min-h-dvh bg-white pb-24">
      <header className="mx-auto flex h-16 max-w-6xl items-center px-6">
        <button onClick={() => go("")} className="cursor-pointer">
          <Logo v="slit" label="갤러리 소연" className="size-7 text-foreground" />
        </button>
        <nav className="ml-auto flex gap-7 text-[14px]">
          <span className="font-semibold">현재 전시</span>
          <span className="text-muted-foreground">지난 전시</span>
          <span className="text-muted-foreground">작가</span>
          <span className="text-muted-foreground">방문</span>
        </nav>
      </header>
      <section className="relative">
        <img src={hallImg} alt="전시 전경" className="h-[58vh] min-h-80 w-full object-cover" />
      </section>
      <section className="mx-auto grid max-w-6xl gap-10 px-6 pt-12 pb-16 md:grid-cols-[1fr_1.4fr]">
        <div>
          <p className="text-[14px] text-muted-foreground">{SHOW.artist} 개인전</p>
          <h1 className="mt-2 text-[56px] leading-none font-semibold tracking-tight">{SHOW.title}</h1>
          <p className="mt-5 text-[15px] num">{fmtRange()}</p>
          <p className="text-[14px] text-muted-foreground">서울 종로구 삼청로 · 화–일 11:00–18:00</p>
        </div>
        <p className="text-[17px] leading-[1.9] text-foreground/85">{SHOW.text}</p>
      </section>
      <section className="mx-auto max-w-6xl space-y-24 px-6">
        {show.map((a, i) => (
          <article key={a.id} className={cn("grid items-center gap-10 md:grid-cols-[1.35fr_1fr]", i % 2 && "md:[&>*:first-child]:order-2")}>
            <button onClick={() => go(`w/${a.id}`)} className="grid cursor-zoom-in place-items-center bg-[#f3f3f1] p-10 md:p-14">
              <img src={a.img} alt={a.title} className="max-h-[520px] w-auto object-contain shadow-[0_10px_30px_rgba(0,0,0,.15)]" />
            </button>
            <div>
              <p className="text-[14px] text-muted-foreground">{a.artist}</p>
              <h2 className="mt-1 text-[26px] font-semibold">
                {a.title}, <span className="font-normal text-muted-foreground">{a.year}</span>
              </h2>
              <p className="mt-3 text-[14.5px] text-muted-foreground">
                {a.medium}
                <br />
                {a.size}
              </p>
              <p className="mt-5 flex items-center gap-2 text-[17px]">
                {a.status === "판매" ? (
                  <>
                    <span className="size-2.5 rounded-full bg-red-600" /> 판매되었습니다
                  </>
                ) : a.status === "홀드" ? (
                  <>
                    <span className="size-2.5 rounded-full bg-amber-500" /> {won(a.price)} · 다른 분이 보류 중
                  </>
                ) : (
                  <span className="num">{won(a.price)}</span>
                )}
              </p>
              {a.status === "판매 가능" && (
                <div className="mt-6 flex gap-2">
                  <Button size="lg" onClick={() => setAsk({ art: a, kind: "가격·상태 문의" })}>
                    구매 문의
                  </Button>
                  <Button size="lg" variant="outline" onClick={() => setAsk({ art: a, kind: "홀드 요청" })}>
                    48시간 보류 요청
                  </Button>
                </div>
              )}
            </div>
          </article>
        ))}
      </section>
      <section className="mx-auto mt-24 grid max-w-6xl items-center gap-10 px-6 md:grid-cols-2">
        <img src={studioImg} alt="작가 작업실" className="aspect-[4/3] w-full object-cover" />
        <div className="text-[15px] leading-relaxed">
          <p className="text-[22px] font-semibold">작업실에서</p>
          <p className="mt-3 text-muted-foreground">파주 작업실의 큰 창 앞에서 정윤오는 오전에는 선을 긋고, 오후에는 한지를 붙인다. 한 점을 끝내는 데 짧게는 석 달, 길게는 1년이 걸린다.</p>
          <p className="mt-4 text-[13.5px] text-muted-foreground">모든 작품은 갤러리 발행 보증서와 함께 전달되며, 전시 이력이 보증서에 기록됩니다.</p>
        </div>
      </section>
      <Sheet open={!!cur} onOpenChange={(v) => !v && go("")} title={cur ? `${cur.title}, ${cur.year}` : ""}>
        {cur && (
          <div className="space-y-4 text-[14px]">
            <div className="grid place-items-center bg-[#f3f3f1] p-6">
              <img src={cur.img} alt={cur.title} className="max-h-80 object-contain shadow-lg" />
            </div>
            <p>
              {cur.artist} · {cur.medium} · {cur.size}
            </p>
            <div>
              <p className="font-semibold">전시 이력</p>
              <ul className="mt-1 space-y-0.5 text-muted-foreground">
                <li>
                  {TODAY.slice(0, 4)} 개인전 «{SHOW.title}», 갤러리 소연
                </li>
                {cur.history.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
            <p className="text-[13px] text-muted-foreground">작품 번호 {cur.id} · 보증서 발행 · 서울·경기 설치 포함</p>
          </div>
        )}
      </Sheet>
      <Sheet open={!!ask} onOpenChange={(v) => !v && setAsk(null)} title={ask?.kind === "홀드 요청" ? "48시간 보류 요청" : "구매 문의"}>
        {ask && (
          <AskForm
            a={ask.art}
            kind={ask.kind}
            done={(q) => {
              setInq((p) => [q, ...p]);
              setAsk(null);
              toast.success(ask.kind === "홀드 요청" ? "보류를 요청했습니다. 갤러리가 확인하면 문자로 알려 드려요." : "문의를 보냈습니다. 영업시간 안에 답장드려요.");
              void setArts;
            }}
          />
        )}
      </Sheet>
    </div>
  );
}

function AskForm({ a, kind, done }: { a: Art; kind: Inquiry["kind"]; done: (q: Inquiry) => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [msg, setMsg] = useState("");
  return (
    <div className="space-y-4 text-[14px]">
      <div className="flex items-center gap-3 bg-muted p-3">
        <img src={a.img} alt="" className="size-14 object-cover" />
        <div>
          <p className="font-semibold">{a.title}</p>
          <p className="text-muted-foreground">{won(a.price)}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="이름">
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="연락처">
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" />
        </Field>
      </div>
      <Field label="문의 내용">
        <Textarea value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={kind === "홀드 요청" ? "보류가 필요한 이유 (예: 설치 벽 실측)" : "실물 색감, 액자, 배송, 결제 방법 등"} className="min-h-24" />
      </Field>
      {kind === "홀드 요청" && <p className="text-[13px] text-muted-foreground">보류는 갤러리 확인 후 48시간 동안 유지되고, 그동안 다른 분은 구매할 수 없어요.</p>}
      <Button
        size="lg"
        className="w-full"
        onClick={() => {
          if (!name || !phone) return toast.error("이름과 연락처를 적어 주세요.");
          const n = new Date();
          done({ id: `Q-${TODAY.slice(5).replace("-", "")}-${n.getSeconds()}`, at: `${TODAY} ${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`, art: a.id, who: "k4", kind, msg: msg || `${name}님 문의`, status: "새 문의" });
        }}
      >
        보내기
      </Button>
    </div>
  );
}

/* ───────────────────────── 갤러리 운영 ───────────────────────── */

function Admin({ tab, reset, ...c }: Ctx & { tab: string; reset: () => void }) {
  const nav = [
    { id: "inbox", label: "문의·보류", icon: Inbox, badge: c.inq.filter((q) => q.status === "새 문의").length },
    { id: "works", label: "작품", icon: Archive },
    { id: "sales", label: "판매·정산", icon: Receipt },
    { id: "collectors", label: "컬렉터", icon: Users },
  ];
  const titles: Record<string, string> = { inbox: "문의·보류", works: "작품", sales: "판매·정산", collectors: "컬렉터" };
  return (
    <AdminShell brand="갤러리 소연" logo="slit" sub="갤러리 운영" nav={nav} active={tab} base="admin/" onReset={reset} title={titles[tab] ?? ""}>
      {tab === "works" ? <Works arts={c.arts} /> : tab === "sales" ? <Sales {...c} /> : tab === "collectors" ? <Collectors arts={c.arts} /> : <InboxView {...c} />}
    </AdminShell>
  );
}

function InboxView({ arts, setArts, inq, setInq, setSales }: Ctx) {
  const A = Object.fromEntries(arts.map((a) => [a.id, a]));
  const [sel, setSel] = useState<string | null>(null);
  const cur = inq.find((q) => q.id === sel);
  const [reply, setReply] = useState("");
  const open = inq.filter((q) => q.status !== "판매" && q.status !== "종료");
  const shown = arts.filter((a) => a.show);
  const hoursLeft = (s?: string) => (s ? Math.max(0, Math.round((new Date(s.replace(" ", "T")).getTime() - Date.now()) / 3600000)) : 0);
  const update = (id: string, patch: Partial<Inquiry>) => setInq((p) => p.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  const setArt = (id: string, status: Art["status"]) => setArts((p) => p.map((a) => (a.id === id ? { ...a, status } : a)));
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="이번 전시 판매" value={`${shown.filter((a) => a.status === "판매").length} / ${shown.length}점`} sub={won(shown.filter((a) => a.status === "판매").reduce((s, a) => s + a.price, 0))} />
        <Stat label="새 문의" value={`${inq.filter((q) => q.status === "새 문의").length}건`} alert />
        <Stat label="보류 중" value={`${inq.filter((q) => q.status === "홀드 중").length}점`} />
        <Stat label="전시 남은 기간" value={`${Math.round((parse(SHOW.to).getTime() - parse(TODAY).getTime()) / 86400000)}일`} sub={`~${dl(SHOW.to)}`} />
      </div>
      <Card className="overflow-hidden">
        <CardHead title="진행 중인 문의" sub={`${open.length}건`} />
        <ul className="divide-y">
          {open.map((q) => {
            const a = A[q.art];
            return (
              <li key={q.id}>
                <button onClick={() => (setSel(q.id), setReply(""))} className="flex w-full cursor-pointer items-center gap-4 px-5 py-3.5 text-left hover:bg-muted/40">
                  <img src={a.img} alt="" className="size-12 object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-[14.5px] font-semibold">
                      {K[q.who].name}
                      <span className="text-[12.5px] font-normal text-muted-foreground">{K[q.who].tag}</span>
                    </span>
                    <span className="block truncate text-[13px] text-muted-foreground">
                      {a.title} · {q.msg}
                    </span>
                  </span>
                  <span className="text-[12.5px] text-muted-foreground">{q.kind}</span>
                  {q.status === "홀드 중" ? <Badge tone="warn">보류 {hoursLeft(q.holdUntil)}시간 남음</Badge> : <Badge tone={q.status === "새 문의" ? "danger" : "neutral"}>{q.status}</Badge>}
                </button>
              </li>
            );
          })}
        </ul>
      </Card>
      <Sheet open={!!cur} onOpenChange={(v) => !v && setSel(null)} title={cur ? `${K[cur.who].name} · ${A[cur.art].title}` : ""}>
        {cur && (
          <div className="space-y-4 text-[14px]">
            <div className="flex gap-3 bg-muted p-3">
              <img src={A[cur.art].img} alt="" className="size-16 object-cover" />
              <div>
                <p className="font-semibold">
                  {A[cur.art].title} · {won(A[cur.art].price)}
                </p>
                <p className="text-muted-foreground">
                  {A[cur.art].status} · {A[cur.art].location}
                </p>
              </div>
            </div>
            <div>
              <p className="text-[12.5px] text-muted-foreground">
                {dl(cur.at)} {cur.at.slice(11)} · {cur.kind}
              </p>
              <p className="mt-1">{cur.msg}</p>
            </div>
            <div className="rounded-md border p-3 text-[13px]">
              <p className="font-semibold">{K[cur.who].name}</p>
              <p className="text-muted-foreground">
                {K[cur.who].tag} · 구매 {K[cur.who].bought}회 · 관심 작가 {K[cur.who].interest.join(", ")}
              </p>
            </div>
            <Field label="답장">
              <div className="mb-2 flex flex-wrap gap-1.5">
                {["실물 색감은 화면보다 조금 더 따뜻합니다. 액자 없이 캔버스 측면 마감 상태입니다.", "계약금 30% 후 설치 전 잔금으로 나눠 결제하실 수 있습니다.", "주말 11시–18시 언제든 전시장에서 직접 보실 수 있습니다."].map((t) => (
                  <button key={t} onClick={() => setReply(t)} className="cursor-pointer border px-2 py-1 text-left text-[12px] hover:bg-muted">
                    {t.slice(0, 18)}…
                  </button>
                ))}
              </div>
              <Textarea value={reply} onChange={(e) => setReply(e.target.value)} className="min-h-20" />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" disabled={!reply} onClick={() => (update(cur.id, { status: "답변함" }), setSel(null), toast("문자로 답장을 보냈습니다."))}>
                <Send /> 답장
              </Button>
              {cur.kind === "홀드 요청" && cur.status === "새 문의" && (
                <Button variant="outline" disabled={A[cur.art].status !== "판매 가능"} onClick={() => { const t = new Date(Date.now() + 48 * 3600000); update(cur.id, { status: "홀드 중", holdUntil: `${ymd(t)} ${String(t.getHours()).padStart(2, "0")}:00` }); setArt(cur.art, "홀드"); setSel(null); toast.success("48시간 보류를 걸었습니다. 뷰잉룸에 '보류 중'으로 표시돼요."); }}>
                  48시간 보류 승인
                </Button>
              )}
              <Button
                className="ml-auto"
                disabled={A[cur.art].status === "판매"}
                onClick={() => {
                  update(cur.id, { status: "판매" });
                  setArt(cur.art, "판매");
                  setSales((p) => [{ id: `S-${TODAY.slice(2, 4)}${TODAY.slice(5, 7)}-${p.length + 1}`, art: cur.art, who: cur.who, date: TODAY, price: A[cur.art].price, paid: "계약금", cert: false, artistPaid: false }, ...p]);
                  setInq((p) => p.map((q) => (q.art === cur.art && q.id !== cur.id && q.status !== "판매" ? { ...q, status: "종료" } : q)));
                  setSel(null);
                  toast.success("판매로 확정했습니다. 뷰잉룸에 빨간 점이 붙고 같은 작품의 다른 문의는 종료됩니다.");
                }}
              >
                판매 확정
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function Works({ arts }: { arts: Art[] }) {
  const [f, setF] = useState<"show" | "all">("show");
  const list = arts.filter((a) => f === "all" || a.show);
  return (
    <Card className="overflow-hidden">
      <CardHead
        title="작품"
        right={
          <Segmented
            value={f}
            onChange={setF}
            options={[
              { v: "show", label: "이번 전시" },
              { v: "all", label: "전체 재고" },
            ]}
          />
        }
      />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-[14px]">
          <THead>
            <TH>작품</TH>
            <TH>재료·크기</TH>
            <TH r>가격</TH>
            <TH>위치</TH>
            <TH>작가 몫</TH>
            <TH>상태</TH>
          </THead>
          <tbody className="divide-y">
            {list.map((a) => (
              <tr key={a.id}>
                <TD>
                  <div className="flex items-center gap-3">
                    <img src={a.img} alt="" className="size-12 object-cover" />
                    <div>
                      <b>{a.title}</b>
                      <span className="block text-[12.5px] text-muted-foreground">
                        {a.artist} · {a.year} · {a.id}
                      </span>
                    </div>
                  </div>
                </TD>
                <TD className="text-muted-foreground">
                  {a.medium}
                  <br />
                  {a.size}
                </TD>
                <TD r>{won(a.price)}</TD>
                <TD className="text-muted-foreground">{a.location}</TD>
                <TD>{a.consign}%</TD>
                <TD>
                  <span className="flex items-center gap-1.5">
                    <span className={cn("size-2 rounded-full", a.status === "판매" ? "bg-red-600" : a.status === "홀드" ? "bg-amber-500" : a.status === "작가 반환" ? "bg-zinc-300" : "bg-emerald-600")} />
                    {a.status}
                  </span>
                </TD>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Sales({ arts, sales, setSales }: Ctx) {
  const A = Object.fromEntries(arts.map((a) => [a.id, a]));
  const total = sales.reduce((s, x) => s + x.price, 0);
  const artist = sales.reduce((s, x) => s + (x.price * A[x.art].consign) / 100, 0);
  const upd = (id: string, patch: Partial<Sale>) => setSales((p) => p.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="12월 판매" value={won(total)} sub={`${sales.length}점`} />
        <Stat label="작가 지급 예정" value={won(artist)} sub="완납 후 15일 안에" />
        <Stat label="갤러리 수익" value={won(total - artist)} />
      </div>
      <Card className="overflow-hidden">
        <CardHead title="판매 내역" />
        <table className="w-full text-[14px]">
          <THead>
            <TH>작품</TH>
            <TH>컬렉터</TH>
            <TH>판매일</TH>
            <TH r>금액</TH>
            <TH>결제</TH>
            <TH>보증서</TH>
            <TH>작가 지급</TH>
          </THead>
          <tbody className="divide-y">
            {sales.map((s) => (
              <tr key={s.id}>
                <TD>
                  <div className="flex items-center gap-3">
                    <img src={A[s.art].img} alt="" className="size-10 object-cover" />
                    <b>{A[s.art].title}</b>
                  </div>
                </TD>
                <TD>{K[s.who].name}</TD>
                <TD className="text-muted-foreground num">{dl(s.date)}</TD>
                <TD r>{won(s.price)}</TD>
                <TD>{s.paid === "완납" ? <Badge>완납</Badge> : <Button size="sm" variant="outline" onClick={() => (upd(s.id, { paid: "완납" }), toast("잔금 입금을 확인했습니다."))}>잔금 확인</Button>}</TD>
                <TD>{s.cert ? <Badge tone="primary">발행</Badge> : <Button size="sm" variant="outline" disabled={s.paid !== "완납"} onClick={() => (upd(s.id, { cert: true }), toast.success("보증서를 발행해 컬렉터에게 보냈습니다."))}>발행</Button>}</TD>
                <TD>{s.artistPaid ? <Badge>지급 완료</Badge> : <Button size="sm" disabled={s.paid !== "완납"} onClick={() => (upd(s.id, { artistPaid: true }), toast(`${A[s.art].artist} 작가에게 ${won((s.price * A[s.art].consign) / 100)} 지급 처리했습니다.`))}>지급</Button>}</TD>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function Collectors({ arts }: { arts: Art[] }) {
  const [pick, setPick] = useState<string[]>([]);
  const avail = arts.filter((a) => a.show && a.status === "판매 가능");
  return (
    <Card className="overflow-hidden">
      <CardHead title="컬렉터" sub={`${COLLECTORS.length}명`} right={<Button size="sm" disabled={!pick.length} onClick={() => (toast.success(`${pick.length}명에게 판매 가능한 ${avail.length}점 뷰잉룸 링크를 보냈습니다.`), setPick([]))}><Send /> 뷰잉룸 보내기 {pick.length ? `(${pick.length})` : ""}</Button>} />
      <table className="w-full text-[14px]">
        <THead>
          <TH />
          <TH>컬렉터</TH>
          <TH>관심</TH>
          <TH r>구매</TH>
          <TH r>누적 금액</TH>
          <TH>마지막 구매</TH>
        </THead>
        <tbody className="divide-y">
          {COLLECTORS.map((k) => (
            <tr key={k.id}>
              <TD>
                <input type="checkbox" checked={pick.includes(k.id)} onChange={() => setPick(pick.includes(k.id) ? pick.filter((x) => x !== k.id) : [...pick, k.id])} className="size-4 accent-black" aria-label={`${k.name} 선택`} />
              </TD>
              <TD>
                <b>{k.name}</b>
                <span className="block text-[12.5px] text-muted-foreground">
                  {k.tag} · {k.phone}
                </span>
              </TD>
              <TD className="text-muted-foreground">{k.interest.join(", ")}</TD>
              <TD r>{k.bought}회</TD>
              <TD r>{k.total ? won(k.total) : "-"}</TD>
              <TD className="text-muted-foreground num">{k.last ? dl(k.last) : "-"}</TD>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
