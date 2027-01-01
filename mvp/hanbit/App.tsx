import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Logo } from "../shared/ui/logo";
import { CalendarHeart, ChevronRight, ClipboardList, HeartHandshake, Home, MapPin, Search, Smartphone, Sparkles, UserPlus, Users } from "lucide-react";
import { dayOffset, md, useHashRoute, useStored, wd, ymd } from "../shared/store";
import { Button } from "../shared/ui/button";
import { Badge, Card, Input, Textarea } from "../shared/ui/parts";
import { Sheet } from "../shared/ui/sheet";
import { cn } from "../shared/ui/cn";
import { AdminShell, CardHead, Segmented, selectCls, Stat, TD, TH, THead, Toast } from "../shared/ui/layout";
import hero from "./img/hero.webp";
import mokjang from "./img/mokjang.webp";
import retreat from "./img/retreat.webp";
import kimjang from "./img/kimjang.webp";
import { GROUPS, PARISHES, PASTORS, seedEvents, seedFamilies, seedVisits, type Event, type Family, type Visit } from "./data";

const IMG = { hero, mokjang, retreat, kimjang };
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dl = (d: Date) => `${d.getMonth() + 1}월 ${d.getDate()}일(${wd(d)})`;
const gname = (id: string) => GROUPS.find((g) => g.id === id)?.name ?? "미배정";
const age = (by: number) => new Date().getFullYear() - by;
const STAGES = ["등록", "환영", "새가족반", "목장 배정"] as const;

export default function App() {
  const [route, go] = useHashRoute("admin/families");
  const [families, setFamilies, r1] = useStored<Family[]>("hanbit:families:v3", seedFamilies);
  const [visits, setVisits, r2] = useStored<Visit[]>("hanbit:visits:v3", () => seedVisits(seedFamilies()));
  const [events, setEvents, r3] = useStored<Event[]>("hanbit:events:v3", seedEvents);
  const [reported, setReported, r4] = useStored<string[]>("hanbit:reported:v3", () => GROUPS.filter((_, i) => i % 3 !== 1).map((g) => g.id));
  const [seg, arg] = route.split("/");
  useEffect(() => { window.scrollTo(0, 0); }, [seg, arg]);
  const p = { families, setFamilies, visits, setVisits, events, setEvents, reported, setReported };
  return (
    <>
      <Toast />
      {seg === "app" ? <MemberApp {...p} /> : <Admin tab={arg || "families"} {...p} reset={() => (r1(), r2(), r3(), r4(), toast("처음 데이터로 되돌렸습니다."))} />}
      <nav aria-label="화면 바꾸기" className={cn("fixed left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-[#18161f]/95 p-1 whitespace-nowrap shadow-lg backdrop-blur md:right-5 md:left-auto md:translate-x-0", seg === "app" ? "bottom-[84px] md:bottom-4" : "bottom-4")}>
        {(
          [
            ["app", "성도 앱", Smartphone],
            ["admin/families", "교역자 화면", ClipboardList],
          ] as const
        ).map(([r, l, Icon]) => (
          <button key={r} onClick={() => go(r)} className={cn("flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold", (r === "app") === (seg === "app") ? "bg-white text-foreground" : "text-white/75 hover:text-white")}>
            <Icon className="size-3.5" /> {l}
          </button>
        ))}
      </nav>
    </>
  );
}

type P = {
  families: Family[];
  setFamilies: (f: Family[] | ((p: Family[]) => Family[])) => void;
  visits: Visit[];
  setVisits: (f: Visit[] | ((p: Visit[]) => Visit[])) => void;
  events: Event[];
  setEvents: (f: Event[] | ((p: Event[]) => Event[])) => void;
  reported: string[];
  setReported: (f: string[] | ((p: string[]) => string[])) => void;
};

/* ───────────────────────── 성도 앱 ───────────────────────── */

