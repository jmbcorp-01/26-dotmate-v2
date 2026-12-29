import { dayOffset, rng } from "../shared/store";
import lighthouse from "./img/lighthouse.webp";
import chair from "./img/chair.webp";
import band from "./img/band.webp";
import quartet from "./img/quartet.webp";
import dance from "./img/dance.webp";
import ensemble from "./img/ensemble.webp";
import gugak from "./img/gugak.webp";
import bus from "./img/bus.webp";
export { default as stageImg } from "./img/stage.webp";

export type Genre = "뮤지컬" | "연극" | "콘서트" | "클래식" | "무용" | "국악";
export type Grade = "VIP" | "R" | "S" | "A";
export type Mode = "open" | "draw";

export type Role = { role: string; actors: string[] };
export type Show = {
  id: string;
  title: string;
  sub: string;
  genre: Genre;
  img: string;
  venue: string;
  hall: string;
  seats: number;
  from: Date;
  to: Date;
  runtime: number;
  age: string;
  mode: Mode;
  prices: Partial<Record<Grade, number>>;
  roles?: Role[];
  note: string;
  repeatDiscount?: boolean;
  seatTypes?: string[];
};

export const SHOWS: Show[] = [
  {
    id: "lighthouse",
    title: "등대지기의 밤",
    sub: "창작 뮤지컬",
    genre: "뮤지컬",
    img: lighthouse,
    venue: "도화아트센터",
    hall: "오페라극장",
    seats: 1214,
    from: dayOffset(-41),
    to: dayOffset(66),
    runtime: 160,
    age: "8세 이상",
    mode: "open",
    prices: { VIP: 160000, R: 130000, S: 100000, A: 70000 },
    roles: [
      { role: "한오", actors: ["김도윤", "류세헌", "박진오"] },
      { role: "수아", actors: ["윤서진", "정하람"] },
    ],
    note: "외딴 섬의 마지막 등대지기와, 꺼진 불빛을 찾아온 기상관측원의 여섯 밤.",
    repeatDiscount: true,
  },
  {
    id: "sushim",
    title: "수심",
    sub: "밴드 해저 단독 공연",
    genre: "콘서트",
    img: band,
    venue: "도화실내체육관",
    hall: "메인 아레나",
    seats: 9800,
    from: dayOffset(38),
    to: dayOffset(39),
    runtime: 150,
    age: "8세 이상",
    mode: "draw",
    prices: { R: 154000, S: 132000 },
    note: "데뷔 10년, 처음으로 여는 아레나 공연. 선착순 대신 추첨으로 엽니다.",
    seatTypes: ["스탠딩", "플로어 지정석 (평지)", "계단식 지정석"],
  },
  {
    id: "chair",
    title: "열두 번째 의자",
    sub: "연극",
    genre: "연극",
    img: chair,
    venue: "혜화 공간사이",
    hall: "소극장",
    seats: 140,
    from: dayOffset(-12),
    to: dayOffset(26),
    runtime: 100,
    age: "13세 이상",
    mode: "open",
    prices: { R: 45000, S: 35000 },
    roles: [{ role: "윤", actors: ["한지수", "오세라"] }],
    note: "열한 명이 떠난 회의실, 남은 한 사람이 마지막 의자를 치우지 못하는 밤.",
    repeatDiscount: true,
  },
  {
    id: "bus",
    title: "막차, 눈",
    sub: "소극장 뮤지컬",
    genre: "뮤지컬",
    img: bus,
    venue: "대학로 마루홀",
    hall: "1관",
    seats: 210,
    from: dayOffset(-20),
    to: dayOffset(40),
    runtime: 110,
    age: "13세 이상",
    mode: "open",
    prices: { R: 66000, S: 50000 },
    roles: [
      { role: "도현", actors: ["이준서", "최강윤"] },
      { role: "해인", actors: ["송아린", "임채원"] },
    ],
    note: "폭설로 멈춘 마지막 버스, 같은 정류장에서 내리지 못한 두 사람의 한 시간.",
    repeatDiscount: true,
  },
  {
    id: "quartet",
    title: "겨울, 네 개의 현",
    sub: "온결 콰르텟 정기연주",
    genre: "클래식",
    img: quartet,
    venue: "도화아트센터",
    hall: "체임버홀",
    seats: 380,
    from: dayOffset(9),
    to: dayOffset(9),
    runtime: 110,
    age: "7세 이상",
    mode: "open",
    prices: { R: 60000, S: 40000 },
    note: "슈베르트 「죽음과 소녀」와 윤이상 현악사중주 제1번.",
  },
  {
    id: "dance",
    title: "흰 바람",
    sub: "현대무용 신작",
    genre: "무용",
    img: dance,
    venue: "남문예술극장",
    hall: "중극장",
    seats: 620,
    from: dayOffset(17),
    to: dayOffset(20),
    runtime: 70,
    age: "12세 이상",
    mode: "open",
    prices: { R: 50000, S: 30000 },
    note: "바람이 지나간 자리를 몸으로 다시 그리는 70분.",
  },
  {
    id: "gugak",
    title: "밤의 산조",
    sub: "가야금·장구 이인무대",
    genre: "국악",
    img: gugak,
    venue: "도화아트센터",
    hall: "체임버홀",
    seats: 380,
    from: dayOffset(4),
    to: dayOffset(5),
    runtime: 80,
    age: "7세 이상",
    mode: "open",
    prices: { R: 40000, S: 30000 },
    note: "느린 진양조에서 휘모리까지, 한 호흡으로 잇는 산조 한바탕.",
  },
  {
    id: "ensemble",
    title: "춘향, 다시",
    sub: "창극",
    genre: "국악",
    img: ensemble,
    venue: "남문예술극장",
    hall: "대극장",
    seats: 1500,
    from: dayOffset(24),
    to: dayOffset(52),
    runtime: 140,
    age: "8세 이상",
    mode: "open",
    prices: { VIP: 120000, R: 90000, S: 60000 },
    note: "광한루에서 시작하지 않는 춘향가. 옥중에서 거꾸로 되짚는 사랑.",
  },
];

