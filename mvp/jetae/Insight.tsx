import { useStored } from "../shared/store";
import { LATE_BY_HOUR, WEEKDAY_FIRST_HEAT } from "./data";
import type { Ctx } from "./App";

export default function Insight(_: { ctx: Ctx }) {
  const [applied, setApplied] = useStored<Record<string, boolean>>("jetae:applied", () => ({}));
  const toggle = (k: string) => setApplied({ ...applied, [k]: !applied[k] });

  return (
    <div className="max-w-[1100px] mx-auto px-5 md:px-8 py-8">
      <div className="label">최근 28일 · 기록 1,104건</div>
      <h1 className="mt-1 text-[30px] font-bold tight">기록이 쌓이면 보이는 것</h1>
      <p className="mt-2 text-[15px] text-ink-2 max-w-[680px] leading-relaxed">
        분석은 기록이 4주 이상 쌓였을 때만 보여 줍니다. 모든 제안에는 근거가 된 기록이 함께 붙고, 적용 여부는 품질 담당이 정합니다.
      </p>

      <div className="mt-8 grid md:grid-cols-2 gap-5">
        <Card
          tag="가열 · CCP-2B"
          title="월요일 첫 배치만 중심온도가 낮게 나옵니다"
          body="주말 동안 식은 솥으로 첫 배치를 시작하는 날, 평균 85.6℃로 기준선에 가깝습니다. 최근 4번의 월요일 중 2번은 이탈 후 다시 가열했습니다."
          act="월요일 08:00 가열 담당 화면에 '솥 예열 10분' 안내 띄우기"
          on={!!applied.monday}
          onToggle={() => toggle("monday")}
        >
          <Bars
            data={WEEKDAY_FIRST_HEAT.map((d) => ({ k: d.d, v: d.v, hi: d.dev > 0 }))}
            min={83}
            max={90}
            line={85}
            lineLabel="기준 85℃"
            fmt={(v) => v.toFixed(1)}
          />
        </Card>
        <Card
          tag="금속검출 · CCP-4P"
          title="13시 점검이 자주 늦습니다"
          body="점심 교대 직후 포장실에 사람이 비는 시간입니다. 최근 20번 중 11번이 15분 넘게 늦게 기록됐고, 다른 시간대는 3번 이하입니다."
          act="13시 알림을 12:50으로 당기고, 교대 후 인원에게 보내기"
          on={!!applied.lunch}
          onToggle={() => toggle("lunch")}
        >
          <Bars data={LATE_BY_HOUR.map((d) => ({ k: d.h + "시", v: d.late, hi: d.late > 5 }))} min={0} max={14} fmt={(v) => `${v}회`} />
        </Card>
      </div>

      <section className="mt-5 bg-card hair rounded-3xl p-6 grid md:grid-cols-3 gap-6">
        <Fact k="빠진 기록" v="0건" d="예정된 점검은 모두 기록됐습니다. 빠지면 그날 18시에 담당에게 알림이 갑니다." />
        <Fact k="나중에 고친 기록" v="2건" d="두 건 모두 고친 사람, 시각, 사유가 남아 있습니다. 심사 때 그대로 보여 줄 수 있습니다." />
        <Fact k="이탈 후 조치까지" v="평균 7분" d="이탈이 나면 그 자리에서 조치를 고르게 되어 있어, 조치 없는 이탈이 없습니다." />
      </section>
    </div>
  );
}

function Card(p: { tag: string; title: string; body: string; act: string; on: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <div className="bg-card hair rounded-3xl p-6 flex flex-col">
      <div className="text-[12px] font-semibold text-green">{p.tag}</div>
      <h2 className="mt-1.5 text-[20px] font-bold tight leading-snug">{p.title}</h2>
      <p className="mt-2 text-[14px] text-ink-2 leading-relaxed">{p.body}</p>
      <div className="mt-5">{p.children}</div>
      <div className="mt-auto pt-5">
        <div className="rounded-2xl bg-bg p-4 flex items-center gap-3">
          <div className="flex-1 text-[13.5px]">
            <div className="text-[11.5px] text-ink-3">제안</div>
            <div className="font-medium mt-0.5">{p.act}</div>
          </div>
          <button onClick={p.onToggle} className={`h-9 px-3.5 rounded-lg text-[13px] font-semibold shrink-0 ${p.on ? "bg-green-soft text-green" : "bg-ink text-white"}`}>
            {p.on ? "적용됨" : "적용"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Bars({ data, min, max, line, lineLabel, fmt }: { data: { k: string; v: number; hi: boolean }[]; min: number; max: number; line?: number; lineLabel?: string; fmt: (v: number) => string }) {
  const H = 150;
  const y = (v: number) => H - ((v - min) / (max - min)) * H;
  return (
    <div className="relative" style={{ height: H + 26 }}>
      {line != null && (
        <div className="absolute left-0 right-0 border-t border-dashed border-red" style={{ top: y(line) }}>
          <span className="absolute left-0 top-1 text-[11px] text-red font-medium bg-card pr-1.5">{lineLabel}</span>
        </div>
      )}
      <div className="absolute inset-x-0 top-0 flex items-end gap-3" style={{ height: H }}>
        {data.map((d) => (
          <div key={d.k} className="flex-1 flex flex-col items-center justify-end h-full">
            <span className={`text-[12px] num mb-1 ${d.hi ? "font-semibold" : "text-ink-3"}`}>{fmt(d.v)}</span>
            <div className={`w-full max-w-[44px] rounded-t-md ${d.hi ? "bg-ink" : "bg-line"}`} style={{ height: H - y(d.v) }} />
          </div>
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex gap-3 border-t border-line pt-1.5">
        {data.map((d) => (
          <span key={d.k} className="flex-1 text-center text-[12px] text-ink-2">
            {d.k}
          </span>
        ))}
      </div>
    </div>
  );
}

const Fact = ({ k, v, d }: { k: string; v: string; d: string }) => (
  <div>
    <div className="label">{k}</div>
    <div className="mt-1.5 text-[26px] font-bold num tight">{v}</div>
    <p className="mt-1.5 text-[13px] text-ink-2 leading-relaxed">{d}</p>
  </div>
);
