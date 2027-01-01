// 홈페이지 문의 접수 Lambda (Function URL로 공개). 함수 이름은 처음 만든 그대로 dotmate-diagnosis-form 입니다.
// 런타임: Node.js 22.x (AWS SDK v3 기본 포함)
//
// 받는 문의(kind)
//   diagnosis  무료 .AX 진단 신청 (예전 폼, kind 없이 오면 이것)
//   consult    가볍게 묻기
//   meeting    대표 대면 미팅 요청
//   request    바로 의뢰하기 (단계형 의뢰서)
//   review     사내 AI 결과물 품질 점검
//
// 하는 일
//   1) 관리자 DB(dotmate-sales)에 리드로 저장: pk=LEAD sk=<id>. 제안 링크(ref)로 왔으면 그 기업 활동 기록에도 남김
//   2) SES로 dotmate@dotmate.co.kr 에 알림 메일 (회신하면 고객에게 바로 답장)
// 저장이 실패해도 메일은 보냅니다(권한 추가 전에도 접수가 끊기지 않게). 둘 다 실패하면 502.
import { randomBytes } from "node:crypto";
import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";

const ses = new SESv2Client({});
const db = DynamoDBDocumentClient.from(new DynamoDBClient({}), { marshallOptions: { removeUndefinedValues: true } });
const TABLE = process.env.TABLE_NAME || "dotmate-sales";
const TO = process.env.TO_ADDRESS || "dotmate@dotmate.co.kr";
const ADMIN_URL = process.env.ADMIN_URL || "https://admin.dotmate.co.kr";
// SES는 한글 표시 이름을 MIME encoded-word로 받아야 합니다.
const FROM = `=?UTF-8?B?${Buffer.from("닷메이트 웹사이트").toString("base64")}?= <${process.env.FROM_ADDRESS || "noreply@dotmate.co.kr"}>`;

export const KINDS = {
  diagnosis: "무료 .AX 진단 신청",
  consult: "가볍게 묻기",
  meeting: "대표 미팅 요청",
  request: "의뢰서",
  review: "AI 결과물 점검",
};
const SYSTEMS = ["쇼핑몰", "ERP", "앱", "홈페이지", "기타"];
export const BUDGETS = ["500만 원 미만", "500만~1,000만 원", "1,000만~3,000만 원", "3,000만 원 이상", "아직 모르겠음"];
const BIG_BUDGETS = ["1,000만~3,000만 원", "3,000만 원 이상"];
const PLACES = ["우리 회사로 방문", "닷메이트 사무실", "온라인 화상"];
const SLOTS = ["오전", "오후", "저녁", "상관없음"];
const REVIEW_WHAT = ["프롬프트", "자동화(업무 흐름)", "AI로 만든 코드·앱", "엑셀·문서", "기타"];

const json = (statusCode, body) => ({
  statusCode,
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify(body),
});

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const clean = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max) : "");
const pick = (v, list) => (list.includes(v) ? v : "");
const pickMany = (v, list, max = 10) => (Array.isArray(v) ? [...new Set(v.filter((x) => list.includes(x)))].slice(0, max) : []);
const strs = (v, maxItems, maxLen) => (Array.isArray(v) ? v.map((x) => clean(x, maxLen)).filter(Boolean).slice(0, maxItems) : []);

// 같은 컨테이너 안에서 IP당 10분에 8건까지 (봇 막기용 가벼운 제한)
const hits = new Map();
function limited(ip) {
  if (!ip) return false;
  const t = Date.now();
  const list = (hits.get(ip) || []).filter((x) => t - x < 600_000);
  list.push(t);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 8;
}

// 셀프 진단 결과 (사이트가 계산해서 함께 보냄). 숫자와 정해진 값만 남깁니다.
function cleanSelfcheck(s) {
  if (!s || typeof s !== "object") return undefined;
  const out = {
    industry: clean(s.industry, 40),
    systems: strs(s.systems, 8, 30),
    aiWork: strs(s.aiWork, 8, 40),
    staff: clean(s.staff, 20),
    level: Math.min(5, Math.max(0, Math.round(Number(s.level) || 0))),
    limits: strs(s.limits, 12, 60),
    hours: Math.min(2000, Math.max(0, Math.round(Number(s.hours) || 0))),
    summary: clean(s.summary, 300),
  };
  return out.industry || out.level || out.aiWork.length ? out : undefined;
}

