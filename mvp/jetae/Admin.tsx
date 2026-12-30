import { CCPS, MANAGER, WORKERS, hm, virtualNow, type CcpKind, type Check } from "./data";
import { ACT_KO } from "./i18n";
import { fmtV } from "./data";
import type { Ctx } from "./App";
import { dayOffset, md, wd } from "../shared/store";
import line from "./img/line.webp";

const ROWS: CcpKind[] = ["wash", "heat", "cool", "metal", "fridge"];
const START = 8 * 60;
const END = 18 * 60;
const pos = (m: number) => `${((m - START) / (END - START)) * 100}%`;

const state = (c: Check) => (c.status === "pending" ? "pending" : c.ok === false ? "dev" : c.at! - c.due > 15 ? "late" : "ok");
const COLOR = { pending: "bg-card shadow-[inset_0_0_0_1.5px_var(--color-ink-3)]", dev: "bg-red", late: "bg-amber", ok: "bg-green" };

export default function Admin({ ctx }: { ctx: Ctx }) {
  const now = virtualNow();
  const today = dayOffset(0);
  const done = ctx.checks.filter((c) => c.status === "done");
  const onTime = done.filter((c) => c.at! - c.due <= 15).length;
  const late = done.length - onTime;
  const devs = done.filter((c) => c.ok === false);
  const left = ctx.checks.filter((c) => c.status === "pending").length;
  const name = (id?: string) => WORKERS.find((w) => w.id === id)?.name ?? "";

  const verify = (id: string) => ctx.setChecks((p) => p.map((c) => (c.id === id ? { ...c, verified: true } : c)));

  return (
    <div className="max-w-[1240px] mx-auto px-5 md:px-8 py-8">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <div className="label num">
            {md(today)} ({wd(today)}) · 지금 {hm(now)}
          </div>
          <h1 className="mt-1 text-[30px] font-bold tight">오늘 CCP 현황</h1>
        </div>
        <div className="ml-auto flex gap-2 no-print">
          <button onClick={() => ctx.go("log")} className="h-10 px-4 rounded-xl bg-ink text-white text-[14px] font-semibold">
            오늘 일지 보기
          </button>
          <button onClick={ctx.reset} className="h-10 px-4 rounded-xl hair bg-card text-[14px] text-ink-2">
            처음 상태로
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat k="제때 기록" v={`${done.length ? Math.round((onTime / done.length) * 100) : 0}%`} sub={`${onTime} / ${done.length}건 · 15분 안`} tone="green" />
        <Stat k="늦은 기록" v={`${late}건`} sub="15분 넘게 지나 기록" tone={late ? "amber" : undefined} />
        <Stat k="이탈과 조치" v={`${devs.length}건`} sub={devs.every((d) => d.verified) ? "모두 확인됨" : "확인 필요 " + devs.filter((d) => !d.verified).length + "건"} tone={devs.length ? "red" : undefined} />
        <Stat k="남은 점검" v={`${left}건`} sub="18:00까지" />
      </div>

      {/* 하루 타임라인 */}
      <section className="mt-6 bg-card hair rounded-3xl p-6">
        <div className="flex items-center gap-4">
          <h2 className="text-[17px] font-semibold">하루 타임라인</h2>
          <div className="ml-auto hidden sm:flex gap-4 text-[12.5px] text-ink-2">
            <Legend c="bg-green" t="제때" />
            <Legend c="bg-amber" t="늦음" />
            <Legend c="bg-red" t="이탈" />
            <Legend c="bg-card shadow-[inset_0_0_0_1.5px_var(--color-ink-3)]" t="예정" />
          </div>
        </div>
        <div className="mt-5 overflow-x-auto">
          <div className="min-w-[760px]">
            <div className="relative ml-[150px] h-5 text-[11.5px] text-ink-3 num">
              {Array.from({ length: 11 }, (_, i) => (
                <span key={i} className="absolute -translate-x-1/2" style={{ left: pos(START + i * 60) }}>
                  {String(8 + i).padStart(2, "0")}
                </span>
              ))}
            </div>
            <div className="relative">
              {ROWS.map((k) => (
                <div key={k} className="flex items-center h-12 border-t border-line-2">
                  <div className="w-[150px] shrink-0 pr-3">
                    <div className="text-[13.5px] font-semibold">{CCPS[k].name}</div>
                    <div className="text-[11.5px] text-ink-3 num">{CCPS[k].code}</div>
                  </div>
                  <div className="relative flex-1 h-full">
                    {ctx.checks
                      .filter((c) => c.kind === k)
                      .map((c) => (
                        <span
                          key={c.id}
                          title={`${hm(c.due)} ${c.batch} ${c.product}${c.value != null ? " · " + c.value + CCPS[k].unit : ""}`}
                          className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full ${COLOR[state(c)]}`}
                          style={{ left: pos(c.due) }}
                        />
                      ))}
                  </div>
                </div>
              ))}
              <div className="absolute top-0 bottom-0 left-[150px] right-0 pointer-events-none">
                <div className="absolute top-0 bottom-0 w-px bg-ink" style={{ left: pos(now) }}>
                  <span className="absolute -top-5 -translate-x-1/2 text-[11px] font-semibold bg-ink text-white rounded px-1.5 num">{hm(now)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-6 grid lg:grid-cols-[1fr_380px] gap-6">
        <section className="bg-card hair rounded-3xl p-6">
          <h2 className="text-[17px] font-semibold">이탈과 조치</h2>
          <p className="mt-1 text-[13px] text-ink-3">현장에서 조치까지 기록되면 여기서 확인 서명만 하면 됩니다. 서명은 일지의 '확인자' 칸에 들어갑니다.</p>
          {devs.length === 0 && <div className="mt-6 text-ink-3 text-[14px]">오늘은 이탈이 없습니다.</div>}
          <ul className="mt-4 space-y-3">
            {devs.map((c) => (
              <li key={c.id} className="rounded-2xl bg-bg p-4">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-[12px] font-semibold text-red">{CCPS[c.kind].code} 이탈</span>
                  <span className="text-[15px] font-semibold">
                    {c.batch} {c.product} · {CCPS[c.kind].name}
                  </span>
                  <span className="ml-auto text-[12.5px] text-ink-3 num">
                    {hm(c.at!)} · {name(c.by)}
                  </span>
                </div>
                <div className="mt-3 grid sm:grid-cols-3 gap-2 text-[13.5px]">
                  <Cell k="측정" v={c.value != null ? fmtV(c.kind, c.value) : "시편 미검출"} red />
                  <Cell k="조치" v={`${ACT_KO[c.action!]}${c.actionNote ? " · " + c.actionNote : ""}`} />
                  <Cell k="조치 후" v={c.recheck != null ? `${fmtV(c.kind, c.recheck)} (기준 충족)` : "재측정 없음"} />
                </div>
                <div className="mt-3 flex justify-end">
                  {c.verified ? (
                    <span className="text-[13px] text-green font-semibold">확인 서명 완료 · {MANAGER}</span>
                  ) : (
                    <button onClick={() => verify(c.id)} className="h-9 px-4 rounded-lg bg-ink text-white text-[13px] font-semibold">
                      확인 서명
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <h2 className="mt-8 text-[17px] font-semibold">최근 기록</h2>
          <table className="mt-3 w-full text-[13.5px]">
            <thead className="text-ink-3 text-left text-[12px]">
              <tr className="border-b border-line">
                <th className="py-2 font-medium">예정</th>
                <th className="font-medium">기록</th>
                <th className="font-medium">점검</th>
                <th className="font-medium">배치</th>
                <th className="font-medium text-right">값</th>
                <th className="font-medium pl-4">기록자</th>
              </tr>
            </thead>
            <tbody>
              {done
                .slice()
                .sort((a, b) => b.at! - a.at!)
                .slice(0, 8)
                .map((c) => (
                  <tr key={c.id} className="border-b border-line-2">
                    <td className="py-2.5 num text-ink-3">{hm(c.due)}</td>
                    <td className={`num ${c.at! - c.due > 15 ? "text-amber font-semibold" : ""}`}>{hm(c.at!)}</td>
                    <td>{CCPS[c.kind].name}</td>
                    <td className="text-ink-2">
                      {c.batch} {c.product}
                    </td>
                    <td className={`text-right num ${c.ok === false ? "text-red font-semibold" : ""}`}>{c.value != null ? fmtV(c.kind, c.value) : c.pass ? "검출" : "미검출"}</td>
                    <td className="pl-4 text-ink-2">{name(c.by)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </section>

        <aside className="space-y-6">
          <div className="bg-card hair rounded-3xl overflow-hidden">
            <img src={line} alt="" className="w-full aspect-[16/9] object-cover" />
            <div className="p-5">
              <div className="text-[15px] font-semibold">작업장 1층 · 태블릿 2대</div>
              <p className="mt-1.5 text-[13px] text-ink-2 leading-relaxed">
                가열솥 옆과 포장실 입구에 한 대씩. 점검 시간이 되면 화면이 먼저 알려 주고, 작업자는 숫자만 누릅니다. 종이 일지는 쓰지 않습니다.
              </p>
            </div>
          </div>
          <div className="bg-card hair rounded-3xl p-5">
            <h2 className="text-[15px] font-semibold">작업자별 오늘 기록</h2>
            <ul className="mt-3 space-y-2.5">
              {WORKERS.map((w) => {
                const mine = done.filter((c) => c.by === w.id);
                return (
                  <li key={w.id} className="flex items-center gap-3 text-[13.5px]">
                    <span className="w-8 h-8 rounded-full bg-line-2 grid place-items-center text-[12.5px] font-semibold">{w.name[0]}</span>
                    <span className="flex-1">
                      {w.name}
                      <span className="text-ink-3 ml-1.5 text-[12px]">{w.role}</span>
                    </span>
                    <span className="num font-semibold">{mine.length}건</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Stat({ k, v, sub, tone }: { k: string; v: string; sub: string; tone?: "green" | "amber" | "red" }) {
  const c = tone === "green" ? "text-green" : tone === "amber" ? "text-amber" : tone === "red" ? "text-red" : "";
  return (
    <div className="bg-card hair rounded-2xl p-5">
      <div className="label">{k}</div>
      <div className={`mt-2 text-[32px] font-bold num tight leading-none ${c}`}>{v}</div>
      <div className="mt-2 text-[12.5px] text-ink-3">{sub}</div>
    </div>
  );
}
const Legend = ({ c, t }: { c: string; t: string }) => (
  <span className="flex items-center gap-1.5">
    <span className={`w-2.5 h-2.5 rounded-full ${c}`} />
    {t}
  </span>
);
const Cell = ({ k, v, red }: { k: string; v: string; red?: boolean }) => (
  <div className="bg-card rounded-xl px-3 py-2">
    <div className="text-[11.5px] text-ink-3">{k}</div>
    <div className={`mt-0.5 font-medium ${red ? "text-red" : ""}`}>{v}</div>
  </div>
);