function MemberApp({ families, events, setEvents }: P) {
  const me = families[3];
  const g = GROUPS.find((x) => x.id === me.group)!;
  const [tab, setTab] = useState<"home" | "events" | "family">("home");
  const [ev, setEv] = useState<Event | null>(null);
  const [who, setWho] = useState<string[]>([]);
  const [joined, setJoined] = useStored<string[]>("hanbit:joined:v3", () => []);
  const sunday = dayOffset((7 - new Date().getDay()) % 7 || 7);
  return (
    <div className="min-h-dvh bg-[#ece9f3] md:py-8">
      <div className="mx-auto flex min-h-dvh max-w-[430px] flex-col bg-background pb-28 md:h-[calc(100dvh-4rem)] md:min-h-0 md:overflow-y-auto md:pb-0 md:rounded-[28px] md:shadow-xl">
        <header className="flex items-center justify-between px-5 pt-6 pb-3">
          <div>
            <Logo v="sun" label="한빛숲교회" className="mb-1 size-6" />
            <p className="text-[20px] font-bold">
              {me.head} {me.members[0].role}님
            </p>
          </div>
          <span className="grid size-10 place-items-center rounded-full bg-primary text-[14px] font-bold text-white">{me.head[1]}</span>
        </header>

        {tab === "home" && (
          <div className="space-y-4 px-4">
            <div className="relative overflow-hidden rounded-2xl">
              <img src={hero} alt="" className="aspect-[16/10] w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              <div className="absolute bottom-4 left-4 text-white">
                <p className="text-[13px] text-white/80">{dl(sunday)} 주일 예배</p>
                <p className="text-[18px] font-bold">1부 7:30 · 2부 9:30 · 3부 11:30</p>
              </div>
            </div>
            <Card className="p-4">
              <p className="text-[13px] text-muted-foreground">우리 목장</p>
              <div className="mt-1 flex items-center justify-between">
                <p className="text-[18px] font-bold">{g.name}</p>
                <Badge tone="primary">{g.day}</Badge>
              </div>
              <p className="mt-1 text-[14px] text-muted-foreground">
                목자 {g.leader} · {g.parish}
              </p>
            </Card>
            <Card className="p-4">
              <p className="font-semibold">교회 소식</p>
              <ul className="mt-2 space-y-2 text-[14px]">
                <li>· 성탄 감사 예배는 {dl(dayOffset(9))} 오후 7시입니다.</li>
                <li>· 연말정산 헌금 영수증은 앱에서 바로 받을 수 있습니다.</li>
                <li>· 주차장 공사로 주일 2부는 교육관 주차장을 써 주세요.</li>
              </ul>
            </Card>
          </div>
        )}

        {tab === "events" && (
          <div className="space-y-3 px-4">
            {events.map((e) => (
              <Card key={e.id} className="overflow-hidden">
                <img src={IMG[e.img]} alt="" className="aspect-[16/7] w-full object-cover" />
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[16px] font-bold">{e.title}</p>
                      <p className="text-[13px] text-muted-foreground">
                        {dl(dayOffset(e.d))} · {e.place}
                      </p>
                    </div>
                    <Badge>{e.who}</Badge>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[13px] text-muted-foreground">
                      {e.joined}/{e.cap}명
                    </span>
                    {joined.includes(e.id) ? (
                      <Badge tone="primary">신청함</Badge>
                    ) : (
                      <Button size="sm" disabled={e.joined >= e.cap} onClick={() => (setEv(e), setWho([me.members[0].name]))}>
                        {e.joined >= e.cap ? "마감" : "신청"}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {tab === "family" && (
          <div className="space-y-3 px-4">
            <Card className="divide-y">
              {me.members.map((m) => (
                <div key={m.name} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="font-semibold">
                      {m.name} <span className="text-[13px] font-normal text-muted-foreground">{m.rel}</span>
                    </p>
                    <p className="text-[13px] text-muted-foreground">
                      {m.role} · {m.bap}
                    </p>
                  </div>
                  <span className="text-[13px] text-muted-foreground">{m.birth}년생</span>
                </div>
              ))}
            </Card>
            <Button variant="outline" className="w-full" onClick={() => toast.success("올해 헌금 영수증을 카카오톡으로 보냈습니다.")}>
              올해 헌금 영수증 받기
            </Button>
            <Button variant="ghost" className="w-full" onClick={() => toast("교적 변경 요청을 교구 담당에게 보냈습니다.")}>
              주소·연락처 바꾸기
            </Button>
          </div>
        )}

        <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto grid max-w-[430px] grid-cols-3 border-t bg-white pb-[env(safe-area-inset-bottom)] md:sticky md:mt-auto md:w-full">
          {(
            [
              ["home", "홈", Home],
              ["events", "행사 신청", CalendarHeart],
              ["family", "우리 가족", Users],
            ] as const
          ).map(([id, l, Icon]) => (
            <button key={id} onClick={() => setTab(id)} className={cn("flex cursor-pointer flex-col items-center gap-1 py-3 text-[12px] font-semibold", tab === id ? "text-primary" : "text-muted-foreground")}>
              <Icon className="size-6" />
              {l}
            </button>
          ))}
        </nav>
      </div>
      <Sheet open={!!ev} onOpenChange={(v) => !v && setEv(null)} title={ev?.title ?? ""}>
        {ev && (
          <div className="space-y-4">
            <p className="text-[14px] text-muted-foreground">함께 갈 가족을 고르세요</p>
            <div className="space-y-2">
              {me.members.map((m) => (
                <label key={m.name} className="flex items-center gap-3 rounded-lg border px-4 py-3 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                  <input type="checkbox" checked={who.includes(m.name)} onChange={(e) => setWho((w) => (e.target.checked ? [...w, m.name] : w.filter((x) => x !== m.name)))} className="size-4 accent-[var(--primary)]" />
                  <span className="flex-1">
                    {m.name} <span className="text-[13px] text-muted-foreground">{m.rel}</span>
                  </span>
                </label>
              ))}
            </div>
            <Button
              size="lg"
              className="w-full"
              disabled={!who.length}
              onClick={() => {
                setEvents((es) => es.map((x) => (x.id === ev.id ? { ...x, joined: x.joined + who.length } : x)));
                setJoined((j) => [...j, ev.id]);
                setEv(null);
                toast.success(`${who.length}명 신청했습니다.`);
              }}
            >
              {who.length}명 신청
            </Button>
          </div>
        )}
      </Sheet>
    </div>
  );
}

/* ───────────────────────── 교역자 화면 ───────────────────────── */

function Admin(p: P & { tab: string; reset: () => void }) {
  const newc = p.families.filter((f) => f.newcomer && f.newcomer !== "목장 배정").length;
  const nav = [
    { id: "families", label: "교적", icon: Users },
    { id: "newcomers", label: "새가족", icon: UserPlus, badge: newc },
    { id: "groups", label: "목장", icon: Home, badge: GROUPS.length - p.reported.length },
    { id: "visits", label: "심방", icon: HeartHandshake },
    { id: "events", label: "행사", icon: CalendarHeart },
  ];
  const titles: Record<string, string> = { families: "교적", newcomers: "새가족", groups: "목장", visits: "심방", events: "행사" };
  return (
    <AdminShell brand="한빛숲교회" logo="sun" sub="교적·목양" nav={nav} active={p.tab} base="admin" onReset={p.reset} title={titles[p.tab] ?? ""}>
      <div className="pb-16">{p.tab === "newcomers" ? <Newcomers {...p} /> : p.tab === "groups" ? <Groups {...p} /> : p.tab === "visits" ? <Visits {...p} /> : p.tab === "events" ? <Events {...p} /> : <Families {...p} />}</div>
    </AdminShell>
  );
}

function Families({ families, visits, setVisits }: P) {
  const [q, setQ] = useState("");
  const [parish, setParish] = useState("전체");
  const [open, setOpen] = useState<Family | null>(null);
  const [adding, setAdding] = useState(false);
  const list = families.filter((f) => (parish === "전체" || f.parish === parish) && (!q || f.members.some((m) => m.name.includes(q) || m.phone?.endsWith(q)) || f.area.includes(q)));
  const people = families.reduce((a, f) => a + f.members.length, 0);
  const longNoVisit = families.filter((f) => !f.newcomer && (!f.lastVisit || parse(f.lastVisit) < dayOffset(-365))).length;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="등록 가정" value={`${families.length.toLocaleString()}가정`} sub={`${people}명`} />
        <Stat label="세례 교인" value={`${families.flatMap((f) => f.members).filter((m) => m.bap === "세례").length}명`} />
        <Stat label="올해 새가족" value={`${families.filter((f) => f.newcomer).length}가정`} />
        <Stat label="1년 넘게 심방 없음" value={`${longNoVisit}가정`} alert />
      </div>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 p-4">
          <Segmented value={parish} onChange={setParish} options={["전체", ...PARISHES].map((v) => ({ v, label: v }))} />
          <div className="relative ml-auto w-full sm:w-64">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="이름, 전화 끝자리, 동네" className="pl-9" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-[14px]">
            <THead>
              <TH>가정</TH>
              <TH>가족</TH>
              <TH>교구 · 목장</TH>
              <TH>동네</TH>
              <TH>등록</TH>
              <TH>최근 심방</TH>
              <TH />
            </THead>
            <tbody>
              {list.slice(0, 20).map((f) => {
                const old = !f.newcomer && (!f.lastVisit || parse(f.lastVisit) < dayOffset(-365));
                return (
                  <tr key={f.id} onClick={() => setOpen(f)} className="cursor-pointer border-t hover:bg-muted/60">
                    <TD>
                      <p className="font-medium">
                        {f.head} <span className="text-[12px] text-muted-foreground">{f.members[0].role}</span>
                      </p>
                      <p className="text-[12px] text-muted-foreground tabular-nums">{f.members[0].phone}</p>
                    </TD>
                    <TD className="text-muted-foreground">
                      {f.members
                        .slice(1)
                        .map((m) => m.name)
                        .join(", ") || "—"}
                    </TD>
                    <TD>
                      {f.parish} · {gname(f.group)}
                    </TD>
                    <TD>{f.area}</TD>
                    <TD className="tabular-nums">{f.newcomer ? <Badge tone="primary">새가족</Badge> : f.since.slice(0, 4)}</TD>
                    <TD className={cn("tabular-nums", old && "text-destructive")}>{f.lastVisit ? f.lastVisit.slice(2).replaceAll("-", ".") : "없음"}</TD>
                    <TD r>
                      <ChevronRight className="size-4 text-muted-foreground" />
                    </TD>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <Sheet open={!!open} onOpenChange={(v) => !v && setOpen(null)} title={open ? `${open.head} 가정` : ""} className="sm:max-w-2xl">
        {open && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <MapPin className="size-4" />
                {open.area}
              </span>
              <span>
                {open.parish} · {gname(open.group)}
              </span>
              <span>{open.since.replaceAll("-", ".")} 등록</span>
            </div>
            <table className="w-full text-[14px]">
              <THead>
                <TH>이름</TH>
                <TH>관계</TH>
                <TH>나이</TH>
                <TH>직분</TH>
                <TH>세례</TH>
              </THead>
              <tbody>
                {open.members.map((m) => (
                  <tr key={m.name} className="border-t">
                    <TD className="font-medium">{m.name}</TD>
                    <TD>{m.rel}</TD>
                    <TD className="tabular-nums">{age(m.birth)}</TD>
                    <TD>{m.role}</TD>
                    <TD>{m.bap}</TD>
                  </tr>
                ))}
              </tbody>
            </table>
            <div>
              <div className="flex items-center justify-between">
                <b className="text-[15px]">심방 기록</b>
                <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
                  기록 추가
                </Button>
              </div>
              <ul className="mt-2 space-y-2">
                {visits.filter((v) => v.fid === open.id).length === 0 && <li className="rounded-md bg-muted px-3 py-3 text-[13px] text-muted-foreground">{open.lastVisit ? `${open.lastVisit.replaceAll("-", ".")} 대심방 · 이전 교적 시스템에서 옮긴 기록` : "아직 심방 기록이 없습니다. 첫 심방을 잡아 주세요."}</li>}
                {visits
                  .filter((v) => v.fid === open.id)
                  .map((v) => (
                    <li key={v.id} className="rounded-md bg-muted px-3 py-2.5 text-[13px]">
                      <p className="font-medium">
                        {v.date.replaceAll("-", ".")} · {v.kind} · {v.by}
                      </p>
                      <p className="mt-0.5 text-foreground/80">{v.note}</p>
                    </li>
                  ))}
              </ul>
            </div>
            <VisitForm open={adding} setOpen={setAdding} fid={open.id} setVisits={setVisits} />
          </div>
        )}
      </Sheet>
    </div>
  );
}

function VisitForm({ open, setOpen, fid, setVisits }: { open: boolean; setOpen: (v: boolean) => void; fid: string; setVisits: P["setVisits"] }) {
  const [kind, setKind] = useState<Visit["kind"]>("대심방");
  if (!open) return null;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setVisits((vs) => [{ id: "V" + Date.now(), fid, date: ymd(new Date()), by: String(f.get("by")), kind, note: String(f.get("note")), follow: String(f.get("follow") || "") || undefined }, ...vs]);
        setOpen(false);
        toast.success("심방 기록을 남겼습니다.");
      }}
      className="space-y-3 rounded-lg border p-4"
    >
      <Segmented value={kind} onChange={setKind} options={(["대심방", "병문안", "새가족", "출산", "이사"] as const).map((v) => ({ v, label: v }))} />
      <select name="by" className={cn(selectCls, "w-full")}>
        {PASTORS.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <Textarea name="note" required rows={3} placeholder="나눈 이야기, 기도 제목" />
      <Input name="follow" placeholder="후속 조치 (선택)" />
      <div className="flex gap-2">
        <Button type="submit" className="flex-1">
          저장
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          취소
        </Button>
      </div>
    </form>
  );
}

function Newcomers({ families, setFamilies }: P) {
  const [assign, setAssign] = useState<Family | null>(null);
  const [gid, setGid] = useState(GROUPS[0].id);
  const nf = families.filter((f) => f.newcomer);
  const move = (f: Family) => {
    const i = STAGES.indexOf(f.newcomer!);
    if (STAGES[i + 1] === "목장 배정") return (setAssign(f), setGid(GROUPS.find((g) => g.parish === f.parish)?.id ?? GROUPS[0].id));
    setFamilies((fs) => fs.map((x) => (x.id === f.id ? { ...x, newcomer: STAGES[i + 1] } : x)));
    toast.success(`${f.head} 가정을 '${STAGES[i + 1]}' 단계로 옮겼습니다.`);
  };
  const next: Record<string, string> = { 등록: "환영 전화·선물", 환영: "새가족반 등록", 새가족반: "목장 배정", "목장 배정": "" };
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {STAGES.map((s) => {
          const col = nf.filter((f) => f.newcomer === s);
          return (
            <div key={s} className="rounded-xl bg-muted/70 p-3">
              <div className="mb-3 flex items-center justify-between px-1">
                <b className="text-[14px]">{s}</b>
                <span className="text-[13px] text-muted-foreground">{col.length}</span>
              </div>
              <div className="space-y-2">
                {col.map((f) => (
                  <Card key={f.id} className="p-3">
                    <p className="font-semibold">{f.head} 가정</p>
                    <p className="text-[12px] text-muted-foreground">
                      {f.members.length}명 · {f.area} · {md(parse(f.since))} 등록
                    </p>
                    {s === "목장 배정" ? (
                      <p className="mt-2 text-[12px] text-primary">{gname(f.group)}</p>
                    ) : (
                      <Button size="sm" variant="outline" className="mt-2 w-full" onClick={() => move(f)}>
                        {next[s]} <ChevronRight />
                      </Button>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <Sheet open={!!assign} onOpenChange={(v) => !v && setAssign(null)} title={assign ? `${assign.head} 가정 목장 배정` : ""}>
        {assign && (
          <div className="space-y-4">
            <p className="text-[14px] text-muted-foreground">
              {assign.area} · {assign.parish} · 가족 {assign.members.length}명
            </p>
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {GROUPS.filter((g) => g.parish === assign.parish).map((g) => (
                <label key={g.id} className="flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                  <input type="radio" name="g" checked={gid === g.id} onChange={() => setGid(g.id)} className="accent-[var(--primary)]" />
                  <span className="flex-1">
                    <b>{g.name}</b>
                    <span className="block text-[12px] text-muted-foreground">
                      {g.leader} · {g.day}
                    </span>
                  </span>
                  <span className="text-[12px] text-muted-foreground">출석 {Math.round(g.att[3] * 100)}%</span>
                </label>
              ))}
            </div>
            <Button
              size="lg"
              className="w-full"
              onClick={() => {
                setFamilies((fs) => fs.map((x) => (x.id === assign.id ? { ...x, newcomer: "목장 배정", group: gid } : x)));
                toast.success(`${gname(gid)} 목자에게 새가족 정보를 보냈습니다.`);
                setAssign(null);
              }}
            >
              배정하고 목자에게 알리기
            </Button>
          </div>
        )}
      </Sheet>
    </>
  );
}

function Groups({ families, reported, setReported }: P) {
  const [parish, setParish] = useState("전체");
  const list = GROUPS.filter((g) => parish === "전체" || g.parish === parish);
  const missing = GROUPS.filter((g) => !reported.includes(g.id));
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="목장" value={`${GROUPS.length}개`} />
        <Stat label="이번 주 보고" value={`${reported.length} / ${GROUPS.length}`} />
        <Stat label="평균 출석" value={`${Math.round((GROUPS.reduce((a, g) => a + g.att[3], 0) / GROUPS.length) * 100)}%`} />
        <Stat label="미보고" value={`${missing.length}개`} alert={missing.length > 0} onClick={() => missing.length && toast.success(`목자 ${missing.length}명에게 보고 알림을 보냈습니다.`)} sub="눌러서 알림 보내기" />
      </div>
      <Card className="overflow-hidden">
        <div className="p-4">
          <Segmented className="w-fit" value={parish} onChange={setParish} options={["전체", ...PARISHES].map((v) => ({ v, label: v }))} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[14px]">
            <THead>
              <TH>목장</TH>
              <TH>목자</TH>
              <TH>모임</TH>
              <TH r>가정</TH>
              <TH>최근 4주 출석</TH>
              <TH>이번 주 보고</TH>
            </THead>
            <tbody>
              {list.map((g) => (
                <tr key={g.id} className="border-t">
                  <TD>
                    <p className="font-medium">{g.name}</p>
                    <p className="text-[12px] text-muted-foreground">{g.parish}</p>
                  </TD>
                  <TD>{g.leader}</TD>
                  <TD className="text-muted-foreground">{g.day}</TD>
                  <TD r className="tabular-nums">
                    {families.filter((f) => f.group === g.id).length}
                  </TD>
                  <TD>
                    <div className="flex h-8 items-end gap-1">
                      {g.att.map((a, i) => (
                        <span key={i} className={cn("w-4 rounded-sm", i === 3 ? "bg-primary" : "bg-primary/35")} style={{ height: `${a * 100}%` }} title={`${Math.round(a * 100)}%`} />
                      ))}
                      <span className="ml-1.5 text-[12px] text-muted-foreground tabular-nums">{Math.round(g.att[3] * 100)}%</span>
                    </div>
                  </TD>
                  <TD>
                    {reported.includes(g.id) ? (
                      <Badge tone="primary">보고함</Badge>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setReported((r) => [...r, g.id]);
                          toast.success(`${g.leader}님께 보고 요청을 보냈습니다.`);
                        }}
                      >
                        보고 요청
                      </Button>
                    )}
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

function Visits({ visits, families }: P) {
  const [by, setBy] = useState("전체");
  const list = visits.filter((v) => by === "전체" || v.by === by);
  const follow = visits.filter((v) => v.follow);
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <Card className="overflow-hidden">
        <div className="p-4">
          <select value={by} onChange={(e) => setBy(e.target.value)} className={selectCls}>
            {["전체", ...PASTORS].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
        <ul className="divide-y">
          {list.map((v) => {
            const f = families.find((x) => x.id === v.fid)!;
            return (
              <li key={v.id} className="flex gap-4 px-5 py-4">
                <div className="w-14 shrink-0 text-center">
                  <p className="text-[18px] font-bold tabular-nums">{md(parse(v.date))}</p>
                  <p className="text-[12px] text-muted-foreground">{wd(parse(v.date))}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold">
                    {f.head} 가정 <Badge className="ml-1 align-[1px]">{v.kind}</Badge>
                  </p>
                  <p className="mt-1 text-[14px] text-foreground/80">{v.note}</p>
                  <p className="mt-1 text-[12px] text-muted-foreground">
                    {v.by} · {f.parish}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
      <Card className="h-fit p-5">
        <CardHead title="후속 조치" sub="심방 뒤 챙길 일" />
        <ul className="mt-3 space-y-2">
          {follow.map((v) => (
            <li key={v.id} className="flex items-start gap-2 text-[14px]">
              <input type="checkbox" className="mt-1 accent-[var(--primary)]" onChange={(e) => e.target.checked && toast("완료로 표시했습니다.")} aria-label={v.follow} />
              <span>
                {v.follow}
                <span className="block text-[12px] text-muted-foreground">
                  {families.find((x) => x.id === v.fid)!.head} 가정 · {v.by}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function Events({ events }: P) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {events.map((e) => (
        <Card key={e.id} className="overflow-hidden">
          <img src={IMG[e.img]} alt="" className="aspect-[16/6] w-full object-cover" />
          <div className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[16px] font-bold">{e.title}</p>
                <p className="text-[13px] text-muted-foreground">
                  {dl(dayOffset(e.d))} · {e.place}
                </p>
              </div>
              <b className="text-[20px] tabular-nums">
                {e.joined}
                <span className="text-[14px] font-normal text-muted-foreground">/{e.cap}</span>
              </b>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (e.joined / e.cap) * 100)}%` }} />
            </div>
            <div className="mt-4 flex gap-2">
              <Button size="sm" variant="outline" onClick={() => toast.success("신청자 명단을 엑셀로 내려받았습니다.")}>
                명단 내려받기
              </Button>
              <Button size="sm" variant="ghost" onClick={() => toast.success(`신청자 ${e.joined}명에게 안내 문자를 보냈습니다.`)}>
                <Sparkles /> 안내 보내기
              </Button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

