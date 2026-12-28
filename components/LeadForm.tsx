"use client";

// 상담하기 폼 4종(가볍게 묻기, 대표 미팅 요청, 바로 의뢰하기, AI 결과물 점검).
// 접수 주소는 무료 진단과 같은 Lambda(NEXT_PUBLIC_FORM_ENDPOINT)이고, kind로 종류를 나눕니다.
// 바로 의뢰하기는 네 단계로 나눠 한 화면에 한 가지씩만 묻습니다.
import { useEffect, useState } from "react";
import Link from "next/link";
import { privacy } from "@/lib/privacy";
import { trackLead } from "@/components/GoogleTag";
import {
  BUDGETS,
  PLACES,
  REQUEST_FEATURES,
  REQUEST_TYPES,
  REVIEW_WHAT,
  SLOTS,
  TIMELINES,
  DECIDES,
  loadContext,
  type SelfCheckResult,
  type StartKind,
} from "@/lib/start";

const ENDPOINT = process.env.NEXT_PUBLIC_FORM_ENDPOINT;
type Status = "idle" | "sending" | "done" | "error";

const DONE: Record<StartKind, { title: string; body: string }> = {
  consult: { title: "질문이 접수됐습니다.", body: "확인하는 대로 메일로 답을 드립니다." },
  meeting: { title: "미팅 요청이 접수됐습니다.", body: "대표가 직접 일정을 확인해 연락드립니다." },
  request: { title: "요구사항이 접수됐습니다.", body: "내용을 보고 MVP 범위를 정리해 연락드립니다. 범위를 정한 때부터 24시간 안에(주말·공휴일 제외) MVP 링크를 보내 드립니다." },
  review: { title: "점검 요청이 접수됐습니다.", body: "자료를 먼저 살펴본 뒤 연락드립니다." },
};

export const errorMessage = (code?: string) =>
  code === "email"
    ? "이메일 주소를 다시 확인해 주세요."
    : code === "phone"
      ? "연락처를 숫자로 다시 확인해 주세요."
      : code === "agree"
        ? "개인정보 수집·이용에 동의해 주세요."
        : code === "too_many"
          ? "짧은 시간에 여러 번 보내셨습니다. 잠시 후 다시 시도해 주세요."
          : "입력하지 않은 항목이 있습니다. 확인 후 다시 보내 주세요.";

export function Consent({ what }: { what: string }) {
  return (
    <>
      <div className="consent" id="consent-notice">
        <dl>
          <dt>수집 목적</dt>
          <dd>{privacy.purpose}</dd>
          <dt>수집 항목</dt>
          <dd>
            필수: {privacy.required.join(", ")} / 선택: {privacy.optional.join(", ")}
          </dd>
          <dt>보유 기간</dt>
          <dd>{privacy.retention}</dd>
        </dl>
        <p>
          동의를 거부할 수 있으며, 거부하시면 {what}이 제한됩니다. 자세한 내용은{" "}
          <Link href="/privacy/" target="_blank">
            개인정보 처리방침
          </Link>
          에서 확인하실 수 있습니다.
        </p>
      </div>
      <label className="agree">
        <input type="checkbox" name="agree" required aria-describedby="consent-notice" />
        <span>[필수] 위 개인정보 수집·이용에 동의합니다.</span>
      </label>
    </>
  );
}

function Chips({ name, list, type = "checkbox", required }: { name: string; list: string[]; type?: "checkbox" | "radio"; required?: boolean }) {
  return (
    <div className="chips">
      {list.map((s, i) => (
        <label key={s} className="chip">
          <input type={type} name={name} value={s} required={required && type === "radio" && i === 0} />
          <span>{s}</span>
        </label>
      ))}
    </div>
  );
}

function Contact({ companyRequired = true }: { companyRequired?: boolean }) {
  return (
    <>
      <div className="field-row">
        <label className="field">
          <span>회사명{companyRequired ? "" : " (선택)"}</span>
          <input name="company" required={companyRequired} autoComplete="organization" />
        </label>
        <label className="field">
          <span>이름</span>
          <input name="name" required autoComplete="name" />
        </label>
      </div>
      <div className="field-row">
        <label className="field">
          <span>연락처{companyRequired ? "" : " (선택)"}</span>
          <input name="phone" type="tel" required={companyRequired} autoComplete="tel" placeholder="010-0000-0000" />
        </label>
        <label className="field">
          <span>이메일</span>
          <input name="email" type="email" required autoComplete="email" />
        </label>
      </div>
    </>
  );
}

const today = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);

