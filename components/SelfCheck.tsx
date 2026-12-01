"use client";

// 메인의 셀프 진단: 네 가지를 고르면 "지금 회사가 AI를 어떻게 쓰고 있는지"를 보여 주고 다음 단계를 권합니다.
// 근거 없는 절감 시간이나 금액은 보여 주지 않습니다. 결과는 상담 폼으로 함께 넘어갑니다(브라우저 탭 안에서만).
import { useState } from "react";
import Link from "next/link";
import { saveContext, type SelfCheckResult } from "@/lib/start";

const INDUSTRIES = ["제조", "유통·쇼핑몰", "서비스·교육", "IT·플랫폼", "기타"];
const AI_WORK = ["문서·메일 쓰기", "상품·콘텐츠 글쓰기", "엑셀·데이터 정리", "고객 응대", "코드·자동화", "거의 안 씀"];
const LEVELS = [
  { n: 1, t: "몇 사람이 가끔 물어봅니다" },
  { n: 2, t: "여럿이 쓰지만 방식이 제각각입니다" },
  { n: 3, t: "프롬프트나 템플릿을 공유해서 씁니다" },
  { n: 4, t: "일부 업무가 자동화로 이어져 있습니다" },
  { n: 5, t: "AI가 회사 시스템 안에서 데이터를 읽고 일합니다" },
];
const LIMITS = ["결과가 매번 다름", "결국 사람이 다시 고침", "회사 데이터를 못 씀", "복사·붙여넣기가 많음", "쓰는 사람마다 품질이 다름", "보안이 걱정됨"];
const CASES: Record<string, { href: string; label: string }> = {
  제조: { href: "/services/erp/", label: ".AX ERP" },
  "유통·쇼핑몰": { href: "/portfolio/matchum/", label: "맞춤 사례" },
  "서비스·교육": { href: "/portfolio/alion/", label: "알리온 사례" },
  "IT·플랫폼": { href: "/portfolio/saenggak/", label: "'생각' 사례" },
  기타: { href: "/portfolio/", label: "포트폴리오" },
};

const Q = ["업종", "지금 AI로 하는 일", "AI를 쓰는 수준", "막히는 점"];

