import { dayOffset, rng, ymd } from "../shared/store";

export type Branch = { id: string; name: string; region: string; addr: string; cap: number; opened: number; head: string; tel: string; care: number; nurse: number; shifts: [number, number, number]; inc: { fall: number; sore: number; infect: number } };
export const BRANCHES: Branch[] = [
  { id: "B1", name: "일산 마두점", region: "고양", addr: "고양시 일산동구 마두동", cap: 49, opened: 2014, head: "정미영", tel: "031-905-2140", care: 23, nurse: 3, shifts: [10, 6, 5], inc: { fall: 1, sore: 0, infect: 0 } },
  { id: "B2", name: "일산 풍동점", region: "고양", addr: "고양시 일산동구 풍동", cap: 70, opened: 2017, head: "김성호", tel: "031-907-3381", care: 32, nurse: 4, shifts: [14, 9, 6], inc: { fall: 2, sore: 1, infect: 0 } },
  { id: "B3", name: "고양 삼송점", region: "고양", addr: "고양시 덕양구 삼송동", cap: 29, opened: 2021, head: "이은주", tel: "031-962-7720", care: 14, nurse: 2, shifts: [6, 4, 3], inc: { fall: 0, sore: 0, infect: 0 } },
  { id: "B4", name: "파주 운정점", region: "파주", addr: "파주시 와동동", cap: 58, opened: 2019, head: "박준혁", tel: "031-946-5512", care: 27, nurse: 3, shifts: [11, 7, 6], inc: { fall: 1, sore: 0, infect: 2 } },
  { id: "B5", name: "파주 금촌점", region: "파주", addr: "파주시 금촌동", cap: 64, opened: 2016, head: "최혜련", tel: "031-944-0918", care: 28, nurse: 3, shifts: [11, 8, 4], inc: { fall: 3, sore: 1, infect: 0 } },
  { id: "B6", name: "김포 한강점", region: "김포", addr: "김포시 장기동", cap: 90, opened: 2020, head: "윤재석", tel: "031-987-6603", care: 35, nurse: 4, shifts: [15, 11, 7], inc: { fall: 2, sore: 2, infect: 1 } },
  { id: "B7", name: "서울 은평점", region: "서울", addr: "서울 은평구 진관동", cap: 45, opened: 2022, head: "한지수", tel: "02-357-4410", care: 21, nurse: 3, shifts: [9, 6, 4], inc: { fall: 0, sore: 0, infect: 0 } },
];
export const RATIO = 2.3; // 입소자 2.3명당 요양보호사 1명
export const NURSE_RATIO = 25;
export const SHIFT = ["주간 07–15", "저녁 15–23", "야간 23–07"] as const;
export const shiftNeed = (occ: number): [number, number, number] => [Math.ceil(occ / 5.5), Math.ceil(occ / 8), Math.ceil(occ / 12)];

export type Bed = { id: string; st: "입소" | "빈 침대" | "퇴소 예정" | "입소 예정"; name?: string; age?: number; grade?: number; date?: string };
export type Room = { no: string; size: 1 | 2 | 4; beds: Bed[] };

const SUR = ["김", "이", "박", "최", "정", "강", "조", "윤", "장", "임", "한", "오", "서", "신", "권", "황", "안", "송"];
const GIV = ["순", "자", "옥", "례", "희", "분", "덕", "숙", "남", "철", "수", "식", "길", "녀", "임"];
const mask = (r: () => number) => SUR[Math.floor(r() * SUR.length)] + "○" + GIV[Math.floor(r() * GIV.length)];