export function parse(data) {
  const kind = KINDS[data.kind] ? data.kind : "diagnosis";
  const f = {
    kind,
    company: clean(data.company, 100),
    name: clean(data.name, 50),
    phone: clean(data.phone, 30),
    email: clean(data.email, 120),
    message: clean(data.message ?? data.pain, 8000),
    ref: /^[A-Za-z0-9_-]{8,20}$/.test(data.ref || "") ? data.ref : "",
    // 홍보 메일(o-코드)·소개 파트너(r-코드) 링크로 들어온 경우 (관리자 "홍보 대상"·"소개 파트너")
    src: /^[or]-[A-Za-z0-9]{10}$/.test(data.src || "") ? data.src : "",
    page: clean(data.page, 200),
    budget: pick(data.budget, BUDGETS),
    selfcheck: cleanSelfcheck(data.selfcheck),
  };
  if (kind === "diagnosis") f.systems = pickMany(data.systems, SYSTEMS);
  if (kind === "meeting") {
    f.meeting = {
      dates: strs(data.dates, 3, 20).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)),
      slot: pick(data.slot, SLOTS),
      place: pick(data.place, PLACES),
      address: clean(data.address, 200),
      topics: clean(data.topics, 1000),
    };
  }
  if (kind === "request") {
    f.request = {
      type: clean(data.type, 40),
      features: strs(data.features, 12, 60),
      timeline: clean(data.timeline, 40),
      decide: clean(data.decide, 40),
      refUrl: clean(data.refUrl, 300),
      docUrl: clean(data.docUrl, 500),
    };
  }
  if (kind === "review") {
    f.review = { what: pickMany(data.what, REVIEW_WHAT, 5), link: clean(data.link, 300) };
  }

  const need = ["name", "email"];
  if (kind !== "consult") need.push("company", "phone");
  if (need.some((k) => !f[k])) return { error: "missing" };
  if (kind === "diagnosis" && !f.systems.length) return { error: "missing" };
  if ((kind === "consult" || kind === "review") && !f.message) return { error: "missing" };
  if (kind === "meeting" && !f.meeting.dates.length) return { error: "missing" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return { error: "email" };
  if (f.phone && !/^[0-9+\-() ]{7,30}$/.test(f.phone)) return { error: "phone" };
  if (data.agree !== "on" && data.agree !== true) return { error: "agree" };
  return { f };
}

// 대표가 직접 만날 만한지: 영업 링크로 온 고객, 예산 1,000만 원 이상, 미팅을 요청한 고객
export const recommendMeeting = (f) => !!f.ref || BIG_BUDGETS.includes(f.budget) || f.kind === "meeting";

function rows(f, at, companyName) {
  const r = [
    ["문의 종류", KINDS[f.kind]],
    ["들어온 길", f.ref ? `영업 제안 링크${companyName ? ` (${companyName})` : ""}` : "홈페이지"],
    ["회사명", f.company || "(작성 안 함)"],
    ["담당자", f.name],
    ["연락처", f.phone || "(작성 안 함)"],
    ["이메일", f.email],
  ];
  if (f.systems?.length) r.push(["바꾸고 싶은 시스템", f.systems.join(", ")]);
  if (f.budget) r.push(["예산", f.budget]);
  if (f.meeting) {
    r.push(["희망 날짜", f.meeting.dates.join(", ")], ["시간대", f.meeting.slot || "-"], ["장소", [f.meeting.place, f.meeting.address].filter(Boolean).join(" / ") || "-"]);
    if (f.meeting.topics) r.push(["논의할 주제", f.meeting.topics]);
  }
  if (f.request) {
    r.push(["의뢰 유형", f.request.type || "-"], ["필요한 기능", f.request.features.join(", ") || "-"], ["희망 일정", f.request.timeline || "-"], ["결정 시점", f.request.decide || "-"]);
    if (f.request.docUrl) r.push(["요구사항 문서", f.request.docUrl]);
    if (f.request.refUrl) r.push(["참고 자료", f.request.refUrl]);
  }
  if (f.review) {
    r.push(["점검할 것", f.review.what.join(", ") || "-"]);
    if (f.review.link) r.push(["자료 링크", f.review.link]);
  }
  r.push([f.kind === "diagnosis" ? "가장 불편한 점" : "내용", f.message || "(작성 안 함)"]);
  const s = f.selfcheck;
  if (s) {
    r.push([
      "셀프 진단 결과",
      [
        s.summary,
        s.industry && `업종: ${s.industry}`,
        s.systems.length && `시스템: ${s.systems.join(", ")}`,
        s.aiWork.length && `지금 AI로 하는 일: ${s.aiWork.join(", ")}`,
        s.level && `AX 수준: ${s.level}단계`,
        s.limits.length && `막히는 점: ${s.limits.join(", ")}`,
        s.hours && `예상 절감: 월 약 ${s.hours}시간`,
      ]
        .filter(Boolean)
        .join("\n"),
    ]);
  }
  if (recommendMeeting(f)) r.push(["대면 추천", "예 (영업 링크, 예산 1,000만 원 이상 또는 미팅 요청)"]);
  if (f.page) r.push(["보던 페이지", f.page]);
  r.push(["개인정보 수집·이용 동의", `동의 (${at})`]);
  return r;
}