export default function SelfCheck() {
  const [step, setStep] = useState(0);
  const [industry, setIndustry] = useState("");
  const [aiWork, setAiWork] = useState<string[]>([]);
  const [level, setLevel] = useState(0);
  const [limits, setLimits] = useState<string[]>([]);

  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const can = [!!industry, aiWork.length > 0, level > 0, true][step];
  const done = step === 4;
  const personal = level <= 3;

  function finish() {
    const r: SelfCheckResult = {
      industry,
      systems: [],
      aiWork,
      level,
      limits,
      summary: `${industry} · AI 활용 ${level}단계${limits[0] ? ` · ${limits[0]}` : ""}`,
    };
    saveContext({ selfcheck: r });
    setStep(4);
  }

  return (
    <section className="sec selfcheck" id="selfcheck" aria-label="셀프 진단">
      <div className="wrap">
        <div className="sec-top rv">
          <h2>
            우리 회사 AI는
            <br />
            어디쯤일까요?
          </h2>
          <span className="mono">셀프 진단 · 4문항</span>
        </div>

        {!done && (
          <div className="sc-box" role="group" aria-label={`${step + 1}번째 질문: ${Q[step]}`}>
            <ol className="sc-steps" aria-hidden="true">
              {Q.map((q, i) => (
                <li key={q} className={i === step ? "on" : i < step ? "done" : undefined}>
                  {String(i + 1).padStart(2, "0")} {q}
                </li>
              ))}
            </ol>
            {step === 0 && (
              <div className="sc-opts">
                {INDUSTRIES.map((x) => (
                  <button key={x} type="button" aria-pressed={industry === x} onClick={() => setIndustry(x)}>
                    {x}
                  </button>
                ))}
              </div>
            )}
            {step === 1 && (
              <div className="sc-opts">
                {AI_WORK.map((x) => (
                  <button key={x} type="button" aria-pressed={aiWork.includes(x)} onClick={() => toggle(aiWork, setAiWork, x)}>
                    {x}
                  </button>
                ))}
              </div>
            )}
            {step === 2 && (
              <div className="sc-opts sc-levels">
                {LEVELS.map((l) => (
                  <button key={l.n} type="button" aria-pressed={level === l.n} onClick={() => setLevel(l.n)}>
                    <span className="mono">{l.n}단계</span>
                    {l.t}
                  </button>
                ))}
              </div>
            )}
            {step === 3 && (
              <div className="sc-opts">
                {LIMITS.map((x) => (
                  <button key={x} type="button" aria-pressed={limits.includes(x)} onClick={() => toggle(limits, setLimits, x)}>
                    {x}
                  </button>
                ))}
              </div>
            )}
            <div className="sc-nav">
              {step > 0 && (
                <button type="button" className="btn-ghost" onClick={() => setStep(step - 1)}>
                  이전
                </button>
              )}
              <button type="button" className="btn" disabled={!can} onClick={() => (step === 3 ? finish() : setStep(step + 1))}>
                {step === 3 ? "결과 보기" : "다음"} <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        )}

        {done && (
          <div className="sc-box sc-result" role="status">
            <p className="mono">결과 · {industry}</p>
            <div className="sc-meter" aria-label={`AI 활용 ${level}단계 / 5단계`}>
              {LEVELS.map((l) => (
                <i key={l.n} className={l.n <= level ? "on" : undefined} />
              ))}
              <span>
                {level}단계 / 5 · {LEVELS[level - 1].t}
              </span>
            </div>
            <h3>
              {personal ? "지금은 사람이 AI를 쓰는 단계입니다." : "AI가 일에 들어오기 시작한 단계입니다."}
            </h3>
            <div className="sc-flow">
              <div>
                <p className="mono">지금</p>
                <ol>
                  <li>자료를 찾아 복사</li>
                  <li>AI에게 질문</li>
                  <li>결과를 붙여넣기</li>
                  <li>사람이 검수</li>
                  <li>틀린 곳을 다시 수정</li>
                </ol>
              </div>
              <div>
                <p className="mono">시스템 AI</p>
                <ol>
                  <li>데이터가 들어오면 AI가 처리</li>
                  <li>사람은 마지막에 한 번 검수</li>
                </ol>
              </div>
            </div>
            <p className="sc-say">
              {personal
                ? "같은 AI라도 회사 데이터와 업무 구조를 모른 채 쓰면 결과는 쓰는 사람의 실력만큼만 나옵니다. 지금 AI로 하는 일부터 함께 보면, 구조로 바꿀 부분이 보입니다."
                : "자동화가 늘수록 연결과 운영이 품질을 정합니다. 어떤 데이터를 어디서 읽고, 누가 어디서 검수할지부터 설계하면 결과가 안정됩니다."}
              {limits.length > 0 && ` 고르신 "${limits[0]}" 문제는 대부분 개인의 프롬프트가 아니라 구조에서 생깁니다.`}
            </p>
            <div className="sc-next">
              {personal ? (
                <>
                  <Link href="/start/review/" className="btn">
                    AI 결과물 점검받기 <span aria-hidden="true">→</span>
                  </Link>
                  <Link href="/start/consult/" className="btn-ghost">
                    가볍게 묻기
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/start/meeting/" className="btn">
                    대표 미팅 요청 <span aria-hidden="true">→</span>
                  </Link>
                  <Link href="/start/request/" className="btn-ghost">
                    바로 의뢰하기
                  </Link>
                </>
              )}
              <Link href={CASES[industry].href} className="text-link">
                비슷한 사례: {CASES[industry].label} <span aria-hidden="true">→</span>
              </Link>
            </div>
            <button type="button" className="sc-again mono" onClick={() => setStep(0)}>
              다시 해 보기
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
