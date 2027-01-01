// 관리자 포트폴리오: pk=PORT sk=<slug>
// 홈페이지 포트폴리오(lib/portfolio.ts)와 같은 모양으로 저장하고, 저장하는 즉시 제안서 레퍼런스로 고를 수 있습니다.
// 홈페이지에는 "홈페이지에 올리기"(publish)를 켠 사례를 다음 사이트 배포 때 lib/portfolio.ts로 옮겨 올립니다.

const SERVICES = ["commerce", "erp", "app", "web"];
const SLUG = /^[a-z0-9][a-z0-9-]{1,40}$/;

const text = (v, n) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, n) : "");
const list = (v, n, len = 400) => (Array.isArray(v) ? v.map((x) => text(x, len)).filter(Boolean).slice(0, n) : []);
const pairs = (v, n, a, b, len = 400) =>
  Array.isArray(v)
    ? v
        .filter((x) => x && typeof x === "object")
        .map((x) => ({ [a]: text(x[a], 60), [b]: text(x[b], len) }))
        .filter((x) => x[a] || x[b])
        .slice(0, n)
    : [];
const httpsUrl = (v) => {
  const s = text(v, 500);
  return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : "";
};

// MVP 사례 단계별 기록 (요구사항 → 분석 → 설계·계획 → 제작 → 고객 확인 → 그다음). 홈페이지 lib/portfolio.ts의 MvpCase와 같은 모양.
const OUTCOMES = ["contracted", "reviewing", "declined"];
const opt = (v) => (Array.isArray(v) ? (v.length ? v : undefined) : v || undefined);
export function cleanMvpCase(m) {
  if (!m || typeof m !== "object") return undefined;
  const screens = Array.isArray(m.build?.screens)
    ? m.build.screens.map((x) => ({ src: httpsUrl(x?.src), alt: text(x?.alt, 80) })).filter((x) => x.src).slice(0, 12)
    : [];
  const video = httpsUrl(m.build?.video?.src);
  return {
    requirement: { summary: text(m.requirement?.summary, 600), materials: opt(list(m.requirement?.materials, 8, 60)) },
    analysis: {
      problem: text(m.analysis?.problem, 200),
      roles: opt(pairs(m.analysis?.roles, 5, "name", "body", 200)),
      scope: list(m.analysis?.scope, 8, 120),
      later: opt(list(m.analysis?.later, 8, 120)),
    },
    design: { flow: pairs(m.design?.flow, 10, "name", "body", 120), plan: opt(pairs(m.design?.plan, 6, "title", "body", 240)) },
    build: {
      features: list(m.build?.features, 8, 160),
      tech: opt(list(m.build?.tech, 8, 120)),
      screens: opt(screens),
      video: video ? { src: video, poster: httpsUrl(m.build?.video?.poster) } : undefined,
    },
    review: {
      checked: list(m.review?.checked, 6, 200),
      revision: opt(list(m.review?.revision, 6, 200)),
      // 고객 의견은 공개 동의를 체크했을 때만 저장합니다.
      quote: m.review?.quoteConsent === true ? text(m.review?.quote, 400) || undefined : undefined,
    },
    next: { outcome: OUTCOMES.includes(m.next?.outcome) ? m.next.outcome : "reviewing", roadmap: opt(list(m.next?.roadmap, 8, 160)) },
  };
}

