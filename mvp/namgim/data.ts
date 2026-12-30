// 남김 · 플라스틱 사출성형 공장 (사출기 18대, 금형 140벌)
// 숙련 기사의 머릿속에 있던 금형별 성형 조건과 불량 대처를 회사의 기록으로 남깁니다.

export type DefectType = "short" | "flash" | "silver" | "sink" | "weld" | "warp";

export const DEFECTS: Record<DefectType, { name: string; en: string; hint: string }> = {
  short: { name: "미성형", en: "Short shot", hint: "끝부분이 덜 채워짐" },
  flash: { name: "버(Burr)", en: "Flash", hint: "파팅라인에 얇은 막" },
  silver: { name: "은줄", en: "Silver streak", hint: "게이트 근처 은색 줄" },
  sink: { name: "수축 자국", en: "Sink mark", hint: "두꺼운 부위 반대편 함몰" },
  weld: { name: "웰드라인", en: "Weld line", hint: "흐름이 만난 자리 줄" },
  warp: { name: "휨", en: "Warpage", hint: "평면이 뒤틀림" },
};

export type Person = { id: string; name: string; years: number; note?: string };
export const PEOPLE: Person[] = [
  { id: "han", name: "한상철", years: 31, note: "2027년 6월 정년" },
  { id: "oh", name: "오세진", years: 14 },
  { id: "lee", name: "이도현", years: 6 },
  { id: "nguyen", name: "응우옌 반 롱", years: 4 },
  { id: "kim", name: "김하은", years: 2 },
];
export const person = (id: string) => PEOPLE.find((p) => p.id === id)!;

export type Cond = {
  barrel: number[]; // 노즐, H1, H2, H3, H4 (℃)
  moldFixed: number;
  moldMoving: number;
  injP: number; // 1차 사출압 (kgf/㎠)
  injV: number; // 사출 속도 (%)
  holdP: number; // 보압 (kgf/㎠)
  holdT: number; // 보압 시간 (s)
  cool: number; // 냉각 (s)
  meter: number; // 계량 (mm)
  cycle: number; // 사이클 (s)
};

export type Change = { date: string; by: string; field: string; from: string; to: string; why: string; result: "해결" | "일부" | "되돌림" };
export type Case = { date: string; type: DefectType; by: string; change: string; result: "해결" | "일부" | "되돌림"; minutes: number };

export type Mold = {
  id: string;
  name: string;
  resin: string;
  cav: number;
  press: string;
  knows: string[]; // 조건을 잡을 줄 아는 사람
  recorded: boolean; // 표준 조건 기록 여부
  trial: number; // 최근 시사출(조건 잡기) 시간, 분
  defectRate: number; // 최근 30일 불량률 %
  cond?: Cond;
  changes?: Change[];
  cases?: Case[];
  memo?: { by: string; len: string; text: string };
};

export const MOLDS: Mold[] = [
  {
    id: "K-112",
    name: "전기 박스 커버 120",
    resin: "PP (난연)",
    cav: 2,
    press: "7호기 220톤",
    knows: ["han", "oh"],
    recorded: true,
    trial: 25,
    defectRate: 1.4,
    cond: { barrel: [230, 225, 215, 200, 185], moldFixed: 45, moldMoving: 40, injP: 1100, injV: 65, holdP: 650, holdT: 4.5, cool: 18, meter: 95, cycle: 32 },
    changes: [
      { date: "12.11", by: "han", field: "보압", from: "600", to: "650", why: "보스 반대편 수축 자국", result: "해결" },
      { date: "11.27", by: "oh", field: "H1 온도", from: "235", to: "225", why: "게이트 쪽 은줄, 수지 과열 의심", result: "해결" },
      { date: "11.08", by: "lee", field: "사출 속도", from: "60", to: "70", why: "모서리 리브 미성형", result: "되돌림" },
      { date: "11.08", by: "han", field: "금형 온도(고정)", from: "40", to: "45", why: "같은 미성형, 속도 대신 금형 온도로", result: "해결" },
    ],
    cases: [
      { date: "12.11", type: "sink", by: "han", change: "보압 600 → 650, 보압 시간 4.0 → 4.5s", result: "해결", minutes: 18 },
      { date: "10.02", type: "sink", by: "oh", change: "냉각 16 → 18s", result: "일부", minutes: 35 },
      { date: "08.19", type: "sink", by: "han", change: "보압 560 → 600, 계량 92 → 95mm", result: "해결", minutes: 22 },
      { date: "11.27", type: "silver", by: "oh", change: "H1 235 → 225℃, 건조 3시간 확인", result: "해결", minutes: 40 },
      { date: "11.08", type: "short", by: "han", change: "금형 온도(고정) 40 → 45℃", result: "해결", minutes: 30 },
      { date: "09.30", type: "flash", by: "han", change: "형체력 확인, 1차 사출압 1,200 → 1,100", result: "해결", minutes: 15 },
    ],
    memo: { by: "han", len: "0:42", text: "이 금형은 고정측이 먼저 식어서 리브 끝이 덜 차. 속도 올리면 버 나니까 속도는 그대로 두고 금형 온도부터 5도 올려. 겨울 아침 첫 사출은 10분 더 데우고 시작." },
  },
  { id: "K-087", name: "공기청정기 전면 그릴", resin: "ABS", cav: 1, press: "11호기 350톤", knows: ["han"], recorded: false, trial: 95, defectRate: 4.8 },
  { id: "K-131", name: "콘센트 하우징 3구", resin: "PC", cav: 4, press: "3호기 150톤", knows: ["han"], recorded: false, trial: 80, defectRate: 3.9 },
  { id: "K-044", name: "자동차 도어 트림 클립", resin: "POM", cav: 8, press: "5호기 180톤", knows: ["han", "oh", "lee"], recorded: true, trial: 20, defectRate: 0.6 },
  { id: "K-150", name: "정수기 필터 캡", resin: "PP", cav: 4, press: "2호기 120톤", knows: ["oh", "lee"], recorded: true, trial: 30, defectRate: 1.1 },
  { id: "K-019", name: "가전 리모컨 하판", resin: "ABS", cav: 2, press: "9호기 200톤", knows: ["han"], recorded: false, trial: 70, defectRate: 2.7 },
  { id: "K-102", name: "LED 등기구 확산판 링", resin: "PC", cav: 2, press: "11호기 350톤", knows: ["oh"], recorded: true, trial: 45, defectRate: 2.0 },
  { id: "K-066", name: "배터리 케이스 하부", resin: "PC+ABS", cav: 1, press: "14호기 450톤", knows: ["han"], recorded: false, trial: 110, defectRate: 5.6 },
  { id: "K-125", name: "의자 팔걸이 캡", resin: "PP", cav: 2, press: "8호기 220톤", knows: ["lee", "nguyen"], recorded: true, trial: 25, defectRate: 0.9 },
  { id: "K-071", name: "주방 수납 손잡이", resin: "ABS", cav: 4, press: "6호기 180톤", knows: ["han", "oh"], recorded: false, trial: 50, defectRate: 1.8 },
];

export const TOTAL = { molds: 140, recorded: 96, onlyOne: 23, hanOnly: 17 };

// 사진에서 읽은 불량 유형 (샘플 사진 4장)
export const SAMPLES: { img: string; guess: DefectType; conf: number }[] = [
  { img: "sink", guess: "sink", conf: 86 },
  { img: "short", guess: "short", conf: 91 },
  { img: "silver", guess: "silver", conf: 78 },
  { img: "flash", guess: "flash", conf: 88 },
];
