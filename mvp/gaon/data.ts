import { dayOffset, rng, ymd } from "../shared/store";
import mentor from "./img/mentor.webp";
import talk from "./img/talk.webp";
import volunteer from "./img/volunteer.webp";
import workshop from "./img/workshop.webp";

export const COMPS = ["창의", "소통", "협업", "문제해결", "글로벌", "진로"] as const;
export type Comp = (typeof COMPS)[number];
export const KINDS = ["특강", "워크숍", "멘토링", "봉사", "경진대회"] as const;

export type Program = {
  id: string;
  title: string;
  kind: (typeof KINDS)[number];
  comps: Comp[];
  pts: number;
  date: string;
  time: string;
  place: string;
  cap: number;
  host: string;
  img: string;
  desc: string;
  sat?: number; // 종료 후 만족도 (5점)
};

const d = (n: number) => ymd(dayOffset(n));
export const PROGRAMS: Program[] = [
  { id: "p1", title: "현직자에게 듣는 마케팅 직무 이야기", kind: "특강", comps: ["진로", "소통"], pts: 20, date: d(0), time: "15:00~16:30", place: "학생회관 3층 대강당", cap: 120, host: "경력개발센터", img: talk, desc: "식품·뷰티·플랫폼 기업 마케터 3명이 실제 하루 일과와 신입 채용 기준을 이야기합니다. 질의응답 30분 포함." },
  { id: "p2", title: "디자인 씽킹 문제해결 워크숍 (2회차)", kind: "워크숍", comps: ["창의", "문제해결", "협업"], pts: 40, date: d(2), time: "13:00~17:00", place: "창의관 B102 메이커룸", cap: 30, host: "교수학습개발센터", img: workshop, desc: "캠퍼스 안의 불편을 하나 골라 팀별로 문제 정의부터 시제품까지 만들어 봅니다. 2회 모두 참석해야 이수됩니다." },
  { id: "p3", title: "선배 멘토링: 공기업 준비 로드맵", kind: "멘토링", comps: ["진로"], pts: 30, date: d(4), time: "18:30~20:00", place: "중앙도서관 그룹스터디룸 2", cap: 12, host: "경력개발센터", img: mentor, desc: "공기업 입사 2~3년 차 졸업생 멘토 3명과 소그룹으로 NCS·자소서 준비 순서를 짚어 봅니다." },
  { id: "p4", title: "지역아동센터 겨울방학 학습 멘토", kind: "봉사", comps: ["소통", "협업"], pts: 50, date: d(9), time: "10:00~13:00 (주 2회, 4주)", place: "가온동 지역아동센터", cap: 16, host: "사회봉사센터", img: volunteer, desc: "초등학생 학습 지도와 놀이 활동. 사전 교육 1회 필수, 봉사 시간 24시간 인정." },
  { id: "p5", title: "글로벌 라운지 영어 토론 클럽", kind: "워크숍", comps: ["글로벌", "소통"], pts: 20, date: d(3), time: "12:10~12:50", place: "국제교류관 1층 라운지", cap: 20, host: "국제교류원", img: workshop, desc: "원어민 튜터와 매주 한 가지 시사 주제로 짧게 토론합니다. 점심 간식 제공." },
  { id: "p6", title: "캡스톤 아이디어 경진대회", kind: "경진대회", comps: ["창의", "문제해결"], pts: 60, date: d(14), time: "서류 마감 후 본선 발표", place: "온라인 접수 · 본선 공학관", cap: 40, host: "산학협력단", img: workshop, desc: "2~4인 팀. 기업 연계 과제 5개 중 선택. 본선 진출 8팀, 시상 및 가산점." },
  { id: "p7", title: "이력서·자기소개서 1:1 첨삭", kind: "멘토링", comps: ["진로"], pts: 20, date: d(1), time: "10:00~17:00 (30분 단위)", place: "경력개발센터 상담실", cap: 14, host: "경력개발센터", img: mentor, desc: "컨설턴트와 30분 1:1. 지원 예정 공고와 작성한 서류를 가져오세요." },
  // 종료
  { id: "p8", title: "AI 도구로 하는 데이터 시각화 입문", kind: "워크숍", comps: ["문제해결", "창의"], pts: 30, date: d(-6), time: "14:00~17:00", place: "정보관 실습실 201", cap: 40, host: "교수학습개발센터", img: workshop, desc: "", sat: 4.6 },
  { id: "p9", title: "커뮤니케이션 스피치 특강", kind: "특강", comps: ["소통"], pts: 20, date: d(-10), time: "15:00~16:30", place: "학생회관 대강당", cap: 150, host: "학생지원팀", img: talk, desc: "", sat: 4.3 },
  { id: "p10", title: "교환학생 설명회 · 선배 후기", kind: "특강", comps: ["글로벌", "진로"], pts: 10, date: d(-14), time: "16:00~17:00", place: "국제교류관 세미나실", cap: 80, host: "국제교류원", img: talk, desc: "", sat: 4.7 },
  { id: "p11", title: "연탄 나눔 봉사", kind: "봉사", comps: ["협업"], pts: 40, date: d(-18), time: "09:00~13:00", place: "가온동 일대", cap: 30, host: "사회봉사센터", img: volunteer, desc: "", sat: 4.8 },
  { id: "p12", title: "팀플 갈등 관리 워크숍", kind: "워크숍", comps: ["협업", "소통"], pts: 30, date: d(-24), time: "13:00~16:00", place: "창의관 B102", cap: 30, host: "학생상담센터", img: workshop, desc: "", sat: 4.4 },
];
export const PG = Object.fromEntries(PROGRAMS.map((p) => [p.id, p])) as Record<string, Program>;

