"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, errorText } from "@/lib/api";
import { projects } from "@/lib/site/portfolio";
import { imageUrl } from "@/lib/proposal";
import { MVP_STAGES, type MvpCase, type MvpOutcome } from "@/lib/site/portfolio";
import {
  SERVICE_LABEL,
  linesToList,
  linesToPairs,
  pairsToLines,
  type AdminCase,
} from "@/lib/portfolioApi";

// 포트폴리오 만들기·고치기: ① 기본 정보 → ② Claude 초안 → ③ 확인·수정 후 저장
// 저장하면 제안서 레퍼런스로 바로 고를 수 있습니다. 홈페이지는 "홈페이지에 올리기"를 켜 두면 다음 사이트 배포 때 반영됩니다.

type Form = {
  slug: string;
  client: string;
  url: string;
  oneLine: string;
  notes: string;
  category: string;
  service: string;
  industry: string;
  year: number;
  month: number;
  period: string;
  status: string;
  title: string;
  summary: string;
  image: string;
  problem: string;
  solution: string;
  metrics: string;
  results: string;
  tech: string;
  publish: boolean;
  hidden: boolean;
  mvp: boolean;
  // MVP 사례 단계별 기록 (요구사항 → 분석 → 설계·계획 → 제작 → 고객 확인 → 그다음)
  requirement: string; // 요구사항 원문 (관리자만 봄)
  mvpUrl: string; // MVP 주소 (관리자만 봄)
  reqSummary: string;
  reqMaterials: string;
  anProblem: string;
  anRoles: string;
  anScope: string;
  anLater: string;
  dsFlow: string;
  dsPlan: string;
  bdFeatures: string;
  bdTech: string;
  bdScreens: string;
  bdVideo: string;
  bdPoster: string;
  rvChecked: string;
  rvRevision: string;
  rvQuote: string;
  rvConsent: boolean;
  outcome: MvpOutcome;
  nxRoadmap: string;
};

const kst = new Date(Date.now() + 9 * 3600_000);
const EMPTY: Form = {
  slug: "",
  client: "",
  url: "",
  oneLine: "",
  notes: "",
  category: "",
  service: "",
  industry: "",
  year: kst.getUTCFullYear(),
  month: kst.getUTCMonth() + 1,
  period: "",
  status: "",
  title: "",
  summary: "",
  image: "",
  problem: "",
  solution: "",
  metrics: "",
  results: "",
  tech: "",
  publish: false,
  hidden: false,
  mvp: false,
  requirement: "",
  mvpUrl: "",
  reqSummary: "",
  reqMaterials: "",
  anProblem: "",
  anRoles: "",
  anScope: "",
  anLater: "",
  dsFlow: "",
  dsPlan: "",
  bdFeatures: "",
  bdTech: "",
  bdScreens: "",
  bdVideo: "",
  bdPoster: "",
  rvChecked: "",
  rvRevision: "",
  rvQuote: "",
  rvConsent: false,
  outcome: "reviewing",
  nxRoadmap: "",
};

const join = (v?: string[]) => (v || []).join("\n");
const commaList = (s: string) =>
  s
    .split(/[,\n]/)
    .map((x) => x.trim())
    .filter(Boolean);

// MVP 단계별 기록 ↔ 입력 칸
const fromMvp = (m?: Partial<MvpCase>): Partial<Form> =>
  m
    ? {
        reqSummary: m.requirement?.summary || "",
        reqMaterials: (m.requirement?.materials || []).join(", "),
        anProblem: m.analysis?.problem || "",
        anRoles: pairsToLines(m.analysis?.roles, "name", "body"),
        anScope: join(m.analysis?.scope),
        anLater: join(m.analysis?.later),
        dsFlow: pairsToLines(m.design?.flow, "name", "body"),
        dsPlan: pairsToLines(m.design?.plan, "title", "body"),
        bdFeatures: join(m.build?.features),
        bdTech: join(m.build?.tech),
        bdScreens: pairsToLines(m.build?.screens, "src", "alt"),
        bdVideo: m.build?.video?.src || "",
        bdPoster: m.build?.video?.poster || "",
        rvChecked: join(m.review?.checked),
        rvRevision: join(m.review?.revision),
        rvQuote: m.review?.quote || "",
        rvConsent: !!m.review?.quote,
        outcome: m.next?.outcome || "reviewing",
        nxRoadmap: join(m.next?.roadmap),
      }
    : {};
