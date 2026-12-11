import Link from "next/link";
import { services } from "@/lib/services";
import AxName from "@/components/AxName";
import KeyVisual from "@/components/KeyVisual";
import { sortedProjects, getProject } from "@/lib/portfolio";
import CtaBand from "@/components/CtaBand";
import Phrase from "@/components/Phrase";
import JsonLd from "@/components/JsonLd";
import ReelVideo from "@/components/ReelVideo";
import { faqs } from "@/lib/faq";
import { mvpRuleList, mvpSteps, mvpTerms } from "@/lib/mvp";
import { site, pageMeta, orgId } from "@/lib/site";

export const metadata = pageMeta({
  description:
    "요구사항을 주시면 24시간 안에 직접 써 볼 수 있는 MVP로 보여 드립니다. 2017년부터 쇼핑몰, ERP, 앱, 홈페이지를 만들어 온 닷메이트. MVP 확인까지 비용 없이, 보고 나서 계약을 정하세요.",
  path: "/",
});

const homeLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${site.url}/#webpage`,
      url: `${site.url}/`,
      name: site.defaultTitle,
      inLanguage: "ko-KR",
      isPartOf: { "@id": `${site.url}/#website` },
      about: { "@id": orgId },
    },
    {
      "@type": "ItemList",
      name: "닷메이트 서비스",
      itemListElement: services.map((s, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: `${s.system} 개발 (${s.serviceType})`,
        url: `${site.url}/services/${s.slug}/`,
      })),
    },
    {
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

const serviceLabel: Record<string, string> = { commerce: "커머스", erp: "ERP", app: "앱", web: "웹" };
const shortClient = (c: string) => c.replace(/^\(주\)\s*/, "");

// MVP 다음이 진짜 개발: MVP에서 멈추는 곳과 본 개발까지 잇는 팀의 차이.
const gap = [
  { k: "누가 만드나", a: "1인 개발자나 템플릿 조립으로 시안만 만들고 끝나는 경우가 많습니다.", b: "2017년부터 개발해 온 팀이 MVP부터 본 개발까지 맡습니다." },
  { k: "결제·회원·보안", a: "MVP에서 멈추거나 다시 만들어야 합니다.", b: "MVP를 만든 팀이 그대로 이어서 붙입니다." },
  { k: "사용자가 늘 때", a: "처음 구조로는 버티지 못하는 경우가 많습니다.", b: "확장을 생각한 구조로 다시 다듬습니다." },
  { k: "오픈 이후", a: "만든 사람 한 명에게 기대게 됩니다.", b: "운영과 개선까지 팀이 맡습니다." },
  { k: "소스 코드", a: "어디에 무엇이 있는지 알기 어렵습니다.", b: "개발이 끝나면 소스 코드 전체를 넘겨 드립니다." },
  { k: "계약과 정산", a: "개인 거래라 계약서나 세금계산서가 어려울 수 있습니다.", b: "법인과 계약하고 세금계산서를 발행합니다." },
];

// 대표 사례와 수치. 숫자는 lib/portfolio.ts의 metrics에서 가져옵니다.
const reelSlugs = ["saenggak", "noriva"];
const numSlugs: { slug: string; pick: string }[] = [
  { slug: "noriva", pick: "70%+" },
  { slug: "matchum", pick: "90%+" },
  { slug: "nongbujangteo", pick: "2개월" },
  { slug: "ai-trading", pick: "10+" },
];

export default function Home() {
  const works = sortedProjects();
  // 속도의 근거(생각)와 끝까지 만든 결과(노리바)를 각자 맞는 자리에 둡니다.
  const [speedReel, endReel] = reelSlugs.map((slug) => getProject(slug));
  const nums = numSlugs.flatMap(({ slug, pick }) => {
    const p = getProject(slug);
    const m = p?.metrics?.find((x) => x.value === pick);
    return p && m ? [{ ...m, client: shortClient(p.client), slug }] : [];
  });

  return (
    <>
      <JsonLd data={homeLd} />
      <section className="hero" aria-label="소개">
        <KeyVisual />
        <div className="wrap">
          <p className="mono hero-kicker">dotmate · see it first, since 2017</p>
          <h1>
            <span className="line">먼저 보고,</span>
            <span className="line">그다음에 정하세요.</span>
          </h1>
          <div className="hero-row">
            <p>
              <Phrase text="요구사항을 주시면|24시간 안에 직접 써 볼 수 있는|MVP로 보여 드립니다." />
            </p>
            <a href="#flow" className="scroll-cue mono">
              <i aria-hidden="true" />
              스크롤
            </a>
          </div>
        </div>
      </section>

      <section className="manifesto">
        <div className="wrap">
          <h2 className="mono">우리가 하는 일</h2>
          <p className="mf">
            견적서와 기획서로 설명하지 않습니다. 핵심 화면과 핵심 기능이 들어간 MVP로 먼저 보여 드리고, 계약은 고객이 보고 나서 정합니다. 2017년부터 웹, 앱, 쇼핑몰, 사내 시스템을 만들어 온 팀이라 가능한 속도입니다
            <span className="dot-red">.</span>
          </p>
        </div>
      </section>


      <section id="flow" className="sec proc flow" aria-label="24시간 MVP 진행 방식">
        <div className="wrap">
          <div className="sec-top rv">
            <h2>
              문의부터 계약 결정까지,
              <br />
              보고 나서 정합니다.
            </h2>
            <Link href="/start/request/" className="mono">
              요구사항 보내기 →
            </Link>
          </div>
          <ol>
            {mvpSteps.map((st, i) => (
              <li key={st.title} className={st.hot ? "rv hot" : "rv"}>
                <span className="mono">Step {String(i + 1).padStart(2, "0")}</span>
                <h3>{st.title}</h3>
                <p>{st.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {speedReel && (() => {
        const speedReelMetric = speedReel.metrics?.[0];
        return (
          <section className="sec reel">
            <div className="wrap">
              <div className="reel-intro rv">
                <p className="mono">24시간이 가능한 이유</p>
                <h2>
                  <Phrase text="MVP는 24시간,|출시까지 7일." />
                </h2>
                <p className="same-lead">
                  <Phrase text="AI로 설계, 코드, 테스트를 함께 돌리는 팀입니다.|소셜 앱 ‘생각’은 기획부터|웹·iOS·Android 스토어 출시까지 7일이 걸렸습니다." />
                </p>
              </div>

              <Link href={`/portfolio/${speedReel.slug}/`} className="feature">
                <div className={speedReel.video ? "reel-frame reel-wide" : "reel-frame"} data-reel>
                  {speedReel.video ? (
                    <ReelVideo src={speedReel.video.src} poster={speedReel.video.poster} label={`${speedReel.client} ${speedReel.category} 소개 영상`} />
                  ) : (
                    <img src={speedReel.image} alt={`${speedReel.client} ${speedReel.category} 화면`} />
                  )}
                </div>
                <div className="reel-cap">
                  <div>
                    <p className="mono">
                      Case study · {speedReel.client} · {speedReel.year}
                    </p>
                    <h2>
                      <Phrase text={speedReel.reelTitle ?? speedReel.title} />
                    </h2>
                  </div>
                  {speedReelMetric && (
                    <div className="metric-pair">
                      <div>
                        <b>{speedReelMetric.value}</b>
                        <span>{speedReelMetric.label}</span>
                      </div>
                    </div>
                  )}
                </div>
              </Link>
            </div>
          </section>
        );
      })()}

      <section className="sec same-ai" aria-label="MVP 다음이 진짜 개발">
        <div className="wrap">
          <p className="mono rv">MVP 다음이 진짜 개발</p>
          <h2 className="same-h rv">
            <Phrase text="빨리 만드는 곳은 많습니다.|끝까지 만드는 곳은 드뭅니다." />
          </h2>
          <p className="same-lead rv">
            <Phrase text="MVP는 시작일 뿐입니다.|고객이 확인한 MVP를|결제·보안·운영까지 갖춘 서비스로|같은 팀이 완성합니다." />
          </p>
          <div className="gap-table rv" role="table" aria-label="MVP에서 멈출 때와 끝까지 만들 때 비교">
            <div className="gap-row gap-head" role="row">
              <span role="columnheader" />
              <span role="columnheader" className="mono">MVP에서 멈추면</span>
              <span role="columnheader" className="mono">닷메이트와 끝까지</span>
            </div>
            {gap.map((g) => (
              <div key={g.k} className="gap-row" role="row">
                <strong role="rowheader">{g.k}</strong>
                <span role="cell" className="gap-a">{g.a}</span>
                <span role="cell">{g.b}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {endReel && (() => {
        const endReelMetric = endReel.metrics?.[0];
        return (
          <section className="sec reel">
            <div className="wrap">
              <div className="reel-intro rv">
                <p className="mono">끝까지 만든 결과</p>
              </div>

              <Link href={`/portfolio/${endReel.slug}/`} className="feature">
                <div className={endReel.video ? "reel-frame reel-wide" : "reel-frame"} data-reel>
                  {endReel.video ? (
                    <ReelVideo src={endReel.video.src} poster={endReel.video.poster} label={`${endReel.client} ${endReel.category} 소개 영상`} />
                  ) : (
                    <img src={endReel.image} alt={`${endReel.client} ${endReel.category} 화면`} />
                  )}
                </div>
                <div className="reel-cap">
                  <div>
                    <p className="mono">
                      Case study · {endReel.client} · {endReel.year}
                    </p>
                    <h2>
                      <Phrase text={endReel.reelTitle ?? endReel.title} />
                    </h2>
                  </div>
                  {endReelMetric && (
                    <div className="metric-pair">
                      <div>
                        <b>{endReelMetric.value}</b>
                        <span>{endReelMetric.label}</span>
                      </div>
                    </div>
                  )}
                </div>
              </Link>
            </div>
          </section>
        );
      })()}

      <section className="sec nums" aria-label="숫자로 보는 성과">
        <div className="wrap">
          <ul>
            {nums.map((n) => (
              <li key={n.slug} className="rv">
                <b className="num">{n.value}</b>
                <p>{n.label}</p>
                <small>{n.client}</small>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="services" className="sec svc">
        <div className="wrap">
          <div className="sec-top rv">
            <h2>
              무엇을
              <br />
              만들까요?
            </h2>
            <span className="mono">서비스 {services.length}종</span>
          </div>
          <ul className="svc-list">
            {services.map((s, i) => (
              <li key={s.slug} className="rv">
                <Link href={`/services/${s.slug}/`}>
                  <span className="no mono">{String(i + 1).padStart(2, "0")}</span>
                  <AxName name={s.name} className="nm" />
                  <span className="q">
                    {s.question.replace("|", " ")} {s.summary}.
                  </span>
                  <span className="arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="sec work">
        <div className="wrap">
          <div className="sec-top rv">
            <h2>최근 작업</h2>
            <Link href="/portfolio/" className="mono">
              공개 사례 {works.length}건 · 전체 보기 →
            </Link>
          </div>
          <ul className="work-list" data-peek>
            {works.map((p) => {
              const img = p.thumb ?? p.image;
              return (
                <li key={p.slug}>
                  <Link href={`/portfolio/${p.slug}/`} data-img={img}>
                    <span className="th" aria-hidden="true">
                      {img && <img src={img} alt="" loading="lazy" />}
                    </span>
                    <span className="cl">{shortClient(p.client)}</span>
                    <span className="ct">{p.title}</span>
                    <span className="yr mono">
                      {p.year} · {p.service ? serviceLabel[p.service] : "AI"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
      <div className="peek" aria-hidden="true">
        <img alt="" src={works[0]?.thumb ?? works[0]?.image ?? ""} />
      </div>

      <section id="mvp-terms" className="sec mvp-cond" aria-label="무료 MVP 조건">
        <div className="wrap">
          <div className="sec-top rv">
            <h2>
              무료 MVP,
              <br />
              이렇게 운영합니다.
            </h2>
            <Link href="/start/request/" className="mono">
              요구사항 보내기 →
            </Link>
          </div>
          <dl className="terms rv">
            {mvpTerms.map((t) => (
              <div key={t.title}>
                <dt>{t.title}</dt>
                <dd>{t.body}</dd>
              </div>
            ))}
          </dl>
          <div className="mvp-rules rv">
            <h3>무료 MVP 운영 원칙</h3>
            <ul>
              {mvpRuleList.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="sec faq">
        <div className="wrap">
          <div className="sec-top rv">
            <h2>자주 묻는 질문</h2>
            <span className="mono">FAQ</span>
          </div>
          <div className="faq-list">
            {faqs.map((f) => (
              <details key={f.q} className="faq-item">
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <CtaBand
        title="요구사항을 보내면,|24시간 뒤|직접 눌러 보세요."
        body="MVP 확인까지 비용은 없습니다.|계약은 보고 나서 정하세요."
      />
    </>
  );
}
