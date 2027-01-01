import { dayOffset, rng, ymd } from "../shared/store";

export type Item = { id: string; name: string; unit: string; price: number };
export const ITEMS: Item[] = [
  { id: "potato", name: "감자", unit: "kg", price: 2400 },
  { id: "onion", name: "양파", unit: "kg", price: 1900 },
  { id: "leek", name: "대파", unit: "kg", price: 3200 },
  { id: "zucchini", name: "애호박", unit: "개", price: 1100 },
  { id: "cucumber", name: "오이", unit: "개", price: 700 },
  { id: "spinach", name: "시금치", unit: "kg", price: 6500 },
  { id: "radish", name: "무", unit: "개", price: 1500 },
  { id: "cabbage", name: "배추", unit: "포기", price: 2800 },
  { id: "lettuce", name: "상추", unit: "kg", price: 8000 },
  { id: "apple", name: "사과", unit: "개", price: 900 },
];
export const itemOf = (id: string) => ITEMS.find((i) => i.id === id)!;

export type Farmer = { id: string; name: string; village: string; items: string[]; phone: string };
const F: [string, string, string[]][] = [
  ["김순례", "들말마을", ["leek", "spinach", "lettuce"]],
  ["박영길", "솔뫼마을", ["potato", "onion"]],
  ["이정자", "들말마을", ["zucchini", "cucumber"]],
  ["최만수", "새터마을", ["cabbage", "radish"]],
  ["정옥분", "윗골마을", ["spinach", "lettuce", "leek"]],
  ["한동철", "솔뫼마을", ["apple"]],
  ["윤말순", "새터마을", ["onion", "potato", "radish"]],
  ["오상근", "냇가마을", ["cucumber", "zucchini"]],
  ["서복희", "윗골마을", ["cabbage"]],
  ["강태식", "냇가마을", ["apple", "potato"]],
  ["조금례", "들말마을", ["leek", "onion"]],
  ["신현배", "새터마을", ["lettuce", "spinach"]],
];
export const FARMERS: Farmer[] = F.map(([name, village, items], i) => ({ id: "f" + i, name, village, items, phone: `010-${3100 + i * 211}-${4200 + i * 97}` }));
export const ME = FARMERS[0];

export type School = { id: string; name: string; students: number; dietitian: string; route: "북부" | "중부" | "남부" };
const S: [string, number, string, School["route"]][] = [
  ["가온초등학교", 620, "김미정", "중부"],
  ["새솔중학교", 540, "이은영", "중부"],
  ["한빛초등학교", 410, "박수진", "북부"],
  ["푸른고등학교", 780, "정해숙", "남부"],
  ["들꽃유치원", 120, "최윤희", "북부"],
  ["바다초등학교", 350, "윤미라", "남부"],
  ["솔내중학교", 460, "장혜원", "북부"],
  ["마루초등학교", 290, "임소영", "중부"],
  ["너른고등학교", 690, "한지현", "남부"],
  ["별빛초등학교", 520, "오세진", "중부"],
];
export const SCHOOLS: School[] = S.map(([name, students, dietitian, route], i) => ({ id: "s" + i, name, students, dietitian, route }));
export const MY_SCHOOL = SCHOOLS[0];
export const ROUTES = ["북부", "중부", "남부"] as const;
export const TRUCKS: Record<string, string> = { 북부: "1호차 · 냉장 1톤", 중부: "2호차 · 냉장 2.5톤", 남부: "3호차 · 냉장 1톤" };

export const DELIVERY = ymd(dayOffset(1));

// 내일 학교별 발주 (학교 × 품목)
export type Order = { sid: string; date: string; qty: Record<string, number> };
export function seedOrders(): Order[] {
  const r = rng(3);
  return SCHOOLS.map((s) => {
    const qty: Record<string, number> = {};
    ITEMS.forEach((it) => {
      if (r() < 0.55) {
        const per = it.unit === "kg" ? 0.07 : it.unit === "포기" ? 0.04 : 0.15;
        qty[it.id] = Math.max(2, Math.round(s.students * per * (0.7 + r() * 0.6)));
      }
    });
    return { sid: s.id, date: DELIVERY, qty };
  });
}

export type Ship = { id: string; fid: string; item: string; qty: number; grade: "특" | "상" | "보통"; date: string; status: "입고 대기" | "검수 완료" | "반품"; note?: string };
export function seedShips(orders: Order[]): Ship[] {
  const r = rng(8);
  const out: Ship[] = [];
  let k = 0;
  // 지난 20일 출하 이력 (정산용)
  for (let d = -20; d <= 0; d++) {
    const day = dayOffset(d);
    if (day.getDay() === 0 || day.getDay() === 6) continue;
    FARMERS.forEach((f) => {
      f.items.forEach((it) => {
        if (r() < 0.45) out.push({ id: "h" + k++, fid: f.id, item: it, qty: Math.round((itemOf(it).unit === "kg" ? 15 : 60) * (0.5 + r())), grade: r() < 0.2 ? "특" : r() < 0.85 ? "상" : "보통", date: ymd(day), status: r() < 0.03 ? "반품" : "검수 완료" });
      });
    });
  }
  // 내일 납품분: 수요의 70~105%만 들어와서 부족 품목이 생김
  const need: Record<string, number> = {};
  orders.forEach((o) => Object.entries(o.qty).forEach(([i, q]) => (need[i] = (need[i] ?? 0) + q)));
  ITEMS.forEach((it) => {
    const growers = FARMERS.filter((f) => f.items.includes(it.id) && f.id !== ME.id);
    let left = Math.round((need[it.id] ?? 0) * (0.7 + r() * 0.35));
    growers.forEach((f, gi) => {
      if (left <= 0) return;
      const q = gi === growers.length - 1 ? left : Math.round(left * (0.4 + r() * 0.3));
      left -= q;
      out.push({ id: "t" + k++, fid: f.id, item: it.id, qty: q, grade: "상", date: DELIVERY, status: r() < 0.4 ? "입고 대기" : "검수 완료" });
    });
  });
  return out;
}
