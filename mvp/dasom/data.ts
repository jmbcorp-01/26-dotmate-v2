import { dayOffset, rng, ymd } from "../shared/store";

export type Inst = { id: string; name: string; model: string; room: string; img: "sem" | "xrd" | "confocal" | "nmr"; rateIn: number; rateOut: number; manager: string; open: [number, number]; needTraining: boolean; desc: string };
export const INSTS: Inst[] = [
  { id: "sem", name: "전계방출 주사전자현미경 (FE-SEM)", model: "FE-SEM · EDS 포함", room: "공동기기원 102호", img: "sem", rateIn: 40000, rateOut: 90000, manager: "이수민 연구원", open: [9, 21], needTraining: true, desc: "표면 형상 관찰, EDS 성분 분석. 시료 코팅(Pt) 필요 시 예약 메모에 적어 주세요." },
  { id: "xrd", name: "X선 회절분석기 (XRD)", model: "XRD · 분말/박막", room: "공동기기원 105호", img: "xrd", rateIn: 25000, rateOut: 60000, manager: "박준영 연구원", open: [9, 18], needTraining: false, desc: "결정 구조 분석. 분말 시료 0.5g 이상, 박막은 GI 모드로 측정합니다." },
  { id: "cf", name: "공초점 레이저 현미경", model: "Confocal · 4 레이저", room: "공동기기원 201호", img: "confocal", rateIn: 30000, rateOut: 70000, manager: "정다은 연구원", open: [9, 21], needTraining: true, desc: "형광 세포 이미징, Z-stack, 타임랩스. 생체 시료는 당일 준비 원칙." },
  { id: "nmr", name: "핵자기공명 분광기 (NMR 500MHz)", model: "NMR 500MHz · 오토샘플러", room: "공동기기원 B01호", img: "nmr", rateIn: 20000, rateOut: 55000, manager: "김태현 연구원", open: [0, 24], needTraining: true, desc: "1H, 13C, 2D 측정. 야간은 오토샘플러 대기열로 운영합니다." },
];

export type Lab = { id: string; name: string; pi: string; dept: string; grant: string; external?: boolean };
export const LABS: Lab[] = [
  { id: "l1", name: "나노소재 연구실", pi: "최현우 교수", dept: "신소재공학과", grant: "NRF-2026-112" },
  { id: "l2", name: "세포신호 연구실", pi: "한지민 교수", dept: "생명과학과", grant: "NRF-2025-087" },
  { id: "l3", name: "유기합성 연구실", pi: "오세훈 교수", dept: "화학과", grant: "KEIT-2026-031" },
  { id: "l4", name: "에너지소자 연구실", pi: "윤가람 교수", dept: "전자공학과", grant: "NRF-2026-204" },
  { id: "l5", name: "(주)코어머티리얼즈", pi: "박성진 책임", dept: "외부 기업", grant: "계약 2026-17", external: true },
];

export type Booking = { id: string; inst: string; date: string; start: number; len: number; user: string; lab: string; status: "승인 대기" | "확정" | "사용 완료" | "취소"; memo?: string };
export const ME = { name: "정유진", lab: "l1", trained: ["sem", "xrd"] };

export function seedBookings(): Booking[] {
  const r = rng(53);
  const users: [string, string][] = [
    ["정유진", "l1"], ["김현수", "l1"], ["이서윤", "l2"], ["박도현", "l2"], ["최민재", "l3"], ["강하린", "l3"], ["윤준서", "l4"], ["임지아", "l4"], ["송태윤", "l5"],
  ];
  const out: Booking[] = [];
  let n = 1;
  for (let off = -24; off <= 6; off++) {
    const day = dayOffset(off);
    if (day.getDay() === 0) continue;
    const sat = day.getDay() === 6;
    for (const it of INSTS) {
      let h = it.id === "nmr" ? 8 : 9;
      const end = it.id === "nmr" ? 22 : it.open[1];
      while (h < end) {
        if (r() < (sat ? 0.55 : off > 1 ? 0.45 : 0.22)) {
          h += 1;
          continue;
        }
        const len = it.id === "nmr" ? 1 : [1, 2, 2, 3][Math.floor(r() * 4)];
        if (h + len > end) break;
        let [user, lab] = users[Math.floor(r() * users.length)];
        if (user === ME.name && (!ME.trained.includes(it.id) || (off >= 0 && r() < 0.5))) [user, lab] = ["김현수", "l1"];
        const status: Booking["status"] = off < 0 ? "사용 완료" : lab === "l5" && off > 0 ? "승인 대기" : "확정";
        out.push({ id: `B${n++}`, inst: it.id, date: ymd(day), start: h, len, user, lab, status });
        h += len + (r() < 0.3 ? 1 : 0);
      }
    }
  }
  const d2 = ymd(dayOffset(2));
  const keep = out.filter((b) => !(b.inst === "cf" && b.date === d2 && b.start < 16 && b.start + b.len > 14));
  out.length = 0;
  out.push(...keep);
  out.push({ id: `B${n++}`, inst: "cf", date: d2, start: 14, len: 2, user: "이서윤", lab: "l2", status: "승인 대기", memo: "타임랩스 2시간, 37도 챔버 사용" });
  return out;
}
