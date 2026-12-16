import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, ArrowLeft, BedDouble, ClipboardList, Globe, LayoutDashboard, ListOrdered, MapPin, Phone, Search, Users } from "lucide-react";
import { dayOffset, md, useHashRoute, useStored, wd, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Field, Input, Textarea } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, selectCls, Stat, TD, TH, THead, Toast, Wrap } from "../shared/ui/layout";
import lounge from "./img/lounge.webp";
import room from "./img/room.webp";
import building from "./img/building.webp";
import { BRANCHES, NURSE_RATIO, RATIO, SHIFT, cap, empties, occ, seedRooms, seedWait, shiftNeed, type Bed, type Branch, type Room, type Wait } from "./data";

const bn = (id: string) => BRANCHES.find((b) => b.id === id)!.name;
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const REGIONS = ["전체", "고양", "파주", "김포", "서울"];

type Shifts = Record<string, [number, number, number]>;
type S = {
  rooms: Record<string, Room[]>;
  setRooms: (f: Record<string, Room[]> | ((p: Record<string, Room[]>) => Record<string, Room[]>)) => void;
  wait: Wait[];
  setWait: (f: Wait[] | ((p: Wait[]) => Wait[])) => void;
  shifts: Shifts;
  setShifts: (f: Shifts | ((p: Shifts) => Shifts)) => void;
};

