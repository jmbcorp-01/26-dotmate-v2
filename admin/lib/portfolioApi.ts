import { useData } from "./useData";
import { projects, type Project } from "./site/portfolio";

// 관리자 포트폴리오 메뉴에서 만든 사례. 홈페이지 사례(lib/site/portfolio.ts)와 같은 모양에 관리용 표시가 붙습니다.
export type AdminCase = Project & {
  publish?: boolean; // 홈페이지에 올리기 (다음 사이트 배포 때 반영)
  hidden?: boolean; // 제안서 고르기 목록에서 숨김
  source?: "admin";
  createdAt?: string;
  updatedAt?: string;
};

// 제안서 레퍼런스로 고를 수 있는 관리자 사례 (홈페이지에 이미 올라간 slug와 숨긴 사례는 뺌)
export function useAdminCases() {
  const { data, error, reload } = useData<{ items: AdminCase[] }>("/portfolio");
  const items = data?.items || [];
  const extra = items.filter((x) => !x.hidden && !projects.some((p) => p.slug === x.slug));
  return { items, extra, loaded: !!data, error, reload };
}

// "값 | 설명" 한 줄씩 ↔ 배열
export const linesToList = (s: string) =>
  s
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
export const linesToPairs = <A extends string, B extends string>(s: string, a: A, b: B) =>
  linesToList(s).map((line) => {
    const i = line.indexOf("|");
    return (i < 0 ? { [a]: line, [b]: "" } : { [a]: line.slice(0, i).trim(), [b]: line.slice(i + 1).trim() }) as Record<A | B, string>;
  });
export const pairsToLines = (v: Record<string, string>[] | undefined, a: string, b: string) => (v || []).map((x) => `${x[a]} | ${x[b]}`).join("\n");

export const SERVICE_LABEL: Record<string, string> = { commerce: "쇼핑몰·커머스", erp: "사내 시스템", app: "앱", web: "웹사이트·웹 플랫폼" };