async function lookupProposal(code) {
  if (!code) return null;
  try {
    const c = await db.send(new GetCommand({ TableName: TABLE, Key: { pk: "PCODE", sk: code } }));
    if (!c.Item?.proposalId) return null;
    const p = await db.send(new GetCommand({ TableName: TABLE, Key: { pk: "PROP", sk: c.Item.proposalId } }));
    return p.Item && p.Item.code === code ? { id: p.Item.id, title: p.Item.title, companyId: p.Item.companyId, companyName: p.Item.companyName } : null;
  } catch (err) {
    console.error("proposal_lookup_failed", err?.name);
    return null;
  }
}

// src 코드로 어느 홍보 대상·파트너에서 왔는지 찾습니다. 실패해도 접수는 계속합니다.
async function lookupSource(src) {
  if (!src) return null;
  try {
    const c = await db.send(new GetCommand({ TableName: TABLE, Key: { pk: "OCODE", sk: src.slice(2) } }));
    const x = c.Item;
    if (!x) return null;
    if (x.kind === "broadcast") {
      // 방송 설명란의 추적 링크 (관리자 방송 기록 한 회). 회차·제목은 코드에 같이 적혀 있습니다.
      return { label: `방송: ${x.no}화 ${x.title || ""}`.trim().slice(0, 120), broadcast: { episodeId: x.episodeId, no: x.no } };
    }
    if (x.kind === "youtube") {
      // 유튜브 매일 발행 영상 설명란의 추적 링크
      return { label: String(x.label || "유튜브").slice(0, 120), youtube: { code: x.sk, kind: x.videoKind, date: x.date } };
    }
    if (x.kind === "partner") {
      const p = await db.send(new GetCommand({ TableName: TABLE, Key: { pk: "PARTNER", sk: x.partnerId } }));
      return p.Item ? { label: `소개: ${p.Item.name}`, partnerId: x.partnerId } : null;
    }
    const [g, pl] = await Promise.all([
      db.send(new GetCommand({ TableName: TABLE, Key: { pk: "OGROUP", sk: x.groupId } })),
      db.send(new GetCommand({ TableName: TABLE, Key: { pk: `OG#${x.groupId}`, sk: `PLACE#${x.placeId}` } })),
    ]);
    if (!pl.Item) return null;
    // 홍보 대상 상태를 "회신"으로 (권한이 없으면 건너뜀)
    if (["새로 찾음", "검토", "연락함"].includes(pl.Item.status)) {
      await db
        .send(new PutCommand({ TableName: TABLE, Item: { ...pl.Item, status: "회신", repliedAt: new Date().toISOString(), updatedAt: new Date().toISOString() } }))
        .catch((e) => console.error("source_mark_failed", e?.name));
    }
    return { label: `홍보: ${g.Item?.name || "묶음"} / ${pl.Item.name}`, groupId: x.groupId, placeId: x.placeId, companyId: pl.Item.companyId, companyName: pl.Item.companyId ? pl.Item.name : undefined };
  } catch (err) {
    console.error("source_lookup_failed", err?.name);
    return null;
  }
}

async function save(f, proposal, source) {
  const createdAt = new Date().toISOString();
  const id = `${Date.now().toString(36)}${randomBytes(3).toString("hex")}`;
  const lead = {
    pk: "LEAD",
    sk: id,
    id,
    ...f,
    source: f.ref || source?.groupId ? "아웃바운드" : "인바운드",
    srcLabel: source?.label,
    partnerId: source?.partnerId,
    broadcast: source?.broadcast,
    youtube: source?.youtube,
    outreach: source?.groupId ? { groupId: source.groupId, placeId: source.placeId } : undefined,
    proposalId: proposal?.id,
    proposalTitle: proposal?.title,
    companyId: proposal?.companyId ?? source?.companyId,
    companyName: proposal?.companyName ?? source?.companyName,
    recommendMeeting: recommendMeeting(f),
    status: "새 문의",
    createdAt,
    updatedAt: createdAt,
  };
  await db.send(new PutCommand({ TableName: TABLE, Item: lead }));
  // 홍보 메일 링크로 온 문의는 그 기업 활동 기록에도 남깁니다.
  if (!proposal?.companyId && source?.companyId) {
    const aid = randomBytes(6).toString("hex");
    await db
      .send(new PutCommand({ TableName: TABLE, Item: { pk: `CO#${source.companyId}`, sk: `ACT#${createdAt}#${aid}`, id: aid, companyId: source.companyId, type: "문의 접수", body: `${source.label}에서 ${KINDS[f.kind]}: ${f.name} (${f.email})${f.message ? ` - ${f.message.slice(0, 200)}` : ""}`, by: "system", at: createdAt, createdAt } }))
      .catch((e) => console.error("source_activity_failed", e?.name));
  }
  if (proposal?.companyId) {
    const aid = randomBytes(6).toString("hex");
    await db.send(
      new PutCommand({
        TableName: TABLE,
        Item: {
          pk: `CO#${proposal.companyId}`,
          sk: `ACT#${createdAt}#${aid}`,
          id: aid,
          companyId: proposal.companyId,
          type: "문의 접수",
          body: `제안 링크 "${proposal.title}"에서 ${KINDS[f.kind]}: ${f.name} (${f.email})${f.message ? ` - ${f.message.slice(0, 200)}` : ""}`,
          by: "system",
          at: createdAt,
          createdAt,
        },
      }),
    );
  }
  return id;
}

