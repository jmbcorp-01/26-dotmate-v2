import { dayOffset, ymd } from "../shared/store";
import bracket from "./img/p-bracket.webp";
import flange from "./img/p-flange.webp";
import housing from "./img/p-housing.webp";
import shaft from "./img/p-shaft.webp";
import sheet from "./img/p-sheet.webp";

export type ProcId = "mill" | "lathe" | "sheet";
export const PROCS: { id: ProcId; name: string; desc: string }[] = [
  { id: "mill", name: "CNC 밀링", desc: "브래킷·하우징·블록류" },
  { id: "lathe", name: "CNC 선반", desc: "샤프트·플랜지·부싱류" },
  { id: "sheet", name: "판금", desc: "레이저 절단 + 절곡" },
];

export type Rates = {
  machine: Record<ProcId, number>; // 시간당 가공비
  material: Record<string, number>; // kg당 소재비
  finish: Record<string, number>; // 개당 후처리비 (기본)
  margin: number; // %
};
export const MATERIALS = ["AL6061", "AL7075", "SUS304", "S45C", "SPCC", "POM"];
export const FINISHES = ["없음", "아노다이징 흑색", "아노다이징 투명", "분체도장", "무전해 니켈", "열처리"];
export const seedRates = (): Rates => ({
  machine: { mill: 62000, lathe: 52000, sheet: 46000 },
  material: { AL6061: 9800, AL7075: 16500, SUS304: 8900, S45C: 3400, SPCC: 2100, POM: 12800 },
  finish: { 없음: 0, "아노다이징 흑색": 1800, "아노다이징 투명": 1500, 분체도장: 2600, "무전해 니켈": 3200, 열처리: 2400 },
  margin: 18,
});

export const STAGES = ["자재 입고", "가공", "후처리", "검사", "출하"] as const;

export type Quote = { kg: number; machMin: number; setupMin: number; lead: number; unit: number; note?: string; sentAt: string };
export type Rfq = {
  id: string;
  company: string;
  person: string;
  part: string;
  file: string;
  img: string;
  proc: ProcId;
  material: string;
  qty: number;
  finish: string;
  due: string;
  note: string;
  at: string; // 요청 시각 yyyy-mm-dd hh:mm
  status: "검토 대기" | "견적 발송" | "발주" | "보류";
  quote?: Quote;
  stage?: number; // 발주 후 진행 단계 (0~5, 5 = 출하 완료)
  stageAt?: string[];
  mine?: boolean; // 고객 화면에서 로그인한 회사
};

export const ME = { company: "누리로보틱스", person: "김도현 책임", dept: "구매팀" };

export const SAMPLES = [
  { file: "gripper_bracket_v3.step", part: "그리퍼 브래킷", img: bracket, proc: "mill" as ProcId },
  { file: "motor_flange_d62.step", part: "모터 플랜지 Ø62", img: flange, proc: "lathe" as ProcId },
  { file: "ctrl_housing_r2.step", part: "컨트롤러 하우징", img: housing, proc: "mill" as ProcId },
  { file: "drive_shaft_12.dwg", part: "구동 샤프트 Ø12", img: shaft, proc: "lathe" as ProcId },
  { file: "psu_cover_1t.dxf", part: "전원부 커버 1.0t", img: sheet, proc: "sheet" as ProcId },
];

// 소재·시간으로 개당 단가 계산 (100원 단위 올림)
export function unitPrice(r: Rates, f: { proc: ProcId; material: string; finish: string; qty: number; kg: number; machMin: number; setupMin: number }) {
  const rate = r.machine[f.proc];
  const mat = f.kg * (r.material[f.material] ?? 5000) * 1.15;
  const mach = (f.machMin / 60) * rate;
  const setup = ((f.setupMin / 60) * rate) / Math.max(1, f.qty);
  const fin = r.finish[f.finish] ?? 0;
  const raw = (mat + mach + setup + fin) * (1 + r.margin / 100);
  return { mat, mach, setup, fin, unit: Math.ceil(raw / 100) * 100 };
}

// 공정별 기본 추정치 (담당자가 도면 보고 고침)
export const guess = (proc: ProcId, part: string) =>
  proc === "lathe" ? { kg: part.includes("샤프트") ? 0.18 : 0.42, machMin: part.includes("샤프트") ? 9 : 14, setupMin: 40 } : proc === "sheet" ? { kg: 0.65, machMin: 6, setupMin: 30 } : { kg: part.includes("하우징") ? 0.9 : 0.24, machMin: part.includes("하우징") ? 38 : 16, setupMin: 60 };

const d = (n: number) => ymd(dayOffset(n));
const t = (n: number, hm: string) => `${d(n)} ${hm}`;

