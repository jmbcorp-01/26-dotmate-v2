import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Toaster, toast } from "sonner";
import { md, useHashRoute, useStored, wd, won, ymd } from "../shared/store";
import heroImg from "./img/hero.webp";
import classImg from "./img/class.webp";
import {
  COLORS, COURSES, KINDS, LINEAGE, STAGES, STATE_EN, STATE_LABEL, STUDIO, TOTAL_COATS, USES, WORKS,
  seedBookings, seedOrders, stageOf, type Booking, type Order, type Work,
} from "./data";

const TODAY = ymd(new Date());
const parse = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dl = (s: string) => `${md(parse(s))}(${wd(parse(s))})`;
const ym = (s: string) => `${parse(s).getFullYear()}년 ${parse(s).getMonth() + 1}월`;

type Lang = "ko" | "en";
type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  orders: Order[];
  setOrders: (f: Order[] | ((p: Order[]) => Order[])) => void;
  bookings: Booking[];
  setBookings: (f: Booking[] | ((p: Booking[]) => Booking[])) => void;
  go: (r: string) => void;
};
const C = createContext<Ctx>(null!);
const useC = () => useContext(C);
const useT = () => {
  const { lang } = useC();
  return (ko: string, en: string) => (lang === "en" ? en : ko);
};

export default function App() {
  const [route, go] = useHashRoute("");
  const [lang, setLang] = useStored<Lang>("haedam:lang", () => "ko");
  const [orders, setOrders, r1] = useStored<Order[]>(`haedam:o:${TODAY}`, seedOrders);
  const [bookings, setBookings, r2] = useStored<Booking[]>(`haedam:b:${TODAY}`, seedBookings);
  const [seg, arg] = route.split("/");
  useEffect(() => {
    if (!location.hash.includes("#s-")) window.scrollTo(0, 0);
  }, [seg, arg]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const admin = seg === "admin";
  return (
    <C.Provider value={{ lang, setLang, orders, setOrders, bookings, setBookings, go }}>
      <Toaster position="top-center" toastOptions={{ style: { fontFamily: "var(--font-body)", borderRadius: 0, background: "#231a14", color: "#e4e2dd", border: 0 } }} />
      {admin ? (
        <Admin tab={arg || "orders"} reset={() => (r1(), r2(), toast("처음 데이터로 되돌렸습니다."))} />
      ) : (
        <>
          <Header />
          <main>
            {seg === "w" ? <WorkPage id={arg} /> : seg === "order" ? <OrderPage kind={arg} /> : seg === "track" ? <Track code={arg} /> : seg === "learn" ? <Learn course={arg} /> : <Home />}
          </main>
          <Footer />
        </>
      )}
      <ModeSwitch admin={admin} />
    </C.Provider>
  );
}

function ModeSwitch({ admin }: { admin: boolean }) {
  const { go } = useC();
  return (
    <nav aria-label="화면 바꾸기" className="fixed right-4 bottom-4 z-50 flex border border-ink/80 bg-paper text-[13px] shadow-[0_6px_24px_-12px_#231a14]">
      <button onClick={() => go("")} aria-pressed={!admin} className={"px-3.5 py-2 " + (!admin ? "bg-ink text-paper" : "")}>누리집</button>
      <button onClick={() => go("admin")} aria-pressed={admin} className={"px-3.5 py-2 " + (admin ? "bg-ink text-paper" : "")}>공방 관리</button>
    </nav>
  );
}

/* ───────── 머리말 ───────── */
function Header() {
  const { lang, setLang, go } = useC();
  const t = useT();
  const nav: [string, string, string][] = [
    ["#/", t("작품", "Works"), "s-works"],
    ["#/", t("만드는 시간", "Process"), "s-time"],
    ["#/order", t("주문 제작", "Commission"), ""],
    ["#/learn", t("배우기", "Learn"), ""],
  ];
  const jump = (href: string, id: string) => (e: React.MouseEvent) => {
    if (!id) return;
    e.preventDefault();
    if (location.hash.replace(/^#\/?/, "") !== "") {
      go("");
      setTimeout(() => document.getElementById(id)?.scrollIntoView(), 60);
    } else document.getElementById(id)?.scrollIntoView();
    void href;
  };
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-6 px-5 md:px-10">
        <a href="#/" className="head flex items-baseline gap-2.5 text-[19px] font-semibold">
          {t(STUDIO.ko, "Haedam")}
          <span className="hidden text-[12px] font-normal text-ink3 sm:inline">{t("칠장 강해담", "Lacquer studio")}</span>
        </a>
        <nav className="scroll-x ml-auto flex gap-5 overflow-x-auto text-[14px] text-ink2 md:gap-8">
          {nav.map(([h, l, id]) => (
            <a key={l} href={h} onClick={jump(h, id)} className="shrink-0 hover:text-ink">{l}</a>
          ))}
        </nav>
        <button onClick={() => setLang(lang === "ko" ? "en" : "ko")} className="shrink-0 border-l border-line pl-5 text-[13px] text-ink2 hover:text-ink" aria-label="언어 바꾸기 / Change language">
          {lang === "ko" ? "EN" : "한국어"}
        </button>
      </div>
    </header>
  );
}

function Footer() {
  const t = useT();
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-[1320px] gap-8 px-5 py-14 text-[14px] text-ink2 md:grid-cols-[1.4fr_1fr_1fr] md:px-10">
        <div>
          <p className="head text-[22px] text-ink">{t(STUDIO.ko, STUDIO.en)}</p>
          <p className="mt-2">{t(`${STUDIO.title} ${STUDIO.holder}의 칠방`, `The studio of ${STUDIO.holderEn}, ${STUDIO.titleEn}`)}</p>
        </div>
        <div>
          <p className="text-ink">{t("찾아오시는 길", "Visit")}</p>
          <p className="mt-1">{t(STUDIO.place, "Socho-myeon, Wonju, Gangwon")}</p>
          <p>{t("방문은 예약한 분만 받습니다. 칠방에 먼지가 들면 칠을 망칩니다.", "By appointment only. Dust ruins wet lacquer.")}</p>
        </div>
        <div>
          <p className="text-ink">{t("문의", "Contact")}</p>
          <p className="mt-1 num">033-000-0000</p>
          <p>studio@haedam.kr</p>
        </div>
      </div>
    </footer>
  );
}