export const showById = (id: string) => SHOWS.find((s) => s.id === id)!;

// 이번 주 티켓 오픈 일정
export type Opening = { show: string; day: number; time: string; label: string; kind: "draw" | "open" | "extra" };
export const OPENINGS: Opening[] = [
  { show: "lighthouse", day: 2, time: "14:00", label: "3차 티켓 오픈 (다음 달 회차)", kind: "open" },
  { show: "dance", day: 3, time: "11:00", label: "일반 예매 오픈", kind: "open" },
  { show: "chair", day: 3, time: "17:00", label: "취소표 재오픈 12석", kind: "extra" },
  { show: "sushim", day: 3, time: "23:59", label: "추첨 응모 마감", kind: "draw" },
  { show: "ensemble", day: 5, time: "14:00", label: "일반 예매 오픈", kind: "open" },
  { show: "sushim", day: 6, time: "18:00", label: "추첨 결과 발표", kind: "draw" },
];

// 회차 (공연일과 캐스팅)
export type Perf = { id: string; show: string; date: Date; time: string; cast: string[]; left: number };
export function perfsOf(s: Show): Perf[] {
  const out: Perf[] = [];
  const r = rng(s.id.length * 977 + s.seats);
  const start = Math.max(1, Math.round((s.from.getTime() - Date.now()) / 864e5));
  for (let d = start; d <= start + 20 && dayOffset(d) <= s.to; d++) {
    const date = dayOffset(d);
    const w = date.getDay();
    if (s.genre !== "콘서트" && w === 1 && s.to.getTime() - s.from.getTime() > 864e5 * 7) continue; // 월요일 쉼
    const times = w === 0 || w === 6 ? ["14:00", "19:00"] : ["19:30"];
    for (const t of times) {
      const cast = (s.roles ?? []).map((ro) => ro.actors[Math.floor(r() * ro.actors.length)]);
      out.push({ id: `${s.id}-${d}-${t.replace(":", "")}`, show: s.id, date, time: t, cast, left: Math.floor(r() * 90) + (r() < 0.2 ? 0 : 6) });
    }
  }
  return out;
}