// 화면에서 받은 값을 홈페이지 Project 모양으로 정리합니다.
export function cleanCase(b, prev = {}) {
  const now = new Date(Date.now() + 9 * 3600_000);
  const year = Math.min(Math.max(Math.round(Number(b.year)) || now.getUTCFullYear(), 2017), 2100);
  const month = Math.min(Math.max(Math.round(Number(b.month)) || now.getUTCMonth() + 1, 1), 12);
  const item = {
    client: text(b.client, 60),
    category: text(b.category, 40),
    service: SERVICES.includes(b.service) ? b.service : undefined,
    industry: text(b.industry, 40),
    year,
    month,
    period: text(b.period, 40) || `${year}년 ${month}월`,
    title: text(b.title, 80),
    summary: text(b.summary, 400),
    image: httpsUrl(b.image) || undefined,
    url: httpsUrl(b.url) || undefined,
    // 홈페이지 사례 상세에 '직접 열어 보기' 링크를 보일지. 값을 보내지 않으면 이전 값을 그대로 둡니다.
    showUrl: b.showUrl === undefined ? prev.showUrl : b.showUrl === true || undefined,
    status: text(b.status, 20) || undefined,
    ax: b.ax === true || undefined,
    mvp: b.mvp === true || undefined,
    mvpCase: b.mvp === true ? cleanMvpCase(b.mvpCase) : undefined,
    problem: list(b.problem, 5),
    solution: list(b.solution, 6),
    metrics: pairs(b.metrics, 4, "value", "label", 60),
    results: list(b.results, 5),
    tech: pairs(b.tech, 6, "title", "body"),
    testimonial: b.testimonial?.quote ? { quote: text(b.testimonial.quote, 600), author: text(b.testimonial.author, 60) } : undefined,
    publish: b.publish === true,
    hidden: b.hidden === true || undefined, // 제안서 고르기 목록에서 숨김
    basics: b.basics
      ? {
          oneLine: text(b.basics.oneLine, 300),
          notes: text(b.basics.notes, 3000),
          requirement: text(b.basics.requirement, 4000) || undefined, // MVP 요구사항 원문 (관리자만 봄)
          mvpUrl: httpsUrl(b.basics.mvpUrl) || undefined, // MVP 주소 (관리자만 봄, 링크는 14일 뒤 닫힘)
        }
      : prev.basics, // AI 초안에 쓴 기본 정보
  };
  return { ...prev, ...item };
}

