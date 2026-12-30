import { useMemo, useState } from "react";
import { LOSSES, MARGIN, PAST, RATE } from "./data";
import type { Ctx } from "./App";

const won = (n: number) => (Math.round(n / 10) * 10).toLocaleString("ko-KR") + "원";
const MATERIALS = ["AL6061-T6", "AL7075", "SUS304", "SUS303", "S45C", "SS400", "SKD11"];

export default function Quote({ ctx }: { ctx: Ctx }) {
  const [f, setF] = useState({ customer: "반도체장비 A사", name: "챔버 플랜지 (신형)", material: "AL6061-T6", dia: 125, t: 18, qty: 100, op: "선반 + MCT", matCost: 6800, gutSetup: 40, gutCycle: 6 });
  const [used, setUsed] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.type === "number" ? Number(e.target.value) : e.target.value });

  const sim = useMemo(
    () =>
      PAST.map((p) => {
        const d = parseFloat(p.size.replace("Ø", ""));
        const sizeDiff = Math.abs(d - f.dia) / f.dia;
        const sameMat = p.material === f.material;
        const score = (sameMat ? 0.5 : 0.1) + (p.op === f.op ? 0.2 : 0) + Math.max(0, 0.3 - sizeDiff);
        const why = [sameMat ? "소재 같음" : "소재 다름", `지름 차이 ${Math.round(sizeDiff * 100)}%`, p.op === f.op ? "공정 같음" : "공정 다름"];
        return { ...p, d, sizeDiff, sameMat, score, why };
      }).sort((a, b) => b.score - a.score),
    [f.dia, f.material, f.op],
  );
  const basis = sim.filter((s) => s.sameMat && s.sizeDiff <= 0.25);
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
  const recSetup = Math.round(avg(basis.map((b) => b.actSetup)));
  const recCycle = avg(basis.map((b) => b.actCycle * (f.dia / b.d)));
  const unit = (setup: number, cycle: number) => (((setup / f.qty + cycle) / 60) * RATE + f.matCost) * (1 + MARGIN);
  const gut = unit(f.gutSetup, f.gutCycle);
  const rec = unit(recSetup, recCycle);
  const gap = Math.round((rec / gut - 1) * 100);

  return (
    <div className="max-w-[1320px] mx-auto px-5 py-7">
      <div className="label">새 견적 · 지난 6개월 실측 기록 412건에서 찾기</div>
      <h1 className="mt-1 text-[30px] font-bold tight">견적 근거</h1>
      <p className="mt-1.5 text-[14px] text-fg-2 max-w-[720px] leading-relaxed">
        도면을 보고 떠올린 시간 옆에, 비슷한 작업이 실제로 걸린 시간을 나란히 둡니다. 숫자를 정하는 건 여전히 사장님이고, 화면은 근거를 꺼내 놓기만 합니다.
      </p>

      <div className="mt-6 grid lg:grid-cols-[360px_1fr] gap-5">
        <section className="bg-panel rounded-2xl hair p-5 space-y-3.5 self-start">
          <h2 className="text-[15px] font-semibold">문의 내용</h2>
          <F k="고객">
            <input value={f.customer} onChange={set("customer")} />
          </F>
          <F k="품명">
            <input value={f.name} onChange={set("name")} />
          </F>
          <F k="소재">
            <select value={f.material} onChange={set("material")}>
              {MATERIALS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </F>
          <div className="grid grid-cols-3 gap-2">
            <F k="지름(Ø)">
              <input type="number" value={f.dia} onChange={set("dia")} />
            </F>
            <F k="두께">
              <input type="number" value={f.t} onChange={set("t")} />
            </F>
            <F k="수량">
              <input type="number" value={f.qty} onChange={set("qty")} />
            </F>
          </div>
          <F k="공정">
            <select value={f.op} onChange={set("op")}>
              <option>선반 + MCT</option>
              <option>MCT 단독</option>
              <option>선반 단독</option>
              <option>5축</option>
            </select>
          </F>
          <F k="개당 소재비">
            <input type="number" value={f.matCost} onChange={set("matCost")} />
          </F>
          <div className="pt-2 border-t border-line">
            <div className="label mb-2">도면 보고 떠올린 시간</div>
            <div className="grid grid-cols-2 gap-2">
              <F k="셋업(분)">
                <input type="number" value={f.gutSetup} onChange={set("gutSetup")} />
              </F>
              <F k="개당 가공(분)">
                <input type="number" step="0.1" value={f.gutCycle} onChange={set("gutCycle")} />
              </F>
            </div>
          </div>
        </section>

        <div className="space-y-5 min-w-0">
          <section className="bg-panel rounded-2xl hair p-6">
            <div className="grid md:grid-cols-[1fr_auto_1fr] gap-5 items-stretch">
              <Price k="떠올린 시간으로" setup={f.gutSetup} cycle={f.gutCycle} v={gut} dim />
              <div className="hidden md:grid place-items-center text-fg-3 text-[13px]">→</div>
              <Price k={`실측 기록 ${basis.length}건으로`} setup={recSetup} cycle={recCycle} v={rec} />
            </div>
            <div className="mt-5 rounded-xl bg-panel-2 p-4 flex flex-wrap items-center gap-4">
              <div className="flex-1 min-w-[240px] text-[14px] leading-relaxed">
                {basis.length ? (
                  <>
                    비슷한 작업은 실제로 셋업 <b className="num">{recSetup}분</b>, 개당 <b className="num">{recCycle.toFixed(1)}분</b>이 걸렸습니다. 떠올린 시간으로 견적을 내면 개당{" "}
                    <b className="num text-orange">{won(rec - gut)}</b>({gap}%)를 덜 받게 됩니다.
                  </>
                ) : (
                  "같은 소재로 비슷한 크기의 작업 기록이 아직 없습니다. 이번 작업이 끝나면 다음부터 근거가 생깁니다."
                )}
              </div>
              <button onClick={() => setUsed(!used)} className={`h-11 px-5 rounded-lg text-[14px] font-bold ${used ? "bg-green/15 text-green" : "bg-orange text-[#1a0d06]"}`}>
                {used ? "견적서에 넣었습니다" : `개당 ${won(rec)}로 견적서 쓰기`}
              </button>
            </div>
          </section>

          <section className="bg-panel rounded-2xl hair p-6">
            <h2 className="text-[15px] font-semibold">비슷한 과거 작업</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-[13.5px] min-w-[760px]">
                <thead className="text-fg-3 text-[11.5px] text-left">
                  <tr className="border-b border-line">
                    <th className="py-2 font-medium">작업</th>
                    <th className="font-medium">비슷한 이유</th>
                    <th className="font-medium text-right">셋업 견적→실측</th>
                    <th className="font-medium text-right">개당 견적→실측</th>
                    <th className="font-medium text-right">받은 단가</th>
                  </tr>
                </thead>
                <tbody>
                  {sim.map((p) => {
                    const inBasis = basis.includes(p);
                    return (
                      <tr key={p.id} className={`border-b border-line-2 ${inBasis ? "" : "opacity-45"}`}>
                        <td className="py-3">
                          <div className="font-medium">{p.name}</div>
                          <div className="text-[11.5px] text-fg-3 mono">
                            {p.id} · {p.date} · {p.material} · {p.size} · {p.qty}개
                          </div>
                        </td>
                        <td>
                          <div className="flex flex-wrap gap-1">
                            {p.why.map((w) => (
                              <span key={w} className={`text-[11px] px-1.5 py-0.5 rounded ${w.includes("다름") ? "text-fg-3 hair" : "bg-panel-2 text-fg-2"}`}>
                                {w}
                              </span>
                            ))}
                            {!inBasis && <span className="text-[11px] px-1.5 py-0.5 rounded text-fg-3">참고만</span>}
                          </div>
                        </td>
                        <td className="text-right num">
                          <span className="text-fg-3">{p.estSetup}</span> → <b className={p.actSetup / p.estSetup > 1.3 ? "text-orange" : ""}>{p.actSetup}</b>분
                        </td>
                        <td className="text-right num">
                          <span className="text-fg-3">{p.estCycle.toFixed(1)}</span> → <b>{p.actCycle.toFixed(1)}</b>분
                        </td>
                        <td className="text-right num">{won(p.price)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="bg-panel rounded-2xl hair p-6">
            <div className="flex items-baseline">
              <h2 className="text-[15px] font-semibold">6개월 동안 견적을 25% 넘게 넘긴 작업</h2>
              <span className="ml-auto text-[12px] text-fg-3">5건 중 4건이 셋업에서 벌어졌습니다</span>
            </div>
            <ul className="mt-3 grid md:grid-cols-2 gap-2">
              {LOSSES.map((l) => (
                <li key={l.id}>
                  <button onClick={() => ctx.go(`job/${l.id}`)} className="w-full text-left rounded-xl bg-panel-2 px-4 py-3 flex items-center gap-3">
                    <span className="num text-[18px] font-bold text-orange w-14">+{l.over}%</span>
                    <span className="min-w-0">
                      <span className="block text-[13.5px] font-medium truncate">{l.name}</span>
                      <span className="block text-[12px] text-fg-3 truncate">{l.reason}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

function F({ k, children }: { k: string; children: React.ReactElement }) {
  return (
    <label className="block">
      <span className="label">{k}</span>
      <div className="mt-1 [&>input]:w-full [&>select]:w-full [&>*]:h-10 [&>*]:rounded-lg [&>*]:px-3 [&>*]:text-[14px] [&>*]:outline-none [&>*]:shadow-[inset_0_0_0_1px_var(--color-line)] [&>*:focus]:shadow-[inset_0_0_0_1.5px_var(--color-orange)]">{children}</div>
    </label>
  );
}

function Price({ k, setup, cycle, v, dim }: { k: string; setup: number; cycle: number; v: number; dim?: boolean }) {
  return (
    <div className={`rounded-xl p-5 ${dim ? "bg-panel-2" : "bg-panel-2 shadow-[inset_0_0_0_1.5px_var(--color-orange)]"}`}>
      <div className="label">{k}</div>
      <div className={`mt-2 num text-[38px] font-bold leading-none ${dim ? "text-fg-2" : ""}`}>{won(v)}</div>
      <div className="mt-2 text-[12.5px] text-fg-3 num">
        개당 · 셋업 {setup}분 · 가공 {cycle.toFixed(1)}분 · 관리비·이윤 30%
      </div>
    </div>
  );
}
