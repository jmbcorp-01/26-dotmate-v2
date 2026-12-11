"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { errorText } from "@/lib/api";
import type { Company } from "@/lib/types";
import { createProposal } from "@/lib/proposalApi";
import RefPicker, { refLimit } from "@/components/RefPicker";
import { useAdminCases } from "@/lib/portfolioApi";

type Kind = "mini" | "intro";

// 제안서 만들기: 종류 → (기업) → 넣을 포트폴리오 → 만들기. 제안서 목록과 기업 상세에서 같이 씁니다.
export default function NewProposal({ company, companies }: { company?: Company; companies?: Company[] }) {
  const router = useRouter();
  const { extra } = useAdminCases();
  const [kind, setKind] = useState<Kind>("mini");
  const [companyId, setCompanyId] = useState("");
  const [refs, setRefs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const target = company || companies?.find((c) => c.id === companyId);
  const limit = refLimit(kind);

  async function create() {
    if (!target) return setErr("기업을 먼저 고르세요.");
    setBusy(true);
    setErr("");
    try {
      const p = await createProposal(target, kind, refs.slice(0, limit));
      router.push(`/proposal/?id=${p.id}`);
    } catch (e) {
      setErr(errorText(e));
      setBusy(false);
    }
  }

  return (
    <div className="new-prop">
      <div className="row">
        <div className="tabs" role="tablist" style={{ margin: 0 }}>
          {(["mini", "intro"] as Kind[]).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={kind === k}
              onClick={() => {
                setKind(k);
                setRefs((r) => r.slice(0, refLimit(k)));
              }}
            >
              {k === "mini" ? "미니 제안서" : "회사소개서"}
            </button>
          ))}
        </div>
        {!company && (
          <select value={companyId} onChange={(e) => setCompanyId(e.target.value)} aria-label="기업 선택" style={{ minWidth: 220 }}>
            <option value="">기업 선택</option>
            {(companies || []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.grade ? `(${c.grade})` : ""} · {c.industry}
              </option>
            ))}
          </select>
        )}
        <button className="btn" disabled={busy} onClick={create}>
          {busy ? "만드는 중..." : kind === "mini" ? "미니 제안서 만들기" : "회사소개서 만들기"}
        </button>
      </div>
      <details className="new-prop-refs" open={!company}>
        <summary className="small">
          넣을 포트폴리오 고르기 <span className="muted">(선택 · {refs.length ? `${refs.length}개 고름` : "안 고르면 업종 기본값"})</span>
        </summary>
        <RefPicker bare extra={extra} limit={limit} industry={target?.industry} value={refs} set={setRefs} />
      </details>
      {err && <p className="notice">{err}</p>}
    </div>
  );
}