/* ───────── 칠 단면: 칠 횟수만큼 층이 쌓입니다 ───────── */
const layerColor = (c: number) => {
  const s = stageOf(c);
  if (s.from === 1) return "#8b5a2b";
  if (s.from === 4) return "#b3a07c";
  if (s.from === 5) return c % 2 ? "#7a6957" : "#6f5f4f";
  if (s.from === 11) {
    const k = (c - 11) / 13;
    const mix = (a: number, b: number) => Math.round(a + (b - a) * k);
    return `rgb(${mix(78, 44)},${mix(51, 30)},${mix(33, 22)})`;
  }
  if (s.from === 25) return c % 2 ? "#21170f" : "#1d140e";
  return "#140d09";
};

function Strata({ coats, height = 340, label = true }: { coats: number; height?: number; label?: boolean }) {
  const lh = (height - 96) / TOTAL_COATS;
  const glossy = coats >= 31;
  return (
    <figure className="relative w-full" style={{ height }} aria-label={`칠 ${coats}번이 올라간 단면`}>
      <div className="absolute inset-x-0 bottom-0 flex flex-col-reverse">
        <div className="h-[96px] shrink-0" style={{ background: "repeating-linear-gradient(94deg,#c8a67b 0 11px,#c19e72 11px 12px,#cba97f 12px 23px,#bd9a6d 23px 24px)" }} />
        {Array.from({ length: TOTAL_COATS }, (_, i) => {
          const c = i + 1;
          const on = c <= coats;
          return (
            <div
              key={c}
              className="surface shrink-0"
              style={{
                height: lh,
                backgroundColor: on ? layerColor(c) : "transparent",
                boxShadow: on ? "inset 0 -1px 0 rgba(255,255,255,.06)" : "inset 0 -1px 0 rgba(35,26,20,.09)",
                backgroundImage: on && c === 4 ? "repeating-linear-gradient(90deg,rgba(0,0,0,.12) 0 1px,transparent 1px 4px)" : undefined,
              }}
            />
          );
        })}
      </div>
      {glossy && <div className="pointer-events-none absolute inset-x-0 h-[22px]" style={{ bottom: 96 + coats * lh - 22, background: "linear-gradient(180deg,rgba(255,255,255,.22),rgba(255,255,255,0) 70%)" }} />}
      {label && (
        <figcaption className="absolute bottom-[34px] left-3 text-[12px] text-[#5b4128]">나무</figcaption>
      )}
    </figure>
  );
}

/* ───────── 첫 화면 ───────── */
function Home() {
  const t = useT();
  return (
    <>
      <section className="mx-auto grid max-w-[1320px] gap-8 px-5 pt-6 pb-20 md:grid-cols-12 md:gap-10 md:px-10 md:pt-10 md:pb-28">
        <div className="reveal md:col-span-8">
          <img src={heroImg} alt={t("나무 작업대 위에 놓인 흑칠 그릇 하나", "A single black lacquer bowl on a worn workbench")} className="aspect-[4/3] w-full object-cover md:aspect-[16/11]" />
        </div>
        <div className="flex flex-col md:col-span-4">
          {t("ko", "en") === "ko" ? (
            <h1 className="head vert hidden h-[430px] self-end text-[52px] leading-[1.25] font-light md:block">
              한 그릇에
              <br />
              서른세 번
            </h1>
          ) : (
            <h1 className="head hidden text-[54px] leading-[1.05] font-light md:block">Thirty-three coats for one bowl</h1>
          )}
          <h1 className="head text-[40px] leading-[1.15] font-light md:hidden">{t("한 그릇에 서른세 번", "Thirty-three coats for one bowl")}</h1>
          <div className="mt-auto pt-8">
            <p className="max-w-[34ch] text-[16px] text-ink2">
              {t(
                "칠장 보유자 강해담은 원주 칠방에서 옻을 바르고, 말리고, 갈기를 서른세 번 되풀이합니다. 그릇 하나에 일곱 달이 걸립니다.",
                "Lacquer master Kang Haedam coats, dries and grinds each piece thirty-three times in his Wonju studio. One bowl takes seven months.",
              )}
            </p>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
              <a href="#/order" className="link">{t("주문 제작 의뢰", "Request a commission")}</a>
              <a href="#s-time" onClick={(e) => (e.preventDefault(), document.getElementById("s-time")?.scrollIntoView())} className="link text-ink2">{t("만드는 시간 보기", "See the process")}</a>
            </div>
          </div>
        </div>
      </section>
      <Coats />
      <Works />
      <Commission />
      <Lineage />
      <LearnTeaser />
    </>
  );
}