// ─── 좌석 ────────────────────────────────────────────
export type View = "clear" | "partial" | "side";
export type Seat = {
  id: string;
  floor: 1 | 2;
  block: "A" | "B" | "C";
  row: number;
  no: number;
  x: number; // 도면 좌표
  y: number;
  lat: number; // -1(왼쪽) ~ 1(오른쪽)
  dist: number; // 무대까지 m
  rise: number; // 앞줄 대비 단차 cm
  view: View;
  reasons: string[];
  grade: Grade;
  sold: boolean;
};

export const VIEW_LABEL: Record<View, string> = { clear: "트인 시야", partial: "일부 가림", side: "측면 제한" };

const BLOCK_SEATS = { 1: { A: 8, B: 14, C: 8 }, 2: { A: 9, B: 15, C: 9 } } as const;
const ROWS = { 1: 18, 2: 6 } as const;

export function seatsFor(perfId: string): Seat[] {
  const r = rng([...perfId].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  const out: Seat[] = [];
  for (const floor of [1, 2] as const) {
    for (let row = 1; row <= ROWS[floor]; row++) {
      const blocks = (["A", "B", "C"] as const).map((b) => BLOCK_SEATS[floor][b]);
      const gap = 1.6;
      const total = blocks[0] + blocks[1] + blocks[2] + gap * 2;
      let cursor = -total / 2;
      (["A", "B", "C"] as const).forEach((block, bi) => {
        const n = blocks[bi];
        for (let i = 0; i < n; i++) {
          const pos = cursor + i + 0.5; // 좌석 중심, 가운데 0
          const lat = pos / (total / 2);
          const no = (bi === 0 ? 0 : bi === 1 ? blocks[0] : blocks[0] + blocks[1]) + i + 1;
          // 도면: 완만한 호 배치 (가운데가 무대에 가깝게)
          const x = 500 + pos * 25;
          const y = 96 + (row - 1) * (floor === 1 ? 27 : 34) + pos * pos * 0.11;
          const dist = floor === 1 ? 3 + (row - 1) * 0.95 : 17 + (row - 1) * 0.9;
          const flat = floor === 1 && row >= 5 && row <= 7;
          const rise = floor === 1 ? (row <= 7 ? 0 : 22 + (row > 13 ? 8 : 0)) : 38;
          const reasons: string[] = [];
          let view: View = "clear";
          if (flat) {
            view = "partial";
            reasons.push("단차 없는 평지 열이라 앞사람 머리에 무대 아래쪽이 가려질 수 있어요");
          }
          if (floor === 1 && row <= 3) reasons.push("무대가 눈높이보다 높아 고개를 들고 봐요");
          if (floor === 2 && row === 1) {
            view = "partial";
            reasons.push("2층 난간이 무대 앞쪽 일부를 가려요");
          }
          if (Math.abs(lat) > 0.8 && (floor === 1 ? row <= 10 : true)) {
            view = "side";
            reasons.push(lat < 0 ? "왼쪽 끝이라 무대 왼편의 등대 세트 일부가 무대 벽에 가려요" : "오른쪽 끝이라 무대 오른편 절벽 세트 일부가 무대 벽에 가려요");
          }
          if (view === "clear" && reasons.length === 0) reasons.push(floor === 2 ? "무대 전체와 바닥 조명이 한눈에 들어와요" : "앞줄보다 높아 가림 없이 무대 전체가 보여요");
          let grade: Grade;
          if (floor === 1 && row <= 9 && (block === "B" || Math.abs(lat) < 0.75)) grade = "VIP";
          else if (floor === 1 && row <= 14) grade = "R";
          else if (floor === 2 && row <= 2 && block === "B") grade = "R";
          else if (floor === 1 || (floor === 2 && row <= 4)) grade = "S";
          else grade = "A";
          const centerHot = 1 - Math.min(1, Math.abs(lat)) * 0.4 - (row / ROWS[floor]) * 0.25;
          const sold = r() < 0.16 + centerHot * 0.42;
          out.push({ id: `${floor}-${row}-${no}`, floor, block, row, no, x, y, lat, dist, rise, view, reasons, grade, sold });
        }
        cursor += n + gap;
      });
    }
  }
  return out;
}

// 양옆이 이미 팔려 혼자 앉기 좋은 자리 (또는 통로 옆 한 자리)
export function soloSeats(seats: Seat[]): Set<string> {
  const key = (s: Seat) => `${s.floor}-${s.row}-${s.block}`;
  const rows = new Map<string, Seat[]>();
  for (const s of seats) {
    const k = key(s);
    if (!rows.has(k)) rows.set(k, []);
    rows.get(k)!.push(s);
  }
  const out = new Set<string>();
  for (const row of rows.values()) {
    row.sort((a, b) => a.no - b.no);
    row.forEach((s, i) => {
      if (s.sold) return;
      const L = row[i - 1];
      const R = row[i + 1];
      const lOk = !L || L.sold;
      const rOk = !R || R.sold;
      if (lOk && rOk) out.add(s.id);
    });
  }
  return out;
}

// ─── 나 (관람 기록) ──────────────────────────────────
export const ME = { name: "김지원", phone: "010-****-2817" };

export type Visit = { show: string; date: Date; seat: string; cast?: string[]; alone: boolean };
export const VISITS: Visit[] = [
  { show: "lighthouse", date: dayOffset(-38), seat: "1층 B구역 11열 14번", cast: ["김도윤", "윤서진"], alone: true },
  { show: "lighthouse", date: dayOffset(-24), seat: "2층 B구역 3열 17번", cast: ["류세헌", "윤서진"], alone: true },
  { show: "chair", date: dayOffset(-9), seat: "R석 C열 5번", cast: ["한지수"], alone: false },
  { show: "lighthouse", date: dayOffset(-6), seat: "1층 C구역 12열 26번", cast: ["김도윤", "정하람"], alone: true },
];

export const PAST_YEAR = { total: 23, alone: 17, repeat: 9, shows: 11 };

export type Ticket = {
  id: string;
  show: string;
  perf: string;
  date: string; // ISO
  time: string;
  seats: string[];
  cast?: string[];
  price: number;
  holder: string;
  status: "ready" | "transfer" | "used";
  transferTo?: string;
};

export function seedTickets(): Ticket[] {
  return [
    {
      id: "T-26C-0412",
      show: "chair",
      perf: "chair-0-1930",
      date: dayOffset(0).toISOString(),
      time: "19:30",
      seats: ["R석 B열 7번"],
      cast: ["오세라"],
      price: 45000,
      holder: ME.name,
      status: "ready",
    },
    {
      id: "T-26L-1187",
      show: "lighthouse",
      perf: "lighthouse-11-1930",
      date: dayOffset(11).toISOString(),
      time: "19:30",
      seats: ["1층 B구역 13열 15번"],
      cast: ["박진오", "정하람"],
      price: 110500,
      holder: ME.name,
      status: "ready",
    },
    {
      id: "T-26Q-0093",
      show: "quartet",
      perf: "quartet-9-1930",
      date: dayOffset(9).toISOString(),
      time: "19:30",
      seats: ["R석 5열 9번", "R석 5열 10번"],
      price: 120000,
      holder: ME.name,
      status: "transfer",
      transferTo: "이*민",
    },
  ];
}

// 취소 수수료 (공연일 기준)
export const CANCEL_RULES = [
  { when: "관람일 10일 전까지", fee: "없음" },
  { when: "9일 ~ 7일 전", fee: "티켓 금액의 10%" },
  { when: "6일 ~ 3일 전", fee: "티켓 금액의 20%" },
  { when: "2일 ~ 1일 전", fee: "티켓 금액의 30%" },
];