export const handler = async (event) => {
  if (event.requestContext?.http?.method !== "POST") return json(405, { ok: false });
  if (limited(event.requestContext?.http?.sourceIp)) return json(429, { ok: false, error: "too_many" });

  let data;
  try {
    const raw = event.isBase64Encoded ? Buffer.from(event.body || "", "base64").toString("utf8") : event.body || "";
    if (raw.length > 30000) return json(413, { ok: false });
    data = JSON.parse(raw);
  } catch {
    return json(400, { ok: false, error: "bad_json" });
  }

  // 스팸 봇용 숨은 칸. 값이 있으면 조용히 성공 처리
  if (clean(data.website, 200)) return json(200, { ok: true });

  const { f, error } = parse(data);
  if (error) return json(400, { ok: false, error });

  const proposal = await lookupProposal(f.ref);
  const source = await lookupSource(f.src);
  let leadId = "";
  try {
    leadId = await save(f, proposal, source);
  } catch (err) {
    // 개인정보는 로그에 남기지 않음
    console.error("save_failed", err?.name, err?.message);
  }

  const at = new Date().toLocaleString("ko-KR", { timeZone: "Asia/Seoul" });
  const r = rows(f, at, proposal?.companyName);
  if (source) r.splice(2, 0, ["홍보·소개 경로", source.label]);
  const link = leadId ? `${ADMIN_URL}/leads/?id=${leadId}` : "";
  const footer = `이 메일에 회신하면 고객에게 바로 답장됩니다.${link ? ` 관리자에서 보기: ${link}` : " (관리자 저장 실패: 메일로만 접수됨)"}`;
  const text = r.map(([k, v]) => `${k}: ${v}`).join("\n") + `\n\n${footer}`;
  const html =
    `<h2 style="font-family:sans-serif">${esc(KINDS[f.kind])}${recommendMeeting(f) ? " · 대면 추천" : ""}</h2><table style="font-family:sans-serif;border-collapse:collapse">` +
    r
      .map(
        ([k, v]) =>
          `<tr><th style="text-align:left;padding:6px 12px 6px 0;vertical-align:top;white-space:nowrap">${esc(k)}</th><td style="padding:6px 0;white-space:pre-wrap">${esc(v)}</td></tr>`,
      )
      .join("") +
    `</table><p style="font-family:sans-serif;color:#666">이 메일에 회신하면 고객에게 바로 답장됩니다.${link ? ` <a href="${esc(link)}">관리자에서 보기</a>` : " (관리자 저장 실패: 메일로만 접수됨)"}</p>`;

  let mailed = false;
  try {
    await ses.send(
      new SendEmailCommand({
        FromEmailAddress: FROM,
        Destination: { ToAddresses: [TO] },
        ReplyToAddresses: [f.email],
        Content: {
          Simple: {
            Subject: { Data: `[${KINDS[f.kind]}${recommendMeeting(f) ? " · 대면 추천" : ""}] ${f.company || "(회사 미기재)"} / ${f.name}`, Charset: "UTF-8" },
            Body: { Text: { Data: text, Charset: "UTF-8" }, Html: { Data: html, Charset: "UTF-8" } },
          },
        },
      }),
    );
    mailed = true;
  } catch (err) {
    console.error("send_failed", err?.name, err?.message);
  }
  if (!mailed && !leadId) return json(502, { ok: false, error: "send_failed" });
  console.log("received", f.kind, leadId ? "saved" : "mail_only");
  return json(200, { ok: true });
};
