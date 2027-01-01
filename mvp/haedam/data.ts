import w1 from "./img/w1.webp";
import w2 from "./img/w2.webp";
import w3 from "./img/w3.webp";
import w4 from "./img/w4.webp";
import w5 from "./img/w5.webp";
import w6 from "./img/w6.webp";
import baekgol from "./img/baekgol.webp";
import hemp from "./img/hemp.webp";
import hands from "./img/hands.webp";
import polish from "./img/polish.webp";
import room from "./img/room.webp";
import { dayOffset, ymd } from "../shared/store";

export const STUDIO = {
  ko: "해담칠방",
  en: "Haedam Lacquer Studio",
  holder: "강해담",
  holderEn: "Kang Haedam",
  title: "무형유산 칠장 보유자",
  titleEn: "Holder of Ottchil, Intangible Heritage",
  place: "강원 원주시 소초면",
  capacity: 12,
};

// 한 그릇이 완성되기까지: 칠 서른세 번. 각 단계는 칠 번호 범위와 그때까지 걸린 날짜.
export type Stage = { from: number; to: number; day: number; ko: string; en: string; body: string; bodyEn: string; img?: string };
export const STAGES: Stage[] = [
  { from: 0, to: 0, day: 0, ko: "백골 고르기", en: "Choosing the wood", body: "느티나무를 한 해 넘게 말린 뒤 깎습니다. 결이 고르지 않으면 칠을 시작하지 않습니다.", bodyEn: "Zelkova dried for over a year, then turned. If the grain is uneven, no lacquer goes on.", img: baekgol },
  { from: 1, to: 3, day: 9, ko: "생칠 바탕", en: "Raw lacquer base", body: "거르지 않은 생옻을 나무에 먹입니다. 나무가 옻을 다 마실 때까지 사흘에 한 번씩.", bodyEn: "Unrefined lacquer soaked into the wood, once every three days until it stops drinking." },
  { from: 4, to: 4, day: 16, ko: "베 바르기", en: "Hemp cloth", body: "옻풀로 삼베를 붙입니다. 나무가 수십 년 뒤에 갈라지지 않게 잡아 주는 층입니다.", bodyEn: "Hemp cloth laid in lacquer paste, so the wood will not split decades from now.", img: hemp },
  { from: 5, to: 10, day: 48, ko: "토회칠", en: "Clay and lacquer", body: "황토 가루와 옻을 섞어 바르고 숫돌로 갑니다. 베의 결이 사라질 때까지 여섯 번.", bodyEn: "Clay powder mixed with lacquer, then ground with whetstone. Six coats until the cloth disappears." },
  { from: 11, to: 24, day: 131, ko: "중칠", en: "Middle coats", body: "정제한 옻을 얇게 바르고 칠방에서 말린 뒤 갈기를 열네 번 되풀이합니다. 칠방은 습도 75%, 25도를 지킵니다.", bodyEn: "Thin refined coats, dried in the humid lacquer room (75%, 25°C) and ground, fourteen times.", img: room },
  { from: 25, to: 30, day: 182, ko: "상칠", en: "Top coats", body: "가장 맑은 옻으로 바릅니다. 먼지 한 톨이 앉아도 처음부터 다시 갈아야 하는 단계입니다.", bodyEn: "The clearest lacquer. A single speck of dust means grinding back and starting the coat again.", img: hands },
  { from: 31, to: 33, day: 214, ko: "광내기", en: "Hand polishing", body: "손바닥과 기름, 고운 숫돌가루로 문질러 광을 올립니다. 기계를 쓰지 않습니다.", bodyEn: "Polished with the palm, oil and fine stone powder. No machines.", img: polish },
];
export const TOTAL_COATS = 33;
export const stageOf = (coat: number) => STAGES.find((s) => coat >= s.from && coat <= s.to) ?? STAGES[STAGES.length - 1];

