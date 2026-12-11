"use client";

import { imageUrl, pickReferences, projects, templateFor } from "@/lib/proposal";

// 제안서의 "같은 일을 먼저 해냈습니다" 슬라이드에 넣을 포트폴리오 고르기.
// 목록은 홈페이지 포트폴리오(lib/portfolio.ts)를 그대로 씁니다. 아무것도 고르지 않으면 업종 기본값을 씁니다.
export const refLimit = (kind: "mini" | "intro") => (kind === "intro" ? 6 : 3);

export default function RefPicker({
  limit,
  industry,
  value,
  disabled = false,
  set,
  bare = false,
}: {
  limit: number;
  industry?: string;
  value: string[];
  disabled?: boolean;
  set: (v: string[]) => void;
  bare?: boolean; // 카드 테두리 없이 (다른 카드 안에 넣을 때)
}) {
  const auto = pickReferences(templateFor(industry), undefined, limit).map((x) => x.slug);
  const toggle = (slug: string) => set(value.includes(slug) ? value.filter((s) => s !== slug) : [...value, slug]);
  // 최신 사례가 먼저 보이도록
  const list = [...projects].sort((a, b) => b.year * 100 + b.month - (a.year * 100 + a.month));
  return (
    <section className={bare ? "form" : "card form block-edit"}>
      <div className="spread">
        <h2 style={{ margin: 0, fontSize: 16 }}>
          레퍼런스 (포트폴리오) <span className="small muted">최대 {limit}개 · 고른 순서대로 나옵니다</span>
        </h2>
        {value.length > 0 && !disabled && (
          <button type="button" className="btn ghost small" onClick={() => set([])}>
            업종 기본값으로
          </button>
        )}
      </div>
      <p className="small muted" style={{ margin: 0 }}>
        {value.length
          ? `${value.length}개 골랐습니다.`
          : `고르지 않으면 업종 기본값을 씁니다: ${auto.map((s) => projects.find((x) => x.slug === s)?.client).join(", ")}`}
      </p>
      <div className="ref-pick">
        {list.map((x) => {
          const n = value.indexOf(x.slug);
          const img = imageUrl(x);
          return (
            <label key={x.slug} className={n >= 0 ? "on" : value.length === 0 && auto.includes(x.slug) ? "auto" : ""}>
              <input type="checkbox" disabled={disabled || (n < 0 && value.length >= limit)} checked={n >= 0} onChange={() => toggle(x.slug)} />
              {img ? <img src={img} alt="" /> : <span className="ref-pick-noimg" />}
              <span>
                {n >= 0 && <b>{n + 1}. </b>}
                <strong>{x.client}</strong>
                {x.status && <span className="badge"> {x.status}</span>}
                <br />
                <span className="muted">{x.title}</span>
              </span>
            </label>
          );
        })}
      </div>
    </section>
  );
}
