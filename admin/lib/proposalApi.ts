import { api } from "./api";
import type { Company } from "./types";
import { blankIntro, blankMini, templateFor, type Proposal } from "./proposal";

// 새 문서는 산업 템플릿으로 채운 초안에서 시작합니다. 미니 제안서는 편집기에서 AI로 맞춤 블록을 채울 수 있습니다.
// refs: 만들 때 고른 포트폴리오 slug (비면 업종 기본값). 만든 뒤 바로 저장합니다.
export async function createProposal(company: Company, kind: "mini" | "intro", refs: string[] = []) {
  const blocks = kind === "intro" ? blankIntro(company.name) : blankMini(company.name, templateFor(company.industry));
  const p = await api<Proposal>("/proposals", { method: "POST", body: { companyId: company.id, kind, blocks } });
  if (!refs.length) return p;
  return api<Proposal>(`/proposals/${p.id}`, { method: "PUT", body: { refs } });
}
