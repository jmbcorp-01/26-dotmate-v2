import { dayOffset, rng, ymd } from "../shared/store";
import incense from "./img/incense.webp";
import mala from "./img/mala.webp";
import moktak from "./img/moktak.webp";
import lantern from "./img/lantern.webp";
import candle from "./img/candle.webp";
import sagyeong from "./img/sagyeong.webp";
import burner from "./img/burner.webp";

export const CATS = ["향·향로", "염주", "법구", "등·초", "사경"] as const;
export type Product = { id: string; name: string; cat: (typeof CATS)[number]; img: string; price: number; temple: number; moq: number; unit: string; stock: number; tiers?: [number, number][]; desc: string };
export const seedProducts = (): Product[] => [
  { id: "p1", name: "백단 선향 (200본)", cat: "향·향로", img: incense, price: 12000, temple: 8500, moq: 10, unit: "묶음", stock: 420, tiers: [[50, 7900], [200, 7400]], desc: "인도산 백단 분말로 만든 선향. 연기가 적고 향이 은은해 법당용으로 많이 씁니다. 1본 약 40분." },
  { id: "p2", name: "단향목 108 염주", cat: "염주", img: mala, price: 38000, temple: 29000, moq: 5, unit: "개", stock: 64, desc: "8mm 단향목 108알, 자주 술. 수계 법회 선물용으로 단체 주문이 많습니다." },
  { id: "p3", name: "소형 목어", cat: "법구", img: moktak, price: 65000, temple: 52000, moq: 1, unit: "개", stock: 9, desc: "통나무를 깎아 만든 길이 30cm 목어와 채. 법당·가정 예불용." },
  { id: "p4", name: "연꽃 연등 (LED)", cat: "등·초", img: lantern, price: 8000, temple: 4800, moq: 100, unit: "개", stock: 3200, tiers: [[500, 4300], [2000, 3900]], desc: "한지 꽃잎을 하나씩 붙인 연등. LED 전구 포함. 부처님오신날 3개월 전부터 주문이 몰립니다." },
  { id: "p5", name: "법당 유리 초 (4개입)", cat: "등·초", img: candle, price: 24000, temple: 16000, moq: 10, unit: "세트", stock: 180, tiers: [[100, 14500]], desc: "그을음이 적은 팜 왁스, 유리 홀더 포함. 1개 약 30시간." },
  { id: "p6", name: "반야심경 사경 노트", cat: "사경", img: sagyeong, price: 9000, temple: 6000, moq: 20, unit: "권", stock: 520, tiers: [[200, 5200]], desc: "따라 쓰는 연한 글씨가 인쇄된 21회분 사경 노트. 붓펜 1자루 포함." },
  { id: "p7", name: "삼족 황동 향로", cat: "향·향로", img: burner, price: 48000, temple: 38000, moq: 1, unit: "개", stock: 14, desc: "지름 10cm 황동 향로, 뚜껑 투각. 무게 620g." },
];

export type Temple = { id: string; name: string; area: string; contact: string; limit: number; aging: [number, number, number, number] }; // 30일 이내, 31–60, 61–90, 90일 초과
const T: [string, string, string][] = [
  ["도원사", "경기 양평", "총무 법현 스님"],
  ["청운사", "서울 성북", "종무실장 김정숙"],
  ["보림암", "강원 춘천", "주지 현담 스님"],
  ["해인정사", "부산 금정", "종무원 이미란"],
  ["금강선원", "충북 청주", "원주 도성 스님"],
  ["연화사", "전북 전주", "종무실장 박현수"],
  ["관음사", "경남 진주", "총무 정우 스님"],
  ["지장암", "대구 동구", "종무원 최영미"],
  ["법성사", "광주 북구", "주지 혜안 스님"],
  ["백련사", "인천 강화", "종무실장 윤석진"],
];
export const TEMPLES: Temple[] = T.map(([name, area, contact], i) => {
  const r = rng(i + 3);
  const big = 1 + (i % 3);
  return { id: "t" + i, name, area, contact, limit: big * 2000000, aging: [Math.round(r() * 900 * big) * 1000, i % 3 === 1 ? Math.round(r() * 600) * 1000 : 0, i === 4 || i === 7 ? Math.round(r() * 500 + 200) * 1000 : 0, i === 7 ? 380000 : 0] };
});
export const ME = TEMPLES[0];

export type Order = { id: string; at: number; kind: "소매" | "사찰"; who: string; items: { pid: string; qty: number; price: number }[]; total: number; pay: "카드" | "월말 정산"; status: "결제 완료" | "출고 대기" | "배송 중" | "배송 완료" };
export function seedOrders(products: Product[]): Order[] {
  const r = rng(31);
  const names = ["김영순", "이미경", "박정호", "최순자", "정해진", "강명숙", "조은비", "윤상철", "장미라", "임춘자", "한경수", "오세연"];
  return Array.from({ length: 46 }, (_, i) => {
    const temple = i % 3 === 0;
    const p = products[Math.floor(r() * products.length)];
    const qty = temple ? Math.max(p.moq, Math.round(p.moq * (1 + r() * 3))) : 1 + Math.floor(r() * 2);
    const price = temple ? p.temple : p.price;
    const hours = i * 4.3 + r() * 3 + 0.5;
    const t = TEMPLES[Math.floor(r() * TEMPLES.length)];
    return {
      id: "HD" + (5820 - i),
      at: Date.now() - hours * 3600_000,
      kind: temple ? "사찰" : "소매",
      who: temple ? t.name : names[i % names.length],
      items: [{ pid: p.id, qty, price }],
      total: qty * price + (temple || qty * price >= 50000 ? 0 : 3000),
      pay: temple && r() < 0.8 ? "월말 정산" : "카드",
      status: hours < 20 ? "결제 완료" : hours < 40 ? "출고 대기" : hours < 90 ? "배송 중" : "배송 완료",
    };
  });
}

export type Quote = { id: string; tid: string; date: string; need: string; lines: { pid: string; qty: number }[]; memo: string; status: "요청" | "견적 발송" | "주문 전환"; offer?: number };
export const seedQuotes = (): Quote[] => [
  { id: "Q-311", tid: "t1", date: ymd(dayOffset(-1)), need: ymd(dayOffset(60)), lines: [{ pid: "p4", qty: 2500 }], memo: "부처님오신날 연등입니다. 꽃잎 색은 분홍 70%, 흰색 30%로 부탁드립니다.", status: "요청" },
  { id: "Q-310", tid: "t4", date: ymd(dayOffset(-2)), need: ymd(dayOffset(20)), lines: [{ pid: "p2", qty: 120 }, { pid: "p6", qty: 120 }], memo: "수계 법회 기념품. 염주 포장 상자에 사찰 이름을 넣을 수 있을까요?", status: "요청" },
  { id: "Q-309", tid: "t2", date: ymd(dayOffset(-4)), need: ymd(dayOffset(30)), lines: [{ pid: "p5", qty: 300 }], memo: "1년치 법당 초를 분기마다 나눠서 받고 싶습니다.", status: "견적 발송", offer: 4200000 },
  { id: "Q-308", tid: "t0", date: ymd(dayOffset(-9)), need: ymd(dayOffset(5)), lines: [{ pid: "p1", qty: 200 }], memo: "", status: "주문 전환", offer: 1480000 },
];
