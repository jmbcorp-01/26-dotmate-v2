import { dayOffset, rng, ymd } from "../shared/store";

export type Station = { id: string; name: string; proc: string; worker: string; status: "가동" | "대기" | "정지"; stopReason?: string };
export const STATIONS: Station[] = [
  { id: "P1", name: "프레스 1호기", proc: "프레스", worker: "정재훈", status: "가동" },
  { id: "P2", name: "프레스 2호기", proc: "프레스", worker: "김민석", status: "가동" },
  { id: "W1", name: "용접 1라인", proc: "용접", worker: "박성호", status: "정지", stopReason: "금형 교체" },
  { id: "W2", name: "용접 2라인", proc: "용접", worker: "이도현", status: "가동" },
  { id: "A1", name: "조립 A라인", proc: "조립", worker: "최은정", status: "가동" },
  { id: "A2", name: "조립 B라인", proc: "조립", worker: "한지수", status: "대기" },
  { id: "Q1", name: "출하 검사", proc: "검사", worker: "오미란", status: "가동" },
];
export const NG_REASONS = ["찍힘", "버(Burr)", "치수 불량", "용접 불량", "도장 불량", "기타"];

export type WO = {
  id: string;
  part: string;
  pno: string;
  customer: string;
  station: string;
  qty: number;
  good: number;
  ng: Record<string, number>;
  due: string;
  status: "대기" | "진행" | "완료";
  seq: number; // 설비 안 순서
  startedAt?: string;
};

const d = (n: number) => ymd(dayOffset(n));
export function seedWOs(): WO[] {
  const L: [string, string, string, string, number, number, number, WO["status"], number][] = [
    // id 끝번호, 품명, 품번, 고객사, 설비, 지시, 양품, 상태, 납기(일)
    ["01", "시트 레일 브래킷", "SR-2210-B", "한성시트", 0, 2400, 1630, "진행", 1],
    ["02", "도어 힌지 보강판", "DH-1140", "대원오토", 0, 1800, 0, "대기", 2],
    ["03", "배터리 트레이 리브", "BT-3301-R", "그린모빌", 1, 3000, 2210, "진행", 1],
    ["04", "브레이크 페달 암", "BP-0912", "한성시트", 1, 1200, 0, "대기", 3],
    ["05", "프레임 크로스 멤버", "FC-7781", "대원오토", 2, 600, 260, "진행", 0],
    ["06", "머플러 행거", "MH-2203", "대원오토", 3, 1500, 1120, "진행", 2],
    ["07", "시트 프레임 ASSY", "SF-5520-A", "한성시트", 4, 800, 410, "진행", 1],
    ["08", "콘솔 브래킷 ASSY", "CB-1031-A", "그린모빌", 5, 1000, 0, "대기", 3],
    ["09", "시트 레일 브래킷", "SR-2210-B", "한성시트", 6, 2000, 1440, "진행", 0],
    ["10", "도어 체커 ASSY", "DC-4410-A", "대원오토", 4, 900, 0, "대기", 4],
  ];
  const r = rng(11);
  return L.map(([n, part, pno, customer, si, qty, good, status, due], i) => {
    const ng: Record<string, number> = {};
    if (good) {
      const k = Math.round(good * (0.006 + r() * 0.014));
      ng[NG_REASONS[Math.floor(r() * 4)]] = Math.ceil(k * 0.6);
      ng[NG_REASONS[Math.floor(r() * 5)]] = (ng[NG_REASONS[Math.floor(r() * 5)]] ?? 0) + Math.floor(k * 0.4);
    }
    return { id: `WO-${d(0).slice(5).replace("-", "")}-${n}`, part, pno, customer, station: STATIONS[si].id, qty, good, ng, due: d(due), status, seq: i, startedAt: status === "진행" ? `0${7 + (i % 3)}:${i % 2 ? "30" : "10"}` : undefined };
  });
}

// 오늘 시간대별 생산량 (08~현재)
export function seedHourly(): { h: number; good: number; ng: number }[] {
  const r = rng(5);
  return Array.from({ length: 10 }, (_, i) => ({ h: 8 + i, good: i === 4 ? Math.round(420 + r() * 80) : Math.round(880 + r() * 260), ng: Math.round(6 + r() * 14) }));
}

export const ngSum = (w: WO) => Object.values(w.ng).reduce((a, b) => a + b, 0);