export type Work = {
  id: string;
  ko: string;
  en: string;
  img: string;
  coats: number;
  months: string;
  monthsEn: string;
  year: number;
  size: string;
  wood: string;
  state: "buy" | "order" | "show";
  price?: number;
  note: string;
};
export const WORKS: Work[] = [
  { id: "baru", ko: "흑칠 발우 네 벌", en: "Black lacquer baru, set of four", img: w1, coats: 33, months: "7개월", monthsEn: "7 months", year: 2026, size: "지름 18·16·14·12cm", wood: "느티나무", state: "order", note: "스님들이 쓰던 발우의 비례를 그대로 따랐습니다. 네 벌이 한 손에 포개지도록 두께를 1mm씩 덜어 냈습니다." },
  { id: "soban", ko: "주칠 소반", en: "Vermilion soban table", img: w2, coats: 28, months: "6개월", monthsEn: "6 months", year: 2025, size: "가로 42 세로 30 높이 26cm", wood: "은행나무", state: "show", note: "주사(朱砂)를 갈아 넣은 붉은 칠입니다. 2026년 봄 공방 기획전 「붉은 바탕」에 내놓았습니다." },
  { id: "ham", ko: "흑칠 문서함", en: "Black lacquer document box", img: w3, coats: 36, months: "9개월", monthsEn: "9 months", year: 2026, size: "가로 34 세로 25 높이 14cm", wood: "오동나무", state: "order", note: "마지막 상칠을 얇게 남겨 나뭇결이 비치게 했습니다. 습기를 막아 종이를 오래 지킵니다." },
  { id: "sujeo", ko: "투명칠 수저 한 벌", en: "Clear lacquer spoon and chopsticks", img: w4, coats: 12, months: "6주", monthsEn: "6 weeks", year: 2026, size: "수저 21cm, 젓가락 22cm", wood: "물푸레나무", state: "buy", price: 180000, note: "날마다 입에 닿는 물건이라 정제한 옻만 씁니다. 식기세척기만 피하면 대를 물려 씁니다." },
  { id: "jeopsi", ko: "흑칠 넓은 접시", en: "Wide black lacquer plate", img: w5, coats: 30, months: "6개월", monthsEn: "6 months", year: 2025, size: "지름 28cm", wood: "느티나무", state: "buy", price: 1200000, note: "광을 가장 늦게까지 문질러 올린 접시입니다. 빛이 닿는 각도에 따라 검은색이 갈색으로 풀립니다." },
  { id: "chatjan", ko: "투명칠 찻잔과 받침", en: "Clear lacquer tea cup and saucer", img: w6, coats: 18, months: "3개월", monthsEn: "3 months", year: 2026, size: "잔 지름 9cm, 받침 14cm", wood: "산벚나무", state: "buy", price: 420000, note: "뜨거운 차를 담아도 손이 데지 않습니다. 나무와 옻이 열을 천천히 전합니다." },
];
export const STATE_LABEL = { buy: "바로 소장", order: "주문 제작", show: "전시 중" } as const;
export const STATE_EN = { buy: "Available", order: "Made to order", show: "On exhibition" } as const;

// 계보: 위에서 아래로 이어지는 사람들
export const LINEAGE = [
  { role: "스승", name: "고 서봉길", note: "원주에서 50년 칠을 했습니다. 1978년부터 강해담을 가르쳤습니다." },
  { role: "보유자", name: "강해담", note: "1952년 원주 출생. 2009년 칠장 보유자로 인정받았습니다." },
  { role: "전수교육조교", name: "이도윤", note: "2011년부터 칠방에서 함께 일합니다. 기초반 수업을 맡습니다." },
  { role: "이수자", name: "박은솔 · 정민재 · 한소이", note: "이수 시험을 통과해 각자 공방을 열었습니다." },
  { role: "전수생", name: "2명 수련 중", note: "2025년부터 한 해 과정을 밟고 있습니다." },
];

// 주문 제작 의뢰: 공방 관리 화면과 진행 확인 화면이 함께 씁니다.
export type Log = { date: string; coat: number; text: string };
export type Order = {
  code: string;
  name: string;
  phone: string;
  kind: string;
  use: string;
  color: string;
  memo: string;
  status: "consult" | "wood" | "coating" | "done";
  coats: number;
  target: number;
  created: string;
  due: string;
  logs: Log[];
};
const d = (n: number) => ymd(dayOffset(n));
export const KINDS = ["발우·그릇", "소반", "함·상자", "수저", "접시", "찻잔"];
export const USES = ["날마다 쓰기", "선물", "혼례·의례", "소장"];
export const COLORS = ["흑칠", "주칠", "투명칠 (나뭇결이 보이게)"];

