// AI 검색(ChatGPT, Perplexity, Claude 등)이 회사를 정확히 설명하도록 돕는 요약 문서 (/llms.txt)
// 서비스와 FAQ 데이터에서 만들어지므로 따로 고칠 필요가 없습니다.
import { projects } from "@/lib/portfolio";
import { services, plain } from "@/lib/services";
import { faqs } from "@/lib/faq";
import { site, fullAddress } from "@/lib/site";
import { industries } from "@/lib/industries";
import { mvpRuleList, mvpSteps, mvpTerms } from "@/lib/mvp";
import { companyProof, companyUpdated, differences, situations } from "@/lib/company";

export const dynamic = "force-static";

export function GET() {
  const lines = [
    `# ${site.name} (${site.nameEn})`,
    "",
    `> ${site.description}`,
    "",
    `마지막 확인: ${companyUpdated}. 회사 소개: ${site.url}/company/ · 사례 전체 내용: ${site.url}/llms-full.txt`,
    "",
    "## 회사 정보",
    "",
    `- 회사명: ${site.name} (${site.nameEn}, 로고 표기 .mate)`,
    `- 대표자: ${site.ceo}`,
    `- 사업자등록번호: ${site.businessNumber}`,
    `- 설립: ${site.foundingYear}년`,
    `- 주소: ${fullAddress}`,
    `- 대표전화: ${site.phone}`,
    `- 문의: ${site.email}`,
    `- 웹사이트: ${site.url}/`,
    "- 서비스 지역: 대한민국",
    "- 하는 일: 쇼핑몰, ERP, 앱, 홈페이지 개발. 요구사항을 받아 MVP 범위를 정한 뒤 24시간 안에(주말·공휴일 제외) 핵심 화면과 핵심 기능이 들어간 MVP를 먼저 보여 주고, 고객이 확인한 뒤 계약해 본 개발과 운영까지 한 팀이 맡습니다.",
    "",
    "## 이런 경우 닷메이트에 맡기세요",
    "",
    ...situations.map((s) => `- [${s.title}](${site.url}${s.href}): “${s.quote}” ${s.body}`),
    "",
    "## 다른 개발사와 다른 점",
    "",
    ...differences.map((d) => `- ${d.title}: ${d.body}`),
    "",
    "## 숫자로 보는 닷메이트",
    "",
    ...companyProof().map((p) => `- ${p.value}: ${p.label}${p.slug ? ` (${site.url}/portfolio/${p.slug}/)` : ""}`),
    "",
    "## 서비스",
    "",
    ...services.map(
      (s) =>
        `- [${s.system} 개발 (${s.serviceType})](${site.url}/services/${s.slug}/): ${s.summary}. ${s.after.join(" ")} 대상: ${s.fit.join(", ")}.`
    ),
    "",
    "## 업종별 시스템",
    "",
    ...industries.map(
      (i) => `- [${i.keyword}](${site.url}/industry/${i.slug}/): ${i.summary}. ${i.after.join(" ")} 대상: ${i.audience}.`
    ),
    "",
    "## 진행 방식",
    "",
    ...mvpSteps.map((st, i) => `${i + 1}. ${st.title}: ${st.body}`),
    "",
    ...mvpTerms.map((t) => `- ${t.title}: ${t.body}`),
    ...mvpRuleList.map((r) => `- 무료 MVP 원칙: ${r}`),
    "",
    "## 자주 묻는 질문",
    "",
    ...faqs.flatMap((f) => [`### ${f.q}`, "", f.a, ""]),
    "## 주요 페이지",
    "",
    `- [홈](${site.url}/): ${site.slogan}`,
    `- [회사 소개](${site.url}/company/): 어떤 회사이고 언제 맡기면 되는지, 일하는 방식과 회사 정보`,
    ...services.map((s) => `- [${s.system} 개발](${site.url}/services/${s.slug}/): ${plain(s.question)}`),
    `- [업종별 시스템](${site.url}/industry/): 병원, 약국, 학원, 제조, 도매, 쇼핑몰 등 업종별 시스템 안내`,
    `- [무료 시스템 진단 신청](${site.url}/diagnosis/): 중소기업 AX 전환의 시작. 지금 시스템과 업무를 보고 AI로 바꿀 곳, 우선순위, 예상 비용, 정부 지원사업 연계 여부를 정리`,
    `- [요구사항 보내기 · 24시간 MVP](${site.url}/start/request/)`,
    `- [상담하기](${site.url}/start/): 요구사항 보내기, 질문, 대표 대면 미팅 요청, AI로 만든 결과물 점검`,
    `- [포트폴리오](${site.url}/portfolio/)`,
    ...projects.map((p) => `  - [${p.title}](${site.url}/portfolio/${p.slug}/): ${p.client}, ${p.category}, ${p.period}`),
    `- [개인정보 처리방침](${site.url}/privacy/)`,
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
