import { dayOffset, ymd } from "../shared/store";
import a1 from "../shared/art/a1.webp";
import a3 from "../shared/art/a3.webp";
import a4 from "../shared/art/a4.webp";
import a6 from "../shared/art/a6.webp";
import a7 from "../shared/art/a7.webp";
import a9 from "../shared/art/a9.webp";
import a10 from "../shared/art/a10.webp";
import a11 from "../shared/art/a11.webp";

export type Mood = "차분한" | "따뜻한" | "밝은" | "모던한" | "자연";
export type Work = {
  id: string;
  title: string;
  artist: string;
  year: number;
  medium: string;
  w: number; // cm
  h: number;
  img: string;
  moods: Mood[];
  rent: number; // 월 대여료
  price: number; // 판매가
  status: "보관" | "대여 중" | "판매됨";
  site?: string;
  rentals: number; // 누적 대여 횟수
};
export const MOODS: Mood[] = ["차분한", "따뜻한", "밝은", "모던한", "자연"];

export const WORKS: Work[] = [
  { id: "W-1021", title: "먼 산, 푸른 숨", artist: "윤서하", year: 2025, medium: "캔버스에 유채", w: 91, h: 117, img: a1, moods: ["차분한", "자연"], rent: 120000, price: 4800000, status: "대여 중", site: "c1", rentals: 4 },
  { id: "W-1034", title: "달항아리 III", artist: "임도경", year: 2024, medium: "캔버스에 유채", w: 73, h: 91, img: a3, moods: ["차분한", "따뜻한"], rent: 90000, price: 3600000, status: "대여 중", site: "c2", rentals: 6 },
  { id: "W-1047", title: "논, 저녁", artist: "강유림", year: 2025, medium: "캔버스에 유채", w: 116, h: 80, img: a4, moods: ["따뜻한", "자연", "밝은"], rent: 110000, price: 4200000, status: "보관", rentals: 3 },
  { id: "W-1052", title: "겹 No.7", artist: "오태준", year: 2026, medium: "캔버스에 아크릴", w: 100, h: 100, img: a6, moods: ["모던한", "밝은"], rent: 130000, price: 5200000, status: "대여 중", site: "c1", rentals: 2 },
  { id: "W-1066", title: "열한 시의 창", artist: "백지온", year: 2025, medium: "캔버스에 유채", w: 60, h: 80, img: a7, moods: ["따뜻한", "모던한"], rent: 70000, price: 2400000, status: "보관", rentals: 5 },
  { id: "W-1071", title: "솔바람", artist: "한겸", year: 2023, medium: "한지에 수묵", w: 130, h: 97, img: a9, moods: ["차분한", "자연"], rent: 150000, price: 6500000, status: "대여 중", site: "c3", rentals: 7 },
  { id: "W-1083", title: "작약", artist: "서은재", year: 2026, medium: "캔버스에 유채", w: 73, h: 91, img: a10, moods: ["밝은", "따뜻한"], rent: 90000, price: 3300000, status: "보관", rentals: 1 },
  { id: "W-1090", title: "수평선, 회색", artist: "윤서하", year: 2026, medium: "캔버스에 유채", w: 140, h: 80, img: a11, moods: ["차분한", "모던한"], rent: 140000, price: 5600000, status: "보관", rentals: 0 },
];

export type Client = { id: string; name: string; kind: string; addr: string; contact: string; since: string; cycle: number; nextSwap: string; walls: { name: string; w: number; h: number; work?: string }[] };
const d = (n: number) => ymd(dayOffset(n));
export const CLIENTS: Client[] = [
  { id: "c1", name: "로운파트너스 서울사무소", kind: "사무실", addr: "서울 강남구 테헤란로", contact: "정다인 매니저", since: "2026-03-02", cycle: 3, nextSwap: d(9), walls: [{ name: "라운지 소파 뒤", w: 320, h: 260, work: "W-1021" }, { name: "회의실 A", w: 240, h: 250, work: "W-1052" }] },
  { id: "c2", name: "맑은피부과 성수", kind: "병원", addr: "서울 성동구 성수이로", contact: "한소윤 실장", since: "2026-06-10", cycle: 3, nextSwap: d(-2), walls: [{ name: "대기실 정면", w: 280, h: 240, work: "W-1034" }] },
  { id: "c3", name: "호텔 이음 로비", kind: "호텔", addr: "서울 중구 퇴계로", contact: "김태완 과장", since: "2025-12-01", cycle: 6, nextSwap: d(36), walls: [{ name: "로비 리셉션 뒤", w: 500, h: 320, work: "W-1071" }] },
];
export const ME = "c1";

export type Request = { id: string; at: string; name: string; kind: string; contact: string; wall: string; moods: Mood[]; budget: number; note: string; status: "새 요청" | "제안 발송" | "계약"; proposal?: string[] };
export const seedRequests = (): Request[] => [
  { id: "RQ-1227-1", at: `${d(0)} 10:12`, name: "카페 소소한오후 합정", kind: "카페", contact: "이하람 대표 · 010-3381-2290", wall: "카운터 맞은편 260×220cm", moods: ["따뜻한", "자연"], budget: 150000, note: "원목 인테리어, 오후 햇빛이 많이 들어와요.", status: "새 요청" },
  { id: "RQ-1226-2", at: `${d(-1)} 16:40`, name: "온새미로 치과", kind: "병원", contact: "박지후 원장 · 010-7720-1148", wall: "대기실 벽 2곳 각 200×230cm", moods: ["차분한", "밝은"], budget: 250000, note: "어린이 환자가 많아 너무 어둡지 않은 그림", status: "새 요청" },
  { id: "RQ-1223-1", at: `${d(-4)} 11:05`, name: "데브웨이브 판교", kind: "사무실", contact: "최윤아 팀장 · 010-5512-0093", wall: "오픈 라운지 400×280cm", moods: ["모던한"], budget: 200000, note: "", status: "제안 발송", proposal: ["W-1090", "W-1066"] },
];

export type Visit = { id: string; date: string; time: string; client: string; type: "설치" | "교체" | "회수"; out?: string[]; in?: string[]; team: string; done?: boolean };
export const seedVisits = (): Visit[] => [
  { id: "V1", date: d(1), time: "10:00", client: "c2", type: "교체", out: ["W-1034"], in: ["W-1083"], team: "설치 1팀" },
  { id: "V2", date: d(3), time: "14:00", client: "c3", type: "교체", out: [], in: [], team: "설치 2팀" },
  { id: "V3", date: d(9), time: "09:30", client: "c1", type: "교체", out: ["W-1021", "W-1052"], in: [], team: "설치 1팀" },
  { id: "V0", date: d(-6), time: "11:00", client: "c1", type: "설치", in: ["W-1052"], team: "설치 1팀", done: true },
];

/* 고객이 다음 교체 때 고를 후보 (큐레이터 제안) */
export const NEXT_PICKS: Record<string, string[]> = { c1: ["W-1090", "W-1047", "W-1066"] };
