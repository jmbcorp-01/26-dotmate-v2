import { dayOffset, rng, ymd } from "../shared/store";

export type Channel = "스마트스토어" | "쿠팡" | "자사몰" | "카카오선물하기";
export const CHANNELS: { id: Channel; fee: number; color: string; short: string }[] = [
  { id: "스마트스토어", fee: 0.0563, color: "#1e3a8a", short: "스토어" },
  { id: "쿠팡", fee: 0.108, color: "#3b82f6", short: "쿠팡" },
  { id: "자사몰", fee: 0.033, color: "#93c5fd", short: "자사몰" },
  { id: "카카오선물하기", fee: 0.12, color: "#cbd5e1", short: "선물하기" },
];
export const chan = (c: Channel) => CHANNELS.find((x) => x.id === c)!;

export type Product = { sku: string; name: string; price: number; stock: number; safety: number; cost: number };
export type OrderStatus = "신규" | "출고 대기" | "출고 완료" | "배송 완료" | "취소";
export type Order = {
  id: string;
  channel: Channel;
  date: string; // YYYY-MM-DD
  time: string;
  buyer: string;
  sku: string;
  qty: number;
  amount: number;
  status: OrderStatus;
  invoice?: string;
};
export type Payout = { channel: Channel; week: string; paid: number | null };

export const PRODUCTS: Product[] = [
  { sku: "HS-101", name: "무향 주방세제 1L", price: 12900, stock: 412, safety: 150, cost: 4100 },
  { sku: "HS-102", name: "무향 주방세제 리필 2L", price: 19800, stock: 96, safety: 120, cost: 6900 },
  { sku: "HS-201", name: "대나무 수세미 3입", price: 8900, stock: 655, safety: 200, cost: 2300 },
  { sku: "HS-301", name: "세탁 시트 60매", price: 16900, stock: 38, safety: 100, cost: 5600 },
  { sku: "HS-302", name: "산소계 표백제 1kg", price: 11500, stock: 271, safety: 90, cost: 3800 },
  { sku: "HS-401", name: "욕실 클리너 500ml", price: 9900, stock: 184, safety: 80, cost: 3100 },
  { sku: "HS-501", name: "살림 선물세트 A", price: 39000, stock: 22, safety: 40, cost: 15800 },
  { sku: "HS-502", name: "살림 선물세트 B", price: 54000, stock: 61, safety: 30, cost: 22100 },
];
export const prod = (sku: string) => PRODUCTS.find((p) => p.sku === sku);

const SUR = "김이박최정강조윤장임한오서신권황안송전홍";
const GIV = ["민지", "서연", "지훈", "현우", "수빈", "예린", "도윤", "하은", "준서", "유진", "지아", "태현", "소영", "은비", "성민", "다은"];

export function seedOrders(): Order[] {
  const r = rng(20261216);
  const out: Order[] = [];
  let n = 0;
  for (let d = -27; d <= 0; d++) {
    const date = dayOffset(d);
    const weekend = date.getDay() === 0 || date.getDay() === 6;
    const count = Math.round((weekend ? 34 : 52) + r() * 20 + (d > -7 ? 8 : 0));
    for (let i = 0; i < count; i++) {
      const cr = r();
      const channel: Channel = cr < 0.42 ? "스마트스토어" : cr < 0.74 ? "쿠팡" : cr < 0.93 ? "자사몰" : "카카오선물하기";
      const p = channel === "카카오선물하기" ? PRODUCTS[6 + Math.floor(r() * 2)] : PRODUCTS[Math.floor(r() * 6)];
      const qty = r() < 0.78 ? 1 : r() < 0.7 ? 2 : 3;
      const h = 7 + Math.floor(r() * (d === 0 ? Math.max(1, new Date().getHours() - 7) : 16));
      const m = Math.floor(r() * 60);
      let status: OrderStatus = "배송 완료";
      if (d === 0) status = r() < 0.55 ? "신규" : "출고 대기";
      else if (d === -1) status = r() < 0.3 ? "출고 대기" : "출고 완료";
      else if (d >= -3) status = r() < 0.6 ? "출고 완료" : "배송 완료";
      if (r() < 0.025) status = "취소";
      n++;
      out.push({
        id: `${chan(channel).short.slice(0, 1)}${ymd(date).replace(/-/g, "").slice(2)}-${String(n).padStart(4, "0")}`,
        channel,
        date: ymd(date),
        time: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
        buyer: SUR[Math.floor(r() * SUR.length)] + GIV[Math.floor(r() * GIV.length)].slice(0, 1) + "*",
        sku: p.sku,
        qty,
        amount: p.price * qty,
        status,
        invoice: status === "출고 완료" || status === "배송 완료" ? String(5000000000 + Math.floor(r() * 899999999)) : undefined,
      });
    }
  }
  return out.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
}

// 주(월요일 시작) 키
export function weekKey(dateStr: string) {
  const d = new Date(dateStr + "T00:00:00");
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  return ymd(d);
}

// 지난 3주 입금 기록. 몇 군데는 일부러 금액이 다릅니다 (반품 차감, 수수료 변경 등).
export function seedPayouts(orders: Order[]): Payout[] {
  const thisWeek = weekKey(ymd(dayOffset(0)));
  const weeks = [...new Set(orders.map((o) => weekKey(o.date)))].filter((w) => w < thisWeek).sort().slice(-3);
  const out: Payout[] = [];
  for (const w of weeks)
    for (const c of CHANNELS) {
      const expect = expectedPayout(orders, c.id, w);
      let paid: number | null = expect;
      if (w === weeks[weeks.length - 1] && c.id === "쿠팡") paid = expect - 187400;
      if (w === weeks[weeks.length - 2] && c.id === "카카오선물하기") paid = expect - 23400;
      if (w === weeks[weeks.length - 1] && c.id === "자사몰") paid = null; // 아직 입금 전
      out.push({ channel: c.id, week: w, paid });
    }
  return out;
}

export function expectedPayout(orders: Order[], c: Channel, week: string) {
  const sales = orders.filter((o) => o.channel === c && weekKey(o.date) === week && o.status !== "취소").reduce((s, o) => s + o.amount, 0);
  return Math.round(sales * (1 - chan(c).fee));
}

// 채널마다 다른 엑셀 열 이름 → 통합 열
export const COLUMN_MAP: Record<Channel, Record<string, keyof Order | "product">> = {
  쿠팡: { 주문번호: "id", 주문일시: "date", 수취인: "buyer", 옵션ID: "sku", 구매수: "qty", 결제액: "amount" },
  스마트스토어: { 상품주문번호: "id", 결제일: "date", 수취인명: "buyer", 판매자상품코드: "sku", 수량: "qty", 최종상품별총주문금액: "amount" },
  자사몰: { order_no: "id", ordered_at: "date", receiver: "buyer", sku: "sku", quantity: "qty", total: "amount" },
  카카오선물하기: { 주문번호: "id", 주문일: "date", 받는분: "buyer", 상품코드: "sku", 수량: "qty", 정산기준금액: "amount" },
};
