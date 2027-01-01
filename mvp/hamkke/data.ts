import { dayOffset, rng, ymd } from "../shared/store";

export type Campaign = { id: string; title: string; place: string; goal: number; base: number; end: number; summary: string };
export const CAMPAIGNS: Campaign[] = [
  { id: "well", title: "마을 우물 12곳", place: "캄보디아 시엠립주", goal: 48000000, base: 31240000, end: 45, summary: "건기에 3km를 걸어 물을 길어 오는 마을 12곳에 손펌프 우물을 팝니다. 우물 1곳에 400만 원, 한 마을 200여 명이 씁니다." },
  { id: "school", title: "어른 글공부 교실", place: "라오스 비엔티안 외곽", goal: 30000000, base: 9870000, end: 80, summary: "글을 몰라 계약서와 약 봉투를 못 읽는 어른들을 위한 저녁 교실 6곳을 엽니다." },
];

export const UPDATES = [
  { d: -3, title: "7번째 우물에서 물이 나왔습니다", body: "깊이 38m에서 수맥을 찾았습니다. 수질 검사를 마치면 다음 주부터 마을에서 씁니다.", img: "hero" as const },
  { d: -12, title: "8번 마을 공사를 시작했습니다", body: "마을 주민 여섯 분이 일꾼으로 함께합니다. 품삯은 후원금에서 드립니다.", img: "build" as const },
  { d: -26, title: "글공부 교실 첫 수업", body: "첫날 23명이 왔습니다. 이름 쓰기부터 시작했습니다.", img: "class" as const },
];

export type Donor = { id: string; name: string; phone: string; type: "정기" | "일시"; amount: number; method: "CMS" | "카드"; since: string; campaign: string; status: "정상" | "미납" | "해지"; missed: number; total: number; receipt: boolean; news: boolean; birth: string };
const LAST = "김이박최정강조윤장임한오서신권황안송";
const FIRST = ["지은", "성민", "현주", "동훈", "은영", "준혁", "수현", "미란", "재원", "혜린", "상우", "보영", "진호", "다솜", "경민", "윤아"];
export function seedDonors(): Donor[] {
  const r = rng(6);
  return Array.from({ length: 64 }, (_, i) => {
    const reg = i === 0 || r() < 0.72;
    const months = 1 + Math.floor(r() * 40);
    const amount = reg ? [10000, 20000, 30000, 50000, 100000][Math.floor(r() * 5)] : [30000, 50000, 100000, 200000][Math.floor(r() * 4)];
    const missed = reg && r() < 0.12 ? 1 + Math.floor(r() * 3) : 0;
    return {
      id: "D" + (2400 + i),
      name: i === 0 ? "이지은" : LAST[(i * 7) % LAST.length] + FIRST[(i * 5 + 3) % FIRST.length],
      phone: `010-${String(3000 + i * 97).slice(0, 4)}-${String(4100 + i * 131).slice(0, 4)}`,
      type: reg ? "정기" : "일시",
      amount: i === 0 ? 30000 : amount,
      method: i === 0 ? "CMS" : reg ? (r() < 0.7 ? "CMS" : "카드") : "카드",
      since: ymd(dayOffset(-(i === 0 ? 640 : months * 30))),
      campaign: r() < 0.7 ? "well" : "school",
      status: reg && r() < 0.06 ? "해지" : missed ? "미납" : "정상",
      missed,
      total: reg ? amount * (i === 0 ? 21 : months) : amount,
      receipt: i === 0 || r() < 0.6,
      news: r() < 0.8,
      birth: String(1960 + Math.floor(r() * 40)),
    };
  });
}
export const ME_ID = "D2400";