const STEPS = ["무엇을", "요구사항", "일정과 예산", "연락처"];

export default function LeadForm({ kind }: { kind: StartKind }) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [step, setStep] = useState(0);
  // 요구사항 문서 링크를 넣으면 설명 칸은 짧게 적거나 비워 둬도 됩니다.
  const [docUrl, setDocUrl] = useState("");
  const [ctx, setCtx] = useState<{ selfcheck?: SelfCheckResult; page?: string; src?: string }>({});
  useEffect(() => {
    // 제안 메일·시안·리포트 링크(/start/request/?src=...)로 바로 들어와도 출처가 남게 주소의 src를 먼저 봅니다.
    const src = new URLSearchParams(window.location.search).get("src") || "";
    const c = loadContext();
    setCtx(/^[or]-[A-Za-z0-9]{10}$/.test(src) ? { ...c, src } : c);
  }, []);

  const isRequest = kind === "request";
  const last = !isRequest || step === STEPS.length - 1;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!last) {
      setError("");
      setStatus("idle");
      setStep((s) => s + 1);
      return;
    }
    const fd = new FormData(form);
    const body: Record<string, unknown> = { ...Object.fromEntries(fd.entries()), kind };
    for (const k of ["features", "what"]) body[k] = fd.getAll(k);
    body.dates = fd.getAll("dates").filter(Boolean);
    if (ctx.page) body.page = ctx.page;
    if (ctx.src) body.src = ctx.src;
    if (ctx.selfcheck) body.selfcheck = { ...ctx.selfcheck, hours: 0 };
    if (!ENDPOINT) {
      setStatus("error");
      setError("접수 기능이 아직 연결되지 않았습니다. 사이트 배포 시 연결됩니다.");
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (res.status === 400 || res.status === 429) {
        const b = await res.json().catch(() => ({}));
        setStatus("error");
        setError(errorMessage(b.error));
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      setStatus("done");
      trackLead(kind);
      form.reset();
    } catch {
      setStatus("error");
      setError(`접수 중 문제가 생겼습니다. 잠시 후 다시 시도하시거나 ${privacy.email} 로 메일 주세요.`);
    }
  }

  if (status === "done") {
    return (
      <div className="diag-form diag-done" role="status">
        <h2>{DONE[kind].title}</h2>
        <p>{DONE[kind].body}</p>
        <Link href="/" className="text-link">
          메인으로 <span aria-hidden="true">→</span>
        </Link>
      </div>
    );
  }

  // 단계형 폼은 모든 단계를 그려 두고 지금 단계만 보여 줍니다(입력값이 남도록).
  const show = (i: number) => (isRequest ? { hidden: step !== i } : {});
  const sc = ctx.selfcheck;

  return (
    <form className="diag-form lead-form" onSubmit={onSubmit} noValidate={false}>
      {isRequest && (
        <ol className="stepper" aria-label="의뢰서 단계">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === step ? "step" : undefined} className={i < step ? "done" : undefined}>
              <span className="mono">{String(i + 1).padStart(2, "0")}</span>
              {s}
            </li>
          ))}
        </ol>
      )}

      {sc && (
        <p className="lead-ctx">
          셀프 진단 결과가 함께 전달됩니다: <strong>{sc.summary}</strong>
        </p>
      )}

      {kind === "consult" && (
        <>
          <label className="field">
            <span>궁금한 점</span>
            <textarea name="message" rows={5} required placeholder="예: 우리 쇼핑몰 상품 등록을 AI로 줄일 수 있을까요?" />
          </label>
          <Contact companyRequired={false} />
        </>
      )}

      {kind === "meeting" && (
        <>
          <fieldset className="field">
            <legend>만나기 좋은 날 (최대 3개, 1개는 필수)</legend>
            <div className="field-row three">
              {[0, 1, 2].map((i) => (
                <input key={i} type="date" name="dates" min={today()} required={i === 0} aria-label={`희망 날짜 ${i + 1}`} />
              ))}
            </div>
          </fieldset>
          <fieldset className="field">
            <legend>시간대</legend>
            <Chips name="slot" list={SLOTS} type="radio" />
          </fieldset>
          <fieldset className="field">
            <legend>만날 곳</legend>
            <Chips name="place" list={PLACES} type="radio" />
          </fieldset>
          <label className="field">
            <span>방문 주소 (우리 회사로 방문일 때)</span>
            <input name="address" autoComplete="street-address" />
          </label>
          <label className="field">
            <span>이야기하고 싶은 것</span>
            <textarea name="topics" rows={4} placeholder="예: 주문·재고를 엑셀로 관리하는데, ERP를 새로 만들지 고민 중입니다." />
          </label>
          <fieldset className="field">
            <legend>생각하는 예산 (선택)</legend>
            <Chips name="budget" list={BUDGETS} type="radio" />
          </fieldset>
          <Contact />
        </>
      )}

      {kind === "review" && (
        <>
          <fieldset className="field">
            <legend>점검받을 것</legend>
            <Chips name="what" list={REVIEW_WHAT} />
          </fieldset>
          <label className="field">
            <span>어떤 결과가 기대와 달랐나요?</span>
            <textarea name="message" rows={5} required placeholder="예: 상품 설명을 AI로 쓰는데 매번 말투와 정보가 달라서 결국 사람이 다시 고칩니다." />
          </label>
          <label className="field">
            <span>자료 링크 (선택)</span>
            <input name="link" type="url" placeholder="구글 드라이브, 노션 등 공유 링크" />
          </label>
          <Contact />
        </>
      )}

      {isRequest && (
        <>
          <div className="step" {...show(0)}>
            <fieldset className="field">
              <legend>무엇을 만들까요?</legend>
              <Chips name="type" list={REQUEST_TYPES} type="radio" required={step === 0} />
            </fieldset>
            <fieldset className="field">
              <legend>들어갈 기능 (여러 개 골라도 됩니다)</legend>
              <Chips name="features" list={REQUEST_FEATURES} />
            </fieldset>
          </div>
          <div className="step" {...show(1)}>
            <label className="field">
              <span>요구사항 문서 링크 (있으면)</span>
              <input
                name="docUrl"
                type="url"
                value={docUrl}
                onChange={(e) => setDocUrl(e.target.value.trim())}
                placeholder="기획서, 요구사항 정리 문서, 화면 설계 등 (구글 문서·노션·드라이브)"
                aria-describedby="doc-hint"
              />
              <small id="doc-hint" className="field-hint">
                링크가 있는 사람 누구나 볼 수 있게 공유 설정을 바꿔 주세요. 문서를 주시면 아래 설명은 짧게 적어도 됩니다.
              </small>
            </label>
            <label className="field">
              <span>만들고 싶은 것과 꼭 되어야 하는 기능{docUrl ? " (선택)" : ""}</span>
              <textarea name="message" rows={7} required={step === 1 && !docUrl} placeholder="누가 쓰는지, 첫 화면에서 무엇을 하는지, MVP에서 꼭 확인하고 싶은 기능을 적어 주세요." />
            </label>
            <label className="field">
              <span>참고할 서비스나 자료 링크 (선택)</span>
              <input name="refUrl" type="url" />
            </label>
          </div>
          <div className="step" {...show(2)}>
            <fieldset className="field">
              <legend>원하는 일정</legend>
              <Chips name="timeline" list={TIMELINES} type="radio" required={step === 2} />
            </fieldset>
            <fieldset className="field">
              <legend>생각하는 예산</legend>
              <Chips name="budget" list={BUDGETS} type="radio" required={step === 2} />
            </fieldset>
            <fieldset className="field">
              <legend>MVP를 보고 언제쯤 결정하실 수 있나요?</legend>
              <Chips name="decide" list={DECIDES} type="radio" required={step === 2} />
            </fieldset>
          </div>
          <div className="step" {...show(3)}>
            {step === 3 && <Contact />}
          </div>
        </>
      )}

      <div className="hp-field" aria-hidden="true">
        <label>
          웹사이트
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {last && isRequest && (
        <p className="form-note">
          MVP 확인 단계까지 비용은 없습니다. MVP의 도메인과 소스 코드는 닷메이트 소유이며, 계약 후 개발이 끝나면 소스 코드 전체를 넘겨 드립니다. 계약하지 않은 MVP는 닷메이트 포트폴리오의 &lsquo;MVP 개발&rsquo; 사례로 쓰일 수 있으며, 회사명은 동의 없이 밝히지 않고 보내 주신 자료는 삭제합니다. 무료 MVP는 회사당 1회, 무료 수정 1회이며 링크는 14일 동안 열어 둡니다.
        </p>
      )}
      {last && <Consent what={kind === "consult" ? "문의" : "신청"} />}

      {status === "error" && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        {isRequest && step > 0 && (
          <button type="button" className="btn-ghost" onClick={() => setStep((s) => s - 1)}>
            이전
          </button>
        )}
        <button type="submit" className="btn btn-lg" disabled={status === "sending"}>
          {status === "sending" ? "보내는 중…" : last ? "보내기" : "다음"}
        </button>
      </div>
    </form>
  );
}
