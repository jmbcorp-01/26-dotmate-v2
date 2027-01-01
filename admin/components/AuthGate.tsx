"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AuthError,
  DEV_FAKE_AUTH,
  answerMfa,
  loadSession,
  otpauthUri,
  setNewPassword,
  signIn,
  signOut,
  verifyMfaSetup,
  type Session,
  type Step,
} from "@/lib/auth";

function QrCode({ text }: { text: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let live = true;
    import("qrcode")
      .then((q) => q.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M" }))
      .then((out) => live && setSvg(out))
      .catch(() => live && setSvg(""));
    return () => {
      live = false;
    };
  }, [text]);
  if (!svg) return null;
  // qrcode 라이브러리가 만든 SVG 문자열이라 외부 입력이 섞이지 않습니다.
  return <div className="qr" role="img" aria-label="인증 앱 등록용 QR 코드" dangerouslySetInnerHTML={{ __html: svg }} />;
}

// 메뉴: 대시보드 아래에 하는 일별로 묶었습니다(영업 발굴 → 영업 관리 → 등록·설정).
const NAV: { label: string; items: { href: string; label: string }[] }[] = [
  {
    label: "영업 발굴",
    items: [
      { href: "/demand/", label: "수요 신호" },
      { href: "/bids/", label: "입찰" },
      { href: "/outreach/", label: "홍보 대상" },
      { href: "/partners/", label: "소개 파트너" },
      { href: "/prospects/", label: "타겟 DB" },
    ],
  },
  {
    label: "영업 관리",
    items: [
      { href: "/leads/", label: "받은 문의" },
      { href: "/pipeline/", label: "영업 파이프라인" },
      { href: "/companies/", label: "타겟 기업" },
      { href: "/proposals/", label: "제안서" },
      { href: "/portfolio/", label: "포트폴리오" },
      { href: "/quotes/", label: "견적서" },
    ],
  },
  {
    label: "콘텐츠",
    items: [
      { href: "/broadcast/", label: "방송" },
      { href: "/youtube/", label: "유튜브" },
    ],
  },
  {
    label: "등록·설정",
    items: [
      { href: "/inquiry/", label: "문의 등록" },
      { href: "/import/", label: "일괄 등록" },
      { href: "/settings/", label: "견적 설정" },
    ],
  },
];

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [closed, setClosed] = useState<string[]>([]);
  const [mobile, setMobile] = useState(false);
  const path = usePathname();
  useEffect(() => {
    try {
      setClosed(JSON.parse(localStorage.getItem("dotmate-nav-closed") || "[]"));
    } catch {}
    setMobile(window.matchMedia("(max-width: 860px)").matches);
  }, []);
  // 휴대폰 드롭다운은 다른 화면으로 가면 닫습니다.
  useEffect(() => {
    if (window.matchMedia("(max-width: 860px)").matches) document.querySelectorAll<HTMLDetailsElement>(".nav-group[open]").forEach((d) => d.removeAttribute("open"));
  }, [path]);

  useEffect(() => {
    setSession(loadSession());
    const out = () => setSession(null);
    window.addEventListener("dotmate-signed-out", out);
    return () => window.removeEventListener("dotmate-signed-out", out);
  }, []);

  // 고객용 문서 링크는 로그인 없이 보여줍니다.
  if (["/p", "/q", "/u", "/r", "/m"].some((x) => path === x || path?.startsWith(`${x}/`))) return <>{children}</>;
  if (session === undefined) return null;
  if (!session) return <Login onDone={setSession} />;

  // 접어 둔 묶음은 브라우저에 기억합니다. 지금 보고 있는 화면이 든 묶음은 늘 펼칩니다.
  const toggle = (label: string, el: HTMLDetailsElement) => {
    if (mobile) {
      // 휴대폰: 한 번에 한 묶음만 펼치는 드롭다운
      document.querySelectorAll<HTMLDetailsElement>(".nav-group[open]").forEach((d) => d !== el && d.removeAttribute("open"));
      el.toggleAttribute("open");
      return;
    }
    const next = el.open ? [...closed, label] : closed.filter((x) => x !== label);
    setClosed(next);
    el.open = !el.open;
    try {
      localStorage.setItem("dotmate-nav-closed", JSON.stringify(next));
    } catch {}
  };
  const current = (href: string) => (href === "/" ? path === "/" : path.startsWith(href) || (href === "/companies/" && path.startsWith("/company")) || (href === "/proposals/" && path.startsWith("/proposal")) || (href === "/quotes/" && path.startsWith("/quote")));

  return (
    <div className="app">
      <aside className="side">
        <div className="brand">
          <i aria-hidden /> 닷메이트 영업
        </div>
        <nav className="nav" aria-label="관리자 메뉴">
          <Link href="/" aria-current={current("/") ? "page" : undefined}>
            대시보드
          </Link>
          {NAV.map((g) => {
            const here = g.items.some((n) => current(n.href));
            return (
              <details key={g.label} className="nav-group" open={!mobile && (here || !closed.includes(g.label))}>
                <summary
                  className={here ? "here" : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    toggle(g.label, e.currentTarget.parentElement as HTMLDetailsElement);
                  }}
                >
                  {g.label}
                </summary>
                <div className="nav-sub">
                  {g.items.map((n) => (
                    <Link key={n.href} href={n.href} aria-current={current(n.href) ? "page" : undefined}>
                      {n.label}
                    </Link>
                  ))}
                </div>
              </details>
            );
          })}
        </nav>
        <div className="side-foot">
          <div>{session.email}</div>
          {!DEV_FAKE_AUTH && (
            <button
              className="btn ghost small"
              style={{ marginTop: 8 }}
              onClick={() => {
                signOut();
                setSession(null);
              }}
            >
              로그아웃
            </button>
          )}
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}

