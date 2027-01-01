import { dayOffset, rng, ymd } from "../shared/store";

export const DAYS = ["월", "화", "수", "목", "금", "토"] as const;
// 방문요양 1회 수가(원, 분 단위) — 화면 계산용 근사치
export const FEE: Record<number, number> = { 90: 33030, 120: 42530, 150: 47770, 180: 53630, 210: 59050, 240: 64170 };
export const LIMIT: Record<number, number> = { 1: 2306400, 2: 2083400, 3: 1485700, 4: 1370600, 5: 1177000 };
export const COPAY: Record<string, number> = { 일반: 0.15, 감경: 0.09, 기초: 0 };

export type Caregiver = { id: string; name: string; age: number; since: string; phone: string; area: string; edu: "이수" | "기한 임박"; leaveDay?: number };
const CG_NAMES = ["김미숙", "이정희", "박순자", "최영미", "정혜경", "강명숙", "윤옥희", "장미란", "임선영", "한경자", "오은주", "서미정"];
const AREAS = ["마두동", "장항동", "백석동", "풍동", "식사동", "중산동", "정발산동", "성석동"];
export const CAREGIVERS: Caregiver[] = CG_NAMES.map((name, i) => ({
  id: "CG" + String(i + 1).padStart(2, "0"),
  name,
  age: 52 + ((i * 7) % 13),
  since: `${2016 + ((i * 3) % 9)}.${String(1 + ((i * 5) % 12)).padStart(2, "0")}`,
  phone: `010-${5100 + i * 137}-${3300 + i * 241}`,
  area: AREAS[i % AREAS.length],
  edu: i === 4 || i === 9 ? "기한 임박" : "이수",
  leaveDay: i === 6 ? 3 : undefined, // 윤옥희 목요일 오후 반차
}));

export type Client = {
  id: string;
  name: string;
  age: number;
  sex: "여" | "남";
  grade: 1 | 2 | 3 | 4 | 5;
  area: string;
  guardian: string;
  rel: string;
  copay: keyof typeof COPAY;
  days: number[]; // 0=월
  start: number; // 분
  mins: number;
  cg: string;
  renew: string; // 등급 갱신일
  note?: string;
};
const CL_F = ["박정순", "김복례", "이옥자", "최말순", "정영자", "강순이", "조금순", "윤정자", "장분이", "임춘자", "한순덕", "오복순", "신영순", "권말자", "황옥순", "송길자", "안정례", "문정숙"];
const CL_M = ["이상철", "김봉수", "박만식", "최병철", "정태호", "강동수", "조영길", "윤재만", "장석구"];
const NOTES = ["당뇨, 인슐린 아침 1회", "치매 초기, 같은 질문 반복", "고관절 수술 후 보행기 사용", "파킨슨, 식사 시 사레 주의", "혼자 거주, 냉장고 점검 필요", "청력 약함, 크게 천천히", undefined, "야간 배회 이력", undefined, "뇌경색 후 왼쪽 편마비", "틀니 사용, 부드러운 음식", "우울감, 말벗 위주로", "기저귀 사용, 피부 짓무름 주의"];
const REL = ["딸", "아들", "며느리", "딸", "아들"];

export const CLIENTS: Client[] = (() => {
  const r = rng(31);
  const out: Client[] = [];
  const slots: { cg: number; start: number; band: "am" | "pm" | "eve" }[] = [];
  for (let c = 0; c < 12; c++) slots.push({ cg: c, start: 510 + (c % 3) * 30, band: "am" });
  for (let c = 0; c < 10; c++) slots.push({ cg: c, start: 810 + (c % 2) * 30, band: "pm" });
  for (let c = 0; c < 4; c++) slots.push({ cg: c, start: 1050, band: "eve" });
  slots.forEach((s, i) => {
    const male = i % 3 === 2;
    const name = male ? CL_M[Math.floor(i / 3)] : CL_F[i - Math.floor((i + 1) / 3)];
    const grade = (i === 0 ? 3 : i === 7 ? 4 : [2, 3, 4, 4, 3, 5, 1, 4, 3, 5, 2, 4][i % 12]) as Client["grade"];
    let mins = s.band === "eve" ? 90 : grade <= 2 ? 240 : grade <= 4 ? 180 : 120;
    if (s.band === "pm") mins = Math.min(mins, 180);
    const days = grade === 5 ? [0, 2, 4] : grade <= 2 || i === 7 || i === 0 ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4];
    out.push({
      id: "C" + String(i + 1).padStart(2, "0"),
      name,
      age: 74 + Math.floor(r() * 20),
      sex: male ? "남" : "여",
      grade,
      area: AREAS[(i * 5) % AREAS.length],
      guardian: (["김", "이", "박", "최", "정", "강"][i % 6] + ["현주", "성민", "지영", "동욱", "은희", "정훈"][(i * 5) % 6]),
      rel: REL[i % REL.length],
      copay: i % 7 === 3 ? "감경" : i % 11 === 5 ? "기초" : "일반",
      days,
      start: s.start,
      mins,
      cg: CAREGIVERS[s.cg].id,
      renew: ymd(dayOffset(i % 9 === 4 ? -(25 + i * 3) : i % 5 === 1 ? 9 + i * 2 : 70 + ((i * 97) % 290))),
      note: NOTES[i % NOTES.length],
    });
  });
  out[0].note = "무릎 관절염, 계단 이동 시 부축";
  return out;
})();