const toMvp = (f: Form) => ({
  requirement: { summary: f.reqSummary, materials: commaList(f.reqMaterials) },
  analysis: {
    problem: f.anProblem,
    roles: linesToPairs(f.anRoles, "name", "body"),
    scope: linesToList(f.anScope),
    later: linesToList(f.anLater),
  },
  design: { flow: linesToPairs(f.dsFlow, "name", "body"), plan: linesToPairs(f.dsPlan, "title", "body") },
  build: {
    features: linesToList(f.bdFeatures),
    tech: linesToList(f.bdTech),
    screens: linesToPairs(f.bdScreens, "src", "alt"),
    video: f.bdVideo ? { src: f.bdVideo, poster: f.bdPoster } : undefined,
  },
  review: {
    checked: linesToList(f.rvChecked),
    revision: linesToList(f.rvRevision),
    quote: f.rvQuote,
    quoteConsent: f.rvConsent,
  },
  next: { outcome: f.outcome, roadmap: linesToList(f.nxRoadmap) },
});

// 홈페이지에 올리기 전 꼭 채울 칸. 비어 있으면 "홈페이지에 올리기"로 저장할 수 없습니다.
const mvpChecks = (f: Form) => [
  { label: "제목·요약", ok: !!f.title.trim() && !!f.summary.trim() },
  { label: "대표 이미지 (가로 MVP 화면)", ok: !!f.image.trim() },
  { label: "요구사항 요약", ok: !!f.reqSummary.trim(), stage: 0 },
  { label: "핵심 문제", ok: !!f.anProblem.trim(), stage: 1 },
  { label: "이번 MVP에 넣은 것", ok: linesToList(f.anScope).length > 0, stage: 1 },
  { label: "화면 흐름", ok: linesToList(f.dsFlow).length > 0, stage: 2 },
  { label: "핵심 기능", ok: linesToList(f.bdFeatures).length > 0, stage: 3 },
  { label: "고객이 확인한 것", ok: linesToList(f.rvChecked).length > 0, stage: 4 },
];
// 속도를 내세우는 표현 (MVP 사례에는 절차만 씁니다)
const SPEED = /24\s*시간|하루\s*만에|하룻밤|몇\s*시간\s*만에/;
const STAGE_KEYS: (keyof Form)[][] = [
  ["reqSummary", "reqMaterials"],
  ["anProblem", "anRoles", "anScope", "anLater"],
  ["dsFlow", "dsPlan"],
  ["bdFeatures", "bdTech", "bdScreens"],
  ["rvChecked", "rvRevision", "rvQuote"],
  ["nxRoadmap"],
];

const fromCase = (
  x: AdminCase & { basics?: { oneLine?: string; notes?: string; requirement?: string; mvpUrl?: string } },
): Form => ({
  ...EMPTY,
  slug: x.slug,
  client: x.client,
  url: x.url || "",
  oneLine: x.basics?.oneLine || "",
  notes: x.basics?.notes || "",
  category: x.category,
  service: x.service || "",
  industry: x.industry,
  year: x.year,
  month: x.month,
  period: x.period,
  status: x.status || "",
  title: x.title,
  summary: x.summary,
  image: x.image || "",
  problem: (x.problem || []).join("\n"),
  solution: (x.solution || []).join("\n"),
  metrics: pairsToLines(x.metrics, "value", "label"),
  results: (x.results || []).join("\n"),
  tech: pairsToLines(x.tech, "title", "body"),
  publish: !!x.publish,
  hidden: !!x.hidden,
  mvp: !!x.mvp,
  requirement: x.basics?.requirement || "",
  mvpUrl: x.basics?.mvpUrl || "",
  ...fromMvp(x.mvpCase),
});

const toBody = (f: Form) => ({
  slug: f.slug,
  client: f.client,
  url: f.url,
  category: f.category,
  service: f.service || undefined,
  industry: f.industry,
  year: f.year,
  month: f.month,
  period: f.period,
  status: f.status,
  title: f.title,
  summary: f.summary,
  image: f.image,
  problem: linesToList(f.problem),
  solution: linesToList(f.solution),
  metrics: linesToPairs(f.metrics, "value", "label"),
  results: linesToList(f.results),
  tech: linesToPairs(f.tech, "title", "body"),
  ax: true,
  mvp: f.mvp,
  publish: f.publish,
  hidden: f.hidden,
  mvpCase: f.mvp ? toMvp(f) : undefined,
  basics: { oneLine: f.oneLine, notes: f.notes, requirement: f.requirement, mvpUrl: f.mvpUrl },
});

