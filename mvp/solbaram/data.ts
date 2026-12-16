import { dayOffset, rng, ymd } from "../shared/store";

export type Program = {
  id: string;
  name: string;
  short: string;
  minutes: number;
  price: number; // 1인
  kidPrice: number;
  seats: number; // 회차당 정원
  times: string[];
  days: number[]; // 운영 요일 (0=일)
  season: string;
  place: string;
  bring: string;
  icon: "berry" | "tofu" | "straw" | "meju";
  desc: string;
};

export const PROGRAMS: Program[] = [
  {
    id: "berry",
    name: "하우스 딸기 따기",
    short: "딸기 따기",
    minutes: 60,
    price: 18000,
    kidPrice: 15000,
    seats: 24,
    times: ["10:00", "13:30", "15:30"],
    days: [0, 2, 3, 4, 5, 6],
    season: "12월 ~ 5월",
    place: "마을 앞 2번 하우스",
    bring: "편한 신발 (장갑·바구니는 드립니다)",
    icon: "berry",
    desc: "농장주와 함께 하우스를 돌며 잘 익은 딸기 고르는 법을 배우고, 직접 딴 딸기 500g을 가져갑니다.",
  },
  {
    id: "tofu",
    name: "가마솥 손두부 만들기",
    short: "손두부",
    minutes: 90,
    price: 22000,
    kidPrice: 18000,
    seats: 16,
    times: ["11:00", "14:00"],
    days: [0, 3, 6],
    season: "연중",
    place: "마을회관 체험장",
    bring: "앞치마 (없으면 빌려드립니다)",
    icon: "tofu",
    desc: "마을 콩을 맷돌에 갈아 가마솥에 끓이고, 간수를 넣어 두부를 굳힙니다. 만든 두부는 그 자리에서 맛봅니다.",
  },
  {
    id: "straw",
    name: "짚풀 공예와 군고구마",
    short: "짚풀 공예",
    minutes: 80,
    price: 15000,
    kidPrice: 12000,
    seats: 20,
    times: ["10:30", "14:30"],
    days: [0, 6],
    season: "11월 ~ 2월",
    place: "사랑방 마당",
    bring: "따뜻한 옷",
    icon: "straw",
    desc: "어르신께 새끼 꼬기를 배워 작은 계란꾸러미를 만들고, 마당 화로에서 고구마를 구워 먹습니다.",
  },
  {
    id: "meju",
    name: "메주 빚기",
    short: "메주 빚기",
    minutes: 120,
    price: 30000,
    kidPrice: 25000,
    seats: 12,
    times: ["10:00"],
    days: [6],
    season: "11월 ~ 12월",
    place: "장독대 체험장",
    bring: "앞치마, 개인 용기",
    icon: "meju",
    desc: "삶은 콩을 찧어 메주를 빚고 짚으로 엮어 매답니다. 빚은 메주 1장은 마을에서 말려 2월에 택배로 보내 드립니다.",
  },
];

export type Room = { id: string; name: string; people: string; maxPeople: number; price: number; weekend: number; note: string };
export const ROOMS: Room[] = [
  { id: "hwangto", name: "황토방", people: "2~4명", maxPeople: 4, price: 70000, weekend: 90000, note: "온돌, 개별 화장실" },
  { id: "byeol", name: "별채", people: "4~6명", maxPeople: 6, price: 110000, weekend: 140000, note: "방 2개, 마당 바비큐" },
  { id: "sarang", name: "사랑채", people: "8~12명", maxPeople: 12, price: 180000, weekend: 220000, note: "단체용, 큰 거실과 주방" },
];

export type Status = "대기" | "확정" | "취소";
export type Booking = {
  id: string;
  kind: "체험" | "숙박";
  item: string; // program id or room id
  date: string;
  time?: string;
  nights?: number;
  adults: number;
  kids: number;
  name: string;
  phone: string;
  memo?: string;
  status: Status;
  createdAt: string;
  amount: number;
};

const NAMES = ["김하늘", "이준호", "박서윤", "최민재", "정다인", "윤성호", "한지민", "오세훈", "서유나", "임태경", "강민서", "조은우", "홍가람", "신예준", "문소희", "배도현", "유채원", "노승우", "권나연", "황보람", "송지후", "전하은", "고태윤", "장서진", "안지호", "류다은", "남궁현", "차예린", "백승민", "구하람", "엄지원", "양시우", "변수아", "허준서", "탁민아", "길도윤", "마서현", "방은채", "석지안", "편하율"];
const GROUPS = ["", "", "", "", "○○초 4학년 3반", "지역아동센터", "회사 송년 워크숍", ""];

