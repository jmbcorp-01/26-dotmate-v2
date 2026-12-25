import { rng } from "../shared/store";
import cabbage from "./img/cabbage.webp";
import chili from "./img/chili.webp";
import eggs from "./img/eggs.webp";
import oil from "./img/oil.webp";
import onion from "./img/onion.webp";
import pork from "./img/pork.webp";
import scallion from "./img/scallion.webp";
import tofu from "./img/tofu.webp";

export type Product = { id: string; name: string; unit: string; cat: string; price: number; img?: string; origin: string };
export const CATS = ["채소", "육류·계란", "두부·가공", "양념·오일"];
export const PRODUCTS: Product[] = [
  { id: "onion", name: "양파", unit: "15kg 망", cat: "채소", price: 18500, img: onion, origin: "무안" },
  { id: "daepa", name: "대파", unit: "1kg 단", cat: "채소", price: 3800, img: scallion, origin: "진도" },
  { id: "cabbage", name: "배추", unit: "3포기 망", cat: "채소", price: 9900, img: cabbage, origin: "해남" },
  { id: "garlic", name: "다진 마늘", unit: "1kg 봉", cat: "채소", price: 8900, origin: "의성" },
  { id: "pepper", name: "청양고추", unit: "1kg 봉", cat: "채소", price: 7600, origin: "국내산" },
  { id: "zucchini", name: "애호박", unit: "1개", cat: "채소", price: 1500, origin: "국내산" },
  { id: "pork", name: "돼지 앞다리", unit: "1kg", cat: "육류·계란", price: 9800, img: pork, origin: "국내산" },
  { id: "pork2", name: "돼지 사골", unit: "5kg", cat: "육류·계란", price: 11000, origin: "국내산" },
  { id: "eggs", name: "계란 왕란", unit: "30구 판", cat: "육류·계란", price: 7900, img: eggs, origin: "국내산" },
  { id: "tofu", name: "판두부", unit: "3kg 판", cat: "두부·가공", price: 6500, img: tofu, origin: "국산콩" },
  { id: "sundubu", name: "순두부", unit: "400g × 10", cat: "두부·가공", price: 9000, origin: "국산콩" },
  { id: "oil", name: "콩기름", unit: "18L 캔", cat: "양념·오일", price: 52000, img: oil, origin: "수입" },
  { id: "chili", name: "고춧가루 (보통맛)", unit: "1kg 봉", cat: "양념·오일", price: 24000, img: chili, origin: "국내산" },
  { id: "soy", name: "국간장", unit: "13L 말통", cat: "양념·오일", price: 31000, origin: "국내산" },
  { id: "sugar", name: "백설탕", unit: "15kg 포대", cat: "양념·오일", price: 27500, origin: "수입" },
];
export const P = Object.fromEntries(PRODUCTS.map((p) => [p.id, p])) as Record<string, Product>;

export type Customer = { id: string; name: string; owner: string; area: string; tier: "기본" | "우대" | "특약"; route: "1호차" | "2호차"; stop: number; due: number; terms: string; lastPaid: string };
export const TIER_OFF: Record<Customer["tier"], number> = { 기본: 0, 우대: 0.04, 특약: 0.07 };
// 거래처별 고정 단가 (특약 품목)
export const SPECIAL: Record<string, Record<string, number>> = { c1: { pork: 9200, onion: 17500 }, c4: { oil: 48500 }, c7: { tofu: 5900, sundubu: 8400 } };
export const priceFor = (c: Customer, pid: string) => SPECIAL[c.id]?.[pid] ?? Math.round((P[pid].price * (1 - TIER_OFF[c.tier])) / 10) * 10;

export const CUSTOMERS: Customer[] = [
  { id: "c1", name: "온기국밥 마두점", owner: "박영숙", area: "일산동구 마두동", tier: "우대", route: "1호차", stop: 3, due: 486000, terms: "월말 마감 · 익월 10일", lastPaid: "11월분 완납" },
  { id: "c2", name: "솥뚜껑삼겹 백석점", owner: "이정훈", area: "일산동구 백석동", tier: "기본", route: "1호차", stop: 1, due: 312000, terms: "주간 정산", lastPaid: "12.19 입금" },
  { id: "c3", name: "정발산 김밥", owner: "최미경", area: "일산동구 장항동", tier: "기본", route: "1호차", stop: 5, due: 0, terms: "주문 시 결제", lastPaid: "-" },
  { id: "c4", name: "황금치킨 풍동점", owner: "김태호", area: "일산동구 풍동", tier: "특약", route: "2호차", stop: 2, due: 1240000, terms: "월말 마감 · 익월 10일", lastPaid: "11월분 미입금" },
  { id: "c5", name: "호수공원 칼국수", owner: "윤정아", area: "일산동구 장항동", tier: "우대", route: "1호차", stop: 4, due: 198000, terms: "주간 정산", lastPaid: "12.19 입금" },
  { id: "c6", name: "고봉민 분식 주엽점", owner: "한상우", area: "일산서구 주엽동", tier: "기본", route: "2호차", stop: 5, due: 87000, terms: "주간 정산", lastPaid: "12.18 입금" },
  { id: "c7", name: "두부마을 순두부", owner: "오세진", area: "일산서구 대화동", tier: "특약", route: "2호차", stop: 4, due: 652000, terms: "월말 마감 · 익월 10일", lastPaid: "11월분 완납" },
  { id: "c8", name: "마두 한식뷔페", owner: "장은비", area: "일산동구 마두동", tier: "우대", route: "1호차", stop: 2, due: 905000, terms: "월말 마감 · 익월 10일", lastPaid: "11월분 완납" },
  { id: "c9", name: "탄현 감자탕", owner: "서민호", area: "일산서구 탄현동", tier: "기본", route: "2호차", stop: 6, due: 264000, terms: "주간 정산", lastPaid: "12.12 입금" },
  { id: "c10", name: "킨텍스 구내식당", owner: "문지영", area: "일산서구 대화동", tier: "특약", route: "2호차", stop: 3, due: 2180000, terms: "월말 마감 · 익월 25일", lastPaid: "11월분 완납" },
  { id: "c11", name: "가좌 쌀국수", owner: "배수현", area: "일산서구 가좌동", tier: "기본", route: "2호차", stop: 1, due: 41000, terms: "주간 정산", lastPaid: "12.19 입금" },
];
export const ME_ID = "c1";

