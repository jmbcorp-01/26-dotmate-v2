import type { ReactNode } from "react";
import { Search, Ticket as TicketIcon } from "lucide-react";
import type { Ctx } from "./App";
import type { Show, View } from "./data";

const W = ["일", "월", "화", "수", "목", "금", "토"];
export const mdw = (d: Date) => `${d.getMonth() + 1}.${d.getDate()} ${W[d.getDay()]}`;
export const md = (d: Date) => `${d.getMonth() + 1}.${d.getDate()}`;
export const range = (s: Show) =>
  s.from.toDateString() === s.to.toDateString() ? mdw(s.from) : `${s.from.getFullYear()}.${md(s.from)} – ${md(s.to)}`;
export const won = (n: number) => n.toLocaleString("ko-KR") + "원";
export const minPrice = (s: Show) => Math.min(...(Object.values(s.prices) as number[]));

// 로고: 무대 아치 아래 한 자리. 글자 없이 기호만 씁니다.
export function Logo({ size = 28, light = false }: { size?: number; light?: boolean }) {
  const c = light ? "#fff" : "#141414";
  return (
    <svg data-logo width={size} height={size} viewBox="0 0 32 32" aria-label="홈">
      <path d="M3 18a13 13 0 0 1 26 0h-5.5a7.5 7.5 0 0 0-15 0Z" fill={c} />
      <circle cx="16" cy="25.5" r="3.2" fill="#c63d1d" />
    </svg>
  );
}

export function Header({ ctx, active }: { ctx: Ctx; active: string }) {
  const nav = [
    { id: "home", label: "공연", to: "" },
    { id: "open", label: "오픈 일정", to: "#open" },
    { id: "my", label: "내 티켓", to: "my" },
  ];
  const ready = ctx.tickets.filter((t) => t.status !== "used").length;
  return (
    <header className="sticky top-0 z-30 bg-paper/92 backdrop-blur border-b rule">
      <div className="mx-auto max-w-[1240px] px-5 md:px-8 h-16 flex items-center gap-8">
        <button onClick={() => ctx.go("")} className="shrink-0">
          <Logo />
        </button>
        <nav className="hidden md:flex items-center gap-7 text-[15px]">
          {nav.map((n) => (
            <button
              key={n.id}
              onClick={() => {
                if (n.to.startsWith("#")) {
                  ctx.go("");
                  setTimeout(() => document.getElementById(n.to.slice(1))?.scrollIntoView({ behavior: "smooth" }), 60);
                } else ctx.go(n.to);
              }}
              className={active === n.id ? "font-semibold text-ink" : "text-ink-2 hover:text-ink"}
            >
              {n.label}
            </button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <label className="hidden lg:flex items-center gap-2 h-10 w-72 px-3.5 rounded-full bg-sheet hairline text-sm text-ink-3">
            <Search size={16} strokeWidth={1.8} />
            <input className="bg-transparent outline-none flex-1 text-ink placeholder:text-ink-3" placeholder="공연, 배우, 공연장" />
          </label>
          <button onClick={() => ctx.go("my")} className="flex items-center gap-2 h-10 pl-3 pr-4 rounded-full bg-ink text-white text-sm">
            <TicketIcon size={16} strokeWidth={1.8} />
            <span>내 티켓</span>
            <span className="num text-white/60">{ready}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-24 border-t rule">
      <div className="mx-auto max-w-[1240px] px-5 md:px-8 py-10 grid md:grid-cols-[1fr_auto] gap-6 text-[13px] text-ink-3">
        <div className="space-y-1.5">
          <Logo size={22} />
          <p className="pt-3">좌석은 가격 등급이 아니라 보이는 정도로 먼저 보여 드립니다.</p>
          <p>인기 공연은 선착순 대신 추첨으로 열고, 양도는 정가로만 합니다.</p>
        </div>
        <div className="flex gap-6 md:self-end">
          <span>이용약관</span>
          <span className="text-ink-2 font-medium">개인정보처리방침</span>
          <span>취소·환불 규정</span>
          <span>고객센터 1588-0000</span>
        </div>
      </div>
    </footer>
  );
}

// 시야 기호: 트인 시야 = 채움, 일부 가림 = 테두리, 측면 제한 = 회색
export function ViewDot({ view, size = 12 }: { view: View; size?: number }) {
  const r = size / 2 - 1;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      {view === "clear" && <circle cx={size / 2} cy={size / 2} r={r} fill="#141414" />}
      {view === "partial" && <circle cx={size / 2} cy={size / 2} r={r - 0.7} fill="#fff" stroke="#141414" strokeWidth="1.6" />}
      {view === "side" && <circle cx={size / 2} cy={size / 2} r={r} fill="#b4afa5" />}
    </svg>
  );
}

export function Tag({ children, tone = "line" }: { children: ReactNode; tone?: "line" | "red" | "ink" }) {
  const cls =
    tone === "red" ? "text-red border-red/40" : tone === "ink" ? "bg-ink text-white border-ink" : "text-ink-2 border-line";
  return <span className={`inline-flex items-center h-6 px-2 text-[12px] font-medium border rounded-[3px] ${cls}`}>{children}</span>;
}

export function Photo({ src, className = "", alt = "" }: { src: string; className?: string; alt?: string }) {
  return <img src={src} alt={alt} className={`photo w-full h-full object-cover ${className}`} />;
}