export function seedRfqs(): Rfq[] {
  const r = seedRates();
  const q = (x: Omit<Rfq, "quote"> & { lead: number; adj?: Partial<Quote> }): Rfq => {
    const g = { ...guess(x.proc, x.part), ...x.adj };
    const { unit } = unitPrice(r, { ...x, kg: g.kg!, machMin: g.machMin!, setupMin: g.setupMin! });
    const { lead, adj, ...rest } = x;
    return { ...rest, quote: { kg: g.kg!, machMin: g.machMin!, setupMin: g.setupMin!, lead, unit, sentAt: x.at, note: adj?.note } };
  };
  const s = SAMPLES;
  return [
    // 검토 대기
    { id: "Q-1225-04", company: "에이치엠텍", person: "박서준 대리", part: "센서 마운트", file: "sensor_mount_a.step", img: s[0].img, proc: "mill", material: "AL6061", qty: 40, finish: "아노다이징 흑색", due: d(16), note: "M3 탭 6곳, 공차 표시된 구멍만 ±0.02", at: t(0, "09:12"), status: "검토 대기" },
    { id: "Q-1225-03", company: "누리로보틱스", person: "김도현 책임", part: "컨트롤러 하우징", file: "ctrl_housing_r2.step", img: s[2].img, proc: "mill", material: "AL6061", qty: 12, finish: "아노다이징 투명", due: d(20), note: "R2에서 커넥터 홀 위치만 바뀌었습니다.", at: t(0, "08:47"), status: "검토 대기", mine: true },
    { id: "Q-1224-11", company: "대영오토메이션", person: "이하은 주임", part: "가이드 샤프트 Ø16", file: "guide_shaft_16.dwg", img: s[3].img, proc: "lathe", material: "S45C", qty: 120, finish: "열처리", due: d(24), note: "고주파 열처리 HRC 50 이상", at: t(-1, "17:30"), status: "검토 대기" },
    { id: "Q-1224-09", company: "그린셀에너지", person: "정민재 과장", part: "배터리 단자 커버", file: "terminal_cover_1.2t.dxf", img: s[4].img, proc: "sheet", material: "SPCC", qty: 300, finish: "분체도장", due: d(18), note: "색상 RAL 7035", at: t(-1, "15:04"), status: "검토 대기" },
    // 견적 발송
    q({ id: "Q-1224-06", company: "누리로보틱스", person: "김도현 책임", part: "그리퍼 브래킷", file: "gripper_bracket_v3.step", img: s[0].img, proc: "mill", material: "AL7075", qty: 30, finish: "아노다이징 흑색", due: d(14), note: "", at: t(-1, "11:20"), status: "견적 발송", mine: true, lead: 9 }),
    q({ id: "Q-1223-02", company: "에이치엠텍", person: "박서준 대리", part: "모터 플랜지 Ø80", file: "motor_flange_d80.step", img: s[1].img, proc: "lathe", material: "SUS304", qty: 60, finish: "없음", due: d(15), note: "", at: t(-2, "10:05"), status: "견적 발송", lead: 8 }),
    // 발주 (진행 중)
    { ...q({ id: "Q-1218-05", company: "누리로보틱스", person: "김도현 책임", part: "모터 플랜지 Ø62", file: "motor_flange_d62.step", img: s[1].img, proc: "lathe", material: "SUS304", qty: 50, finish: "없음", due: d(3), note: "", at: t(-7, "14:22"), status: "발주", mine: true, lead: 8 }), stage: 3, stageAt: [d(-5), d(-4), d(-1), d(0)] },
    { ...q({ id: "Q-1219-01", company: "대영오토메이션", person: "이하은 주임", part: "리니어 블록", file: "linear_block_b.step", img: s[2].img, proc: "mill", material: "AL6061", qty: 80, finish: "아노다이징 투명", due: d(2), note: "", at: t(-6, "09:40"), status: "발주", lead: 7 }), stage: 1, stageAt: [d(-4), d(-3)] },
    { ...q({ id: "Q-1220-07", company: "솔라웍스", person: "최윤아 사원", part: "인버터 브래킷", file: "inv_bracket_2t.dxf", img: s[4].img, proc: "sheet", material: "SPCC", qty: 200, finish: "분체도장", due: d(6), note: "", at: t(-5, "16:10"), status: "발주", lead: 6 }), stage: 2, stageAt: [d(-3), d(-2), d(-1)] },
    { ...q({ id: "Q-1221-03", company: "누리로보틱스", person: "김도현 책임", part: "구동 샤프트 Ø12", file: "drive_shaft_12.dwg", img: s[3].img, proc: "lathe", material: "S45C", qty: 100, finish: "무전해 니켈", due: d(9), note: "", at: t(-4, "13:55"), status: "발주", mine: true, lead: 9 }), stage: 1, stageAt: [d(-2), d(-1)] },
    { ...q({ id: "Q-1222-08", company: "에이치엠텍", person: "박서준 대리", part: "카메라 브래킷", file: "cam_bracket_v2.step", img: s[0].img, proc: "mill", material: "AL6061", qty: 24, finish: "아노다이징 흑색", due: d(8), note: "", at: t(-3, "10:30"), status: "발주", lead: 7 }), stage: 0, stageAt: [d(0)] },
    // 완료
    { ...q({ id: "Q-1209-02", company: "누리로보틱스", person: "김도현 책임", part: "엔코더 커버", file: "encoder_cover.step", img: s[2].img, proc: "mill", material: "POM", qty: 40, finish: "없음", due: d(-3), note: "", at: t(-16, "11:00"), status: "발주", mine: true, lead: 7 }), stage: 5, stageAt: [d(-13), d(-11), d(-8), d(-6), d(-5)] },
    { ...q({ id: "Q-1211-04", company: "그린셀에너지", person: "정민재 과장", part: "버스바 홀더", file: "busbar_holder.dxf", img: s[4].img, proc: "sheet", material: "SPCC", qty: 150, finish: "분체도장", due: d(-2), note: "", at: t(-14, "15:20"), status: "발주", lead: 7 }), stage: 5, stageAt: [d(-12), d(-10), d(-7), d(-5), d(-3)] },
    { ...q({ id: "Q-1220-02", company: "솔라웍스", person: "최윤아 사원", part: "힌지 핀", file: "hinge_pin_8.dwg", img: s[3].img, proc: "lathe", material: "SUS304", qty: 400, finish: "없음", due: d(12), note: "", at: t(-5, "09:10"), status: "보류", lead: 10, adj: { note: "고객 요청으로 수량 재확인 중" } }) },
  ];
}