export default function App() {
  const [route, go] = useHashRoute("");
  const [rooms, setRooms, r1] = useStored<Record<string, Room[]>>("solbit:rooms:v2", seedRooms);
  const [wait, setWait, r2] = useStored<Wait[]>("solbit:wait:v2", seedWait);
  const [shifts, setShifts, r3] = useStored<Shifts>("solbit:shifts:v2", () => Object.fromEntries(BRANCHES.map((b) => [b.id, b.shifts])));
  const [seg, arg, sub] = route.split("/");
  useEffect(() => window.scrollTo(0, 0), [seg, arg, sub]);
  const s: S = { rooms, setRooms, wait, setWait, shifts, setShifts };
  return (
    <>
      <Toast />
      {seg === "admin" ? <Admin tab={arg || "overview"} id={sub} go={go} {...s} reset={() => (r1(), r2(), r3(), toast("처음 데이터로 되돌렸습니다."))} /> : <Site {...s} />}
      <nav aria-label="화면 바꾸기" className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-[#101826]/95 p-1 whitespace-nowrap shadow-lg backdrop-blur md:right-5 md:left-auto md:translate-x-0">
        {(
          [
            ["", "보호자 사이트", Globe],
            ["admin/overview", "본부 화면", ClipboardList],
          ] as const
        ).map(([r, l, Icon]) => (
          <button key={r} onClick={() => go(r)} className={cn("flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold", (r === "") === (seg !== "admin") ? "bg-white text-foreground" : "text-white/75 hover:text-white")}>
            <Icon className="size-3.5" /> {l}
          </button>
        ))}
      </nav>
    </>
  );
}

/* ───────────────────────── 보호자 사이트 ───────────────────────── */

function Site({ rooms, wait, setWait }: S) {
  const [region, setRegion] = useState("전체");
  const [apply, setApply] = useState<string | null>(null);
  const [done, setDone] = useState<Wait | null>(null);
  const [look, setLook] = useState(false);
  const [q, setQ] = useState("");
  const [prefs, setPrefs] = useState<string[]>([]);
  const list = BRANCHES.filter((b) => region === "전체" || b.region === region);
  const queue = (bid: string) => wait.filter((w) => w.st !== "입소 확정" && w.prefs[0] === bid).length;
  const found = q.length >= 4 ? wait.filter((w) => w.phone.replaceAll("-", "").endsWith(q.replaceAll("-", ""))) : [];
  return (
    <div className="min-h-dvh bg-background pb-24">
      <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur">
        <Wrap className="flex h-16 items-center gap-6">
          <b className="flex items-center gap-2 text-[17px]">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-[14px] text-white">솔</span>
            솔빛요양그룹
          </b>
          <nav className="ml-auto hidden gap-6 text-[14.5px] font-medium text-muted-foreground md:flex">
            <a href="#branches" className="hover:text-foreground">지점 찾기</a>
            <a href="#life" className="hover:text-foreground">생활</a>
            <button onClick={() => setLook(true)} className="cursor-pointer hover:text-foreground">
              대기 순번 조회
            </button>
          </nav>
          <Button className="ml-auto md:ml-0" onClick={() => (setApply(""), setPrefs([]))}>
            입소 상담 신청
          </Button>
        </Wrap>
      </header>

      <section className="relative">
        <img src={lounge} alt="" className="h-[440px] w-full object-cover md:h-[520px]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0d1726]/85 via-[#0d1726]/45 to-transparent" />
        <Wrap className="absolute inset-0 flex flex-col justify-center text-white">
          <p className="text-[15px] text-white/80">고양 · 파주 · 김포 · 서울 은평 7개 지점</p>
          <h1 className="mt-3 max-w-xl text-[34px] leading-[1.3] font-bold md:text-[44px]">어머니 가까이, 빈자리부터 확인하세요</h1>
          <p className="mt-4 max-w-md text-[16px] leading-relaxed text-white/85">지점마다 오늘 빈 침대와 대기 인원을 그대로 보여 드립니다. 한 번 신청하면 원하는 지점 두 곳에 함께 대기할 수 있어요.</p>
          <div className="mt-7 flex gap-2">
            <Button size="lg" onClick={() => (setApply(""), setPrefs([]))}>
              입소 상담 신청
            </Button>
            <Button size="lg" variant="outline" className="border-white/40 bg-white/10 text-white hover:bg-white/20" onClick={() => setLook(true)}>
              대기 순번 조회
            </Button>
          </div>
        </Wrap>
      </section>

      <Wrap id="branches" className="py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-[26px] font-bold">지점별 빈자리</h2>
            <p className="mt-1 text-[14.5px] text-muted-foreground">
              {md(new Date())}({wd(new Date())}) 오전 9시 기준
            </p>
          </div>
          <Segmented value={region} onChange={setRegion} options={REGIONS.map((r) => ({ v: r, label: r }))} />
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {list.map((b) => {
            const e = empties(rooms[b.id]).length;
            const qn = queue(b.id);
            return (
              <Card key={b.id} className="flex flex-col p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <b className="text-[18px]">{b.name}</b>
                    <p className="mt-1 flex items-center gap-1 text-[14px] text-muted-foreground">
                      <MapPin className="size-3.5" /> {b.addr}
                    </p>
                  </div>
                  {e > 0 ? <Badge tone="primary">빈 침대 {e}</Badge> : <Badge tone="neutral">대기 {qn}명</Badge>}
                </div>
                <div className="mt-5 grid grid-cols-3 gap-2 text-center text-[13px]">
                  {[
                    ["정원", `${cap(rooms[b.id])}명`],
                    ["지금 입소", `${occ(rooms[b.id])}명`],
                    ["대기", `${qn}명`],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-lg bg-muted py-2.5">
                      <p className="text-muted-foreground">{k}</p>
                      <p className="mt-0.5 text-[15px] font-semibold tabular-nums">{v}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-4 flex-1 text-[14px] text-muted-foreground">{e > 0 ? "상담 후 1주 안에 입소할 수 있어요." : `예상 대기 ${Math.max(2, Math.round(qn * 1.5))}주 안팎. 2지망을 함께 넣으면 빨라집니다.`}</p>
                <div className="mt-4 flex gap-2">
                  <Button className="flex-1" onClick={() => (setApply(b.id), setPrefs([b.id]))}>
                    상담 신청
                  </Button>
                  <Button variant="outline" onClick={() => toast(`${b.name} ${b.tel}로 전화를 연결합니다.`)}>
                    <Phone className="size-4" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </Wrap>

      <section id="life" className="bg-muted py-14">
        <Wrap className="grid items-center gap-10 md:grid-cols-2">
          <img src={room} alt="" className="aspect-[4/3] w-full rounded-2xl object-cover" />
          <div>
            <h2 className="text-[26px] font-bold">이렇게 지내십니다</h2>
            <ul className="mt-5 space-y-4 text-[15.5px] leading-relaxed">
              <li>
                <b>2인실 위주</b>
                <p className="text-muted-foreground">방마다 창이 크고 침대 옆에 손잡이가 있어요. 1인실은 지점마다 몇 개뿐이라 미리 말씀해 주세요.</p>
              </li>
              <li>
                <b>매일 돌봄 기록</b>
                <p className="text-muted-foreground">식사량, 배변, 투약, 활동을 보호자 앱으로 매일 저녁 보내 드립니다.</p>
              </li>
              <li>
                <b>간호사 상주</b>
                <p className="text-muted-foreground">지점마다 간호(조무)사가 낮 시간에 상주하고, 촉탁의가 한 달에 두 번 회진합니다.</p>
              </li>
            </ul>
          </div>
        </Wrap>
      </section>

      <Wrap className="flex flex-col items-start gap-6 py-14 md:flex-row md:items-center">
        <img src={building} alt="" className="aspect-[4/3] w-full rounded-2xl object-cover md:w-[360px]" />
        <div>
          <h2 className="text-[22px] font-bold">방문 상담은 지점에서</h2>
          <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-muted-foreground">신청하시면 지점 사회복지사가 하루 안에 전화드리고, 직접 와서 방과 식사를 보실 수 있게 시간을 잡아 드립니다. 장기요양 등급이 아직 없으시면 신청 방법부터 안내해 드려요.</p>
        </div>
      </Wrap>
      <footer className="border-t py-8 text-[13px] text-muted-foreground">
        <Wrap>사회복지법인 솔빛 · 대표 전화 1688-0000 · 평일 9시–18시</Wrap>
      </footer>

      <Sheet open={apply !== null} onOpenChange={(o) => !o && setApply(null)} title="입소 상담 신청" className="max-h-[92dvh] overflow-y-auto">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            if (!prefs.length) return toast.error("희망 지점을 하나 이상 골라 주세요.");
            const w: Wait = {
              id: "W" + (2700 + wait.length),
              name: String(f.get("name")),
              age: Number(f.get("age")),
              sex: f.get("sex") as Wait["sex"],
              grade: Number(f.get("grade")),
              prefs,
              room: f.get("room") as Wait["room"],
              applied: ymd(new Date()),
              st: "상담 대기",
              note: String(f.get("note") || "—"),
              guardian: String(f.get("guardian")),
              phone: String(f.get("phone")),
            };
            setWait((p) => [w, ...p]);
            setApply(null);
            setDone(w);
          }}
        >
          <div className="grid grid-cols-[1fr_90px_90px] gap-3">
            <Field label="어르신 성함">
              <Input name="name" required />
            </Field>
            <Field label="나이">
              <Input name="age" required inputMode="numeric" />
            </Field>
            <Field label="성별">
              <select name="sex" className={selectCls}>
                <option>여</option>
                <option>남</option>
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="장기요양 등급">
              <select name="grade" className={selectCls}>
                {[1, 2, 3, 4].map((g) => (
                  <option key={g} value={g}>
                    {g}등급
                  </option>
                ))}
              </select>
            </Field>
            <Field label="원하는 방">
              <select name="room" className={selectCls}>
                {["2인실", "4인실", "1인실", "상관없음"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="희망 지점 (두 곳까지)">
            <div className="flex flex-wrap gap-2">
              {BRANCHES.map((b) => {
                const i = prefs.indexOf(b.id);
                return (
                  <button
                    type="button"
                    key={b.id}
                    onClick={() => setPrefs((p) => (i >= 0 ? p.filter((x) => x !== b.id) : p.length >= 2 ? [p[0], b.id] : [...p, b.id]))}
                    className={cn("cursor-pointer rounded-full border px-3 py-1.5 text-[13.5px]", i >= 0 ? "border-primary bg-primary text-white" : "bg-white")}
                  >
                    {i >= 0 && `${i + 1}지망 · `}
                    {b.name}
                  </button>
                );
              })}
            </div>
          </Field>
          <Field label="몸 상태">
            <Textarea name="note" rows={2} placeholder="예: 치매 초기, 휠체어 사용, 다음 달 퇴원 예정" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="보호자 이름">
              <Input name="guardian" required />
            </Field>
            <Field label="연락처">
              <Input name="phone" required inputMode="tel" placeholder="010-0000-0000" />
            </Field>
          </div>
          <Button size="lg" className="w-full">
            신청하기
          </Button>
        </form>
      </Sheet>

      <Sheet open={!!done} onOpenChange={(o) => !o && setDone(null)} title="신청이 접수되었습니다">
        {done && (
          <div className="space-y-4 text-[15px]">
            <div className="rounded-xl bg-muted p-5">
              <p className="text-muted-foreground">접수 번호</p>
              <p className="text-[26px] font-bold tabular-nums">{done.id}</p>
              <p className="mt-2">
                {bn(done.prefs[0])} 대기 <b>{queue(done.prefs[0])}번째</b>
                {done.prefs[1] && ` · ${bn(done.prefs[1])}에도 함께 대기`}
              </p>
            </div>
            <p className="text-muted-foreground">지점 사회복지사가 내일 안에 {done.phone}로 전화드립니다.</p>
            <Button className="w-full" onClick={() => setDone(null)}>
              확인
            </Button>
          </div>
        )}
      </Sheet>

      <Sheet open={look} onOpenChange={setLook} title="대기 순번 조회">
        <div className="space-y-4">
          <Field label="보호자 연락처 끝 4자리 이상">
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="예: 2173" inputMode="numeric" />
          </Field>
          {q.length >= 4 && !found.length && <p className="text-[14px] text-muted-foreground">이 번호로 접수된 신청이 없습니다. 번호를 다시 확인해 주세요.</p>}
          {found.map((w) => {
            const pos = wait.filter((x) => x.st !== "입소 확정" && x.prefs[0] === w.prefs[0] && x.applied <= w.applied).length;
            return (
              <div key={w.id} className="rounded-xl border p-4 text-[14.5px]">
                <div className="flex items-center justify-between">
                  <b>{w.name} 어르신</b>
                  <Badge tone={w.st === "입소 확정" ? "primary" : "neutral"}>{w.st}</Badge>
                </div>
                <p className="mt-2 text-muted-foreground">
                  {w.prefs.map(bn).join(" · ")} · {md(parse(w.applied))} 신청
                </p>
                {w.st !== "입소 확정" && <p className="mt-2">{bn(w.prefs[0])} 대기 {pos}번째</p>}
              </div>
            );
          })}
          <p className="text-[13px] text-muted-foreground">예시 번호: {wait[3]?.phone.slice(-4)}</p>
        </div>
      </Sheet>
    </div>
  );
}

/* ───────────────────────── 본부 화면 ───────────────────────── */

function Admin(p: S & { tab: string; id?: string; go: (r: string) => void; reset: () => void }) {
  const pend = p.wait.filter((w) => w.st !== "입소 확정").length;
  const shortB = BRANCHES.filter((b) => short(b, p)).length;
  const nav = [
    { id: "overview", label: "전체 지점", icon: LayoutDashboard },
    { id: "waitlist", label: "통합 대기", icon: ListOrdered, badge: pend },
    { id: "staff", label: "인력 배치", icon: Users, badge: shortB },
  ];
  const br = p.tab === "branch" ? BRANCHES.find((b) => b.id === p.id) : undefined;
  const titles: Record<string, string> = { overview: "전체 지점", waitlist: "통합 대기", staff: `오늘 인력 배치 · ${md(new Date())}(${wd(new Date())})` };
  return (
    <AdminShell
      brand="솔빛요양그룹"
      sub="법인 본부"
      nav={nav}
      active={br ? "overview" : p.tab}
      base="admin"
      onReset={p.reset}
      title={
        br ? (
          <span className="flex items-center gap-2">
            <button onClick={() => p.go("admin/overview")} className="cursor-pointer text-muted-foreground hover:text-foreground" aria-label="뒤로">
              <ArrowLeft className="size-5" />
            </button>
            {br.name}
          </span>
        ) : (
          titles[p.tab]
        )
      }
    >
      <div className="pb-16">{br ? <BranchView b={br} {...p} /> : p.tab === "waitlist" ? <Waitlist {...p} /> : p.tab === "staff" ? <Staff {...p} /> : <Overview {...p} />}</div>
    </AdminShell>
  );
}

const short = (b: Branch, p: S) => {
  const o = occ(p.rooms[b.id]);
  const need = shiftNeed(o);
  return b.care < Math.ceil(o / RATIO) || p.shifts[b.id].some((n, i) => n < need[i]);
};

function Overview(p: S & { go: (r: string) => void }) {
  const totalCap = BRANCHES.reduce((a, b) => a + cap(p.rooms[b.id]), 0);
  const totalOcc = BRANCHES.reduce((a, b) => a + occ(p.rooms[b.id]), 0);
  const pend = p.wait.filter((w) => w.st !== "입소 확정");
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="전체 정원" value={`${totalCap}명`} sub={`7개 지점 · 입소 ${totalOcc}명`} />
        <Stat label="입소율" value={`${((totalOcc / totalCap) * 100).toFixed(1)}%`} sub={`빈 침대 ${totalCap - totalOcc}개`} />
        <Stat label="통합 대기" value={`${pend.length}명`} sub={`방문 상담 끝남 ${pend.filter((w) => w.st === "방문 상담 완료").length}명`} onClick={() => p.go("admin/waitlist")} />
        <Stat label="인력 기준 못 미침" value={`${BRANCHES.filter((b) => short(b, p)).length}개 지점`} alert onClick={() => p.go("admin/staff")} />
      </div>
      <Card className="overflow-hidden">
        <CardHead title="지점 현황" sub="지점을 누르면 방 배치를 봅니다" />
        <table className="w-full text-[14px]">
          <THead>
            <TH>지점</TH>
            <TH className="w-[220px]">입소율</TH>
            <TH r>빈 침대</TH>
            <TH r>퇴소 예정</TH>
            <TH r>1지망 대기</TH>
            <TH r>요양보호사</TH>
            <TH r>간호</TH>
            <TH>이번 달 사고</TH>
          </THead>
          <tbody>
            {BRANCHES.map((b) => {
              const rs = p.rooms[b.id];
              const c = cap(rs), o = occ(rs);
              const beds = rs.flatMap((r) => r.beds);
              const careNeed = Math.ceil(o / RATIO), nurseNeed = Math.ceil(o / NURSE_RATIO);
              const pct = (o / c) * 100;
              const inc = b.inc.fall + b.inc.sore + b.inc.infect;
              return (
                <tr key={b.id} className="cursor-pointer border-t hover:bg-muted/50" onClick={() => p.go(`admin/branch/${b.id}`)}>
                  <TD>
                    <b>{b.name}</b>
                    <p className="text-[12.5px] text-muted-foreground">원장 {b.head}</p>
                  </TD>
                  <TD>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-12 text-right tabular-nums">{pct.toFixed(0)}%</span>
                    </div>
                    <p className="mt-0.5 text-[12px] text-muted-foreground tabular-nums">
                      {o} / {c}명
                    </p>
                  </TD>
                  <TD r>{beds.filter((x) => x.st === "빈 침대").length}</TD>
                  <TD r>{beds.filter((x) => x.st === "퇴소 예정").length}</TD>
                  <TD r>{p.wait.filter((w) => w.st !== "입소 확정" && w.prefs[0] === b.id).length}</TD>
                  <TD r className={cn(b.care < careNeed && "font-semibold text-red-600")}>
                    {b.care} / {careNeed}
                  </TD>
                  <TD r>
                    {b.nurse} / {nurseNeed}
                  </TD>
                  <TD>
                    {inc ? (
                      <span className="text-[13px]">
                        {[b.inc.fall && `낙상 ${b.inc.fall}`, b.inc.sore && `욕창 ${b.inc.sore}`, b.inc.infect && `감염 ${b.inc.infect}`].filter(Boolean).join(" · ")}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">없음</span>
                    )}
                  </TD>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <p className="text-[13px] text-muted-foreground">요양보호사는 입소자 {RATIO}명당 1명, 간호(조무)사는 {NURSE_RATIO}명당 1명으로 필요 인원을 셉니다.</p>
    </div>
  );
}

function BedChip({ b, onClick }: { b: Bed; onClick?: () => void }) {
  const tone = b.st === "빈 침대" ? "border-dashed border-primary/50 bg-white text-primary" : b.st === "퇴소 예정" ? "border-amber-300 bg-amber-50" : b.st === "입소 예정" ? "border-primary bg-primary/10" : "border-transparent bg-muted";
  return (
    <button onClick={onClick} disabled={!onClick} className={cn("flex min-h-[46px] flex-col justify-center rounded-md border px-2 py-1 text-left text-[12px] leading-tight enabled:cursor-pointer enabled:hover:border-primary", tone)}>
      {b.st === "빈 침대" ? (
        <b>빈 침대</b>
      ) : (
        <>
          <b className="text-[12.5px]">{b.name}</b>
          <span className="text-muted-foreground">{b.st === "퇴소 예정" ? `${md(parse(b.date!))} 퇴소` : b.st === "입소 예정" ? `${md(parse(b.date!))} 입소` : `${b.age}세 · ${b.grade}등급`}</span>
        </>
      )}
    </button>
  );
}

function BranchView({ b, rooms, setRooms, wait, setWait, shifts }: S & { b: Branch }) {
  const [pick, setPick] = useState<{ room: Room; bed: Bed } | null>(null);
  const rs = rooms[b.id];
  const floors = [...new Set(rs.map((r) => r.no[0]))];
  const o = occ(rs);
  const need = shiftNeed(o);
  const cands = wait.filter((w) => w.st !== "입소 확정").sort((a, c) => Number(c.prefs[0] === b.id) - Number(a.prefs[0] === b.id) || Number(c.prefs.includes(b.id)) - Number(a.prefs.includes(b.id)) || a.applied.localeCompare(c.applied));
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="입소" value={`${o} / ${cap(rs)}명`} />
        <Stat label="빈 침대" value={`${empties(rs).length}개`} sub="빈 침대를 누르면 대기자를 배정합니다" />
        <Stat label="요양보호사" value={`${b.care}명`} sub={`필요 ${Math.ceil(o / RATIO)}명`} alert={b.care < Math.ceil(o / RATIO)} />
        <Stat label="오늘 근무" value={shifts[b.id].join(" · ")} sub={`필요 ${need.join(" · ")} (주간·저녁·야간)`} alert={shifts[b.id].some((n, i) => n < need[i])} />
      </div>
      <div className="flex flex-wrap gap-4 text-[13px] text-muted-foreground">
        <span className="flex items-center gap-1.5"><i className="size-3 rounded border bg-muted" /> 입소</span>
        <span className="flex items-center gap-1.5"><i className="size-3 rounded border border-dashed border-primary" /> 빈 침대</span>
        <span className="flex items-center gap-1.5"><i className="size-3 rounded border border-amber-300 bg-amber-50" /> 퇴소 예정</span>
        <span className="flex items-center gap-1.5"><i className="size-3 rounded border border-primary bg-primary/10" /> 입소 예정</span>
      </div>
      {floors.map((f) => (
        <Card key={f}>
          <CardHead title={`${f}층`} sub={`${rs.filter((r) => r.no[0] === f).length}개 방`} />
          <div className="grid grid-flow-dense grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {rs
              .filter((r) => r.no[0] === f)
              .map((r) => (
                <div key={r.no} className={cn("rounded-lg border p-2", r.size === 4 && "col-span-2")}>
                  <p className="mb-1.5 flex justify-between px-0.5 text-[12.5px] font-semibold">
                    {r.no}호 <span className="font-normal text-muted-foreground">{r.size}인실</span>
                  </p>
                  <div className={cn("grid gap-1", r.size === 4 ? "grid-cols-2" : "grid-cols-1")}>
                    {r.beds.map((bd) => (
                      <BedChip key={bd.id} b={bd} onClick={bd.st === "빈 침대" ? () => setPick({ room: r, bed: bd }) : undefined} />
                    ))}
                  </div>
                </div>
              ))}
          </div>
        </Card>
      ))}
      <Sheet open={!!pick} onOpenChange={(v) => !v && setPick(null)} title={pick ? `${pick.room.no}호 빈 침대에 배정` : ""}>
        {pick && (
          <div className="space-y-2">
            <p className="text-[14px] text-muted-foreground">이 지점을 1지망으로 넣은 분이 먼저 나옵니다.</p>
            <div className="max-h-[60dvh] space-y-1.5 overflow-y-auto">
              {cands.slice(0, 12).map((w) => (
                <button
                  key={w.id}
                  onClick={() => {
                    const date = ymd(dayOffset(5));
                    setRooms((p) => ({ ...p, [b.id]: p[b.id].map((r) => ({ ...r, beds: r.beds.map((x) => (x.id === pick.bed.id ? { ...x, st: "입소 예정", name: w.name[0] + "○" + w.name.slice(-1), age: w.age, grade: w.grade, date } : x)) })) }));
                    setWait((p) => p.map((x) => (x.id === w.id ? { ...x, st: "입소 확정", bed: `${b.id}:${pick.room.no}` } : x)));
                    toast.success(`${w.name} 어르신 ${md(parse(date))} 입소로 잡고 보호자께 알렸습니다.`);
                    setPick(null);
                  }}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left text-[14px] hover:border-primary"
                >
                  <span>
                    <b>{w.name}</b> {w.age}세 {w.sex} · {w.grade}등급 · {w.room}
                    <span className="block text-[12.5px] text-muted-foreground">{w.note}</span>
                  </span>
                  <span className="shrink-0 text-right text-[12.5px]">
                    {w.prefs[0] === b.id ? <Badge tone="primary">1지망</Badge> : w.prefs.includes(b.id) ? <Badge>2지망</Badge> : <span className="text-muted-foreground">다른 지점 희망</span>}
                    <span className="mt-1 block text-muted-foreground">{md(parse(w.applied))} 신청</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function Waitlist({ wait, setWait, rooms, setRooms }: S) {
  const [st, setSt] = useState("전체");
  const [br, setBr] = useState("전체");
  const [q, setQ] = useState("");
  const [pick, setPick] = useState<Wait | null>(null);
  const list = wait.filter((w) => (st === "전체" || w.st === st) && (br === "전체" || w.prefs.includes(br)) && (!q || w.name.includes(q) || w.guardian.includes(q)));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented value={st} onChange={setSt} options={["전체", "상담 대기", "방문 상담 완료", "입소 확정"].map((x) => ({ v: x, label: x === "전체" ? "전체" : `${x} ${wait.filter((w) => w.st === x).length}` }))} />
        <select value={br} onChange={(e) => setBr(e.target.value)} className={cn(selectCls, "w-auto")}>
          <option value="전체">모든 지점</option>
          {BRANCHES.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <div className="relative ml-auto w-full max-w-[240px]">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="어르신, 보호자 이름" className="pl-9" />
        </div>
      </div>
      <Card className="overflow-hidden">
        <table className="w-full text-[14px]">
          <THead>
            <TH>어르신</TH>
            <TH>상태</TH>
            <TH>희망 지점</TH>
            <TH>방</TH>
            <TH>신청</TH>
            <TH>보호자</TH>
            <TH>진행</TH>
          </THead>
          <tbody>
            {list.map((w) => {
              const days = Math.round((Date.now() - parse(w.applied).getTime()) / 864e5);
              return (
                <tr key={w.id} className="border-t">
                  <TD>
                    <b>{w.name}</b> <span className="text-muted-foreground">{w.age}세 {w.sex} · {w.grade}등급</span>
                    <p className="text-[12.5px] text-muted-foreground">{w.note}</p>
                  </TD>
                  <TD>{w.st === "입소 확정" ? <Badge tone="primary">입소 확정</Badge> : w.st === "방문 상담 완료" ? <Badge>방문 상담 완료</Badge> : <Badge tone="neutral">상담 대기</Badge>}</TD>
                  <TD className="text-[13px]">{w.st === "입소 확정" && w.bed ? `${bn(w.bed.split(":")[0])} ${w.bed.split(":")[1]}호` : w.prefs.map((x, i) => `${i + 1}. ${bn(x)}`).join("  ")}</TD>
                  <TD>{w.room}</TD>
                  <TD className={cn("tabular-nums", days > 30 && w.st !== "입소 확정" && "font-semibold text-amber-600")}>{md(parse(w.applied))} · {days}일</TD>
                  <TD className="text-[13px]">
                    {w.guardian}
                    <p className="text-muted-foreground tabular-nums">{w.phone}</p>
                  </TD>
                  <TD>
                    {w.st === "상담 대기" && (
                      <Button size="sm" variant="outline" onClick={() => (setWait((p) => p.map((x) => (x.id === w.id ? { ...x, st: "방문 상담 완료" } : x))), toast.success("방문 상담 완료로 바꿨습니다."))}>
                        상담 완료
                      </Button>
                    )}
                    {w.st === "방문 상담 완료" && (
                      <Button size="sm" onClick={() => setPick(w)}>
                        <BedDouble className="size-4" /> 침대 배정
                      </Button>
                    )}
                  </TD>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <Sheet open={!!pick} onOpenChange={(v) => !v && setPick(null)} title={pick ? `${pick.name} 어르신 침대 배정` : ""}>
        {pick && (
          <div className="space-y-4">
            {[...pick.prefs, ...BRANCHES.map((b) => b.id).filter((x) => !pick.prefs.includes(x))].map((bid, i) => {
              const es = empties(rooms[bid]);
              if (!es.length) return null;
              return (
                <div key={bid}>
                  <p className="mb-1.5 text-[14px] font-semibold">
                    {bn(bid)} {i < pick.prefs.length ? <Badge tone="primary">{i + 1}지망</Badge> : <span className="text-[12.5px] font-normal text-muted-foreground">희망 지점 아님</span>}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {es.map(({ room: r, bed }) => (
                      <button
                        key={bed.id}
                        onClick={() => {
                          const date = ymd(dayOffset(5));
                          setRooms((p) => ({ ...p, [bid]: p[bid].map((x) => ({ ...x, beds: x.beds.map((y) => (y.id === bed.id ? { ...y, st: "입소 예정", name: pick.name[0] + "○" + pick.name.slice(-1), age: pick.age, grade: pick.grade, date } : y)) })) }));
                          setWait((p) => p.map((x) => (x.id === pick.id ? { ...x, st: "입소 확정", bed: `${bid}:${r.no}` } : x)));
                          toast.success(`${bn(bid)} ${r.no}호, ${md(parse(date))} 입소로 잡았습니다.`);
                          setPick(null);
                        }}
                        className={cn("cursor-pointer rounded-lg border px-3 py-2 text-[13.5px] hover:border-primary", pick.room !== "상관없음" && `${r.size}인실` === pick.room && "border-primary/50 bg-primary/5")}
                      >
                        {r.no}호 · {r.size}인실
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Sheet>
    </div>
  );
}

function Staff(p: S) {
  const [help, setHelp] = useState<{ b: Branch; shift: number } | null>(null);
  return (
    <div className="space-y-4">
      <p className="text-[14px] text-muted-foreground">근무 인원이 모자란 칸은 빨갛게 표시됩니다. 여유 있는 지점에서 한 명을 보내면 바로 반영됩니다.</p>
      <Card className="overflow-hidden">
        <table className="w-full text-[14px]">
          <THead>
            <TH>지점</TH>
            <TH r>입소</TH>
            {SHIFT.map((s) => (
              <TH key={s} className="text-center">
                {s}
              </TH>
            ))}
            <TH r>요양보호사 전체</TH>
          </THead>
          <tbody>
            {BRANCHES.map((b) => {
              const o = occ(p.rooms[b.id]);
              const need = shiftNeed(o);
              const have = p.shifts[b.id];
              const careNeed = Math.ceil(o / RATIO);
              return (
                <tr key={b.id} className="border-t">
                  <TD>
                    <b>{b.name}</b>
                  </TD>
                  <TD r>{o}명</TD>
                  {have.map((n, i) => {
                    const lack = n < need[i];
                    return (
                      <TD key={i} className="text-center">
                        <span className={cn("inline-flex items-center gap-2 rounded-md px-2.5 py-1 tabular-nums", lack ? "bg-red-50 font-semibold text-red-700" : n > need[i] ? "bg-primary/5" : "")}>
                          {n} / {need[i]}
                          {lack && (
                            <button onClick={() => setHelp({ b, shift: i })} className="cursor-pointer rounded bg-red-600 px-1.5 py-0.5 text-[11.5px] text-white">
                              지원 요청
                            </button>
                          )}
                        </span>
                      </TD>
                    );
                  })}
                  <TD r className={cn(b.care < careNeed && "font-semibold text-red-600")}>
                    {b.care} / {careNeed}
                    {b.care < careNeed && <p className="text-[12px] font-normal">채용 {careNeed - b.care}명 필요</p>}
                  </TD>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <div className="flex items-start gap-3 rounded-xl border bg-white px-5 py-4 text-[14px]">
        <AlertTriangle className="mt-0.5 size-5 text-amber-600" />
        <p>
          <b>김포 한강점</b> 요양보호사 전체 인원이 기준보다 2명 적습니다. 지원 근무로 오늘은 메울 수 있지만, 다음 평가 전에 채용이 필요합니다.
        </p>
      </div>
      <Sheet open={!!help} onOpenChange={(v) => !v && setHelp(null)} title={help ? `${help.b.name} ${SHIFT[help.shift].split(" ")[0]} 지원` : ""}>
        {help && (
          <div className="space-y-2">
            <p className="text-[14px] text-muted-foreground">같은 근무조에 여유가 있는 지점입니다.</p>
            {BRANCHES.filter((x) => x.id !== help.b.id).map((x) => {
              const spare = p.shifts[x.id][help.shift] - shiftNeed(occ(p.rooms[x.id]))[help.shift];
              return (
                <button
                  key={x.id}
                  disabled={spare <= 0}
                  onClick={() => {
                    p.setShifts((s) => {
                      const a = [...s[x.id]] as [number, number, number];
                      const c = [...s[help.b.id]] as [number, number, number];
                      a[help.shift]--;
                      c[help.shift]++;
                      return { ...s, [x.id]: a, [help.b.id]: c };
                    });
                    toast.success(`${x.name}에서 1명을 ${help.b.name}로 보냈습니다.`);
                    setHelp(null);
                  }}
                  className="flex w-full cursor-pointer items-center justify-between rounded-lg border px-4 py-3 text-left text-[14px] enabled:hover:border-primary disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span>
                    <b>{x.name}</b> <span className="text-muted-foreground">{x.region}</span>
                  </span>
                  <span className={spare > 0 ? "font-semibold text-primary" : "text-muted-foreground"}>{spare > 0 ? `여유 ${spare}명` : "여유 없음"}</span>
                </button>
              );
            })}
          </div>
        )}
      </Sheet>
    </div>
  );
}