export function seedBookings(): Booking[] {
  const r = rng(77);
  const out: Booking[] = [];
  let n = 1000;
  for (let d = -6; d <= 24; d++) {
    const date = dayOffset(d);
    for (const p of PROGRAMS) {
      if (!p.days.includes(date.getDay())) continue;
      for (const t of p.times) {
        const fill = r();
        const groups = fill < 0.2 ? 0 : Math.floor(1 + r() * (date.getDay() % 6 === 0 ? 5 : 3));
        let used = 0;
        for (let g = 0; g < groups; g++) {
          const memo = r() < 0.12 ? GROUPS[4 + Math.floor(r() * 3)] : "";
          const adults = memo === "회사 송년 워크숍" ? 8 + Math.floor(r() * 5) : memo ? 2 + Math.floor(r() * 2) : 1 + Math.floor(r() * 3);
          const kids = memo === "회사 송년 워크숍" ? 0 : memo ? 6 + Math.floor(r() * 8) : Math.floor(r() * 3);
          if (used + adults + kids > p.seats) break;
          used += adults + kids;
          const name = NAMES[(n * 13) % NAMES.length];
          out.push({
            id: `S${n++}`,
            kind: "체험",
            item: p.id,
            date: ymd(date),
            time: t,
            adults,
            kids,
            name,
            phone: `010-${String(2000 + Math.floor(r() * 7999))}-${String(1000 + Math.floor(r() * 8999))}`,
            memo,
            status: d < 0 ? "확정" : r() < (d < 3 ? 0.88 : 0.8) ? "확정" : r() < 0.6 ? "대기" : "취소",
            createdAt: ymd(dayOffset(d - 3 - Math.floor(r() * 10))),
            amount: adults * p.price + kids * p.kidPrice,
          });
        }
      }
    }
    for (const room of ROOMS) {
      if (r() < (date.getDay() === 5 || date.getDay() === 6 ? 0.75 : 0.3)) {
        const adults = 2 + Math.floor(r() * (room.maxPeople - 2));
        out.push({
          id: `S${n++}`,
          kind: "숙박",
          item: room.id,
          date: ymd(date),
          nights: 1,
          adults,
          kids: 0,
          name: NAMES[(n * 17 + 5) % NAMES.length],
          phone: `010-${String(2000 + Math.floor(r() * 7999))}-${String(1000 + Math.floor(r() * 8999))}`,
          status: d < 0 ? "확정" : r() < 0.8 ? "확정" : "대기",
          createdAt: ymd(dayOffset(d - 5)),
          amount: roomPrice(room, ymd(date), 1),
        });
      }
    }
  }
  return out;
}

export const isWeekendNight = (date: string) => {
  const d = new Date(date + "T00:00:00").getDay();
  return d === 5 || d === 6;
};
export function roomPrice(room: Room, date: string, nights: number) {
  let s = 0;
  for (let i = 0; i < nights; i++) {
    const d = new Date(date + "T00:00:00");
    d.setDate(d.getDate() + i);
    s += isWeekendNight(ymd(d)) ? room.weekend : room.price;
  }
  return s;
}

export function usedSeats(list: Booking[], program: string, date: string, time: string) {
  return list
    .filter((b) => b.kind === "체험" && b.item === program && b.date === date && b.time === time && b.status !== "취소")
    .reduce((s, b) => s + b.adults + b.kids, 0);
}

export function roomTaken(list: Booking[], room: string, date: string, nights: number, except?: string) {
  const days = Array.from({ length: nights }, (_, i) => {
    const d = new Date(date + "T00:00:00");
    d.setDate(d.getDate() + i);
    return ymd(d);
  });
  return list.some((b) => {
    if (b.kind !== "숙박" || b.item !== room || b.status === "취소" || b.id === except) return false;
    const bd = Array.from({ length: b.nights ?? 1 }, (_, i) => {
      const d = new Date(b.date + "T00:00:00");
      d.setDate(d.getDate() + i);
      return ymd(d);
    });
    return bd.some((x) => days.includes(x));
  });
}
