"use client";

// 화면 오른쪽 아래에 떠 있는 상담하기 버튼. 폼이 있는 페이지에서는 숨깁니다.
// 누르면 보던 페이지를 기억해 두었다가 상담 폼에 함께 보냅니다.
// 모든 페이지에 있으므로, 홍보 메일·소개 링크의 ?src= 코드도 여기서 기억해 둡니다.
import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { saveContext } from "@/lib/start";

const HIDE = ["/start", "/diagnosis", "/privacy"];

export default function ConsultButton() {
  const pathname = usePathname() || "/";
  useEffect(() => {
    const src = new URLSearchParams(window.location.search).get("src") || "";
    if (/^[or]-[A-Za-z0-9]{10}$/.test(src)) saveContext({ src });
  }, []);
  if (HIDE.some((p) => pathname.startsWith(p))) return null;
  return (
    <Link href="/start/" className="consult-fab" onClick={() => saveContext({ page: pathname })}>
      상담하기
    </Link>
  );
}
