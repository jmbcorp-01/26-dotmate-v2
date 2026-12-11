"use client";

// 화면 오른쪽 아래에 떠 있는 상담하기 버튼과 그 아래 맨 위로 버튼.
// 상담하기는 폼이 있는 페이지에서 숨기고, 맨 위로는 한 화면 넘게 내려가면 나타납니다.
// 누르면 보던 페이지를 기억해 두었다가 상담 폼에 함께 보냅니다.
// 모든 페이지에 있으므로, 홍보 메일·소개 링크의 ?src= 코드도 여기서 기억해 둡니다.
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { saveContext } from "@/lib/start";

const HIDE = ["/start", "/diagnosis", "/privacy"];

export default function ConsultButton() {
  const pathname = usePathname() || "/";
  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > window.innerHeight * 0.8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const src = new URLSearchParams(window.location.search).get("src") || "";
    if (/^[or]-[A-Za-z0-9]{10}$/.test(src)) saveContext({ src });
  }, []);
  const hideConsult = HIDE.some((p) => pathname.startsWith(p));
  const toTop = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };
  return (
    <div className="fab-stack">
      {!hideConsult && (
        <Link href="/start/" className="consult-fab" onClick={() => saveContext({ page: pathname })}>
          상담하기
        </Link>
      )}
      <button
        type="button"
        className={showTop ? "top-fab on" : "top-fab"}
        onClick={toTop}
        aria-label="맨 위로"
        tabIndex={showTop ? 0 : -1}
        aria-hidden={!showTop}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 19V5M5 12l7-7 7 7" />
        </svg>
      </button>
    </div>
  );
}
