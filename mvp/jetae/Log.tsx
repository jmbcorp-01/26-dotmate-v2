import { useState } from "react";
import { CCPS, MANAGER, WORKERS, hm, type CcpKind } from "./data";
import { ACT_KO } from "./i18n";
import { fmtV } from "./data";
import type { Ctx } from "./App";
import { dayOffset, ymd } from "../shared/store";

const TABS: CcpKind[] = ["heat", "wash", "cool", "metal", "fridge"];
const TITLE: Record<CcpKind, string> = {
  wash: "세척·소독 공정 모니터링 일지",
  heat: "가열 공정 모니터링 일지",
  cool: "냉각 공정 모니터링 일지",
  metal: "금속검출 공정 모니터링 일지",
  fridge: "냉장 보관 온도 점검표",
};

export default function Log({ ctx }: { ctx: Ctx }) {
  const [k, setK] = useState<CcpKind>("heat");
  const ccp = CCPS[k];
  const rows = ctx.checks.filter((c) => c.kind === k).sort((a, b) => a.due - b.due);
  const done = rows.filter((c) => c.status === "done");
  const devs = done.filter((c) => c.ok === false);
  const name = (id?: string) => WORKERS.find((w) => w.id === id)?.name ?? "";
  const allVerified = devs.every((d) => d.verified);
  const writers = [...new Set(done.map((d) => name(d.by)))];

  return (
    <div className="max-w-[1000px] mx-auto px-5 py-8">
      <div className="no-print flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <button key={t} onClick={() => setK(t)} className={`h-9 px-3.5 rounded-lg text-[13.5px] ${k === t ? "bg-ink text-white font-semibold" : "hair bg-card text-ink-2"}`}>
            {CCPS[t].code} {CCPS[t].name}
          </button>
        ))}
        <button onClick={() => print()} className="ml-auto h-9 px-4 rounded-lg bg-green text-white text-[13.5px] font-semibold">
          인쇄 · PDF 저장
        </button>
      </div>
      <p className="no-print mt-3 text-[13px] text-ink-3">
        현장 태블릿에서 누른 값이 그대로 법정 서식에 채워집니다. 심사 때 이 화면을 출력하거나 기간을 정해 한 번에 내려받습니다.
      </p>

      <div className="paper mt-5 p-8 md:p-10 text-[#1b1b1b]">
        <div className="flex items-start gap-6">
          <div className="flex-1">
            <div className="text-[12px] text-[#555]">문서번호 HACCP-{ccp.code}-{ymd(dayOffset(0)).replaceAll("-", "")}</div>
            <h1 className="mt-1 text-[22px] font-bold tight">
              중요관리점({ccp.code}) {TITLE[k]}
            </h1>
          </div>
          <table className="form shrink-0 text-center">
            <tbody>
              <tr>
                <th className="w-28">작성</th>
                <th className="w-20">검토</th>
                <th className="w-20">승인</th>
              </tr>
              <tr className="h-12">
                <td className="text-[11.5px]">{writers.join(", ") || "-"}</td>
                <td className="text-[11.5px]">{allVerified && done.length ? MANAGER.split(" ")[0] : ""}</td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>

        <table className="form w-full mt-6">
          <tbody>
            <tr>
              <th className="w-28 text-left">점검 일자</th>
              <td className="num">{ymd(dayOffset(0))}</td>
              <th className="w-28 text-left">공정</th>
              <td>{ccp.name}</td>
            </tr>
            <tr>
              <th className="text-left">한계기준</th>
              <td colSpan={3}>{ccp.limit}</td>
            </tr>
            <tr>
              <th className="text-left">점검 주기</th>
              <td colSpan={3}>{k === "metal" ? "작업 시작 전 및 2시간마다" : k === "fridge" ? "4시간마다" : "배치마다"}</td>
            </tr>
          </tbody>
        </table>

        <table className="form w-full mt-4 text-center">
          <thead>
            <tr>
              <th>배치</th>
              <th>{k === "metal" || k === "fridge" ? "설비" : "제품명"}</th>
              <th>예정 시각</th>
              <th>측정 시각</th>
              <th>{k === "metal" ? "Fe 2.0 / SUS 2.5" : `측정값(${ccp.unit})`}</th>
              <th>판정</th>
              <th>점검자</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="h-8">
                <td className="num">{c.batch}</td>
                <td>{c.product}</td>
                <td className="num">{hm(c.due)}</td>
                <td className="num">{c.at != null ? hm(c.at) : ""}</td>
                <td className="num">{c.status === "pending" ? "" : k === "metal" ? (c.pass ? "검출 / 검출" : "미검출") : fmtV(k, c.value!, false)}</td>
                <td className={c.ok === false ? "font-bold" : ""}>{c.status === "pending" ? "" : c.ok ? "적합" : "부적합"}</td>
                <td>{name(c.by)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-6 text-[13px] font-bold">한계기준 이탈 시 개선조치</div>
        <table className="form w-full mt-2">
          <thead>
            <tr>
              <th className="w-24">발생 시각</th>
              <th>이탈 내용</th>
              <th>개선조치</th>
              <th className="w-28">조치 후 확인</th>
              <th className="w-24">확인자</th>
            </tr>
          </thead>
          <tbody>
            {devs.length === 0 ? (
              <tr className="h-9">
                <td colSpan={5} className="text-center text-[#666]">
                  해당 없음
                </td>
              </tr>
            ) : (
              devs.map((c) => (
                <tr key={c.id}>
                  <td className="num text-center">{hm(c.at!)}</td>
                  <td>
                    {c.batch} {c.product} {c.value != null ? `${c.value}${ccp.unit} (기준 미달)` : "시편 미검출"}
                  </td>
                  <td>
                    {ACT_KO[c.action!]}
                    {c.actionNote ? ` · ${c.actionNote}` : ""}
                  </td>
                  <td className="num text-center">{c.recheck != null ? `${c.recheck}${ccp.unit} 적합` : "-"}</td>
                  <td className="text-center">{c.verified ? MANAGER.split(" ")[0] : ""}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <p className="mt-6 text-[11.5px] text-[#666] leading-relaxed">
          이 일지는 현장 태블릿 기록으로 작성되었습니다. 각 칸의 원래 입력 시각과 입력자, 수정 이력은 시스템에 함께 보관되며, 사후에 값을 바꾸면 수정 이력이 남습니다.
        </p>
      </div>
    </div>
  );
}