// 올리기 전에 브라우저에서 긴 변 1600px 이하 JPEG로 줄입니다 (서버에는 4MB까지)
async function shrink(file: File): Promise<{ data: string; type: string }> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  const blob: Blob = await new Promise((r, j) => c.toBlob((b) => (b ? r(b) : j(new Error("encode"))), "image/jpeg", 0.85));
  const buf = new Uint8Array(await blob.arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return { data: btoa(bin), type: "image/jpeg" };
}
const addLines = (prev: string, lines: string[]) => [prev.trim(), ...lines].filter(Boolean).join("\n");

// 영문 소문자·숫자·하이픈 주소 (예: noddot.app → noddot)
const slugFrom = (url: string, client: string) => {
  const host =
    url
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split(/[./]/)[0] || "";
  const base = (host || client)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base.slice(0, 40);
};

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="field">
      <span>
        {label}{" "}
        {hint && (
          <span className="muted" style={{ fontWeight: 400 }}>
            {hint}
          </span>
        )}
      </span>
      {children}
    </label>
  );
}

export default function PortfolioEdit() {
  const router = useRouter();
  const [slug, setSlug] = useState<string | null>(null);
  const [f, setF] = useState<Form>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [aiNote, setAiNote] = useState("");
  const [dirty, setDirty] = useState(false);
  const [stage, setStage] = useState(0);
  const isNew = !slug;

  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("slug");
    setSlug(s);
    if (!s) return setLoaded(true);
    api<AdminCase>(`/portfolio/${encodeURIComponent(s)}`)
      .then((x) => setF(fromCase(x)))
      .catch((e) => setErr(errorText(e)))
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (patch: Partial<Form>) => {
    setF((x) => ({ ...x, ...patch }));
    setDirty(true);
  };
  const txt = (k: keyof Form) => ({
    value: String(f[k] ?? ""),
    onChange: (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) => set({ [k]: e.target.value } as Partial<Form>),
  });

  async function draft() {
    if (!f.client.trim()) return setErr("고객·서비스 이름을 먼저 넣어 주세요.");
    if (!f.oneLine.trim() && !f.url.trim() && !f.notes.trim() && !f.requirement.trim() && !f.mvpUrl.trim())
      return setErr(
        f.mvp
          ? "요구사항 원문, MVP 주소, 한 줄 설명, 메모 중 하나는 넣어 주세요."
          : "공개 주소, 한 줄 설명, 메모 중 하나는 넣어 주세요.",
      );
    if (
      f.title &&
      !confirm(
        "지금 쓰여 있는 사례 내용이 Claude 초안으로 바뀝니다. 계속할까요? (30초~1분 걸립니다)",
      )
    )
      return;
    setBusy("ai");
    setErr("");
    try {
      const examples = projects.filter(
        (p) => p.slug === "saenggak" || p.slug === "nongbujangteo",
      );
      const r = await api<{
        draft: Omit<AdminCase, "slug" | "client"> & {
          notes: string;
          image: string;
        };
        usage?: { usd: number; cap: number };
      }>("/portfolio/ai", {
        method: "POST",
        body: {
          basics: {
            client: f.client,
            url: f.url,
            oneLine: f.oneLine,
            industry: f.industry,
            period: f.period,
            status: f.status,
            notes: f.notes,
            mvp: f.mvp,
            requirement: f.mvp ? f.requirement : "",
            mvpUrl: f.mvp ? f.mvpUrl : "",
          },
          examples,
        },
      });
      const d = r.draft as typeof r.draft & { mvpCase?: MvpCase };
      set({
        ...(f.mvp ? fromMvp(d.mvpCase) : {}),
        rvQuote: f.rvQuote,
        rvConsent: f.rvConsent,
        title: d.title,
        summary: d.summary,
        category: d.category,
        service: d.service || "",
        industry: f.industry || d.industry,
        image: f.image || d.image || "",
        problem: (d.problem || []).join("\n"),
        solution: (d.solution || []).join("\n"),
        metrics: pairsToLines(d.metrics, "value", "label"),
        results: (d.results || []).join("\n"),
        tech: pairsToLines(d.tech, "title", "body"),
        slug: f.slug || slugFrom(f.url, f.client),
      });
      setAiNote(
        [
          d.notes,
          r.usage
            ? `이번 달 AI 사용액 $${r.usage.usd.toFixed(2)} / $${r.usage.cap}`
            : "",
        ]
          .filter(Boolean)
          .join(" · "),
      );
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy("");
    }
  }

  // MVP 화면 이미지 올리기: 줄여서 홈페이지 버킷에 저장하고 "주소 | 화면 이름" 줄로 붙입니다
  async function uploadImages(files: FileList | null, asMain = false) {
    if (!files?.length) return;
    if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(f.slug)) return setErr("이미지를 올리기 전에 주소(slug)를 먼저 넣어 주세요.");
    setBusy("img");
    setErr("");
    try {
      const lines: string[] = [];
      let first = "";
      for (const file of Array.from(files).slice(0, 10)) {
        const r = await api<{ url: string }>("/portfolio/image", { method: "POST", body: { slug: f.slug, ...(await shrink(file)) } });
        first ||= r.url;
        lines.push(`${r.url} | ${file.name.replace(/\.[^.]+$/, "")}`);
      }
      if (asMain) set({ image: first });
      else set({ bdScreens: addLines(f.bdScreens, lines), image: f.image || first });
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy("");
    }
  }

  // MVP 주소에서 데스크톱·모바일 화면 캡처 (링크는 14일 뒤 닫히므로 받은 날 해 두기)
  async function captureMvp() {
    if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(f.slug)) return setErr("캡처하기 전에 주소(slug)를 먼저 넣어 주세요.");
    if (!/^https:\/\//.test(f.mvpUrl)) return setErr("1번 기본 정보에 MVP 주소(https)를 먼저 넣어 주세요.");
    setBusy("cap");
    setErr("");
    try {
      const r = await api<{ images: { src: string; alt: string }[] }>("/portfolio/capture", { method: "POST", body: { slug: f.slug, url: f.mvpUrl } });
      set({ bdScreens: addLines(f.bdScreens, r.images.map((x) => `${x.src} | ${x.alt}`)), image: f.image || r.images[0]?.src || "" });
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy("");
    }
  }

  async function save() {
    if (!f.client.trim() || !f.title.trim())
      return setErr("고객 이름과 제목은 꼭 있어야 합니다.");
    if (f.mvp && f.publish) {
      const miss = mvpChecks(f).filter((c) => !c.ok);
      if (miss.length)
        return setErr(
          `홈페이지에 올리려면 이 칸을 채워 주세요: ${miss.map((c) => c.label).join(", ")}`,
        );
      if (f.rvQuote.trim() && !f.rvConsent)
        return setErr("고객 의견은 공개 동의를 받았을 때만 홈페이지에 올릴 수 있습니다. 동의를 체크하거나 의견을 비워 주세요.");
    }
    if (isNew && !/^[a-z0-9][a-z0-9-]{1,40}$/.test(f.slug))
      return setErr(
        "주소(slug)는 영문 소문자, 숫자, 하이픈으로 2자 이상 써 주세요.",
      );
    if (isNew && projects.some((p) => p.slug === f.slug))
      return setErr(
        "홈페이지 사례와 같은 주소(slug)입니다. 다른 이름을 써 주세요.",
      );
    setBusy("save");
    setErr("");
    try {
      const x = await api<AdminCase>(
        isNew ? "/portfolio" : `/portfolio/${slug}`,
        { method: isNew ? "POST" : "PUT", body: toBody(f) },
      );
      setDirty(false);
      if (isNew) router.replace(`/portfolio/edit/?slug=${x.slug}`);
      setSlug(x.slug);
      setF(fromCase(x));
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy("");
    }
  }

  async function remove() {
    if (
      !slug ||
      !confirm("이 포트폴리오를 지울까요? 이미 보낸 제안서에서도 빠집니다.")
    )
      return;
    setBusy("del");
    try {
      await api(`/portfolio/${slug}`, { method: "DELETE" });
      setDirty(false);
      router.push("/portfolio/");
    } catch (e) {
      setErr(errorText(e));
      setBusy("");
    }
  }

  if (!loaded) return <p className="muted">불러오는 중...</p>;
  const preview = f.image ? imageUrl({ image: f.image } as never) : undefined;

  return (
    <>
      <div className="head">
        <div>
          <p className="small muted" style={{ margin: 0 }}>
            <Link href="/portfolio/">포트폴리오</Link> /{" "}
            {isNew ? "새 포트폴리오" : f.client}
          </p>
          <h1>{isNew ? "새 포트폴리오" : f.title || f.client}</h1>
        </div>
        <div className="row">
          {!isNew && (
            <button className="btn ghost" disabled={!!busy} onClick={remove}>
              지우기
            </button>
          )}
          <button className="btn" disabled={!!busy} onClick={save}>
            {busy === "save"
              ? "저장 중..."
              : dirty || isNew
                ? "저장"
                : "저장됨"}
          </button>
        </div>
      </div>

      {err && <p className="notice">{err}</p>}

      <section className="card form" style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>1. 기본 정보</h2>
        <div className="new-prop">
          <div
            className="tabs"
            role="tablist"
            aria-label="분류"
            style={{ margin: 0, width: "fit-content" }}
          >
            {[
              [false, "구축 사례"],
              [true, "MVP 개발"],
            ].map(([v, label]) => (
              <button
                key={String(v)}
                type="button"
                role="tab"
                aria-selected={f.mvp === v}
                onClick={() => set({ mvp: v as boolean })}
              >
                {label as string}
              </button>
            ))}
          </div>
        </div>
        <p className="small muted" style={{ margin: 0 }}>
          {f.mvp
            ? "MVP 개발: 요구사항 → 분석 → 설계·계획 → 제작 → 고객 확인 → 그다음 순서로 기록합니다. 계약하지 않은 MVP는 회사명 없이 올립니다(예: '제조 스타트업 (비공개)')."
            : "구축 사례: 본 개발과 운영까지 맡은 서비스."}
        </p>
        <div className="form-2">
          <Field
            label="고객·서비스 이름"
            hint={
              f.mvp
                ? "(계약 전이면 회사명 대신 업종 + 비공개)"
                : "(공개 동의 받은 이름)"
            }
          >
            <input
              {...txt("client")}
              placeholder={
                f.mvp ? "예: 제조 스타트업 (비공개)" : "예: nod. (노드닷)"
              }
            />
          </Field>
          {f.mvp ? (
            <Field label="MVP 주소" hint="(관리자만 봄, 있으면 Claude가 직접 읽습니다)">
              <input {...txt("mvpUrl")} placeholder="https://" />
            </Field>
          ) : (
            <Field label="공개 주소" hint="(있으면 Claude가 직접 읽습니다)">
              <input {...txt("url")} placeholder="https://" />
            </Field>
          )}
          <Field label="업종">
            <input {...txt("industry")} placeholder="예: 생활용품 유통" />
          </Field>
          <div className="form-2">
            <Field label="진행 시기">
              <input
                {...txt("period")}
                placeholder={`예: ${f.year}년 ${f.month}월`}
              />
            </Field>
            <Field label="진행 상태" hint="(완료면 비움)">
              <input {...txt("status")} placeholder="예: 개발 중" />
            </Field>
          </div>
        </div>
        <Field label="한 줄 설명">
          <input
            {...txt("oneLine")}
            placeholder="예: AI 비서가 집 안 생필품 재구매를 대신하고, 제조사가 직접 보내는 플랫폼"
          />
        </Field>
        {f.mvp && (
          <Field label="요구사항 원문" hint="(관리자만 봄. Claude가 요약해서 '요구사항' 단계에 씁니다)">
            <textarea rows={4} {...txt("requirement")} placeholder="고객이 보낸 요구사항을 그대로 붙여 넣으세요." />
          </Field>
        )}
        <Field
          label="메모"
          hint={
            f.mvp
              ? "(받은 자료, 고객이 확인한 것, 무료 수정 내용, 계약 여부처럼 확인된 사실만)"
              : "(고객이 겪던 문제, 우리가 한 일, 기간, 실제 성과 숫자처럼 확인된 사실만)"
          }
        >
          <textarea
            rows={5}
            {...txt("notes")}
            placeholder={
              "예: 기획부터 출시까지 3주.\n사용자 앱, 판매자 콘솔, AI 비서 연결(MCP)까지 닷메이트가 개발.\n성과 숫자는 메모에 쓴 것만 들어갑니다."
            }
          />
        </Field>
        <div className="row">
          <button className="btn" disabled={!!busy} onClick={draft}>
            {busy === "ai"
              ? "Claude가 쓰는 중... (30초~1분)"
              : f.title
                ? "Claude로 다시 쓰기"
                : f.mvp
                  ? "Claude로 단계별 초안 쓰기"
                  : "Claude로 사례 초안 쓰기"}
          </button>
          <span className="small muted">
            버튼을 누를 때만 AI 비용이 듭니다. 초안은 저장 전에 꼭 확인하세요.
          </span>
        </div>
        {aiNote && (
          <p className="small notice" style={{ margin: 0 }}>
            Claude 메모: {aiNote}
          </p>
        )}
      </section>

      <section className="card form" style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>
          2. 사례 내용 (홈페이지 형식)
        </h2>
        {f.mvp && (
          <p className="small muted" style={{ margin: 0 }}>
            MVP 사례는 아래 &quot;3. MVP 과정 기록&quot;이 상세 페이지 본문이 됩니다.
          </p>
        )}
        <div className="form-2">
          <Field
            label="주소 (slug)"
            hint={
              isNew
                ? "(영문 소문자·숫자·하이픈, 홈페이지 /portfolio/주소/)"
                : "(바꿀 수 없음)"
            }
          >
            <input
              {...txt("slug")}
              disabled={!isNew}
              placeholder="예: noddot"
            />
          </Field>
          <Field label="서비스 구분">
            <select {...txt("service")}>
              <option value="">없음</option>
              {Object.entries(SERVICE_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <Field label="카테고리">
            <input {...txt("category")} placeholder="예: AI 커머스 플랫폼" />
          </Field>
          <div className="form-2">
            <Field label="연도">
              <input
                type="number"
                value={f.year}
                onChange={(e) => set({ year: Number(e.target.value) })}
              />
            </Field>
            <Field label="월" hint="(목록 정렬)">
              <input
                type="number"
                min={1}
                max={12}
                value={f.month}
                onChange={(e) => set({ month: Number(e.target.value) })}
              />
            </Field>
          </div>
        </div>
        <Field label="제목">
          <input {...txt("title")} />
        </Field>
        <Field label="요약" hint="(목록 카드)">
          <textarea rows={3} {...txt("summary")} />
        </Field>
        <Field
          label="대표 이미지 주소"
          hint={
            f.mvp
              ? "(https, 16:10 가로 MVP 화면. 목록 썸네일과 상세 대표 화면에 씁니다)"
              : "(https, 16:10 권장. 홈페이지에 올릴 때는 사이트 캡처로 바꿉니다)"
          }
        >
          <input {...txt("image")} placeholder="https://" />
        </Field>
        {f.mvp && (
          <label className="small muted" style={{ cursor: "pointer", width: "fit-content" }}>
            <u>{busy === "img" ? "올리는 중..." : "대표 이미지 파일 올리기"}</u>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              disabled={!!busy}
              onChange={(e) => {
                uploadImages(e.target.files, true);
                e.target.value = "";
              }}
            />
          </label>
        )}
        {preview && (
          <img
            className="pf-preview"
            src={preview}
            alt="대표 이미지 미리보기"
          />
        )}
        {!f.mvp && (
          <>
        <div className="form-2">
          <Field label="고객이 겪던 문제" hint="(한 줄에 하나)">
            <textarea rows={5} {...txt("problem")} />
          </Field>
          <Field label="닷메이트가 바꾼 점" hint="(한 줄에 하나)">
            <textarea rows={5} {...txt("solution")} />
          </Field>
          <Field label="성과 숫자" hint="(한 줄에 '값 | 설명', 확인된 숫자만)">
            <textarea
              rows={4}
              {...txt("metrics")}
              placeholder={"2개월 | 기획부터 출시까지"}
            />
          </Field>
          <Field label="성과" hint="(한 줄에 하나)">
            <textarea rows={4} {...txt("results")} />
          </Field>
        </div>
        <Field label="사용 기술" hint="(한 줄에 '제목 | 설명', 4개)">
          <textarea rows={4} {...txt("tech")} />
        </Field>
          </>
        )}
      </section>

      {f.mvp && (
        <section className="card form mvp-rec" style={{ marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: 16 }}>3. MVP 과정 기록</h2>
          <div className="mvp-cols">
            <div>
              <div className="mvp-steps" role="tablist" aria-label="MVP 단계">
                {MVP_STAGES.map((st, i) => {
                  const done = STAGE_KEYS[i].some((k) => String(f[k] ?? "").trim());
                  return (
                    <button
                      key={st.id}
                      type="button"
                      role="tab"
                      aria-selected={stage === i}
                      className={done ? "done" : ""}
                      onClick={() => setStage(i)}
                    >
                      <i aria-hidden="true">{done ? "✓" : ""}</i>
                      {st.label}
                    </button>
                  );
                })}
              </div>
              {stage === 0 && (
                <>
                  <Field label="요구사항 요약" hint="(홈페이지 인용 상자. 원문이 아닌 요약, 회사명·개인정보 빼기)">
                    <textarea rows={3} {...txt("reqSummary")} />
                  </Field>
                  <Field label="함께 받은 자료" hint="(쉼표로 구분, 선택)">
                    <input {...txt("reqMaterials")} placeholder="예: 엑셀 점검표 1부, 현장 사진 12장" />
                  </Field>
                </>
              )}
              {stage === 1 && (
                <>
                  <Field label="핵심 문제 한 줄">
                    <input {...txt("anProblem")} placeholder="예: 이상 발견과 조치 사이에 하루가 비는 것" />
                  </Field>
                  <Field label="쓰는 사람" hint="(한 줄에 '역할 | 하는 일', 선택)">
                    <textarea rows={3} {...txt("anRoles")} placeholder="현장 작업자 | 설비 앞에서 항목을 체크합니다" />
                  </Field>
                  <div className="form-2">
                    <Field label="이번 MVP에 넣은 것" hint="(한 줄에 하나)">
                      <textarea rows={5} {...txt("anScope")} />
                    </Field>
                    <Field label="본 개발로 미룬 것" hint="(한 줄에 하나, 선택)">
                      <textarea rows={5} {...txt("anLater")} />
                    </Field>
                  </div>
                </>
              )}
              {stage === 2 && (
                <>
                  <Field label="화면 흐름" hint="(한 줄에 '화면 | 설명', 쓰는 순서대로. 개수가 '핵심 화면 N'이 됩니다)">
                    <textarea rows={6} {...txt("dsFlow")} placeholder={"로그인 | 작업자·관리자 구분\n점검하기 | 항목 체크, 사진"} />
                  </Field>
                  <Field label="개발 계획" hint="(한 줄에 '제목 | 내용', 선택)">
                    <textarea rows={4} {...txt("dsPlan")} placeholder={"데이터 설계 | 설비 · 점검 기록 · 이상 기록\n제작 순서 | 가장 중요한 흐름부터"} />
                  </Field>
                </>
              )}
              {stage === 3 && (
                <>
                  <div className="row" style={{ flexWrap: "wrap" }}>
                    <button className="btn" type="button" disabled={!!busy} onClick={captureMvp}>
                      {busy === "cap" ? "MVP 화면 찍는 중... (20~40초)" : "MVP 주소에서 캡처"}
                    </button>
                    <label className={busy ? "btn ghost disabled" : "btn ghost"} style={{ cursor: busy ? "default" : "pointer" }}>
                      {busy === "img" ? "올리는 중..." : "이미지 올리기"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        hidden
                        disabled={!!busy}
                        onChange={(e) => {
                          uploadImages(e.target.files);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    <span className="small muted">캡처는 데스크톱·모바일 두 장을 찍습니다. MVP 링크는 14일 뒤 닫히니 미리 찍어 두세요.</span>
                  </div>
                  {linesToPairs(f.bdScreens, "src", "alt").some((x) => /^https:\/\//.test(x.src)) && (
                    <div className="mvp-thumbs">
                      {linesToPairs(f.bdScreens, "src", "alt")
                        .filter((x) => /^https:\/\//.test(x.src))
                        .map((x) => (
                          <figure key={x.src}>
                            <img src={x.src} alt="" />
                            <figcaption className="small muted">{x.alt}</figcaption>
                          </figure>
                        ))}
                    </div>
                  )}
                  <Field label="MVP 화면 이미지" hint="(한 줄에 'https 주소 | 화면 이름'. 첫 줄은 가로로 크게 나옵니다. 줄 순서를 바꾸거나 지워서 고르세요)">
                    <textarea rows={4} {...txt("bdScreens")} placeholder="https://.../dashboard.png | 관리자 현황판" />
                  </Field>
                  <div className="form-2">
                    <Field label="핵심 기능" hint="(한 줄에 하나. 개수가 '핵심 기능 N'이 됩니다)">
                      <textarea rows={5} {...txt("bdFeatures")} />
                    </Field>
                    <Field label="사용 기술" hint="(한 줄에 하나, 선택)">
                      <textarea rows={5} {...txt("bdTech")} />
                    </Field>
                    <Field label="화면 녹화 영상" hint="(선택, https MP4. MVP 링크는 14일 뒤 닫히므로 대신 보여 줍니다)">
                      <input {...txt("bdVideo")} placeholder="https://.../walkthrough.mp4" />
                    </Field>
                    <Field label="영상 첫 화면 이미지" hint="(영상이 있을 때)">
                      <input {...txt("bdPoster")} placeholder="https://.../poster.jpg" />
                    </Field>
                  </div>
                </>
              )}
              {stage === 4 && (
                <>
                  <div className="form-2">
                    <Field label="고객이 확인한 것" hint="(한 줄에 하나)">
                      <textarea rows={4} {...txt("rvChecked")} />
                    </Field>
                    <Field label="무료 수정 1회 내용" hint="(한 줄에 하나, 선택)">
                      <textarea rows={4} {...txt("rvRevision")} />
                    </Field>
                  </div>
                  <Field label="고객 의견" hint="(선택. 실제로 받은 말 그대로)">
                    <textarea rows={2} {...txt("rvQuote")} />
                  </Field>
                  <label className="check">
                    <input type="checkbox" checked={f.rvConsent} onChange={(e) => set({ rvConsent: e.target.checked })} />
                    고객에게 이 의견의 홈페이지 공개 동의를 받았습니다 (체크하지 않으면 저장하지 않습니다)
                  </label>
                </>
              )}
              {stage === 5 && (
                <>
                  <div className="tabs" role="tablist" aria-label="결과" style={{ margin: 0, width: "fit-content" }}>
                    {(
                      [
                        ["contracted", "본 계약"],
                        ["reviewing", "검토 중"],
                        ["declined", "계약 안 함"],
                      ] as [MvpOutcome, string][]
                    ).map(([v, label]) => (
                      <button key={v} type="button" role="tab" aria-selected={f.outcome === v} onClick={() => set({ outcome: v })}>
                        {label}
                      </button>
                    ))}
                  </div>
                  <p className="small muted" style={{ margin: 0 }}>
                    홈페이지에는 본 계약과 검토 중만 배지로 보이고, 계약 안 함은 결과 없이 과정만 보입니다.
                  </p>
                  <Field label="본 개발에서 이어 만들 것" hint="(한 줄에 하나, 홈페이지 '큰길')">
                    <textarea rows={4} {...txt("nxRoadmap")} />
                  </Field>
                </>
              )}
              <div className="row" style={{ justifyContent: "space-between" }}>
                <button className="btn ghost" type="button" disabled={stage === 0} onClick={() => setStage(stage - 1)}>
                  ← 이전 단계
                </button>
                <button className="btn ghost" type="button" disabled={stage === MVP_STAGES.length - 1} onClick={() => setStage(stage + 1)}>
                  다음 단계 →
                </button>
              </div>
            </div>
            <aside className="mvp-check">
              <h3>올리기 전 점검</h3>
              {(() => {
                const cs = mvpChecks(f);
                const ok = cs.filter((c) => c.ok).length;
                const speed = SPEED.test([f.title, f.summary, ...STAGE_KEYS.flat().map((k) => String(f[k] ?? ""))].join(" "));
                return (
                  <>
                    <p className="small" style={{ display: "flex", justifyContent: "space-between", margin: 0 }}>
                      <b>필수 칸</b>
                      <span>
                        {ok} / {cs.length}
                      </span>
                    </p>
                    <div className="meter" aria-hidden="true">
                      <i style={{ width: `${(ok / cs.length) * 100}%` }} />
                    </div>
                    <ul>
                      {cs.map((c) => (
                        <li key={c.label} className={c.ok ? "ok" : "no"}>
                          {c.stage !== undefined && !c.ok ? (
                            <button type="button" onClick={() => setStage(c.stage!)}>
                              {c.label}
                            </button>
                          ) : (
                            c.label
                          )}
                        </li>
                      ))}
                    </ul>
                    {speed && <p className="notice small">&quot;24시간&quot;, &quot;하루 만에&quot; 같은 속도 표현이 있습니다. MVP 사례는 절차만 씁니다.</p>}
                    {f.rvQuote.trim() && !f.rvConsent && <p className="notice small">고객 의견은 공개 동의를 체크해야 저장됩니다.</p>}
                  </>
                );
              })()}
            </aside>
          </div>
        </section>
      )}

      <section className="card form">
        <h2 style={{ margin: 0, fontSize: 16 }}>{f.mvp ? "4" : "3"}. 어디에 쓸까요</h2>
        <label className="check">
          <input
            type="checkbox"
            checked={!f.hidden}
            onChange={(e) => set({ hidden: !e.target.checked })}
          />
          제안서 레퍼런스로 고를 수 있게 (저장하면 바로)
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={f.publish}
            onChange={(e) => set({ publish: e.target.checked })}
          />
          {f.mvp
            ? "홈페이지 포트폴리오 'MVP 개발'에 올리기 (필수 칸을 다 채워야 저장됩니다. 다음 사이트 배포 때 반영)"
            : "홈페이지 포트폴리오에도 올리기 (다음 사이트 배포 때 사이트 캡처와 함께 반영)"}
        </label>
      </section>
    </>
  );
}