export type Line = { pid: string; qty: number; price: number };
export type Order = { id: string; cid: string; date: string; at: string; lines: Line[]; status: "접수" | "확인" | "출고" | "배송 완료"; memo?: string };

const BASKETS: Record<string, [string, number][]> = {
  c1: [["onion", 1], ["daepa", 4], ["pork", 12], ["pork2", 2], ["garlic", 1], ["chili", 1]],
  c2: [["onion", 1], ["daepa", 3], ["pepper", 1], ["garlic", 1], ["oil", 1]],
  c3: [["eggs", 2], ["zucchini", 6], ["tofu", 1], ["sugar", 1]],
  c4: [["oil", 3], ["garlic", 2], ["sugar", 1], ["pepper", 1]],
  c5: [["zucchini", 10], ["daepa", 3], ["onion", 1], ["garlic", 1], ["soy", 1]],
  c6: [["eggs", 3], ["daepa", 2], ["oil", 1], ["sugar", 1]],
  c7: [["tofu", 6], ["sundubu", 8], ["chili", 2], ["daepa", 3], ["eggs", 2]],
  c8: [["cabbage", 4], ["onion", 2], ["pork", 15], ["tofu", 3], ["eggs", 3], ["daepa", 5], ["soy", 1]],
  c9: [["pork2", 6], ["daepa", 4], ["pepper", 2], ["garlic", 2], ["chili", 1]],
  c10: [["onion", 3], ["cabbage", 6], ["pork", 25], ["eggs", 6], ["tofu", 4], ["oil", 2], ["daepa", 8], ["garlic", 3]],
  c11: [["daepa", 2], ["pepper", 1], ["onion", 1]],
};

// 지난 2주 주문 + 오늘 밤 마감 전 주문
export function seedOrders(today: string, days: string[]): Order[] {
  const r = rng(77);
  const C = Object.fromEntries(CUSTOMERS.map((c) => [c.id, c]));
  const out: Order[] = [];
  let n = 1;
  for (const d of days) {
    for (const c of CUSTOMERS) {
      if (r() < (c.id === "c1" ? 0.55 : 0.4)) continue;
      const lines = BASKETS[c.id].filter(() => r() > 0.15).map(([pid, q]) => ({ pid, qty: Math.max(1, Math.round(q * (0.7 + r() * 0.6))), price: priceFor(C[c.id], pid) }));
      if (!lines.length) continue;
      out.push({ id: `S${d.slice(5).replace("-", "")}-${String(n++).padStart(3, "0")}`, cid: c.id, date: d, at: `${d} ${18 + Math.floor(r() * 5)}:${String(Math.floor(r() * 60)).padStart(2, "0")}`, lines, status: "배송 완료" });
    }
  }
  // 오늘 (내일 아침 배송분) — 9곳 주문, 2곳 아직
  const todayIds = ["c2", "c4", "c5", "c6", "c7", "c8", "c9", "c10", "c11"];
  const times = ["14:10", "16:42", "18:05", "19:20", "19:58", "20:31", "21:04", "21:37", "22:12"];
  todayIds.forEach((cid, i) => {
    const lines = BASKETS[cid].map(([pid, q]) => ({ pid, qty: q, price: priceFor(C[cid], pid) }));
    out.push({ id: `S${today.slice(5).replace("-", "")}-${String(n++).padStart(3, "0")}`, cid, date: today, at: `${today} ${times[i]}`, lines, status: i < 5 ? "확인" : "접수", memo: cid === "c10" ? "내일 행사 있어서 계란 6판 꼭 부탁드립니다" : cid === "c4" ? "뒷문 비밀번호 1204" : undefined });
  });
  return out;
}

export const total = (o: Order) => o.lines.reduce((a, l) => a + l.qty * l.price, 0);
