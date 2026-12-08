"use client";

// 소개 파트너: 기존 고객·마케팅 대행사·개인 소개자에게 소개 링크를 주고, 그 링크로 들어온 문의와 수수료 정산을 봅니다.
// 소개 링크: https://dotmate.co.kr/?src=r-<코드> → 사이트의 어떤 상담·진단 폼으로 접수돼도 받은 문의에 "소개: 이름"으로 남습니다.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api, errorText, won } from "@/lib/api";
import type { Deal, Lead } from "@/lib/types";
import type { Partner } from "@/lib/outreach";

const TYPES = ["기존 고객", "마케팅 대행사", "개인 소개자", "협력사"];
const link = (p: Partner) => `https://dotmate.co.kr/?src=r-${p.code}`;

export default function PartnersPage() {
  const [partners, setPartners] = useState<Partner[] | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [copied, setCopied] = useState("");

  async function load() {
    try {
      const [p, l, d] = await Promise.all([api<{ items: Partner[] }>("/partners"), api<{ items: Lead[] }>("/leads"), api<{ items: Deal[] }>("/deals")]);
      setPartners(p.items);
      setLeads(l.items);
      setDeals(d.items);
    } catch (e) {
      setError(errorText(e));
    }
  }
  useEffect(() => {
    load();
  }, []);

  const byPartner = useMemo(() => {
    const m: Record<string, Lead[]> = {};
    for (const l of leads) if (l.src?.startsWith("r-")) (m[l.src.slice(2)] ||= []).push(l);
    return m;
  }, [leads]);
  const dealOf = (l: Lead) => deals.find((d) => d.id === l.dealId) || deals.find((d) => l.companyId && d.companyId === l.companyId);

  async function paid(p: Partner, l: Lead, on: boolean, amount: number) {
    await api(`/partners/${p.id}/paid`, { method: "PUT", body: { leadId: l.id, paid: on, amount } }).catch((e) => setError(errorText(e)));
    load();
  }

  return (
    <>
      <div className="head">
        <div>
          <h1>소개 파트너</h1>
          <p className="muted">기존 고객이나 대행사에게 소개 링크를 드리고, 그 링크로 들어온 문의와 계약, 소개 수수료 정산을 한곳에서 봅니다.</p>
        </div>
        <button className="btn" onClick={() => setAdding(!adding)}>
          + 파트너 추가
        </button>
      </div>
      {error && <p className="notice">{error}</p>}
      {adding && <PartnerForm onSaved={() => (setAdding(false), load())} onCancel={() => setAdding(false)} />}
      {partners && !partners.length && !adding && <div className="card empty">아직 파트너가 없습니다. "파트너 추가"로 소개 링크를 만드세요.</div>}
      <div className="grid">
        {partners?.map((p) => {
          const ls = byPartner[p.code] || [];
          const total = ls.reduce((s, l) => s + (dealOf(l)?.stage === "본계약·운영" ? dealOf(l)?.amount || 0 : 0), 0);
          return (
            <section key={p.id} className={`card${p.active ? "" : " dim"}`}>
              <div className="spread" style={{ alignItems: "flex-start" }}>
                <div>
                  <h2 style={{ marginBottom: 4 }}>
                    {p.name} <span className="badge">{p.type}</span> {!p.active && <span className="badge">중지</span>}
                  </h2>
                  <p className="small muted">
                    {[p.contact, p.phone, p.email].filter(Boolean).join(" · ")} · 수수료 {p.rate}% (계약 금액 기준){p.memo ? ` · ${p.memo}` : ""}
                  </p>
                </div>
                <div className="row">
                  <button
                    className="btn small ghost"
                    onClick={async () => {
                      await navigator.clipboard.writeText(link(p)).catch(() => {});
                      setCopied(p.id);
                      setTimeout(() => setCopied(""), 1500);
                    }}
                  >
                    {copied === p.id ? "복사됨" : "소개 링크 복사"}
                  </button>
                  <button className="btn small ghost" onClick={() => api(`/partners/${p.id}`, { method: "PUT", body: { ...p, active: !p.active } }).then(load)}>
                    {p.active ? "중지" : "다시 사용"}
                  </button>
                  <button
                    className="btn small danger"
                    onClick={() => confirm(`"${p.name}" 파트너를 지울까요? 소개 링크도 더 이상 기록되지 않습니다.`) && api(`/partners/${p.id}`, { method: "DELETE" }).then(load)}
                  >
                    삭제
                  </button>
                </div>
              </div>
              <p className="small" style={{ marginTop: 8 }}>
                <code>{link(p)}</code>
              </p>
              <p className="small muted" style={{ marginTop: 4 }}>
                소개 문의 {ls.length}건 · 계약 금액 {won(total)} · 예상 수수료 {won(Math.round((total * p.rate) / 100))}
              </p>
              {ls.length > 0 && (
                <div className="table-wrap" style={{ marginTop: 10 }}>
                  <table>
                    <thead>
                      <tr>
                        <th>들어온 날</th>
                        <th>문의</th>
                        <th>영업 단계</th>
                        <th>계약 금액</th>
                        <th>수수료</th>
                        <th>정산</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ls.map((l) => {
                        const d = dealOf(l);
                        const fee = d?.stage === "본계약·운영" && d.amount ? Math.round((d.amount * p.rate) / 100) : 0;
                        const pay = p.paid?.[l.id];
                        return (
                          <tr key={l.id}>
                            <td>{new Date(l.createdAt).toLocaleDateString("ko-KR")}</td>
                            <td>
                              <Link href={`/leads/?id=${l.id}`}>{l.company || l.name}</Link>
                            </td>
                            <td>{d?.stage || l.status}</td>
                            <td>{d?.amount ? won(d.amount) : "-"}</td>
                            <td>{fee ? won(fee) : "-"}</td>
                            <td>
                              <label className="check">
                                <input type="checkbox" checked={!!pay} disabled={!fee && !pay} onChange={(e) => paid(p, l, e.target.checked, fee)} />
                                {pay ? `${pay.at} 지급` : fee ? "지급 전" : "계약 전"}
                              </label>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

function PartnerForm({ onSaved, onCancel }: { onSaved: () => void; onCancel: () => void }) {
  const [f, setF] = useState({ name: "", type: "기존 고객", contact: "", phone: "", email: "", rate: 10, memo: "" });
  const [err, setErr] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: k === "rate" ? Number(e.target.value) : e.target.value });
  return (
    <form
      className="card form"
      style={{ marginBottom: 16 }}
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await api("/partners", { method: "POST", body: f });
          onSaved();
        } catch (e) {
          setErr(errorText(e));
        }
      }}
    >
      <h2>새 파트너</h2>
      {err && <p className="notice">{err}</p>}
      <div className="form-2">
        <input required placeholder="이름 (회사·개인)" value={f.name} onChange={set("name")} />
        <select value={f.type} onChange={set("type")}>
          {TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <input placeholder="담당자" value={f.contact} onChange={set("contact")} />
        <input placeholder="전화" value={f.phone} onChange={set("phone")} />
        <input type="email" placeholder="메일" value={f.email} onChange={set("email")} />
        <label className="check">
          소개 수수료
          <input type="number" min={0} max={50} value={f.rate} onChange={set("rate")} style={{ width: 70 }} />% (계약 금액 기준)
        </label>
      </div>
      <input placeholder="메모 (예: 첫 계약만 수수료, 연 1회 정산)" value={f.memo} onChange={set("memo")} />
      <div className="row">
        <button className="btn">만들기</button>
        <button type="button" className="btn ghost" onClick={onCancel}>
          취소
        </button>
      </div>
    </form>
  );
}