function Coats() {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  const [coat, setCoat] = useState(0);
  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const span = r.height - innerHeight;
        const p = Math.min(1, Math.max(0, -r.top / span));
        setCoat(Math.round(p * TOTAL_COATS));
      });
    };
    on();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    return () => (removeEventListener("scroll", on), removeEventListener("resize", on));
  }, []);
  const s = stageOf(coat);
  const days = coat === 0 ? 0 : Math.round(s.day - ((s.to - coat) / Math.max(1, s.to - s.from + 1)) * (s.day - (STAGES[STAGES.indexOf(s) - 1]?.day ?? 0)));
  const dark = coat >= 25;
  const shown = STAGES.filter((y) => y.img && y.from <= coat).pop();
  return (
    <section id="s-time" ref={ref} className="relative scroll-mt-16" style={{ height: "460vh" }}>
      <div className="surface sticky top-16 flex h-[calc(100svh-4rem)] items-center overflow-hidden" style={{ backgroundColor: dark ? "#1f1812" : "#d9d6cf", color: dark ? "#e4e2dd" : "#231a14" }}>
        <div className="mx-auto grid w-full max-w-[1320px] items-center gap-6 px-5 md:grid-cols-12 md:gap-10 md:px-10">
          <div className="md:col-span-5">
            <p className={"text-[14px] " + (dark ? "text-[#b5aca2]" : "text-ink2")}>{t("만드는 시간", "The process")}</p>
            <p className="head mt-3 flex items-baseline gap-3">
              <span className="num text-[88px] leading-none font-light md:text-[132px]">{coat}</span>
              <span className="text-[18px]">/ {TOTAL_COATS}{t("번째 칠", " coats")}</span>
            </p>
            <p className={"num mt-2 text-[15px] " + (dark ? "text-[#b5aca2]" : "text-ink2")}>
              {coat === 0 ? t("칠을 올리기 전", "Before the first coat") : t(`칠을 시작하고 ${days}일째`, `Day ${days}`)}
            </p>
            <div className="mt-8 max-w-[40ch] md:mt-12">
              <h2 className="head text-[26px] md:text-[30px]">{t(s.ko, s.en)}</h2>
              <p className={"mt-3 text-[15px] md:text-[16px] " + (dark ? "text-[#cfc8bf]" : "text-ink2")}>{t(s.body, s.bodyEn)}</p>
            </div>
            <ol className="mt-8 hidden gap-1 md:flex" aria-label={t("단계", "Stages")}>
              {STAGES.map((x) => (
                <li key={x.ko} className="h-[3px] flex-1" style={{ background: coat >= x.from ? (dark ? "#e4e2dd" : "#231a14") : dark ? "#4a3f36" : "#c4bfb5" }} title={x.ko} />
              ))}
            </ol>
          </div>
          <div className="grid grid-cols-[1fr_1.2fr] items-end gap-5 md:col-span-7 md:gap-8">
            <div>
              <Strata coats={coat} height={typeof window !== "undefined" && innerWidth < 768 ? 260 : 440} />
              <p className={"mt-3 text-[12px] " + (dark ? "text-[#9c9289]" : "text-ink3")}>{t("그릇 벽 단면, 칠 두께를 크게 늘려 그렸습니다", "Cross-section of the bowl wall, coats exaggerated")}</p>
            </div>
            <div className="relative aspect-[4/5] overflow-hidden bg-black/10">
              {STAGES.filter((x) => x.img).map((x) => (
                <img key={x.ko} src={x.img} alt={t(x.ko, x.en)} className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500" style={{ opacity: x === shown ? 1 : 0 }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Works() {
  const t = useT();
  const { lang } = useC();
  const [f, setF] = useState<"all" | Work["state"]>("all");
  const list = WORKS.filter((w) => f === "all" || w.state === f);
  const tabs: ["all" | Work["state"], string][] = [
    ["all", t("전체", "All")],
    ["buy", t(STATE_LABEL.buy, STATE_EN.buy)],
    ["order", t(STATE_LABEL.order, STATE_EN.order)],
    ["show", t(STATE_LABEL.show, STATE_EN.show)],
  ];
  return (
    <section id="s-works" className="mx-auto max-w-[1320px] scroll-mt-16 px-5 py-24 md:px-10 md:py-32">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h2 className="head text-[34px] md:text-[44px]">{t("작품", "Works")}</h2>
          <p className="mt-2 max-w-[46ch] text-ink2">{t("값보다 먼저 칠 횟수와 걸린 시간을 적습니다. 그 시간이 이 그릇의 값입니다.", "We list coats and time before price. The time is what you are buying.")}</p>
        </div>
        <div className="flex gap-1 text-[14px]" role="tablist">
          {tabs.map(([k, l]) => (
            <button key={k} role="tab" aria-selected={f === k} onClick={() => setF(k)} className={"px-3 py-1.5 " + (f === k ? "bg-ink text-paper" : "text-ink2 hover:text-ink")}>{l}</button>
          ))}
        </div>
      </div>
      <div className="mt-12 grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 md:gap-x-8 md:gap-y-16">
        {list.map((w, i) => (
          <a key={w.id} href={`#/w/${w.id}`} className={"group block " + (i === 0 && f === "all" ? "col-span-2 md:row-span-2" : "")}>
            <div className="overflow-hidden bg-paper2">
              <img src={w.img} alt={lang === "en" ? w.en : w.ko} className={"w-full object-cover transition-transform duration-700 group-hover:scale-[1.02] " + (i === 0 && f === "all" ? "aspect-[4/3] md:aspect-[1/1]" : "aspect-square")} />
            </div>
            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h3 className="head text-[18px] md:text-[20px]">{lang === "en" ? w.en : w.ko}</h3>
              <span className="text-[13px] text-ink3">{lang === "en" ? STATE_EN[w.state] : STATE_LABEL[w.state]}</span>
            </div>
            <p className="num mt-1 flex gap-4 text-[14px] text-ink2">
              <span>{t(`칠 ${w.coats}번`, `${w.coats} coats`)}</span>
              <span>{lang === "en" ? w.monthsEn : w.months}</span>
              {w.price ? <span className="ml-auto text-ink">{won(w.price)}</span> : null}
            </p>
          </a>
        ))}
      </div>
    </section>
  );
}

function Commission() {
  const t = useT();
  const { orders } = useC();
  const taken = Math.min(STUDIO.capacity, 9 + orders.filter((o) => o.code.startsWith("HD-27-") && o.code !== "HD-27-001").length);
  const left = STUDIO.capacity - taken;
  return (
    <section className="bg-lac text-paper">
      <div className="mx-auto grid max-w-[1320px] gap-12 px-5 py-24 md:grid-cols-12 md:px-10 md:py-32">
        <div className="md:col-span-6">
          <h2 className="head text-[34px] leading-[1.25] md:text-[44px]">{t("주문 제작은 한 해에 열두 점만 받습니다", "Twelve commissions a year, no more")}</h2>
          <p className="mt-5 max-w-[44ch] text-[#cfc8bf]">
            {t(
              "칠방 선반에 동시에 올릴 수 있는 그릇이 정해져 있습니다. 의뢰하시면 쓰실 곳과 손 크기를 여쭙고, 나무를 고르는 날부터 칠이 한 번 오를 때마다 사진과 함께 기록을 보내 드립니다.",
              "The drying room holds only so many pieces. We ask how and where you'll use it, then send a photo log every time a coat goes on, from the day we choose the wood.",
            )}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#/order" className="btn !bg-paper !text-ink hover:!bg-white">{t("주문 제작 의뢰하기", "Request a commission")}</a>
            <a href="#/track" className="btn-line text-paper">{t("의뢰한 작품 진행 보기", "Track my piece")}</a>
          </div>
        </div>
        <div className="md:col-span-5 md:col-start-8">
          <p className="text-[14px] text-[#b5aca2]">{t("2027년 주문 제작", "2027 commissions")}</p>
          <div className="mt-4 grid grid-cols-6 gap-2" aria-label={t(`열두 자리 중 ${left}자리 남음`, `${left} of 12 left`)}>
            {Array.from({ length: STUDIO.capacity }, (_, i) => (
              <div key={i} className="aspect-square" style={{ background: i < taken ? "#e4e2dd" : "transparent", border: "1px solid #6b5f55" }} />
            ))}
          </div>
          <p className="head mt-6 text-[26px]">{left > 0 ? t(`남은 자리 ${left}`, `${left} places left`) : t("2027년은 마감했습니다", "2027 is full")}</p>
          <p className="mt-1 text-[14px] text-[#b5aca2]">{t("자리가 차면 2028년 대기 명단으로 받습니다.", "When full, requests join the 2028 waiting list.")}</p>
        </div>
      </div>
    </section>
  );
}

function Lineage() {
  const t = useT();
  return (
    <section className="mx-auto grid max-w-[1320px] gap-12 px-5 py-24 md:grid-cols-12 md:px-10 md:py-32">
      <div className="md:col-span-4">
        <h2 className="head text-[34px] md:text-[44px]">{t("잇는 사람들", "Lineage")}</h2>
        <p className="mt-3 max-w-[34ch] text-ink2">{t("칠은 책으로 배우지 못합니다. 옆에서 손을 보고 익힙니다. 그래서 누가 누구에게 배웠는지가 곧 이력입니다.", "Lacquer can't be learned from books, only beside someone's hands. Who taught whom is the record.")}</p>
      </div>
      <ol className="border-l border-ink md:col-span-7 md:col-start-6">
        {LINEAGE.map((p) => (
          <li key={p.role} className="relative pb-9 pl-8">
            <span className="absolute top-[11px] -left-[5px] h-[9px] w-[9px] bg-ink" />
            <p className="text-[13px] text-ink3">{p.role}</p>
            <p className="head mt-0.5 text-[22px]">{p.name}</p>
            <p className="mt-1 text-[15px] text-ink2">{p.note}</p>
          </li>
        ))}
        <li className="relative pl-8">
          <span className="absolute top-[11px] -left-[5px] h-[9px] w-[9px] border border-ink bg-paper" />
          <p className="text-[13px] text-ink3">{t("다음 자리", "Next")}</p>
          <p className="head mt-0.5 text-[22px]">{t("2027년 전수생 한 명", "One apprentice for 2027")}</p>
          <p className="mt-1 text-[15px] text-ink2">{t("보유자 곁에서 한 해를 일할 사람을 찾습니다.", "We are looking for someone to work a year beside the master.")}</p>
          <a href="#/learn/jeonsu" className="link mt-3 inline-block text-[15px]">{t("전수생 지원하기", "Apply")}</a>
        </li>
      </ol>
    </section>
  );
}

function LearnTeaser() {
  const t = useT();
  const { bookings } = useC();
  return (
    <section className="border-t border-line">
      <div className="mx-auto grid max-w-[1320px] gap-10 px-5 py-24 md:grid-cols-12 md:px-10 md:py-32">
        <img src={classImg} alt={t("작업대에서 쟁반을 가는 수강생들의 손", "Students' hands sanding trays at the bench")} className="aspect-[4/5] w-full object-cover md:col-span-4" />
        <div className="md:col-span-7 md:col-start-6">
          <h2 className="head text-[34px] md:text-[44px]">{t("칠방에서 배우기", "Learn in the studio")}</h2>
          <ul className="mt-10 divide-y divide-line border-y border-line">
            {COURSES.map((c) => {
              const next = c.dates[0];
              const used = bookings.filter((b) => b.course === c.id && b.date === next).reduce((a, b) => a + b.people, 0);
              return (
                <li key={c.id}>
                  <a href={`#/learn/${c.id}`} className="grid gap-1 py-6 hover:bg-paper2/60 md:grid-cols-[1fr_auto] md:items-baseline md:px-3">
                    <span>
                      <span className="head text-[21px]">{t(c.ko, c.en)}</span>
                      <span className="mt-1 block text-[14px] text-ink2">{c.length}</span>
                    </span>
                    <span className="num text-[14px] text-ink2 md:text-right">
                      {t(`다음 ${dl(next)}`, `Next ${md(parse(next))}`)}
                      <span className="ml-3 text-ink">{c.id === "jeonsu" ? t("지원 받는 중", "Open") : c.seats - used > 0 ? t(`${c.seats - used}자리 남음`, `${c.seats - used} left`) : t("마감", "Full")}</span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ───────── 작품 상세 ───────── */
function WorkPage({ id }: { id: string }) {
  const w = WORKS.find((x) => x.id === id) ?? WORKS[0];
  const [ask, setAsk] = useState(false);
  const others = WORKS.filter((x) => x.id !== w.id).slice(0, 3);
  return (
    <div className="mx-auto max-w-[1320px] px-5 pt-8 pb-24 md:px-10">
      <a href="#/" onClick={(e) => (e.preventDefault(), history.length > 1 ? history.back() : (location.hash = "/"))} className="text-[14px] text-ink2 hover:text-ink">작품 목록으로</a>
      <div className="mt-6 grid gap-10 md:grid-cols-12">
        <img src={w.img} alt={w.ko} className="w-full bg-paper2 object-cover md:col-span-7" />
        <div className="md:col-span-4 md:col-start-9">
          <p className="text-[13px] text-ink3">{STATE_LABEL[w.state]}</p>
          <h1 className="head mt-1 text-[34px] leading-tight">{w.ko}</h1>
          <p className="mt-1 text-ink3">{w.en}</p>
          <p className="mt-6 text-[16px] text-ink2">{w.note}</p>
          <dl className="mt-8 grid grid-cols-[88px_1fr] gap-y-3 border-t border-line pt-6 text-[15px]">
            <dt className="text-ink3">칠</dt>
            <dd className="num">{w.coats}번</dd>
            <dt className="text-ink3">걸린 시간</dt>
            <dd>{w.months}</dd>
            <dt className="text-ink3">나무</dt>
            <dd>{w.wood}</dd>
            <dt className="text-ink3">크기</dt>
            <dd>{w.size}</dd>
            <dt className="text-ink3">만든 해</dt>
            <dd className="num">{w.year}</dd>
          </dl>
          <div className="mt-8">
            <p className="text-[13px] text-ink3">단면</p>
            <div className="mt-2 w-[120px]">
              <Strata coats={Math.min(TOTAL_COATS, w.coats)} height={180} label={false} />
            </div>
          </div>
          <div className="mt-10 flex flex-col gap-3">
            {w.state === "buy" && (
              <>
                <p className="head num text-[24px]">{won(w.price!)}</p>
                <button className="btn" onClick={() => setAsk(true)}>소장 문의하기</button>
              </>
            )}
            {w.state !== "buy" && <a className="btn" href={`#/order/${encodeURIComponent(kindOf(w))}`}>이 작품처럼 주문 제작</a>}
            {w.state === "show" && <p className="text-[14px] text-ink2">전시가 끝나면 같은 방식으로 주문 제작을 받습니다.</p>}
          </div>
        </div>
      </div>
      <div className="mt-24">
        <h2 className="head text-[24px]">다른 작품</h2>
        <div className="mt-6 grid grid-cols-3 gap-5 md:gap-8">
          {others.map((o) => (
            <a key={o.id} href={`#/w/${o.id}`} className="block">
              <img src={o.img} alt={o.ko} className="aspect-square w-full object-cover" />
              <p className="head mt-3 text-[16px]">{o.ko}</p>
            </a>
          ))}
        </div>
      </div>
      {ask && <AskSheet work={w} onClose={() => setAsk(false)} />}
    </div>
  );
}
const kindOf = (w: Work) => ({ baru: "발우·그릇", soban: "소반", ham: "함·상자", sujeo: "수저", jeopsi: "접시", chatjan: "찻잔" })[w.id] ?? "발우·그릇";

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/40 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className="sheet-in w-full max-w-[480px] bg-paper p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <h2 className="head text-[22px]">{title}</h2>
          <button onClick={onClose} className="text-[14px] text-ink2 hover:text-ink">닫기</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function AskSheet({ work, onClose }: { work: Work; onClose: () => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  return (
    <Sheet title={`${work.ko} 소장 문의`} onClose={onClose}>
      <p className="mt-2 text-[14px] text-ink2">한 점뿐인 작품이라 전화로 먼저 안내해 드립니다. 칠방에 오셔서 직접 보실 수도 있습니다.</p>
      <div className="mt-6 space-y-5">
        <label className="block text-[13px] text-ink3">이름<input className="field text-[16px] text-ink" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="block text-[13px] text-ink3">연락처<input className="field text-[16px] text-ink" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
      </div>
      <button className="btn mt-8 w-full" disabled={!name || !phone} onClick={() => (toast("소장 문의를 보냈습니다. 이틀 안에 전화드립니다."), onClose())}>소장 문의 보내기</button>
    </Sheet>
  );
}

/* ───────── 주문 제작 의뢰 ───────── */
function OrderPage({ kind: k0 }: { kind?: string }) {
  const { orders, setOrders } = useC();
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState(k0 ? decodeURIComponent(k0) : "");
  const [use, setUse] = useState("");
  const [color, setColor] = useState("");
  const [memo, setMemo] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [done, setDone] = useState<Order | null>(null);
  const steps = ["무엇을", "어디에 쓰실지", "칠 빛깔", "연락처"];
  const ok = [kind, use, color, name && phone.replace(/\D/g, "").length >= 9][step];
  const next = () => {
    if (step < 3) return setStep(step + 1);
    const n = orders.filter((o) => o.code.startsWith("HD-27-")).length + 1;
    const o: Order = {
      code: `HD-27-${String(n).padStart(3, "0")}`, name, phone, kind, use, color, memo, status: "consult", coats: 0,
      target: kind === "수저" ? 12 : kind === "찻잔" ? 18 : 33, created: TODAY, due: ymd(new Date(Date.now() + 1000 * 60 * 60 * 24 * 260)), logs: [],
    };
    setOrders((p) => [o, ...p]);
    setDone(o);
  };
  if (done)
    return (
      <div className="mx-auto max-w-[760px] px-5 py-24 md:px-10">
        <p className="text-[14px] text-ink2">의뢰를 받았습니다</p>
        <h1 className="head mt-2 text-[40px] leading-tight">의뢰 번호 <span className="num">{done.code}</span></h1>
        <p className="mt-5 max-w-[48ch] text-ink2">사흘 안에 보유자가 직접 전화를 드려 쓰실 곳과 크기를 여쭙니다. 상담이 끝나면 나무를 고르는 날부터 칠 기록이 이 번호로 쌓입니다.</p>
        <dl className="mt-10 grid grid-cols-[110px_1fr] gap-y-3 border-t border-line pt-6 text-[15px]">
          <dt className="text-ink3">종류</dt><dd>{done.kind}</dd>
          <dt className="text-ink3">쓰임</dt><dd>{done.use}</dd>
          <dt className="text-ink3">칠</dt><dd>{done.color}</dd>
          <dt className="text-ink3">완성 예상</dt><dd>{ym(done.due)} 무렵</dd>
        </dl>
        <div className="mt-10 flex flex-wrap gap-3">
          <a className="btn" href={`#/track/${done.code}`}>진행 기록 보기</a>
          <a className="btn-line" href="#/">처음으로</a>
        </div>
      </div>
    );
  return (
    <div className="mx-auto grid max-w-[1320px] gap-12 px-5 pt-10 pb-24 md:grid-cols-12 md:px-10 md:pt-16">
      <div className="md:col-span-4">
        <h1 className="head text-[38px] leading-tight md:text-[44px]">주문 제작 의뢰</h1>
        <p className="mt-4 max-w-[34ch] text-ink2">값을 먼저 정하지 않습니다. 쓰실 곳을 듣고 나무와 칠 횟수를 정한 뒤 견적을 드립니다.</p>
        <ol className="mt-10 space-y-3 text-[15px]">
          {steps.map((s, i) => (
            <li key={s} className={"flex gap-4 " + (i === step ? "text-ink" : i < step ? "text-ink2" : "text-ink3")}>
              <span className="num w-5">{i + 1}</span>
              <button disabled={i > step} onClick={() => setStep(i)} className="text-left disabled:cursor-default">{s}</button>
            </li>
          ))}
        </ol>
      </div>
      <div className="md:col-span-7 md:col-start-6">
        <div key={step} className="sheet-in">
          {step === 0 && (
            <Choices title="무엇을 만들까요" items={KINDS} value={kind} set={setKind} cols="sm:grid-cols-3" />
          )}
          {step === 1 && (
            <>
              <Choices title="어디에 쓰실 건가요" items={USES} value={use} set={setUse} cols="sm:grid-cols-2" />
              <label className="mt-8 block text-[14px] text-ink2">
                하고 싶은 이야기 (선택)
                <textarea rows={3} className="field mt-1 resize-none text-[16px] text-ink" placeholder="예) 어머니 칠순에 드릴 밥그릇, 손이 작으세요." value={memo} onChange={(e) => setMemo(e.target.value)} />
              </label>
            </>
          )}
          {step === 2 && (
            <>
              <Choices title="칠 빛깔" items={COLORS} value={color} set={setColor} cols="sm:grid-cols-3" />
              <div className="mt-8 grid grid-cols-3 gap-3">
                {[["#1a120d", "흑칠"], ["#8e2a1e", "주칠"], ["linear-gradient(100deg,#a8713d,#7c4f2a 60%,#a8713d)", "투명칠"]].map(([bg, l]) => (
                  <div key={l}>
                    <div className="aspect-[3/2]" style={{ background: bg }} />
                    <p className="mt-1.5 text-[13px] text-ink3">{l}</p>
                  </div>
                ))}
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <h2 className="head text-[26px]">어디로 연락드릴까요</h2>
              <div className="mt-6 space-y-6">
                <label className="block text-[14px] text-ink2">이름<input className="field text-[17px] text-ink" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
                <label className="block text-[14px] text-ink2">휴대전화<input className="field num text-[17px] text-ink" inputMode="tel" placeholder="010-0000-0000" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" /></label>
              </div>
              <div className="mt-8 bg-paper2 p-5 text-[14px] text-ink2">
                <p><span className="text-ink">{kind}</span>, {use}, {color}</p>
                <p className="mt-1">지금 의뢰하시면 2027년 자리로 받습니다. 상담 뒤에 마음이 바뀌면 그대로 취소됩니다.</p>
              </div>
            </>
          )}
        </div>
        <div className="mt-12 flex items-center gap-4">
          {step > 0 && <button className="btn-line" onClick={() => setStep(step - 1)}>이전</button>}
          <button className="btn" disabled={!ok} onClick={next}>{step < 3 ? "다음" : "의뢰 보내기"}</button>
        </div>
      </div>
    </div>
  );
}

function Choices({ title, items, value, set, cols }: { title: string; items: string[]; value: string; set: (v: string) => void; cols: string }) {
  return (
    <>
      <h2 className="head text-[26px]">{title}</h2>
      <div className={"mt-6 grid grid-cols-2 gap-2 " + cols}>
        {items.map((x) => (
          <button key={x} className="choice text-[15px]" aria-pressed={value === x} onClick={() => set(x)}>{x}</button>
        ))}
      </div>
    </>
  );
}

/* ───────── 진행 확인 ───────── */
const STATUS = { consult: "상담 중", wood: "나무 고르는 중", coating: "칠하는 중", done: "완성" } as const;

function Track({ code }: { code?: string }) {
  const { orders, go } = useC();
  const [q, setQ] = useState(code ?? "");
  const o = orders.find((x) => x.code === (code ?? "").toUpperCase());
  if (!o)
    return (
      <div className="mx-auto max-w-[640px] px-5 py-24 md:px-10">
        <h1 className="head text-[38px] leading-tight">의뢰한 작품 진행 보기</h1>
        <p className="mt-4 text-ink2">의뢰 번호를 넣으면 지금 몇 번째 칠을 지나고 있는지, 칠방에서 남긴 기록을 볼 수 있습니다.</p>
        <form className="mt-10 flex gap-3" onSubmit={(e) => (e.preventDefault(), orders.some((x) => x.code === q.trim().toUpperCase()) ? go(`track/${q.trim().toUpperCase()}`) : toast("그 번호로 받은 의뢰가 없습니다. 번호를 다시 확인해 주세요."))}>
          <input className="field num flex-1 text-[18px]" placeholder="HD-26-000" value={q} onChange={(e) => setQ(e.target.value)} aria-label="의뢰 번호" />
          <button className="btn">보기</button>
        </form>
        {code && <p className="mt-4 text-[14px] text-ink2">{code} 번호로 받은 의뢰가 없습니다.</p>}
        <p className="mt-8 text-[14px] text-ink3">
          예시로 <button className="link" onClick={() => go("track/HD-26-007")}>HD-26-007</button> 을 열어 보세요.
        </p>
      </div>
    );
  const s = stageOf(Math.round((o.coats / o.target) * TOTAL_COATS));
  const pct = Math.round((o.coats / o.target) * 100);
  return (
    <div className="mx-auto max-w-[1320px] px-5 pt-10 pb-24 md:px-10 md:pt-14">
      <p className="num text-[14px] text-ink2">{o.code}</p>
      <h1 className="head mt-1 text-[36px] leading-tight md:text-[44px]">{o.name} 님의 {o.kind}</h1>
      <div className="mt-12 grid gap-12 md:grid-cols-12">
        <div className="md:col-span-4">
          <div className="max-w-[260px]"><Strata coats={Math.round((o.coats / o.target) * TOTAL_COATS)} height={360} /></div>
        </div>
        <div className="md:col-span-7 md:col-start-6">
          <p className="text-[14px] text-ink2">{STATUS[o.status]}</p>
          <p className="head mt-1 flex items-baseline gap-3">
            <span className="num text-[72px] leading-none font-light">{o.coats}</span>
            <span className="text-[18px]">/ {o.target}번째 칠</span>
          </p>
          <div className="mt-5 h-[3px] bg-line"><div className="h-full bg-ink" style={{ width: `${pct}%` }} /></div>
          <dl className="mt-8 grid grid-cols-[110px_1fr] gap-y-3 text-[15px]">
            <dt className="text-ink3">지금 단계</dt><dd>{o.status === "coating" ? s.ko : STATUS[o.status]}</dd>
            <dt className="text-ink3">칠</dt><dd>{o.color}</dd>
            <dt className="text-ink3">완성 예상</dt><dd>{ym(o.due)} 무렵</dd>
          </dl>
          <h2 className="head mt-14 text-[22px]">칠방 기록</h2>
          {o.logs.length === 0 ? (
            <p className="mt-4 text-ink2">아직 칠을 시작하지 않았습니다. 상담과 나무 고르기가 끝나면 첫 기록이 올라옵니다.</p>
          ) : (
            <ol className="mt-5 border-l border-line">
              {o.logs.slice(0, 8).map((l) => (
                <li key={l.coat + l.date} className="relative pb-6 pl-6">
                  <span className="absolute top-[10px] -left-[4px] h-[7px] w-[7px]" style={{ background: layerColor(Math.min(33, Math.round((l.coat / o.target) * 33)) || 1) }} />
                  <p className="num text-[13px] text-ink3">{dl(l.date)} · {l.coat}번째</p>
                  <p className="mt-0.5 text-[15px]">{l.text}</p>
                </li>
              ))}
              {o.logs.length > 8 && <li className="pl-6 text-[14px] text-ink3">그전 기록 {o.logs.length - 8}개</li>}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}

/* ───────── 배우기 ───────── */
function Learn({ course }: { course?: string }) {
  const { bookings, setBookings } = useC();
  const [cid, setCid] = useState(course && COURSES.some((c) => c.id === course) ? course : "one");
  const c = COURSES.find((x) => x.id === cid)!;
  const [date, setDate] = useState(c.dates[0]);
  const [people, setPeople] = useState(1);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  useEffect(() => (setDate(c.dates[0]), setPeople(1)), [cid]);
  const used = (dt: string) => c.id === "jeonsu" ? 0 : bookings.filter((b) => b.course === c.id && b.date === dt).reduce((a, b) => a + b.people, 0);
  const left = c.seats - used(date);
  const jeonsu = c.id === "jeonsu";
  const submit = () => {
    setBookings((p) => [{ id: "b" + Date.now(), course: c.id, date, name, phone, people, created: TODAY, note }, ...p]);
    toast(jeonsu ? "지원서를 받았습니다. 면담 날짜를 문자로 알려 드립니다." : `${dl(date)} ${c.ko} 신청을 받았습니다.`);
    setName(""), setPhone(""), setNote("");
  };
  return (
    <div className="mx-auto grid max-w-[1320px] gap-12 px-5 pt-10 pb-24 md:grid-cols-12 md:px-10 md:pt-16">
      <div className="md:col-span-5">
        <h1 className="head text-[38px] leading-tight md:text-[44px]">칠방에서 배우기</h1>
        <div className="mt-8 flex flex-col">
          {COURSES.map((x) => (
            <button key={x.id} onClick={() => setCid(x.id)} aria-pressed={x.id === cid} className={"border-t border-line py-5 text-left last:border-b " + (x.id === cid ? "" : "text-ink3 hover:text-ink2")}>
              <span className="head block text-[21px]">{x.ko}</span>
              <span className="mt-0.5 block text-[14px]">{x.length}</span>
            </button>
          ))}
        </div>
        <img src={classImg} alt="작업대에서 쟁반을 가는 수강생들의 손" className="mt-10 hidden aspect-[5/4] w-full object-cover md:block" />
      </div>
      <div className="md:col-span-6 md:col-start-7">
        <div key={cid} className="sheet-in">
          <p className="text-ink2">{c.body}</p>
          <p className="head num mt-4 text-[22px]">{c.price ? won(c.price) : "수업료 없음, 재료비만 받습니다"}</p>
          <h2 className="mt-10 text-[14px] text-ink2">{jeonsu ? "면담 날짜" : "날짜"}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {c.dates.map((dt) => {
              const l = c.seats - used(dt);
              return (
                <button key={dt} className="choice num min-w-[112px] text-[15px]" aria-pressed={dt === date} onClick={() => setDate(dt)} disabled={l <= 0}>
                  {dl(dt)}
                  <span className="block text-[12px] opacity-70">{l > 0 ? (jeonsu ? "모집 중" : `${l}자리`) : "마감"}</span>
                </button>
              );
            })}
          </div>
          {!jeonsu && (
            <div className="mt-8 flex items-center gap-4 text-[15px]">
              <span className="text-ink2">인원</span>
              <button className="choice h-10 w-10 !p-0 text-center" onClick={() => setPeople(Math.max(1, people - 1))} aria-label="한 명 줄이기">−</button>
              <span className="num w-6 text-center">{people}</span>
              <button className="choice h-10 w-10 !p-0 text-center" onClick={() => setPeople(Math.min(left, people + 1))} aria-label="한 명 늘리기">+</button>
            </div>
          )}
          <div className="mt-8 space-y-6">
            <label className="block text-[14px] text-ink2">이름<input className="field text-[17px] text-ink" value={name} onChange={(e) => setName(e.target.value)} /></label>
            <label className="block text-[14px] text-ink2">휴대전화<input className="field num text-[17px] text-ink" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
            {jeonsu && <label className="block text-[14px] text-ink2">해 온 일과 지원하는 까닭<textarea rows={4} className="field resize-none text-[16px] text-ink" value={note} onChange={(e) => setNote(e.target.value)} /></label>}
          </div>
          <button className="btn mt-10 w-full sm:w-auto" disabled={!name || phone.replace(/\D/g, "").length < 9 || left < people || (jeonsu && note.length < 10)} onClick={submit}>
            {jeonsu ? "전수생 지원하기" : `${people}명 신청하기`}
          </button>
          {!jeonsu && <p className="mt-3 text-[13px] text-ink3">옻이 피부에 닿으면 가려울 수 있습니다. 앞치마와 장갑은 칠방에서 드립니다.</p>}
        </div>
      </div>
    </div>
  );
}

/* ───────── 공방 관리 ───────── */
function Admin({ tab, reset }: { tab: string; reset: () => void }) {
  const { orders, bookings } = useC();
  const tabs: [string, string, number][] = [
    ["orders", "주문 제작", orders.filter((o) => o.status !== "done").length],
    ["class", "수업 신청", bookings.length],
  ];
  return (
    <div className="min-h-svh bg-[#ecebe7]">
      <header className="border-b border-line bg-paper">
        <div className="flex h-14 items-center gap-8 px-5 md:px-8">
          <a href="#/admin" className="head text-[17px] font-semibold">해담칠방 <span className="font-normal text-ink3">관리</span></a>
          <nav className="flex gap-6 text-[14px]">
            {tabs.map(([k, l, n]) => (
              <a key={k} href={`#/admin/${k}`} className={"flex h-14 items-center gap-1.5 border-b-2 " + (tab === k ? "border-ink text-ink" : "border-transparent text-ink2 hover:text-ink")}>
                {l}<span className="num text-[12px] text-ink3">{n}</span>
              </a>
            ))}
          </nav>
          <button onClick={reset} className="ml-auto text-[13px] text-ink3 hover:text-ink">처음 데이터로</button>
        </div>
      </header>
      {tab === "class" ? <AdminClass /> : <AdminOrders />}
    </div>
  );
}

function AdminOrders() {
  const { orders, setOrders } = useC();
  const [sel, setSel] = useState((orders.find((x) => x.status === "coating") ?? orders[0])?.code);
  const [text, setText] = useState("");
  const o = orders.find((x) => x.code === sel) ?? orders[0];
  const groups = (Object.keys(STATUS) as Order["status"][]).map((k) => [k, orders.filter((x) => x.status === k)] as const);
  const shelf = orders.filter((x) => x.status === "coating").length;
  const upd = (f: (x: Order) => Order) => setOrders((p) => p.map((x) => (x.code === o.code ? f(x) : x)));
  const addCoat = () => {
    upd((x) => {
      const c = Math.min(x.target, x.coats + 1);
      const s = stageOf(Math.round((c / x.target) * TOTAL_COATS));
      return { ...x, coats: c, status: c >= x.target ? "done" : "coating", logs: [{ date: TODAY, coat: c, text: text.trim() || `${s.ko} ${c}번째 칠을 마쳤습니다.` }, ...x.logs] };
    });
    toast(`${o.code} ${o.coats + 1}번째 칠을 기록했습니다. 의뢰인 진행 화면에 바로 보입니다.`);
    setText("");
  };
  const lastDays = o?.logs[0] ? Math.round((parse(TODAY).getTime() - parse(o.logs[0].date).getTime()) / 864e5) : null;
  return (
    <div className="grid gap-px md:grid-cols-[minmax(320px,400px)_1fr]">
      <aside className="bg-paper md:min-h-[calc(100svh-3.5rem)]">
        <div className="flex items-baseline justify-between border-b border-line px-5 py-4">
          <p className="text-[14px] text-ink2">칠방 선반</p>
          <p className="num text-[14px]">칠하는 중 {shelf} / 선반 6칸</p>
        </div>
        {groups.map(([k, list]) =>
          list.length ? (
            <div key={k}>
              <p className="px-5 pt-5 pb-2 text-[12px] text-ink3">{STATUS[k]} {list.length}</p>
              {list.map((x) => (
                <button key={x.code} onClick={() => setSel(x.code)} aria-pressed={x.code === o.code} className={"flex w-full items-center gap-4 px-5 py-3 text-left " + (x.code === o.code ? "bg-[#ecebe7]" : "hover:bg-[#ecebe7]/60")}>
                  <span className="h-9 w-2 shrink-0" style={{ background: x.coats ? layerColor(Math.max(1, Math.round((x.coats / x.target) * 33))) : "#c9a77c" }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px]">{x.name} <span className="text-ink2">{x.kind}</span></span>
                    <span className="num block text-[12px] text-ink3">{x.code}</span>
                  </span>
                  <span className="num text-[13px] text-ink2">{x.status === "coating" || x.status === "done" ? `${x.coats}/${x.target}` : ""}</span>
                </button>
              ))}
            </div>
          ) : null,
        )}
      </aside>
      {o && (
        <section className="bg-paper px-5 py-8 md:px-10">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="num text-[13px] text-ink3">{o.code} · 받은 날 {dl(o.created)}</p>
              <h1 className="head mt-1 text-[28px]">{o.name} 님 {o.kind}</h1>
              <p className="mt-1 text-[14px] text-ink2">{o.use}, {o.color}, 연락처 <span className="num">{o.phone}</span></p>
            </div>
            <a href={`#/track/${o.code}`} className="link text-[14px] text-ink2">의뢰인이 보는 화면</a>
          </div>
          {o.memo && <p className="mt-5 max-w-[60ch] border-l-2 border-line pl-4 text-[15px] text-ink2">{o.memo}</p>}
          <div className="mt-8 flex flex-wrap gap-2">
            {(Object.keys(STATUS) as Order["status"][]).map((k) => (
              <button key={k} className="choice !py-2 text-[14px]" aria-pressed={o.status === k} onClick={() => (upd((x) => ({ ...x, status: k })), toast(`${o.code}을(를) '${STATUS[k]}'(으)로 바꿨습니다.`))}>{STATUS[k]}</button>
            ))}
          </div>
          <div className="mt-10 grid gap-10 lg:grid-cols-[180px_1fr]">
            <div className="w-[140px] lg:w-full"><Strata coats={Math.round((o.coats / o.target) * TOTAL_COATS)} height={260} /></div>
            <div>
              <p className="head flex items-baseline gap-2"><span className="num text-[48px] leading-none font-light">{o.coats}</span><span>/ {o.target}번째 칠</span></p>
              <p className="mt-2 text-[14px] text-ink2">
                완성 예상 {ym(o.due)}
                {lastDays !== null && <> · 마지막 칠 {lastDays === 0 ? "오늘" : `${lastDays}일 전`}</>}
              </p>
              {o.status !== "done" && o.status !== "consult" && (
                <div className="mt-6 bg-[#ecebe7] p-5">
                  <label className="block text-[14px] text-ink2">
                    오늘 칠 기록 (의뢰인에게 보입니다)
                    <textarea rows={2} className="field resize-none text-[15px] text-ink" placeholder={`${stageOf(Math.round(((o.coats + 1) / o.target) * TOTAL_COATS)).ko} ${o.coats + 1}번째 칠을 마쳤습니다.`} value={text} onChange={(e) => setText(e.target.value)} />
                  </label>
                  <button className="btn mt-4" onClick={addCoat}>{o.coats + 1}번째 칠 기록하기</button>
                </div>
              )}
              {o.status === "consult" && <p className="mt-6 text-[14px] text-ink2">상담을 마치면 '나무 고르는 중'으로 바꿔 주세요. 의뢰인 화면에도 같은 단계가 보입니다.</p>}
              <ol className="mt-8 space-y-2 text-[14px]">
                {o.logs.slice(0, 6).map((l) => (
                  <li key={l.coat + l.date} className="flex gap-4"><span className="num w-20 shrink-0 text-ink3">{dl(l.date)}</span><span>{l.text}</span></li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function AdminClass() {
  const { bookings } = useC();
  const rows = useMemo(
    () => COURSES.flatMap((c) => c.dates.map((dt) => ({ c, dt, list: bookings.filter((b) => b.course === c.id && b.date === dt) }))).filter((r) => r.list.length || r.c.id !== "jeonsu"),
    [bookings],
  );
  return (
    <div className="mx-auto max-w-[1100px] px-5 py-8 md:px-8">
      <div className="space-y-px">
        {rows.map(({ c, dt, list }) => {
          const n = list.reduce((a, b) => a + b.people, 0);
          return (
            <section key={c.id + dt} className="bg-paper p-5 md:p-6">
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h2 className="head text-[19px]">{c.ko}</h2>
                <span className="num text-[14px] text-ink2">{dl(dt)}</span>
                <span className="num ml-auto text-[14px]">{c.id === "jeonsu" ? `지원 ${list.length}명` : `${n} / ${c.seats}명`}</span>
              </div>
              {c.id !== "jeonsu" && <div className="mt-3 h-[3px] bg-line"><div className="h-full bg-ink" style={{ width: `${(n / c.seats) * 100}%` }} /></div>}
              {list.length ? (
                <table className="mt-4 w-full text-left text-[14px]">
                  <tbody>
                    {list.map((b) => (
                      <tr key={b.id} className="border-t border-line/70">
                        <td className="py-2.5 pr-4">{b.name}</td>
                        <td className="num py-2.5 pr-4 text-ink2">{b.phone}</td>
                        <td className="num py-2.5 pr-4">{c.id === "jeonsu" ? "" : `${b.people}명`}</td>
                        <td className="hidden py-2.5 text-ink2 md:table-cell">{b.note}</td>
                        <td className="num py-2.5 text-right text-ink3">{dl(b.created)} 신청</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="mt-3 text-[14px] text-ink3">아직 신청이 없습니다.</p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