// 오늘 (일요일이면 월요일 일정을 보여 줌)
export const TODAY = new Date().getDay() === 0 ? dayOffset(1) : new Date();
export const TODAY_IDX = TODAY.getDay() - 1; // 0=월
export const NOW = 14 * 60 + 20; // 화면 기준 시각 14:20

export const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export type Visit = { id: string; client: string; cg: string; start: number; mins: number; status: "예정" | "진행" | "완료"; in?: number; out?: number };
export function seedToday(): Visit[] {
  const r = rng(5);
  return CLIENTS.filter((c) => c.days.includes(TODAY_IDX))
    .map((c, i) => {
      const cg = TODAY_IDX === 3 && c.cg === "CG07" && c.start >= 780 ? "CG11" : c.cg;
      const late = c.id === "C14"; // 14:00 시작인데 아직 태그 없음
      const jitter = Math.floor(r() * 7) - 3;
      const v: Visit = { id: "T" + i, client: c.id, cg, start: c.start, mins: c.mins, status: "예정" };
      if (late) return v;
      if (c.start + c.mins <= NOW) return { ...v, status: "완료" as const, in: c.start + jitter, out: c.start + c.mins + jitter + 1 };
      if (c.start <= NOW) return { ...v, status: "진행" as const, in: c.start + jitter };
      return v;
    })
    .sort((a, b) => a.start - b.start);
}

export const ITEMS: { group: string; list: string[] }[] = [
  { group: "신체 활동", list: ["세면·구강", "몸 씻기", "식사 도움", "화장실 도움", "옷 갈아입기", "이동 도움", "체위 변경"] },
  { group: "인지·정서", list: ["말벗", "인지 자극 활동", "산책 동행"] },
  { group: "가사·일상", list: ["식사 준비", "청소", "세탁", "장보기"] },
];

export type CareRecord = { id: string; date: string; client: string; cg: string; in: number; out: number; items: string[]; bp?: string; memo: string; photo?: "walk" | "meal" | "care" };
export function seedRecords(): CareRecord[] {
  const memos = [
    "아침 식사 죽 한 그릇 다 드셨어요. 무릎이 조금 붓긴 했지만 통증은 어제보다 덜하다고 하셨습니다.",
    "날이 따뜻해서 단지 안을 20분 정도 걸었어요. 숨차지 않게 두 번 쉬었습니다.",
    "약 봉투가 이틀 치 남았습니다. 금요일 병원 예약 전에 보호자님께서 확인 부탁드려요.",
    "목욕하고 손발톱 정리했어요. 기분이 좋으셔서 옛날 노래를 많이 부르셨습니다.",
    "냉장고 반찬이 거의 없어 계란찜과 시금치나물 만들어 두었습니다.",
    "밤에 화장실 다녀오시다 어지러웠다고 하세요. 혈압은 정상 범위였습니다. 계속 지켜볼게요.",
    "손주 사진 보면서 이야기 많이 하셨어요. 낱말 맞추기도 10개 중 8개 맞히셨습니다.",
    "이불 빨래하고 베란다에 널어 두었어요. 내일 걷어서 정리하겠습니다.",
    "점심 반찬 드시고 소화가 좀 더디다고 하셔서 매실차 드렸어요.",
    "보행기 바퀴가 뻑뻑해서 센터에 교체 요청해 두었습니다.",
  ];
  const sets = [
    ["세면·구강", "식사 도움", "이동 도움", "말벗", "식사 준비"],
    ["세면·구강", "산책 동행", "말벗", "청소"],
    ["식사 도움", "화장실 도움", "말벗", "세탁"],
    ["몸 씻기", "옷 갈아입기", "말벗", "청소"],
    ["식사 준비", "식사 도움", "장보기", "말벗"],
  ];
  const photos: (CareRecord["photo"] | undefined)[] = [undefined, "walk", undefined, undefined, "meal", undefined, undefined, undefined, undefined, undefined];
  const out: CareRecord[] = [];
  let k = 0;
  for (let d = 0; out.length < 12 && d < 30; d++) {
    const dt = dayOffset(-d);
    const idx = dt.getDay() - 1;
    if (idx < 0) continue;
    if (d === 0 && TODAY.getDay() === 0) continue;
    const j = k % memos.length;
    out.push({ id: "R" + (900 - k), date: ymd(dt), client: "C01", cg: "CG01", in: 510 + ((k * 3) % 5) - 2, out: 690 + ((k * 7) % 5) - 1, items: sets[k % sets.length], bp: `${118 + ((k * 7) % 16)}/${72 + ((k * 5) % 10)}`, memo: memos[j], photo: photos[j] });
    k++;
  }
  return out;
}

export const daysThisMonth = (days: number[], untilToday = false) => {
  const t = new Date();
  const y = t.getFullYear(), m = t.getMonth();
  const last = untilToday ? t.getDate() : new Date(y, m + 1, 0).getDate();
  let n = 0;
  for (let d = 1; d <= last; d++) {
    const w = new Date(y, m, d).getDay() - 1;
    if (w >= 0 && days.includes(w)) n++;
  }
  return n;
};
export const fee = (mins: number) => FEE[mins] ?? Math.round((mins / 60) * 21000);
