import { dayOffset, rng, ymd } from "../shared/store";

export type Course = { id: string; name: string; term: string; classes: { id: string; label: string }[]; fee: number; cap: number; teacher: string; intro: string; img: "hero" | "sutra" | "meditate" };
export const COURSES: Course[] = [
  { id: "basic", name: "기본교육 과정", term: "1년 · 30강", classes: [{ id: "wed", label: "수요 저녁반 19:30" }, { id: "sat", label: "토요 오전반 10:00" }], fee: 240000, cap: 60, teacher: "지운 스님 외", intro: "부처님의 생애부터 사성제·연기·육바라밀, 한국불교사와 예불까지. 불교를 처음 체계적으로 배우는 과정입니다.", img: "hero" },
  { id: "sutra", name: "경전반 · 금강경 강독", term: "6개월 · 20강", classes: [{ id: "thu", label: "목요 오전반 10:00" }], fee: 180000, cap: 40, teacher: "혜담 스님", intro: "금강경 32분을 한 구절씩 읽고 풀이합니다. 기본교육 수료자 또는 그에 준하는 분.", img: "sutra" },
  { id: "med", name: "명상반 · 호흡과 알아차림", term: "8주 · 8강", classes: [{ id: "tue", label: "화요 저녁반 19:30" }], fee: 80000, cap: 25, teacher: "선우 법사", intro: "앉는 법과 호흡 관찰부터 걷기 명상까지. 매 시간 30분 이상 직접 앉습니다.", img: "meditate" },
];

export const LESSONS = [
  "부처님의 생애", "삼보와 귀의", "사성제", "팔정도", "연기", "삼법인", "오온과 무아", "업과 윤회", "계·정·혜 삼학", "육바라밀",
  "대승불교의 흐름", "반야심경 강의 1", "반야심경 강의 2", "보살의 길", "한국불교사 1: 삼국과 통일신라", "한국불교사 2: 고려와 조선", "선의 전통", "염불과 기도", "예불과 의식", "불교의 계율",
  "불교와 생명", "불교 미술과 사찰 읽기", "경전 읽는 법", "재가자의 삶", "자비 명상", "불교와 마음 공부", "현대 사회와 불교", "수계의 의미", "한 해 돌아보기", "수료 법회",
].map((t, i) => ({ no: i + 1, title: t, teacher: i % 3 === 2 ? "혜담 스님" : "지운 스님", min: 70 + ((i * 7) % 25) }));

export const WEEK_NOW = 9; // 이번 주 강의 번호 (1부터)
export const lessonDate = (no: number) => dayOffset((no - WEEK_NOW) * 7);

export const ME = { name: "정연화", dharma: "자은", course: "basic", cls: "wed", no: "26-0142" };

export type Mark = "현장" | "온라인" | "결석" | "";
export type Student = { id: string; name: string; dharma: string; cls: string; phone: string; marks: Mark[] };
const LAST = "김이박최정강조윤장임한오서신권황";
const FIRST = ["순희", "영자", "미숙", "정호", "경희", "상훈", "은숙", "재석", "혜경", "명철", "선희", "동욱", "미영", "광호", "옥자", "수정"];
const DHARMA = ["원명", "묘법", "선행", "보리", "정각", "연지", "혜월", "무량", "법향", "청련", "대원", "수안", "진여", "덕운", "보현", "지혜"];
export function seedStudents(): Student[] {
  const r = rng(4);
  const out: Student[] = [{ id: "me", name: ME.name, dharma: ME.dharma, cls: "wed", phone: "010-4417-2093", marks: ["현장", "현장", "온라인", "현장", "현장", "현장", "온라인", "현장"] }];
  for (let i = 0; i < 47; i++) {
    const keen = r();
    out.push({
      id: "s" + i,
      name: LAST[(i * 5) % LAST.length] + FIRST[(i * 7 + 3) % FIRST.length],
      dharma: DHARMA[(i * 3 + 1) % DHARMA.length],
      cls: i % 5 < 3 ? "wed" : "sat",
      phone: `010-${String(2200 + i * 137).slice(0, 4)}-${String(5100 + i * 89).slice(0, 4)}`,
      marks: Array.from({ length: WEEK_NOW - 1 }, () => (r() < 0.72 + keen * 0.28 ? (r() < 0.75 ? "현장" : "온라인") : "결석")),
    });
  }
  return out;
}

export type Applicant = { id: string; name: string; dharma: string; phone: string; course: string; cls: string; at: string; paid: boolean; status: "신청" | "입학 확정" };
export function seedApplicants(): Applicant[] {
  const r = rng(12);
  return Array.from({ length: 14 }, (_, i) => {
    const c = COURSES[i % 3 === 0 ? 1 : i % 4 === 0 ? 2 : 1 + (i % 2)];
    return {
      id: "ap" + i,
      name: LAST[(i * 3 + 2) % LAST.length] + FIRST[(i * 5 + 1) % FIRST.length],
      dharma: r() < 0.5 ? DHARMA[(i * 7) % DHARMA.length] : "",
      phone: `010-${3300 + i * 71}-${6100 + i * 53}`,
      course: c.id,
      cls: c.classes[0].id,
      at: ymd(dayOffset(-Math.floor(i * 0.9))),
      paid: r() < 0.7,
      status: i > 8 ? "입학 확정" : "신청",
    };
  });
}

export type Notice = { id: string; date: string; title: string; body: string };
export const seedNotices = (): Notice[] => [
  { id: "n1", date: ymd(dayOffset(-2)), title: "다음 주 수업은 대웅전에서 합니다", body: "강의실 공사로 10강은 대웅전에서 진행합니다. 방석은 준비되어 있습니다." },
  { id: "n2", date: ymd(dayOffset(-9)), title: "동지 법회 안내", body: "동짓날 오전 10시 동지 법회에 수강생 모두 함께해 주세요. 팥죽 공양이 있습니다." },
];