const EMPTY: Record<string, number> = { B1: 2, B2: 3, B3: 0, B4: 2, B5: 4, B6: 6, B7: 1 };
const LEAVE: Record<string, number> = { B1: 1, B2: 1, B3: 1, B4: 0, B5: 1, B6: 2, B7: 0 };
export function seedRooms(): Record<string, Room[]> {
  const r = rng(404);
  const out: Record<string, Room[]> = {};
  for (const b of BRANCHES) {
    const rooms: Room[] = [];
    let left = b.cap;
    let floor = 2, n = 1;
    let k = 0;
    while (left > 0) {
      const size = (left <= 1 ? 1 : k % 9 === 4 ? 1 : k % 3 === 0 && left >= 4 ? 4 : 2) as Room["size"];
      rooms.push({ no: `${floor}${String(n).padStart(2, "0")}`, size, beds: Array.from({ length: size }, (_, j) => ({ id: `${b.id}-${floor}${n}-${j}`, st: "입소" as const, name: mask(r), age: 74 + Math.floor(r() * 24), grade: 1 + Math.floor(r() * 4) })) });
      left -= size;
      k++;
      n++;
      if (n > 12) (floor++, (n = 1));
    }
    // 빈 침대·퇴소 예정 흩뿌리기
    const all = rooms.flatMap((x) => x.beds);
    for (let i = 0; i < EMPTY[b.id]; i++) Object.assign(all[(i * 11 + 5) % all.length], { st: "빈 침대", name: undefined, age: undefined, grade: undefined });
    for (let i = 0; i < LEAVE[b.id]; i++) {
      const bed = all[(i * 17 + 9) % all.length];
      if (bed.st === "입소") Object.assign(bed, { st: "퇴소 예정", date: ymd(dayOffset(3 + i * 6)) });
    }
    out[b.id] = rooms;
  }
  return out;
}

export type Wait = { id: string; name: string; age: number; sex: "여" | "남"; grade: number; prefs: string[]; room: "1인실" | "2인실" | "4인실" | "상관없음"; applied: string; st: "상담 대기" | "방문 상담 완료" | "입소 확정"; note: string; guardian: string; phone: string; bed?: string };
const NOTES = ["치매, 밤에 자주 깸", "와상, 2시간마다 체위 변경", "당뇨·고혈압, 인슐린 투여", "뇌졸중 후 편마비, 휠체어", "파킨슨, 식사 도움 필요", "고관절 수술 후 재활 중", "치매 초기, 보행 가능", "콧줄 식사(비위관)", "퇴원 예정, 2주 안 입소 희망", "배우자 간병 어려워짐"];
export function seedWait(): Wait[] {
  const r = rng(77);
  const prefsets = [["B1", "B2"], ["B2"], ["B3", "B1"], ["B4", "B5"], ["B5"], ["B6"], ["B7"], ["B3"], ["B1"], ["B6", "B4"], ["B2", "B3"], ["B7", "B3"]];
  return Array.from({ length: 34 }, (_, i) => {
    const male = i % 4 === 1;
    const st: Wait["st"] = i % 7 === 2 ? "입소 확정" : i % 3 === 0 ? "방문 상담 완료" : "상담 대기";
    return {
      id: "W" + (2600 + i),
      name: SUR[(i * 5) % SUR.length] + (male ? ["영", "병", "만", "상"][i % 4] + ["철", "수", "식", "호"][(i * 3) % 4] : ["정", "말", "복", "옥", "순", "금"][i % 6] + ["순", "자", "례", "희", "님"][(i * 3) % 5]),
      age: 72 + Math.floor(r() * 25),
      sex: male ? "남" : "여",
      grade: 1 + Math.floor(r() * 4),
      prefs: prefsets[i % prefsets.length],
      room: (["2인실", "4인실", "상관없음", "2인실", "1인실"] as const)[i % 5],
      applied: ymd(dayOffset(-Math.floor(i * 3.1 + r() * 3))),
      st,
      note: NOTES[(i * 3) % NOTES.length],
      guardian: SUR[(i * 7 + 3) % SUR.length] + ["지현", "민수", "수경", "태호", "은영", "준기"][i % 6],
      phone: `010-${2000 + i * 173}-${1000 + ((i * 389) % 9000)}`,
    };
  });
}

export const cap = (rooms: Room[]) => rooms.reduce((a, r) => a + r.size, 0);
export const occ = (rooms: Room[]) => rooms.flatMap((r) => r.beds).filter((b) => b.st === "입소" || b.st === "퇴소 예정").length;
export const empties = (rooms: Room[]) => rooms.flatMap((r) => r.beds.map((b) => ({ room: r, bed: b }))).filter((x) => x.bed.st === "빈 침대");
