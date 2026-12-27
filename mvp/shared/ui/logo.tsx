import * as React from "react";
import { cn } from "./cn";

// 서비스마다 다른 로고 심볼(글자 없이 기호만). 포트폴리오 캡처에서는 data-logo 를 흐리게 처리합니다.
const MARKS = {
  stack: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <rect x="11" y="11" width="18" height="18" rx="5" opacity=".5" />
    </>
  ),
  ring: <path fillRule="evenodd" d="M16 2a14 14 0 1 1 0 28 14 14 0 0 1 0-28Zm0 8a6 6 0 1 0 0 12 6 6 0 0 0 0-12Zm0 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z" />,
  bars: (
    <>
      <rect x="3" y="19" width="8" height="10" rx="2.5" />
      <rect x="12" y="11" width="8" height="18" rx="2.5" opacity=".75" />
      <rect x="21" y="3" width="8" height="26" rx="2.5" opacity=".5" />
    </>
  ),
  crescent: <path d="M19 3a13 13 0 1 0 10 21A11 11 0 0 1 19 3Z" />,
  arch: <path d="M4 29V15a12 12 0 0 1 24 0v14h-7V15a5 5 0 0 0-10 0v14Z" />,
  peak: (
    <>
      <path d="M2 27 13 8l11 19Z" />
      <path d="M17 27 23 16l7 11Z" opacity=".5" />
    </>
  ),
  leaf: (
    <>
      <path d="M4 28C4 14 13 5 28 4c-1 15-10 24-24 24Z" />
      <path d="M7 25 20 12" stroke="var(--logo-cut, #fff)" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </>
  ),
  sprout: (
    <>
      <rect x="15" y="14" width="2.6" height="15" rx="1.3" />
      <path d="M15 18C8 18 3 14 3 6c8 0 12 4 12 12Z" />
      <path d="M17.6 15c0-7 4-11 11.4-11 0 7-4 11-11.4 11Z" opacity=".6" />
    </>
  ),
  lotus: (
    <>
      <path d="M16 3c4.5 5 4.5 15 0 21-4.5-6-4.5-16 0-21Z" />
      <path d="M2 11c8 1 12.5 6 13 14-8-.5-12.5-6-13-14Z" opacity=".6" />
      <path d="M30 11c-8 1-12.5 6-13 14 8-.5 12.5-6 13-14Z" opacity=".6" />
    </>
  ),
  flame: <path fillRule="evenodd" d="M16 2c5 7 10 11 10 18a10 10 0 0 1-20 0c0-7 5-11 10-18Zm0 14a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Z" />,
  roof: (
    <>
      <path d="M1 15c7-1 11-5 15-11 4 6 8 10 15 11v3H1Z" />
      <rect x="7" y="20" width="18" height="9" rx="1.5" opacity=".6" />
    </>
  ),
  links: (
    <g fill="none" stroke="currentColor" strokeWidth="4">
      <circle cx="11.5" cy="16" r="8" />
      <circle cx="20.5" cy="16" r="8" opacity=".6" />
    </g>
  ),
  sun: (
    <>
      <path d="M5 25a11 11 0 0 1 22 0Z" />
      <rect x="2" y="26.5" width="28" height="3" rx="1.5" />
      <rect x="14.5" y="2" width="3" height="7" rx="1.5" opacity=".6" />
      <rect x="14.5" y="2" width="3" height="7" rx="1.5" opacity=".6" transform="rotate(-50 16 25)" />
      <rect x="14.5" y="2" width="3" height="7" rx="1.5" opacity=".6" transform="rotate(50 16 25)" />
    </>
  ),
  home: <path fillRule="evenodd" d="M16 3 2 14v15h28V14Zm0 12a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Z" />,
  quarters: (
    <>
      <path d="M16 16H3A13 13 0 0 1 16 3Z" />
      <path d="M16 16h13a13 13 0 0 1-13 13Z" />
      <path d="M17 15V3a12 12 0 0 1 12 12Z" opacity=".45" />
    </>
  ),
  frame: <path fillRule="evenodd" d="M9 3h14a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6V9a6 6 0 0 1 6-6Zm7 7a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z" />,
  bolt: (
    <>
      <path d="M4 4h11l-4 10h7L9 29l3-11H4Z" />
      <rect x="20" y="4" width="8" height="8" rx="2" opacity=".5" />
      <rect x="20" y="20" width="8" height="8" rx="2" opacity=".5" />
    </>
  ),
  basket: (
    <>
      <path d="M3 12h26l-3 15a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2Z" />
      <path d="M9 12 14 3M23 12 18 3" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity=".55" />
    </>
  ),
  spark: (
    <>
      <path d="M16 2c1 7 4 11 13 13-9 2-12 6-13 14-1-8-4-12-13-14 9-2 12-6 13-13Z" />
    </>
  ),
  board: (
    <>
      <rect x="3" y="3" width="11" height="15" rx="2.5" />
      <rect x="17" y="3" width="12" height="8" rx="2.5" opacity=".55" />
      <rect x="3" y="21" width="11" height="8" rx="2.5" opacity=".55" />
      <rect x="17" y="14" width="12" height="15" rx="2.5" />
    </>
  ),
  shield: <path fillRule="evenodd" d="M16 2 4 6.5v8.5c0 7 5 12.5 12 15 7-2.5 12-8 12-15V6.5Zm-1.5 18.5-5-5 2.2-2.2 2.8 2.8 6.3-6.3 2.2 2.2Z" />,
  gauge: (
    <>
      <path fillRule="evenodd" d="M16 3a13 13 0 0 1 13 13c0 3.6-1.5 6.9-3.9 9.2l-2.6-2.6A9.3 9.3 0 0 0 16 6.7 9.3 9.3 0 0 0 9.5 22.6l-2.6 2.6A13 13 0 0 1 16 3Z" />
      <path d="M14 18.5 21.5 10l1.4 1.3-6.4 9.4a2.7 2.7 0 1 1-2.5-2.2Z" opacity=".6" />
    </>
  ),
  pin: <path fillRule="evenodd" d="M16 2a10.5 10.5 0 0 1 10.5 10.5C26.5 20 16 30 16 30S5.5 20 5.5 12.5A10.5 10.5 0 0 1 16 2Zm0 6a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Z" />,
  chain: (
    <g fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round">
      <path d="M13.5 18.5 9.8 22.2a4.6 4.6 0 0 1-6.5-6.5l5-5a4.6 4.6 0 0 1 6.5 0" />
      <path d="M18.5 13.5l3.7-3.7a4.6 4.6 0 0 1 6.5 6.5l-5 5a4.6 4.6 0 0 1-6.5 0" opacity=".6" />
    </g>
  ),
  bridge: (
    <>
      <path d="M2 22c4-9 9-13 14-13s10 4 14 13h-4c-3-6-6.5-9-10-9s-7 3-10 9Z" />
      <rect x="2" y="24" width="28" height="3.5" rx="1.75" opacity=".55" />
    </>
  ),
  corner: <path d="M3 3h12v5H8v7H3Zm26 26H17v-5h7v-7h5Z" />,
  slit: <path fillRule="evenodd" d="M4 4h24v24H4Zm5 5v14h4V9Zm8 0v6h6V9Z" />,
  hex: <path fillRule="evenodd" d="M16 2 28 9v14l-12 7-12-7V9Zm0 8.5L10.5 13.7v6.6L16 23.5l5.5-3.2v-6.6Z" />,
} as const;

export type MarkId = keyof typeof MARKS;

export function Logo({ v, label, className }: { v: MarkId; label: string; className?: string }) {
  return (
    <span data-logo role="img" aria-label={label} className={cn("inline-grid size-8 shrink-0 text-primary", className)}>
      <svg viewBox="0 0 32 32" className="size-full" fill="currentColor" aria-hidden>
        {MARKS[v]}
      </svg>
    </span>
  );
}
