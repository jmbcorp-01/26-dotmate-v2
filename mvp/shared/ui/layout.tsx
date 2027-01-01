import * as React from "react";
import { RotateCcw, type LucideIcon } from "lucide-react";
import { Toaster } from "sonner";
import { cn } from "./cn";
import { Logo, type MarkId } from "./logo";

export const Wrap = ({ children, className, id }: { children: React.ReactNode; className?: string; id?: string }) => (
  <div id={id} className={cn("mx-auto max-w-6xl px-5", className)}>
    {children}
  </div>
);

export const Toast = () => <Toaster position="top-center" toastOptions={{ style: { fontFamily: "inherit" } }} />;

export const CardHead = ({ title, right, sub }: { title: React.ReactNode; right?: React.ReactNode; sub?: React.ReactNode }) => (
  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-5 py-3.5">
    <b className="text-[15px]">{title}</b>
    {sub && <span className="text-[13px] text-muted-foreground">{sub}</span>}
    <div className="ml-auto">{right}</div>
  </div>
);

export type NavItem = { id: string; label: string; icon: LucideIcon; badge?: number };

// 관리자 화면 공통 틀: 왼쪽 메뉴 + 위 제목줄
export function AdminShell({
  brand,
  sub,
  mark,
  logo,
  nav,
  active,
  base,
  onReset,
  title,
  actions,
  side,
  children,
  dark,
}: {
  brand: string;
  sub: string;
  mark?: React.ReactNode;
  logo?: MarkId;
  nav: NavItem[];
  active: string;
  base: string;
  onReset?: () => void;
  title: React.ReactNode;
  actions?: React.ReactNode;
  side?: React.ReactNode;
  children: React.ReactNode;
  dark?: boolean;
}) {
  return (
    <div className="min-h-dvh bg-[#f7f8fa] md:grid md:grid-cols-[232px_minmax(0,1fr)]">
      <aside className={cn("flex flex-col border-r md:sticky md:top-0 md:h-dvh", dark ? "border-transparent bg-primary text-white" : "bg-white")}>
        <div className="flex items-center gap-2.5 px-5 py-5">
          {logo ? (
            <>
              <Logo v={logo} label={brand} className={dark ? "text-white" : undefined} />
              <b className="text-[15px]">{sub}</b>
            </>
          ) : (
            <>
              {mark ?? <span className={cn("grid size-8 place-items-center rounded-[9px] text-[15px] font-bold", dark ? "bg-white text-primary" : "bg-primary text-white")}>{brand[0]}</span>}
              <div className="leading-tight">
                <b className="text-[15px]">{brand}</b>
                <p className={cn("text-xs", dark ? "text-white/60" : "text-muted-foreground")}>{sub}</p>
              </div>
            </>
          )}
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:block md:space-y-0.5 md:pb-0">
          {nav.map((n) => {
            const on = active === n.id;
            return (
              <a
                key={n.id}
                href={`#/${base}${n.id}`}
                className={cn(
                  "flex shrink-0 items-center gap-2.5 rounded-[9px] px-3 py-2 text-[14px] font-semibold",
                  dark ? (on ? "bg-white/12 text-white" : "text-white/65 hover:text-white") : on ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <n.icon className="size-4" />
                <span className="flex-1">{n.label}</span>
                {!!n.badge && <span className={cn("rounded-full px-1.5 text-[11px] leading-[18px] tabular-nums", dark ? "bg-white text-primary" : "bg-accent text-white")}>{n.badge}</span>}
              </a>
            );
          })}
        </nav>
        <div className={cn("mt-auto hidden px-5 py-4 md:block", !dark && "border-t")}>
          {side}
          {onReset && (
            <button onClick={onReset} className={cn("mt-3 flex cursor-pointer items-center gap-1.5 text-xs", dark ? "text-white/60 hover:text-white" : "text-muted-foreground hover:text-foreground")}>
              <RotateCcw className="size-3" /> 데이터 초기화
            </button>
          )}
        </div>
      </aside>
      <main className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-white/90 px-5 backdrop-blur md:px-8">
          <h1 className="text-[18px] font-bold">{title}</h1>
          <div className="ml-auto flex items-center gap-2">{actions}</div>
        </header>
        <div className="p-5 md:p-8">{children}</div>
      </main>
    </div>
  );
}

export function Stat({ label, value, sub, onClick, alert }: { label: string; value: React.ReactNode; sub?: React.ReactNode; onClick?: () => void; alert?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className="cursor-pointer rounded-[var(--radius)] border bg-card p-5 text-left transition-colors hover:border-foreground/25 disabled:cursor-default disabled:hover:border-border"
    >
      <p className="text-[13px] font-semibold text-muted-foreground">{label}</p>
      <p className={cn("mt-2 text-[26px] font-bold tracking-tight tabular-nums", alert && "text-destructive")}>{value}</p>
      {sub && <p className="mt-1 text-[13px] text-muted-foreground">{sub}</p>}
    </button>
  );
}

export const TH = ({ children, r, className }: { children?: React.ReactNode; r?: boolean; className?: string }) => (
  <th className={cn("px-3 py-2.5 font-semibold first:pl-5 last:pr-5", r && "text-right", className)}>{children}</th>
);
export const TD = ({ children, r, className, colSpan }: { children?: React.ReactNode; r?: boolean; className?: string; colSpan?: number }) => (
  <td colSpan={colSpan} className={cn("px-3 py-3 first:pl-5 last:pr-5", r && "text-right tabular-nums", className)}>
    {children}
  </td>
);
export const THead = ({ children }: { children: React.ReactNode }) => (
  <thead className="border-b bg-muted/40 text-left text-[12px] text-muted-foreground">
    <tr>{children}</tr>
  </thead>
);

// 가로 스크롤 날짜 칩
export function DateChips({ days, value, onChange, sub, disabled }: { days: Date[]; value: string; onChange: (v: string) => void; sub?: (d: Date) => React.ReactNode; disabled?: (d: Date) => boolean }) {
  const W = ["일", "월", "화", "수", "목", "금", "토"];
  const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return (
    <div className="scroll-x -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="radiogroup">
      {days.map((d) => {
        const ds = ymd(d);
        const on = value === ds;
        return (
          <button
            key={ds}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled?.(d)}
            onClick={() => onChange(ds)}
            className={cn(
              "flex w-[58px] shrink-0 cursor-pointer flex-col items-center rounded-[12px] border py-2 transition-colors disabled:cursor-not-allowed disabled:opacity-35",
              on ? "border-primary bg-primary text-white" : "bg-card hover:border-foreground/30",
            )}
          >
            <span className={cn("text-[11px] font-semibold", on ? "text-white/75" : d.getDay() === 0 ? "text-red-600" : "text-muted-foreground")}>{W[d.getDay()]}</span>
            <span className="text-[15px] font-bold tabular-nums">
              {d.getMonth() + 1}.{d.getDate()}
            </span>
            {sub && <span className={cn("text-[10px]", on ? "text-white/75" : "text-muted-foreground")}>{sub(d)}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: { v: T; label: React.ReactNode }[]; className?: string }) {
  return (
    <div className={cn("flex rounded-[10px] bg-muted p-1", className)}>
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          onClick={() => onChange(o.v)}
          className={cn("h-8 flex-1 cursor-pointer rounded-[7px] px-3 text-[13px] font-semibold whitespace-nowrap", value === o.v ? "bg-white text-foreground shadow-sm" : "text-muted-foreground")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const selectCls = "h-10 rounded-[10px] border border-input bg-card px-2.5 text-[14px] outline-none focus-visible:border-ring";
