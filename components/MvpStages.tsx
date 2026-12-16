import type { Project, MvpCase } from "@/lib/portfolio";
import { MVP_STAGES, mvpStagesOf } from "@/lib/portfolio";
import MvpRail from "@/components/MvpRail";
import ReelVideo from "@/components/ReelVideo";

// MVP 사례 상세: 홍보영상과 같은 개발 절차(요구사항 → 분석 → 설계·계획 → 제작 → 고객 확인 → 그다음) 순서로 보여 줍니다.
// 비어 있는 선택 칸(받은 자료, 미룬 것, 고객 의견 등)은 그 상자만 숨깁니다.

const has = (v?: unknown[]) => !!v && v.length > 0;

function Stage({ id, label, title, children }: { id: string; label: string; title: string; children: React.ReactNode }) {
  return (
    <article className="mvp-stage" id={`mvp-${id}`}>
      <div className="wrap">
        <div className="mvp-st-h rv">
          <p className="mvp-st-k">
            <i aria-hidden="true" />
            {label}
          </p>
          <h2>{title}</h2>
        </div>
        <div className="mvp-st-b">{children}</div>
      </div>
    </article>
  );
}

function Box({ title, items, hot }: { title: string; items?: string[]; hot?: boolean }) {
  if (!has(items)) return null;
  return (
    <div className={hot ? "mvp-box hot rv" : "mvp-box rv"}>
      <h3>{title}</h3>
      <ul>
        {items!.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}

export default function MvpStages({ p, m }: { p: Project; m: MvpCase }) {
  const label = (id: string) => MVP_STAGES.find((s) => s.id === id)!.label;
  const contracted = m.next.outcome === "contracted";
  return (
    <>
      <MvpRail stages={mvpStagesOf(m)} />

      <Stage id="requirement" label={label("requirement")} title="고객이 보내 주신 것">
        <p className="mvp-quote rv">“{m.requirement.summary}”</p>
        <p className="mvp-cap muted">요구사항 요약 · 고객 원문은 공개하지 않습니다</p>
        {has(m.requirement.materials) && (
          <ul className="mvp-chips rv">
            {m.requirement.materials!.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
      </Stage>

      <Stage id="analysis" label={label("analysis")} title="무엇을 풀어야 하는지 먼저 정했습니다">
        <p className="mvp-quote dim rv">핵심 문제: {m.analysis.problem}</p>
        {has(m.analysis.roles) && (
          <div className="mvp-grid">
            {m.analysis.roles!.map((r) => (
              <div key={r.name} className="mvp-box rv">
                <h3>{r.name}</h3>
                <p>{r.body}</p>
              </div>
            ))}
          </div>
        )}
        <div className="mvp-grid">
          <Box title="이번 MVP에 넣은 것" items={m.analysis.scope} hot />
          <Box title="본 개발로 미룬 것" items={m.analysis.later} />
        </div>
      </Stage>

      <Stage id="design" label={label("design")} title="화면 흐름과 개발 계획을 세웠습니다">
        <ol className="mvp-flow rv">
          {m.design.flow.map((s) => (
            <li key={s.name}>
              <b>{s.name}</b>
              {s.body}
            </li>
          ))}
        </ol>
        {has(m.design.plan) && (
          <dl className="mvp-plan">
            {m.design.plan!.map((s) => (
              <div key={s.title} className="rv">
                <dt>{s.title}</dt>
                <dd>{s.body}</dd>
              </div>
            ))}
          </dl>
        )}
      </Stage>

      <Stage id="build" label={label("build")} title="계획대로, 실제로 동작하게 만들었습니다">
        {m.build.video && (
          <div className="reel-frame mvp-video rv">
            <ReelVideo src={m.build.video.src} poster={m.build.video.poster} label={`${p.client} MVP 화면 녹화`} />
          </div>
        )}
        {has(m.build.screens) && (
          <ul className="mvp-screens">
            {m.build.screens!.map((s) => (
              <li key={s.src} className="rv">
                <a href={s.src} target="_blank" rel="noopener" aria-label={`${s.alt} 크게 보기`}>
                  <img src={s.src} alt={s.alt} loading="lazy" />
                </a>
                <span>{s.alt}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mvp-grid">
          <Box title="핵심 기능" items={m.build.features} />
          <Box title="사용 기술" items={m.build.tech} />
        </div>
      </Stage>

      <Stage id="review" label={label("review")} title={has(m.review.revision) ? "직접 써 보시고, 한 번 고쳤습니다" : "직접 써 보시고 확인했습니다"}>
        <div className="mvp-grid">
          <Box title="고객이 확인한 것" items={m.review.checked} />
          <Box title="무료 수정 1회" items={m.review.revision} />
        </div>
        {m.review.quote && (
          <figure className="mvp-voice rv">
            <blockquote>
              <p>“{m.review.quote}”</p>
            </blockquote>
            <figcaption className="muted">{p.client}</figcaption>
          </figure>
        )}
      </Stage>

      {m.next.outcome !== "declined" && (
      <Stage id="next" label={label("next")} title={contracted ? "지름길로 확인했고, 이제 큰길을 냅니다" : "지름길로 먼저 확인했습니다"}>
        <div className={has(m.next.roadmap) ? "mvp-road rv" : "mvp-road one rv"}>
          <div className="sc">
            <h3>MVP · 지름길</h3>
            <p>
              {mvpLine(m)}로 방향이 맞는지 먼저 확인했습니다.
            </p>
            {contracted && <b>→ 본 계약</b>}
            {m.next.outcome === "reviewing" && <b>→ 고객사 검토 중</b>}
          </div>
          {has(m.next.roadmap) && (
            <div className="mn">
              <h3>{contracted ? "본 개발 · 큰길 (같은 팀이 이어서)" : "본 개발로 이어진다면 · 큰길"}</h3>
              <ol>
                {m.next.roadmap!.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </Stage>
      )}
    </>
  );
}

const mvpLine = (m: MvpCase) => `핵심 화면 ${m.design.flow.length}개와 핵심 기능 ${m.build.features.length}개`;
