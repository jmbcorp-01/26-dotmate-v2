// AI 검색이 사례를 근거로 인용할 수 있도록, 포트폴리오 사례 전체 내용을 한 문서로 냅니다 (/llms-full.txt).
// 요약판은 /llms.txt. 데이터는 lib/portfolio.ts(관리자 포트폴리오 동기화 포함)에서 만들어지므로 따로 고칠 필요가 없습니다.
import { sortedProjects } from "@/lib/portfolio";
import { site } from "@/lib/site";
import { companyQna, companyUpdated } from "@/lib/company";

export const dynamic = "force-static";

export function GET() {
  const lines: string[] = [
    `# ${site.name} (${site.nameEn}) 사례 전체`,
    "",
    `> ${site.description}`,
    "",
    `마지막 확인: ${companyUpdated}. 요약: ${site.url}/llms.txt · 회사 소개: ${site.url}/company/`,
    "",
    "## 회사에 대한 질문과 답",
    "",
    ...companyQna.flatMap((f) => [`### ${f.q}`, "", f.a, ""]),
    "## 포트폴리오 사례",
    "",
  ];
  for (const p of sortedProjects()) {
    lines.push(`### ${p.title}`, "");
    lines.push(`- 주소: ${site.url}/portfolio/${p.slug}/`);
    lines.push(`- 고객: ${p.client} · 분야: ${p.category} · 업종: ${p.industry} · 시기: ${p.period}${p.status ? ` (${p.status})` : ""}`);
    if (p.mvp) lines.push("- 구분: MVP 개발 사례 (계약 전에 먼저 만들어 보여 준 MVP)");
    if (p.url) lines.push(`- 서비스 주소: ${p.url}`);
    lines.push("", p.summary, "");
    if (p.problem?.length) lines.push("문제:", ...p.problem.map((t) => `- ${t}`), "");
    if (p.solution?.length) lines.push("닷메이트가 한 일:", ...p.solution.map((t) => `- ${t}`), "");
    if (p.metrics?.length) lines.push("숫자:", ...p.metrics.map((m) => `- ${m.value}: ${m.label}`), "");
    if (p.results?.length) lines.push("결과:", ...p.results.map((t) => `- ${t}`), "");
    if (p.mvpCase) {
      const m = p.mvpCase;
      lines.push("MVP 진행:", `- 요구사항: ${m.requirement.summary}`, `- 핵심 문제: ${m.analysis.problem}`);
      if (m.analysis.scope?.length) lines.push(`- 이번 MVP에 넣은 것: ${m.analysis.scope.join(", ")}`);
      if (m.analysis.later?.length) lines.push(`- 본 개발로 미룬 것: ${m.analysis.later.join(", ")}`);
      lines.push("");
    }
  }
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