export const DEPTS = ["경영학과", "컴퓨터공학과", "사회복지학과", "영어영문학과", "기계공학과", "시각디자인학과", "간호학과", "행정학과"];
export const ME = { name: "이서연", no: "20230417", dept: "경영학과", year: 4 };

export type Apply = { pid: string; sid: string; name: string; dept: string; year: number; att: boolean; at?: string };

const FAM = "김이박최정강조윤장임한오서신권황안송류홍".split("");
const GIV = ["민준", "서윤", "도윤", "지우", "하은", "시우", "예린", "주원", "수아", "지호", "유진", "현우", "채원", "건우", "다은", "준서", "소율", "태윤", "나연", "승민", "가은", "재현", "서진", "하린", "윤호"];

export function seedApplies(): Apply[] {
  const r = rng(2025);
  // 학생 풀 (여러 프로그램에 반복 참여하는 학생이 생기도록)
  const pool: Omit<Apply, "pid" | "att">[] = [];
  const names = new Set<string>();
  while (pool.length < 190) {
    const name = FAM[Math.floor(r() * FAM.length)] + GIV[Math.floor(r() * GIV.length)];
    if (names.has(name)) continue;
    names.add(name);
    const year = 1 + Math.floor(r() * 4);
    pool.push({ sid: String(2026 - year) + String(1000 + Math.floor(r() * 8999)).padStart(4, "0"), name, dept: DEPTS[Math.floor(r() * DEPTS.length)], year });
  }
  const out: Apply[] = [];
  const counts: Record<string, number> = { p1: 104, p2: 28, p3: 12, p4: 11, p5: 14, p6: 23, p7: 13, p8: 38, p9: 131, p10: 66, p11: 30, p12: 27 };
  for (const p of PROGRAMS) {
    const past = p.date < d(0);
    const picked = new Set<number>();
    while (picked.size < counts[p.id]) picked.add(Math.floor(r() * pool.length));
    for (const i of picked) out.push({ ...pool[i], pid: p.id, att: past ? r() < 0.88 : p.id === "p1" ? r() < 0.55 : false });
  }
  // 나 (이서연): 지난 활동 + 신청
  for (const pid of ["p8", "p10", "p11", "p12", "p1", "p2", "p7"]) out.push({ pid, sid: ME.no, name: ME.name, dept: ME.dept, year: ME.year, att: PG[pid].date < d(0) });
  return out;
}

// 이전 학기까지 쌓인 마일리지
export const PREV: { title: string; term: string; pts: number; comps: Comp[] }[] = [
  { title: "신입생 리더십 캠프", term: "2023-1", pts: 30, comps: ["협업", "소통"] },
  { title: "엑셀 실무 자격 대비반", term: "2023-2", pts: 40, comps: ["문제해결"] },
  { title: "진로 탐색 검사·해석 상담", term: "2024-1", pts: 20, comps: ["진로"] },
  { title: "창업 아이디어 해커톤", term: "2024-2", pts: 40, comps: ["창의", "협업", "문제해결"] },
  { title: "중국어 회화 스터디", term: "2025-1", pts: 30, comps: ["글로벌"] },
];
export const SCHOLAR = 300;
