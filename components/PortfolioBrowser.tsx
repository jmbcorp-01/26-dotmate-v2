"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MVP_OUTCOME, mvpStagesOf, mvpScope, type Project } from "@/lib/portfolio";
import { services } from "@/lib/services";
import AxName from "@/components/AxName";

// 포트폴리오 분류: 상위 분류(MVP 개발 · 구축 사례)와 하위 분류(쇼핑몰·ERP·앱·웹)로 골라 봅니다.
// 주소에 ?type=mvp 처럼 붙이면 그 분류로 열립니다 (type: all | mvp | build, svc: commerce | erp | app | web).
type Type = "all" | "mvp" | "build";
const TYPES: { key: Type; label: string; note: string }[] = [
  { key: "all", label: "전체", note: "" },
  { key: "build", label: "구축 사례", note: "본 개발과 운영까지 맡은 서비스" },
  {
    key: "mvp",
    label: "MVP 개발",
    note: "계약 전에, 정식 개발과 같은 절차로 만든 MVP",
  },
];
const nameOf = (slug: string) =>
  services.find((s) => s.slug === slug)?.name ?? "";
const svcLabelOf = (slug: string) => {
  const s = services.find((x) => x.slug === slug);
  return s ? `${s.system} 개발` : slug;
};
const ofType = (p: Project, t: Type) =>
  t === "all" || (t === "mvp" ? !!p.mvp : !p.mvp);

function Card({ p }: { p: Project }) {
  const img = p.thumb ?? p.image;
  const m = p.mvp ? p.mvpCase : undefined;
  const outcome = m && MVP_OUTCOME[m.next.outcome].shown ? MVP_OUTCOME[m.next.outcome].label : "";
  return (
    <Link href={`/portfolio/${p.slug}/`} className="pf-card">
      <div className="ph">
        {img && <img src={img} alt={`${p.client} 로고`} loading="lazy" />}
      </div>
      <div className="pf-meta">
        {p.service ? (
          <AxName name={nameOf(p.service)} />
        ) : (
          <span className="ax-name">{p.category}</span>
        )}
        <span className="muted">
          {p.client} · {p.period}
        </span>
        {p.mvp && <span className="badge">MVP 개발</span>}
        {p.ax && <span className="badge">AI 적용</span>}
        {p.status && <span className="badge">{p.status}</span>}
        {outcome && !p.status && <span className="badge">{outcome}</span>}
      </div>
      <h3>{p.title}</h3>
      <p>{p.summary}</p>
      {m && (
        <div className="pf-steps" aria-label={`${mvpStagesOf(m).map((s) => s.label).join(" → ")} · ${mvpScope(m)}`}>
          <span className="bar" aria-hidden="true">
            {mvpStagesOf(m).map((s) => (
              <i key={s.id} />
            ))}
          </span>
          <span className="lb" aria-hidden="true">
            {mvpStagesOf(m).map((s) => (
              <span key={s.id}>{s.label}</span>
            ))}
          </span>
          <span className="sc muted">{mvpScope(m)}</span>
        </div>
      )}
    </Link>
  );
}

export default function PortfolioBrowser({ items }: { items: Project[] }) {
  const [type, setType] = useState<Type>("all");
  const [svc, setSvc] = useState("");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const t = q.get("type");
    if (t === "mvp" || t === "build") setType(t);
    const s = q.get("svc");
    if (s && services.some((x) => x.slug === s)) setSvc(s);
  }, []);
  const go = (t: Type, s: string) => {
    setType(t);
    setSvc(s);
    const q = new URLSearchParams();
    if (t !== "all") q.set("type", t);
    if (s) q.set("svc", s);
    const qs = q.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${qs ? `?${qs}` : ""}`,
    );
  };

  // 사례가 있는 분류만 보여 줍니다 (MVP 사례가 생기기 전에는 MVP 개발 칸을 숨김)
  const types = TYPES.filter(
    (t) => t.key === "all" || items.some((p) => ofType(p, t.key)),
  );
  const inType = items.filter((p) => ofType(p, type));
  const svcs = services.filter((s) => inType.some((p) => p.service === s.slug));
  const shown = inType.filter((p) => !svc || p.service === svc);
  // 전체를 볼 때는 구축 사례를 먼저, MVP 개발을 그다음에 모아 보여 줍니다
  const groups =
    type === "all" && types.length > 2
      ? TYPES.slice(1)
          .map((t) => ({ ...t, items: shown.filter((p) => ofType(p, t.key)) }))
          .filter((g) => g.items.length)
      : [{ ...TYPES.find((t) => t.key === type)!, items: shown }];

  return (
    <>
      <div className="pf-filter">
        {types.length > 2 && (
          <div className="pf-tabs" role="tablist" aria-label="분류">
            {types.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={type === t.key}
                onClick={() => go(t.key, "")}
              >
                {t.label}{" "}
                <span>{items.filter((p) => ofType(p, t.key)).length}</span>
              </button>
            ))}
          </div>
        )}
        {svcs.length > 1 && (
          <div className="pf-subs" aria-label="하위 분류">
            <button
              type="button"
              aria-pressed={!svc}
              onClick={() => go(type, "")}
            >
              전체
            </button>
            {svcs.map((s) => (
              <button
                key={s.slug}
                type="button"
                aria-pressed={svc === s.slug}
                onClick={() => go(type, s.slug)}
              >
                {svcLabelOf(s.slug)}{" "}
                <span>{inType.filter((p) => p.service === s.slug).length}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {groups.map((g) => (
        <div key={g.key} className="pf-group">
          {(groups.length > 1 || g.note) && (
            <div className="sec-top">
              <h2>{g.label}</h2>
              <span className="mono">
                {g.note} · {g.items.length}건
              </span>
            </div>
          )}
          <div className="pf-grid">
            {g.items.map((p) => (
              <Card key={p.slug} p={p} />
            ))}
          </div>
        </div>
      ))}
      {shown.length === 0 && (
        <p className="muted">이 분류에는 아직 공개한 사례가 없습니다.</p>
      )}
    </>
  );
}