export function seedOrders(): Order[] {
  const logs = (n: number, start: number, target = 33): Log[] =>
    Array.from({ length: n }, (_, i) => {
      const c = i + 1;
      const s = stageOf(Math.round((c / target) * TOTAL_COATS));
      return { date: d(start + Math.round((i * 131) / 24)), coat: c, text: `${s.ko} ${c}번째 칠을 마쳤습니다.` };
    }).reverse();
  return [
    { code: "HD-26-007", name: "윤*희", phone: "010-****-2281", kind: "발우·그릇", use: "혼례·의례", color: "흑칠", memo: "딸 혼례 때 쓰려고 합니다. 네 벌 포개지는 발우로.", status: "coating", coats: 19, target: 33, created: d(-148), due: d(68), logs: logs(19, -100) },
    { code: "HD-26-005", name: "최*준", phone: "010-****-0912", kind: "함·상자", use: "소장", color: "투명칠 (나뭇결이 보이게)", memo: "아버지 편지를 담을 함.", status: "coating", coats: 27, target: 36, created: d(-201), due: d(41), logs: logs(27, -144, 36) },
    { code: "HD-26-008", name: "Emma L.", phone: "+44 7*** ***514", kind: "찻잔", use: "선물", color: "투명칠 (나뭇결이 보이게)", memo: "Two cups for my parents' anniversary.", status: "coating", coats: 6, target: 18, created: d(-52), due: d(40), logs: logs(6, -29, 18) },
    { code: "HD-26-009", name: "김*아", phone: "010-****-7720", kind: "소반", use: "날마다 쓰기", color: "주칠", memo: "1인 소반, 높이 25cm 정도.", status: "wood", coats: 0, target: 28, created: d(-12), due: d(190), logs: [] },
    { code: "HD-27-001", name: "정*호", phone: "010-****-3304", kind: "수저", use: "선물", color: "투명칠 (나뭇결이 보이게)", memo: "부모님 수저 두 벌. 이름을 새길 수 있을까요?", status: "consult", coats: 0, target: 12, created: d(-2), due: d(70), logs: [] },
  ];
}

// 배우기
export type Course = { id: string; ko: string; en: string; length: string; seats: number; price: number; body: string; dates: string[] };
export const COURSES: Course[] = [
  { id: "one", ko: "옻칠 수저 하루 수업", en: "One-day spoon class", length: "토요일 10시–16시", seats: 6, price: 150000, body: "깎아 둔 백골에 생칠과 투명칠을 직접 올립니다. 칠방에서 3주 말린 뒤 집으로 보내 드립니다.", dates: [d(4), d(11), d(18), d(25)] },
  { id: "basic", ko: "기초반 8주", en: "Foundation, 8 weeks", length: "매주 수요일 19시–21시", seats: 8, price: 640000, body: "토회칠부터 중칠, 갈기까지 손으로 익힙니다. 마지막 주에 작은 쟁반 하나를 완성합니다.", dates: [d(15), d(43)] },
  { id: "jeonsu", ko: "전수생 모집", en: "Apprenticeship", length: "1년 과정, 한 해 1명", seats: 1, price: 0, body: "칠방에서 보유자와 함께 일하며 배웁니다. 과정을 마치면 이수 시험을 볼 수 있습니다. 서류와 면담으로 뽑습니다.", dates: [d(33)] },
];
export type Booking = { id: string; course: string; date: string; name: string; phone: string; people: number; created: string; note?: string };
export function seedBookings(): Booking[] {
  return [
    { id: "b1", course: "one", date: d(4), name: "오*린", phone: "010-****-1185", people: 2, created: d(-6) },
    { id: "b2", course: "one", date: d(4), name: "Lucas M.", phone: "+33 6** ** **40", people: 1, created: d(-5), note: "Visiting Korea in January" },
    { id: "b3", course: "one", date: d(4), name: "신*정", phone: "010-****-5532", people: 2, created: d(-3) },
    { id: "b4", course: "basic", date: d(15), name: "배*수", phone: "010-****-9087", people: 1, created: d(-9) },
    { id: "b5", course: "jeonsu", date: d(33), name: "문*빈", phone: "010-****-4410", people: 1, created: d(-1), note: "목공 6년. 포트폴리오 첨부했습니다." },
    { id: "b6", course: "one", date: d(11), name: "장*은", phone: "010-****-2016", people: 3, created: d(-1) },
  ];
}
