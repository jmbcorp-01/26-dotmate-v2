"use client";

import { useEffect, useState } from "react";
import { api, errorText } from "@/lib/api";

type Usage = { month: string; usd: number; calls: number; cap: number; by: Record<string, number> };
type Budget = { usage: Usage; defaultCap: number; models: Record<string, string>; modelOptions: Record<string, { label: string; price: [number, number] }>; setBy?: string; setAt?: string; months: { month: string; usd: number; calls: number }[] };

// 화면에 원화로 대략 보여 줄 때 쓰는 환율 (정확한 청구액은 Anthropic 콘솔 기준)
const KRW_PER_USD = 1450;
const won = (usd: number) => `약 ${Math.round((usd * KRW_PER_USD) / 1000).toLocaleString()}천 원`;

const KIND: Record<string, string> = {
  proposal: "제안서 AI 블록",
  score: "기업 AI 점수",
  prep: "영업 준비 (웹 조사)",
  portfolio: "포트폴리오 초안",
  outreach: "홍보 대상·소개 파트너",
  bids: "입찰 수집",
  signals: "타겟 기업 개발 신호",
  demand: "수요 신호",
  etc: "기타 (점검 호출 등)",
};

export default function AiBudgetPage() {
  const [data, setData] = useState<Budget | null>(null);
  const [cap, setCap] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [models, setModels] = useState<Record<string, string>>({});

  async function load() {
    try {
      const r = await api<Budget>("/ai/budget");
      setData(r);
      setCap(String(r.usage.cap));
      setModels(r.models || {});
    } catch (e) {
      setMsg({ ok: false, text: errorText(e) });
    }
  }
  useEffect(() => {
    load();
  }, []);

  async function save() {
    const v = Number(cap);
    if (!(v >= 1 && v <= 1000)) return setMsg({ ok: false, text: "1~1,000 달러 사이로 적어 주세요." });
    setBusy(true);
    setMsg(null);
    try {
      await api("/ai/budget", { method: "PUT", body: { monthlyUsd: v } });
      await load();
      setMsg({ ok: true, text: `월 한도를 $${v}로 바꿨습니다. 바로 적용됩니다.` });
    } catch (e) {
      setMsg({ ok: false, text: errorText(e) });
    } finally {
      setBusy(false);
    }
  }

  async function saveModels() {
    setBusy(true);
    setMsg(null);
    try {
      await api("/ai/budget", { method: "PUT", body: { models } });
      await load();
      setMsg({ ok: true, text: "기능별 모델을 저장했습니다. 다음 AI 호출부터 적용됩니다." });
    } catch (e) {
      setMsg({ ok: false, text: errorText(e) });
    } finally {
      setBusy(false);
    }
  }

  const u = data?.usage;
  const pct = u ? Math.min(100, Math.round((u.usd / u.cap) * 100)) : 0;
  const over = u ? u.usd >= u.cap : false;
  const kinds = u ? Object.entries(u.by).sort((a, b) => b[1] - a[1]) : [];
  const tracked = kinds.reduce((s, [, v]) => s + v, 0);
  const untracked = u ? Math.max(0, Math.round((u.usd - tracked) * 100) / 100) : 0;

  return (
    <>
      <div className="head">
        <div>
          <h1>AI 예산</h1>
          <p className="muted">제안서, 기업 점수, 입찰·수요 수집 등 관리자에서 쓰는 Claude API 비용의 월 한도입니다. 한국 시간 매달 1일에 사용액이 0으로 돌아갑니다.</p>
        </div>
      </div>
      {msg && <p className={`notice${msg.ok ? " ok" : ""}`}>{msg.text}</p>}

      {u && (
        <>
          <section className="card" style={{ marginBottom: 16 }}>
            <div className="spread">
              <h2 style={{ margin: 0, fontSize: 16 }}>{u.month} 사용액</h2>
              <span className="small muted">AI 호출 {u.calls.toLocaleString()}회</span>
            </div>
            <p className="stat" style={{ margin: "8px 0" }}>
              ${u.usd.toFixed(2)} <span className="muted" style={{ fontSize: 16 }}>/ ${u.cap}</span>
            </p>
            <div className="bar" aria-hidden>
              <span style={{ width: `${pct}%`, background: over ? "var(--warn)" : undefined }} />
            </div>
            <p className="small muted" style={{ marginTop: 8 }}>
              {won(u.usd)} 사용 · 한도 {won(u.cap)}. {over ? "한도에 닿아 AI 버튼과 자동 수집의 AI 단계가 멈춰 있습니다." : `남은 금액 $${(u.cap - u.usd).toFixed(2)}.`}
            </p>
          </section>

          <section className="card form" style={{ marginBottom: 16 }}>
            <h2 style={{ margin: "0 0 8px", fontSize: 16 }}>월 한도 바꾸기</h2>
            <div className="row" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <span>$</span>
              <input type="number" min={1} max={1000} step={1} value={cap} onChange={(e) => setCap(e.target.value)} style={{ width: 120 }} aria-label="월 한도 (달러)" />
              <span className="small muted">{Number(cap) > 0 ? won(Number(cap)) : ""}</span>
              <button className="btn" disabled={busy} onClick={save}>
                저장
              </button>
            </div>
            <p className="small muted" style={{ marginTop: 8 }}>
              저장하면 바로 적용됩니다. 서버 기본값은 ${data.defaultCap}입니다.
              {data.setAt && ` 마지막 변경 ${new Date(data.setAt).toLocaleString("ko-KR")}${data.setBy ? ` (${data.setBy})` : ""}.`} 원화는 1달러 {KRW_PER_USD.toLocaleString()}원으로 어림한 값이고, 실제 청구는 Anthropic 콘솔에서 확인하세요.
            </p>
          </section>

          <section className="card" style={{ marginBottom: 16 }}>
            <div className="spread">
              <h2 style={{ margin: 0, fontSize: 16 }}>기능별 모델</h2>
              <button className="btn" disabled={busy} onClick={saveModels}>
                모델 저장
              </button>
            </div>
            <p className="small muted" style={{ margin: "6px 0 10px" }}>
              Opus가 가장 정확하고 비쌉니다. Sonnet은 Opus의 절반, Haiku는 약 1/40 요금입니다. 결과가 아쉬우면 한 단계 올려 보세요. 웹 검색은 모델과 상관없이 1회 $0.01입니다.
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>기능</th>
                    <th>모델</th>
                    <th>이번 달 사용액</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.keys(models).map((k) => (
                    <tr key={k}>
                      <td>{KIND[k] || k}</td>
                      <td>
                        <select aria-label={`${KIND[k] || k} 모델`} value={models[k]} onChange={(e) => setModels({ ...models, [k]: e.target.value })}>
                          {Object.entries(data.modelOptions || {}).map(([id, m]) => (
                            <option key={id} value={id}>
                              {m.label} (${m.price[0]} / ${m.price[1]})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>${(u.by[k] || 0).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="small muted" style={{ marginTop: 6 }}>괄호 안은 100만 토큰당 입력 / 출력 요금(달러)입니다.</p>
          </section>

          <section className="card" style={{ marginBottom: 16 }}>
            <h2 style={{ margin: "0 0 8px", fontSize: 16 }}>이번 달 기능별 사용액</h2>
            {kinds.length === 0 && untracked === 0 ? (
              <p className="muted small">아직 기록이 없습니다.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <tbody>
                    {kinds.map(([k, v]) => (
                      <tr key={k}>
                        <td>{KIND[k] || k}</td>
                        <td>${v.toFixed(2)}</td>
                      </tr>
                    ))}
                    {untracked > 0 && (
                      <tr>
                        <td className="muted">기능 구분 전 사용분</td>
                        <td>${untracked.toFixed(2)}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {data.months.length > 1 && (
            <section className="card">
              <h2 style={{ margin: "0 0 8px", fontSize: 16 }}>월별 사용액</h2>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>월</th>
                      <th>사용액</th>
                      <th>호출</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.months.map((m) => (
                      <tr key={m.month}>
                        <td>{m.month}</td>
                        <td>${m.usd.toFixed(2)}</td>
                        <td>{m.calls.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}
