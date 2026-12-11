"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, errorText } from "@/lib/api";
import { projects } from "@/lib/site/portfolio";
import { imageUrl } from "@/lib/proposal";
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
};

const fromCase = (
  x: AdminCase & { basics?: { oneLine?: string; notes?: string } },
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
  basics: { oneLine: f.oneLine, notes: f.notes },
});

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
    if (!f.oneLine.trim() && !f.url.trim() && !f.notes.trim())
      return setErr("공개 주소, 한 줄 설명, 메모 중 하나는 넣어 주세요.");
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
          },
          examples,
        },
      });
      const d = r.draft;
      set({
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

  async function save() {
    if (!f.client.trim() || !f.title.trim())
      return setErr("고객 이름과 제목은 꼭 있어야 합니다.");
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
            ? "MVP 개발: 요구사항을 받고 24시간 안에 만든 MVP. 계약하지 않은 MVP는 회사명 없이 올립니다(예: '제조 스타트업 (비공개)')."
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
          <Field label="공개 주소" hint="(있으면 Claude가 직접 읽습니다)">
            <input {...txt("url")} placeholder="https://" />
          </Field>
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
        <Field
          label="메모"
          hint="(고객이 겪던 문제, 우리가 한 일, 기간, 실제 성과 숫자처럼 확인된 사실만)"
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
          hint="(https, 16:10 권장. 홈페이지에 올릴 때는 사이트 캡처로 바꿉니다)"
        >
          <input {...txt("image")} placeholder="https://" />
        </Field>
        {preview && (
          <img
            className="pf-preview"
            src={preview}
            alt="대표 이미지 미리보기"
          />
        )}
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
      </section>

      <section className="card form">
        <h2 style={{ margin: 0, fontSize: 16 }}>3. 어디에 쓸까요</h2>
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
          홈페이지 포트폴리오에도 올리기 (다음 사이트 배포 때 사이트 캡처와 함께
          반영)
        </label>
      </section>
    </>
  );
}