export function makePortfolioRoutes({ db, TABLE, HttpError, GetCommand, PutCommand, DeleteCommand, queryAll, strip, now, ai, media }) {
  const get = async (slug) => {
    const r = await db.send(new GetCommand({ TableName: TABLE, Key: { pk: "PORT", sk: slug } }));
    return r.Item;
  };
  const all = () => queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "PORT" } });

  async function authed(method, seg, body, user) {
    if (seg.length === 1 && method === "GET") {
      const items = await all();
      return { items: items.map(strip).sort((a, b) => b.year * 100 + b.month - (a.year * 100 + a.month)) };
    }
    // 기본 정보로 AI 초안 (저장하지 않고 돌려줌: 화면에서 확인하고 저장)
    if (seg.length === 2 && seg[1] === "ai" && method === "POST") {
      const basics = {
        client: text(body.basics?.client, 60),
        url: httpsUrl(body.basics?.url),
        oneLine: text(body.basics?.oneLine, 300),
        industry: text(body.basics?.industry, 40),
        period: text(body.basics?.period, 40),
        status: text(body.basics?.status, 20),
        notes: text(body.basics?.notes, 3000),
        mvp: body.basics?.mvp === true,
        requirement: text(body.basics?.requirement, 4000),
        mvpUrl: httpsUrl(body.basics?.mvpUrl),
      };
      if (!basics.client || (!basics.oneLine && !basics.url && !basics.notes && !basics.requirement && !basics.mvpUrl)) throw new HttpError(400, "bad_request");
      const examples = Array.isArray(body.examples) ? body.examples.slice(0, 2).map((x) => cleanCase(x)) : [];
      return ai({ basics, examples });
    }
    // MVP 화면 이미지: 올리기(관리자 화면에서 줄인 이미지) · MVP 주소에서 캡처. 홈페이지 버킷에 저장하고 주소를 돌려줌
    if (seg.length === 2 && (seg[1] === "image" || seg[1] === "capture") && method === "POST") {
      const slug = text(body.slug, 41).toLowerCase();
      if (!SLUG.test(slug)) throw new HttpError(400, "bad_slug");
      if (seg[1] === "image") return media.upload(slug, body.data, text(body.type, 20));
      const url = httpsUrl(body.url);
      let host = "";
      try {
        host = new URL(url).hostname;
      } catch {}
      // 공개 https 주소만 (내부 주소·IP 직접 입력은 받지 않음)
      if (!host || host === "localhost" || /^[\d.]+$/.test(host) || host.includes(":") || !host.includes(".")) throw new HttpError(400, "bad_url");
      return media.capture(slug, url);
    }
    if (seg.length === 1 && method === "POST") {
      const slug = text(body.slug, 41).toLowerCase();
      if (!SLUG.test(slug) || ["ai", "image", "capture"].includes(slug)) throw new HttpError(400, "bad_slug");
      if (await get(slug)) throw new HttpError(409, "slug_taken");
      const item = { pk: "PORT", sk: slug, slug, ...cleanCase(body), source: "admin", createdAt: now(), createdBy: user.email, updatedAt: now() };
      if (!item.client || !item.title) throw new HttpError(400, "bad_request");
      await db.send(new PutCommand({ TableName: TABLE, Item: JSON.parse(JSON.stringify(item)) }));
      return strip(item);
    }
    const slug = seg[1];
    if (seg.length === 2 && method === "GET") {
      const item = await get(slug);
      if (!item) throw new HttpError(404, "not_found");
      return strip(item);
    }
    if (seg.length === 2 && method === "PUT") {
      const prev = await get(slug);
      if (!prev) throw new HttpError(404, "not_found");
      const item = { ...cleanCase(body, prev), pk: "PORT", sk: slug, slug, updatedAt: now(), updatedBy: user.email };
      if (!item.client || !item.title) throw new HttpError(400, "bad_request");
      await db.send(new PutCommand({ TableName: TABLE, Item: JSON.parse(JSON.stringify(item)) }));
      return strip(item);
    }
    if (seg.length === 2 && method === "DELETE") {
      await db.send(new DeleteCommand({ TableName: TABLE, Key: { pk: "PORT", sk: slug } }));
      return { ok: true };
    }
    throw new HttpError(404, "not_found");
  }

  // 고객용 제안서 링크: 고른 레퍼런스 중 관리자에서 만든 사례만 내용과 함께 붙입니다.
  async function byRefs(refs = []) {
    const out = [];
    for (const s of refs) {
      const item = await get(s);
      if (item) {
        const { basics, createdBy, updatedBy, publish, hidden, ...pub } = strip(item);
        out.push(pub);
      }
    }
    return out;
  }

  // 운영용(IAM으로 직접 호출할 때만): 여러 사례를 한 번에 넣거나 고칩니다. 이미 있는 slug는 내용을 덮어씁니다.
  async function importMany(items = [], by = "import") {
    const done = [];
    for (const b of Array.isArray(items) ? items.slice(0, 30) : []) {
      const slug = text(b?.slug, 41).toLowerCase();
      if (!SLUG.test(slug) || ["ai", "image", "capture"].includes(slug)) {
        done.push({ slug, error: "bad_slug" });
        continue;
      }
      const prev = await get(slug);
      const item = { ...(prev ?? { createdAt: now(), createdBy: by, source: "admin" }), ...cleanCase(b, prev ?? {}), pk: "PORT", sk: slug, slug, updatedAt: now(), updatedBy: by };
      if (!item.client || !item.title) {
        done.push({ slug, error: "bad_request" });
        continue;
      }
      await db.send(new PutCommand({ TableName: TABLE, Item: JSON.parse(JSON.stringify(item)) }));
      done.push({ slug, ok: true, created: !prev });
    }
    return done;
  }

  // 운영용: 있는 사례의 몇 칸만 바꾸기 (홈페이지에 올리기, 링크 보이기, 제안서 목록 숨김)
  async function patchMany(items = []) {
    const done = [];
    for (const b of Array.isArray(items) ? items.slice(0, 30) : []) {
      const slug = text(b?.slug, 41).toLowerCase();
      const prev = SLUG.test(slug) ? await get(slug) : null;
      if (!prev) {
        done.push({ slug, error: "not_found" });
        continue;
      }
      const item = { ...prev, updatedAt: now(), updatedBy: "claude-patch" };
      for (const k of ["publish", "showUrl", "hidden"]) if (typeof b[k] === "boolean") item[k] = k === "publish" ? b[k] : b[k] || undefined;
      await db.send(new PutCommand({ TableName: TABLE, Item: JSON.parse(JSON.stringify(item)) }));
      done.push({ slug, ok: true, publish: item.publish === true, showUrl: item.showUrl === true, hidden: item.hidden === true });
    }
    return done;
  }

  return { authed, byRefs, all, importMany, patchMany };
}
