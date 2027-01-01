import { dayOffset, rng } from "../shared/store";
import lp from "./img/lp.webp";
import tee from "./img/tee.webp";
import cassette from "./img/cassette.webp";
import tote from "./img/tote.webp";
import cd from "./img/cd.webp";
import poster from "./img/poster.webp";

export const ARTISTS = ["새벽빛", "윤슬", "모래시계"] as const;
export type Product = {
  id: string;
  name: string;
  artist: (typeof ARTISTS)[number];
  kind: "음반" | "의류" | "굿즈";
  price: number;
  img: string;
  desc: string;
  limit?: number; // 한정 수량
  stock: number;
  sizes?: string[];
  perPerson?: number;
  shipDate?: number; // 예약 판매 출고일 (오늘 기준 일수)
  memberFirst?: boolean; // 회원 선구매 중
};

// 회원 선구매 → 일반 판매 전환 시각
export const GENERAL_OPEN = (() => {
  const d = dayOffset(2);
  d.setHours(20);
  return d;
})();

export const seedProducts = (): Product[] => [
  {
    id: "first-lp",
    name: "2집 『첫차』 LP",
    artist: "새벽빛",
    kind: "음반",
    price: 42000,
    img: lp,
    desc: "180g 블루 마블 바이닐. 재킷 뒷면에 한정 번호를 하나씩 찍어 보냅니다. 1인 1장.",
    limit: 500,
    stock: 188,
    perPerson: 1,
    shipDate: 24,
    memberFirst: true,
  },
  {
    id: "moon-tee",
    name: "초승달 티셔츠",
    artist: "새벽빛",
    kind: "의류",
    price: 35000,
    img: tee,
    desc: "워싱 블랙 300g 헤비코튼. 가슴에 작은 초승달 자수. 오버핏이라 평소 사이즈를 권합니다.",
    stock: 142,
    sizes: ["S", "M", "L", "XL"],
  },
  {
    id: "yunseul-set",
    name: "EP 『물결』 카세트 + 7인치 세트",
    artist: "윤슬",
    kind: "음반",
    price: 38000,
    img: cassette,
    desc: "투명 카세트와 7인치 싱글 한 장. 다운로드 코드가 함께 들어 있습니다.",
    limit: 200,
    stock: 17,
    perPerson: 2,
  },
  {
    id: "wave-tote",
    name: "파도 에코백",
    artist: "모래시계",
    kind: "굿즈",
    price: 22000,
    img: tote,
    desc: "12온스 캔버스. 노트북 15인치까지 들어갑니다.",
    stock: 64,
  },
  {
    id: "sand-cd",
    name: "1집 『썰물』 CD",
    artist: "모래시계",
    kind: "음반",
    price: 18000,
    img: cd,
    desc: "디지팩과 가사집 24쪽.",
    stock: 230,
  },
  {
    id: "tour-poster",
    name: "겨울 투어 리소 포스터",
    artist: "새벽빛",
    kind: "굿즈",
    price: 15000,
    img: poster,
    desc: "A2 리소그래프 2도 인쇄. 지관통에 말아서 보냅니다.",
    limit: 300,
    stock: 0,
  },
];

export const SHOWS = [
  { d: 9, artist: "새벽빛", title: "『첫차』 발매 공연", venue: "홍대 웨스트브릿지", price: 44000, seats: 400, left: 37 },
  { d: 16, artist: "윤슬", title: "작은 방 공연", venue: "망원 무대륙", price: 33000, seats: 120, left: 0 },
  { d: 23, artist: "모래시계", title: "겨울 투어 · 부산", venue: "부산 오방가르드", price: 38000, seats: 250, left: 118 },
];

const LAST = "김이박최정강조윤장임한오서신권황안송전홍";
const FIRST = ["서연", "민준", "하은", "도윤", "지우", "예준", "수아", "시우", "지민", "주원", "채원", "하준", "윤서", "건우", "다은", "현우", "소율", "유진", "태윤", "나은"];
export const nameAt = (i: number) => LAST[(i * 7) % LAST.length] + FIRST[(i * 13 + 3) % FIRST.length];
const CITY = ["서울 마포구", "서울 성동구", "경기 성남시", "부산 수영구", "서울 관악구", "인천 연수구", "대구 수성구", "경기 고양시", "광주 동구", "서울 은평구"];

export type OrderStatus = "결제 완료" | "출고 대기" | "배송 중" | "배송 완료" | "예약";
export type Order = {
  id: string;
  at: number; // ms
  name: string;
  phone: string;
  city: string;
  member: boolean;
  items: { pid: string; qty: number; size?: string; serial?: number }[];
  total: number;
  status: OrderStatus;
};

export function seedOrders(products: Product[]): Order[] {
  const r = rng(77);
  const now = Date.now();
  const out: Order[] = [];
  let serial = 1;
  for (let i = 0; i < 90; i++) {
    const hoursAgo = Math.floor(i * 1.7 + r() * 1.5) + 1;
    const p = i % 3 === 1 ? products[0] : products[1 + Math.floor(r() * 4)];
    const qty = p.perPerson === 1 ? 1 : 1 + Math.floor(r() * 2);
    const items: Order["items"] = [{ pid: p.id, qty, size: p.sizes?.[Math.floor(r() * 4)], serial: p.id === "first-lp" ? 312 - serial++ : undefined }];
    if (r() > 0.7) items.push({ pid: products[3].id, qty: 1 });
    const total = items.reduce((s, it) => s + products.find((x) => x.id === it.pid)!.price * it.qty, 0) + (total0(items) ? 0 : 3000);
    const at = now - hoursAgo * 3600_000 - Math.floor(r() * 50) * 60_000;
    const days = hoursAgo / 24;
    out.push({
      id: "SB" + (24180 - i),
      at,
      name: nameAt(i),
      phone: `010-${String(2000 + ((i * 731) % 7900)).padStart(4, "0")}-${String(1000 + ((i * 377) % 8900)).padStart(4, "0")}`,
      city: CITY[i % CITY.length],
      member: p.memberFirst ? true : r() > 0.45,
      items,
      total,
      status: items.some((x) => x.pid === "first-lp") ? "예약" : days < 1 ? "결제 완료" : days < 2 ? "출고 대기" : days < 4 ? "배송 중" : "배송 완료",
    });
  }
  return out;
}
function total0(items: Order["items"]) {
  return items.length > 1; // 두 상품 이상이면 무료 배송
}

export type Member = { no: number; name: string; joined: number; orders: number; spent: number; via: string };
export function seedMembers(): Member[] {
  const r = rng(11);
  return Array.from({ length: 48 }, (_, i) => {
    const o = Math.floor(r() * 9);
    return {
      no: 1846 - i,
      name: nameAt(i + 40),
      joined: Math.floor(i * 3.2 + r() * 3),
      orders: o,
      spent: o * (20000 + Math.floor(r() * 30) * 1000),
      via: ["공연장 QR", "인스타그램", "스토어", "뉴스레터"][Math.floor(r() * 4)],
    };
  });
}
export const MEMBER_TOTAL = 1846;
