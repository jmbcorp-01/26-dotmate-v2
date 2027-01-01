// 포트폴리오 초안: 관리자가 넣은 기본 정보(고객, 주소, 한 줄 설명, 메모)와 공개 사이트를 읽어
// 홈페이지 포트폴리오 형식(문제, 해법, 성과, 사용 기술)으로 한국어 초안을 만듭니다. 버튼을 누를 때만 실행합니다.
import Anthropic from "@anthropic-ai/sdk";
import { AiError, costUsd, currentModel, fallbackOpts } from "./ai-score.mjs";

const SYSTEM = `당신은 개발 회사 닷메이트의 포트폴리오 작성자입니다.
닷메이트는 2017년부터 웹, 앱, 쇼핑몰, 사내 시스템을 만들어 온 개발 회사이고, 요구사항을 받으면 계약 전에 정식 개발과 같은 절차(요구사항 → 분석 → 설계·계획 → 제작)로 MVP를 먼저 만들어 보여 주고, 본 계약 후 같은 팀이 본 개발과 운영까지 맡습니다.

관리자가 준 기본 정보와 (주소가 있으면) 공개 사이트를 읽고, 닷메이트 홈페이지 포트폴리오에 올릴 사례 초안을 한국어로 쓰세요.
형식과 어조는 함께 준 "기존 사례"와 똑같이 맞추세요.

원칙:
- 존댓말, 짧은 문장, 과장 없이. 이모지와 느낌표를 쓰지 마세요. "AX", "AI 전환"이라는 말은 쓰지 마세요.
- 기본 정보와 사이트에서 확인한 사실만 쓰세요. 개발 기간, 사용자 수, 매출, 성과 수치, 고객 후기를 지어내지 마세요.
- metrics는 기본 정보나 사이트에 실제로 나온 숫자만 쓰세요. 없으면 빈 배열로 두세요. 사이트에 "예시"라고 적힌 숫자는 쓰지 마세요.
- 문장마다 한 문장, 60자 안팎.
- title은 30자 이내 한 줄, summary는 두 문장.
- problem 2~3개(고객이 겪던 문제), solution 3~4개(닷메이트가 만든 것, "~을 만들었습니다"처럼), results 2~3개, tech 정확히 4개(title 15자 이내, body 한 문장).
- category는 "AI 커머스 플랫폼", "출입 관리 플랫폼"처럼 짧게, industry는 "생활용품 유통", "돌봄·교육"처럼 짧게.
- service는 commerce(쇼핑몰·커머스), erp(사내 시스템), app(앱), web(웹사이트·웹 플랫폼) 중 가장 가까운 것 하나.
- image는 사이트에서 찾은 대표 이미지(og:image 등)의 절대 주소. 못 찾았으면 빈 문자열.
- notes에는 관리자가 확인해야 할 점(추정한 내용, 찾지 못한 정보)을 짧게 적으세요.
- 사이트 읽기는 2회 이내로 꼭 필요한 만큼만 하세요.

"분류: MVP 개발"이면 problem, solution, metrics, results, tech는 빈 배열로 두고, 대신 mvpCase를 단계별로 채우세요.
- "24시간", "하루 만에", "빠르게"처럼 속도를 내세우는 말은 쓰지 마세요. 단계마다 무엇을 했는지만 쓰세요.
- requirement.summary: 고객이 보낸 요구사항을 고객 말투로 1~2문장 요약 (원문을 그대로 옮기지 말고, 회사명·개인정보는 빼세요). materials: 함께 받은 자료(있을 때만).
- analysis.problem: 풀어야 할 핵심 문제 한 줄. roles: 쓰는 사람 2~3개(name, body). scope: 이번 MVP에 넣은 핵심 기능 3~5개. later: 본 개발로 미룬 것(메모에 있을 때만).
- design.flow: 핵심 화면을 쓰는 순서대로 4~6개(name 10자 이내, body 짧게). plan: 데이터 설계·화면 설계·제작 순서 같은 개발 계획 2~3개.
- build.features: 실제로 동작하게 만든 핵심 기능 3~5개. tech: 사용 기술(확인된 것만).
- review.checked: 고객이 MVP로 직접 확인한 것(메모에 있을 때만, 없으면 빈 배열). revision: 무료 수정 1회 내용(메모에 있을 때만).
- next.outcome: 메모에 본 계약이면 contracted, 계약하지 않았으면 declined, 그 밖에는 reviewing. roadmap: 본 개발에서 이어 만들 것(메모나 미룬 것에서).
- 고객 의견(후기)은 쓰지 마세요. 관리자가 실제로 받은 말만 직접 넣습니다.
- MVP 주소가 있으면 직접 읽고 실제 화면과 기능을 확인해 쓰세요.
- 고객 이름이 "비공개"이면 회사명을 쓰지 말고 업종으로만 부르세요.`;

