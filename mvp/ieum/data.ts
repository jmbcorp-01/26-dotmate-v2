import { dayOffset, rng, ymd } from "../shared/store";

export const ME = { name: "김도윤", dept: "산업공학과", year: 3, gpa: 3.82, no: "20231482" };

export type Org = { id: string; name: string; kind: string; city: string; mentor: string };
export const ORGS: Org[] = [
  { id: "o1", name: "대성정밀", kind: "자동차 부품 제조", city: "화성", mentor: "박지훈 생산기술팀장" },
  { id: "o2", name: "바이오넥스", kind: "체외진단 키트", city: "오송", mentor: "김서연 연구소장" },
  { id: "o3", name: "그린에너지솔루션", kind: "태양광 O&M", city: "세종", mentor: "이준호 기술이사" },
  { id: "o4", name: "한빛소프트랩", kind: "제조 MES 개발", city: "대전", mentor: "정하늘 개발팀장" },
  { id: "o5", name: "청람식품", kind: "HMR 식품 제조", city: "청주", mentor: "오민지 품질팀장" },
  { id: "o6", name: "에이원물류", kind: "3PL 물류센터", city: "천안", mentor: "최도윤 센터장" },
];

export type Post = { id: string; org: string; title: string; dept: string[]; seats: number; weeks: number; pay: number; start: string; img: "factory" | "lab" | "intern"; tasks: string[]; deadline: string };
const d = (n: number) => ymd(dayOffset(n));
export const POSTS: Post[] = [
  { id: "p1", org: "o1", title: "생산기술 · 공정 개선 실습", dept: ["기계공학과", "산업공학과"], seats: 3, weeks: 8, pay: 2100000, start: "2027-01-05", img: "factory", tasks: ["프레스 라인 사이클타임 측정", "작업 표준서 개정 보조", "불량 데이터 정리"], deadline: d(4) },
  { id: "p2", org: "o2", title: "진단키트 품질관리(QC) 실습", dept: ["생명과학과", "화학공학과"], seats: 2, weeks: 8, pay: 2200000, start: "2027-01-05", img: "lab", tasks: ["로트별 성능 시험", "시험 성적서 작성", "GMP 문서 관리"], deadline: d(2) },
  { id: "p3", org: "o3", title: "태양광 발전소 운영 데이터 분석", dept: ["전기공학과", "데이터사이언스학과"], seats: 2, weeks: 6, pay: 2000000, start: "2027-01-12", img: "intern", tasks: ["발전량 이상 탐지", "현장 점검 동행", "월간 보고서 작성"], deadline: d(6) },
  { id: "p4", org: "o4", title: "MES 웹 화면 개발", dept: ["컴퓨터공학과", "소프트웨어학과"], seats: 3, weeks: 8, pay: 2300000, start: "2027-01-05", img: "intern", tasks: ["작업지시 화면 개발", "API 테스트", "현장 요구사항 정리"], deadline: d(3) },
  { id: "p5", org: "o5", title: "식품 품질·HACCP 실습", dept: ["식품영양학과", "생명과학과"], seats: 2, weeks: 6, pay: 2000000, start: "2027-01-12", img: "lab", tasks: ["CCP 모니터링 기록", "원료 입고 검사", "이물 관리"], deadline: d(5) },
  { id: "p6", org: "o6", title: "물류센터 운영·WMS 실습", dept: ["산업공학과", "경영학과"], seats: 4, weeks: 8, pay: 2100000, start: "2027-01-05", img: "factory", tasks: ["입출고 데이터 분석", "로케이션 재배치 제안", "피킹 동선 측정"], deadline: d(1) },
];

export type App = { id: string; post: string; student: string; dept: string; year: number; gpa: number; at: string; status: "지원" | "서류 통과" | "확정" | "불합격"; motive: string };
const LAST = "김이박최정강조윤장임한오서신권황안송류홍".split("");
const FIRST = ["민준", "서연", "도윤", "하은", "지호", "수아", "예준", "지유", "시우", "채원", "주원", "다은", "건우", "윤서", "현우", "소율", "우진", "가은", "선우", "나연"];
export function seedApps(): App[] {
  const r = rng(31);
  const out: App[] = [];
  let n = 0;
  for (const p of POSTS) {
    const cnt = p.seats + 2 + Math.floor(r() * 5);
    for (let i = 0; i < cnt; i++) {
      const dept = p.dept[Math.floor(r() * p.dept.length)];
      const st: App["status"] = i < Math.max(0, p.seats - 2) ? "확정" : i < p.seats ? "서류 통과" : "지원";
      out.push({ id: `a${++n}`, post: p.id, student: `${LAST[n % LAST.length]}${FIRST[(n * 7) % FIRST.length]}`, dept, year: 3 + Math.floor(r() * 2), gpa: Math.round((3 + r() * 1.4) * 100) / 100, at: d(-1 - Math.floor(r() * 9)), status: st, motive: "수업에서 배운 내용을 현장 데이터로 확인해 보고 싶어 지원했습니다." });
    }
  }
  out.push({ id: "me1", post: "p1", student: ME.name, dept: ME.dept, year: ME.year, gpa: ME.gpa, at: d(-4), status: "서류 통과", motive: "산업공학 수업에서 배운 작업 측정을 실제 프레스 라인에서 해 보고 싶습니다." });
  return out;
}

/* 2학기 장기(학기제) 현장실습생 · 16주 · 주간 일지 */
export type Intern = { id: string; name: string; dept: string; org: string; logs: (null | "제출" | "승인" | "반려")[]; score?: number };
export function seedInterns(): Intern[] {
  const r = rng(9);
  const names = ["강민서", "윤지환", "한예린", "서도현", "오하람", "신유준", "권나윤", "황시온", "안채린", "송태민", "류지안", "홍서진"];
  return names.map((name, i) => {
    const org = ORGS[i % ORGS.length].id;
    const logs = Array.from({ length: 16 }, (_, w) => (w < 10 ? "승인" : w < 13 ? (r() < 0.05 ? null : r() < 0.06 ? "반려" : "승인") : w === 13 ? (r() < 0.3 ? null : "제출") : null)) as Intern["logs"];
    return { id: `i${i}`, name, dept: POSTS.find((p) => p.org === org)!.dept[0], org, logs };
  });
}