function Login({ onDone }: { onDone: (s: Session) => void }) {
  const [step, setStep] = useState<Step | null>(null);
  const [email, setEmail] = useState("");
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(fn: () => Promise<Step>) {
    setBusy(true);
    setError("");
    try {
      const next = await fn();
      setValue("");
      if (next.kind === "done") onDone(next.session);
      else setStep(next);
    } catch (e) {
      setError(e instanceof AuthError ? e.message : "로그인 서버에 연결하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!step) return run(() => signIn(email.trim(), value));
    if (step.kind === "newPassword") return run(() => setNewPassword(step, value));
    if (step.kind === "mfaSetup") return run(() => verifyMfaSetup(step, value.replace(/\s/g, "")));
    if (step.kind === "mfa") return run(() => answerMfa(step, value.replace(/\s/g, "")));
  }

  return (
    <div className="login">
      <form className="card" onSubmit={submit}>
        <div className="brand" style={{ padding: 0 }}>
          <i aria-hidden /> 닷메이트 영업 관리
        </div>
        {!step && (
          <>
            <label className="field">
              이메일
              <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="field">
              비밀번호
              <input type="password" autoComplete="current-password" required value={value} onChange={(e) => setValue(e.target.value)} />
            </label>
          </>
        )}
        {step?.kind === "newPassword" && (
          <>
            <p>처음 로그인하셨습니다. 앞으로 쓸 비밀번호를 정해 주세요.</p>
            <label className="field">
              새 비밀번호 (12자 이상, 영문 소문자와 숫자 포함)
              <input type="password" autoComplete="new-password" minLength={12} required value={value} onChange={(e) => setValue(e.target.value)} />
            </label>
          </>
        )}
        {step?.kind === "mfaSetup" && (
          <>
            <p>
              2단계 인증을 등록합니다. 휴대폰의 Google Authenticator 같은 인증 앱에서 + 버튼을 누르고 아래 QR 코드를 스캔한 뒤, 앱에 뜨는 6자리
              숫자를 입력해 주세요.
            </p>
            <QrCode text={otpauthUri(step.email, step.secret)} />
            <p className="small muted">스캔이 안 되면 앱에서 &quot;설정 키 입력&quot;을 고르고 아래 키를 넣으세요.</p>
            <div className="secret">{step.secret}</div>
            <a className="small muted" href={otpauthUri(step.email, step.secret)}>
              휴대폰에서 보고 있다면 여기를 눌러 인증 앱에 바로 추가
            </a>
            <label className="field">
              인증 앱의 6자리 숫자
              <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" required value={value} onChange={(e) => setValue(e.target.value)} />
            </label>
          </>
        )}
        {step?.kind === "mfa" && (
          <label className="field">
            인증 앱의 6자리 숫자
            <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" required autoFocus value={value} onChange={(e) => setValue(e.target.value)} />
          </label>
        )}
        {error && <p className="notice">{error}</p>}
        <button className="btn" disabled={busy}>
          {busy ? "확인 중..." : step ? "다음" : "로그인"}
        </button>
        {step && (
          <button type="button" className="btn ghost" onClick={() => setStep(null)}>
            처음부터 다시
          </button>
        )}
      </form>
    </div>
  );
}