const str = { type: "string" };
const arr = (items) => ({ type: "array", items });
const obj = (props) => ({ type: "object", properties: props, required: Object.keys(props), additionalProperties: false });

const SCHEMA = obj({
  title: str,
  summary: str,
  category: str,
  industry: str,
  service: { type: "string", enum: ["commerce", "erp", "app", "web"] },
  problem: arr(str),
  solution: arr(str),
  metrics: arr(obj({ value: str, label: str })),
  results: arr(str),
  tech: arr(obj({ title: str, body: str })),
  image: str,
  notes: str,
});

const pair = (a, b) => arr(obj({ [a]: str, [b]: str }));
const MVP_SCHEMA = obj({
  title: str,
  summary: str,
  category: str,
  industry: str,
  service: { type: "string", enum: ["commerce", "erp", "app", "web"] },
  image: str,
  notes: str,
  mvpCase: obj({
    requirement: obj({ summary: str, materials: arr(str) }),
    analysis: obj({ problem: str, roles: pair("name", "body"), scope: arr(str), later: arr(str) }),
    design: obj({ flow: pair("name", "body"), plan: pair("title", "body") }),
    build: obj({ features: arr(str), tech: arr(str) }),
    review: obj({ checked: arr(str), revision: arr(str) }),
    next: obj({ outcome: { type: "string", enum: ["contracted", "reviewing", "declined"] }, roadmap: arr(str) }),
  }),
});

let client = null;

export async function draftPortfolio({ apiKey, basics, examples = [], fetchPages = true }) {
  if (!apiKey) throw new AiError("ai_key_missing");
  client ??= new Anthropic({ apiKey, timeout: 75_000, maxRetries: 0 });
  const f = (label, v) => (v ? `- ${label}: ${v}` : null);
  const input = [
    "## 기본 정보",
    f("고객·서비스 이름", basics.client),
    f("공개 주소", basics.url),
    f("MVP 주소 (직접 읽어 확인)", basics.mvpUrl),
    f("한 줄 설명", basics.oneLine),
    f("업종", basics.industry),
    f("진행 시기", basics.period),
    f("진행 상태", basics.status),
    basics.mvp ? "- 분류: MVP 개발" : "- 분류: 구축 사례",
    basics.notes ? `메모 (관리자가 확인한 사실):\n${basics.notes}` : null,
    basics.requirement ? `요구사항 원문 (공개하지 않음, 요약해서 쓰세요):\n${basics.requirement}` : null,
    "",
    "## 기존 사례 (형식과 어조 참고용, 내용은 가져오지 마세요)",
    JSON.stringify(examples),
  ]
    .filter((x) => x !== null)
    .join("\n");

  const started = Date.now();
  const messages = [{ role: "user", content: input }];
  let cost = 0;
  let res;
  const acc = [];
  try {
    for (let turn = 0; turn < 3; turn++) {
      res = await client.messages.create({
        model: currentModel(),
        max_tokens: 6000,
        output_config: { effort: "low", format: { type: "json_schema", schema: basics.mvp ? MVP_SCHEMA : SCHEMA } },
        tools: fetchPages && (basics.url || basics.mvpUrl) ? [{ type: "web_fetch_20260209", name: "web_fetch", max_uses: 2 }] : undefined,
        system: SYSTEM,
        messages,
      });
      cost += costUsd(res.usage);
      acc.push(...res.content);
      if (res.stop_reason !== "pause_turn") break;
      if (Date.now() - started > 40_000) break;
      messages.splice(1, messages.length - 1, { role: "assistant", content: [...acc] });
    }
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw new AiError("ai_key_invalid");
    if (e instanceof Anthropic.RateLimitError) throw Object.assign(new AiError("ai_rate_limited"), { cost });
    if (e instanceof Anthropic.APIConnectionError) throw Object.assign(new AiError("ai_unreachable"), { cost });
    if (e instanceof Anthropic.APIError) {
      console.error("anthropic", e.status, e.message?.slice(0, 300));
      throw Object.assign(new AiError("ai_error"), { cost });
    }
    throw e;
  }
  if (res.stop_reason === "refusal") throw Object.assign(new AiError("ai_refused"), { cost });
  const lastTool = acc.findLastIndex((b) => b.type !== "text");
  const text = acc
    .slice(lastTool + 1)
    .map((b) => b.text)
    .join("");
  try {
    return { draft: JSON.parse(text || ""), cost, model: res.model };
  } catch {
    console.error("anthropic bad json", res.stop_reason);
    throw Object.assign(new AiError("ai_error"), { cost });
  }
}
