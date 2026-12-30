// 치수 · 소량 다품종 CNC 가공 공장 (장비 12대, 작업자 9명)
// 장비 앞 태블릿에서 누른 상태 변경이 곧 작업일보이고, 실제 가공시간이 다음 견적의 근거가 됩니다.

export type State = "run" | "setup" | "tool" | "wait" | "inspect" | "stop" | "idle";

export const STATES: Record<State, { label: string; short: string; color: string }> = {
  run: { label: "가공 중", short: "가공", color: "#3ccf91" },
  setup: { label: "셋업", short: "셋업", color: "#ff6a2b" },
  tool: { label: "공구 교환", short: "공구", color: "#f2b84b" },
  inspect: { label: "검사", short: "검사", color: "#8ab4ff" },
  wait: { label: "자재 대기", short: "자재", color: "#b48cff" },
  stop: { label: "고장·정지", short: "정지", color: "#ff4d4d" },
  idle: { label: "작업 없음", short: "없음", color: "#4a4f55" },
};

export type Part = {
  id: string;
  name: string;
  dwg: string; // 도면번호
  material: string;
  size: string;
  img?: string;
};

export type Job = {
  id: string; // 작업지시 번호
  customer: string;
  part: Part;
  qty: number;
  done: number;
  op: string; // 공정
  due: number; // 납기까지 남은 일수
  estSetup: number; // 견적 셋업(분)
  estCycle: number; // 견적 개당 가공(분)
  actSetup: number; // 실제 셋업(분)
  actCycle: number; // 실제 개당 가공(분), 지금까지 평균
};

export type Machine = {
  id: string;
  kind: string;
  op: string; // 작업자
  state: State;
  since: number; // 현재 상태 시작 후 경과(분)
  job?: string;
  note?: string;
};

export const PARTS: Record<string, Part> = {
  flange: { id: "flange", name: "진공 챔버 플랜지", dwg: "VF-120-03 rev.C", material: "AL6061-T6", size: "Ø120 × 18t", img: "flange" },
  bracket: { id: "bracket", name: "센서 브래킷 L형", dwg: "SB-L88-01 rev.A", material: "SUS304", size: "88 × 64 × 40", img: "bracket" },
  shaft: { id: "shaft", name: "구동축 (키홈)", dwg: "DS-32-410 rev.B", material: "S45C", size: "Ø32 × 410L", img: "shaft" },
  cover: { id: "cover", name: "엔코더 커버", dwg: "EC-55-02", material: "AL6061-T6", size: "55 × 55 × 22" },
  block: { id: "block", name: "매니폴드 블록", dwg: "MB-4P-07 rev.D", material: "AL7075", size: "90 × 70 × 45" },
  pin: { id: "pin", name: "위치 결정 핀", dwg: "LP-08-30", material: "SKD11", size: "Ø8 × 30L" },
  plate: { id: "plate", name: "베이스 플레이트", dwg: "BP-300-11", material: "SS400", size: "300 × 220 × 20t" },
  housing: { id: "housing", name: "베어링 하우징", dwg: "BH-62-05 rev.B", material: "SUS303", size: "Ø72 × 38" },
};

export const JOBS: Job[] = [
  { id: "WO-1230-04", customer: "반도체장비 A사", part: PARTS.flange, qty: 60, done: 34, op: "MCT 2차", due: 2, estSetup: 40, estCycle: 6.0, actSetup: 72, actCycle: 7.4 },
  { id: "WO-1229-11", customer: "로봇 C사", part: PARTS.bracket, qty: 120, done: 88, op: "MCT 1차", due: 3, estSetup: 30, estCycle: 4.5, actSetup: 34, actCycle: 4.6 },
  { id: "WO-1228-02", customer: "자동차부품 D사", part: PARTS.shaft, qty: 40, done: 6, op: "CNC 선반", due: 1, estSetup: 35, estCycle: 9.0, actSetup: 41, actCycle: 11.8 },
  { id: "WO-1230-07", customer: "의료기기 B사", part: PARTS.cover, qty: 200, done: 0, op: "MCT 1차", due: 6, estSetup: 25, estCycle: 3.2, actSetup: 18, actCycle: 0 },
  { id: "WO-1227-09", customer: "유압기기 E사", part: PARTS.block, qty: 24, done: 20, op: "5축", due: 0, estSetup: 60, estCycle: 28, actSetup: 95, actCycle: 31.5 },
  { id: "WO-1229-03", customer: "반도체장비 A사", part: PARTS.pin, qty: 500, done: 410, op: "CNC 선반", due: 4, estSetup: 20, estCycle: 0.9, actSetup: 22, actCycle: 0.85 },
  { id: "WO-1226-15", customer: "로봇 C사", part: PARTS.plate, qty: 16, done: 9, op: "MCT 1차", due: 2, estSetup: 45, estCycle: 22, actSetup: 50, actCycle: 21 },
  { id: "WO-1230-01", customer: "의료기기 B사", part: PARTS.housing, qty: 80, done: 26, op: "복합 선반", due: 5, estSetup: 50, estCycle: 8.5, actSetup: 55, actCycle: 8.9 },
];

export const MACHINES: Machine[] = [
  { id: "L-01", kind: "CNC 선반", op: "이정훈", state: "run", since: 46, job: "WO-1228-02" },
  { id: "L-02", kind: "CNC 선반", op: "아지즈", state: "run", since: 112, job: "WO-1229-03" },
  { id: "L-03", kind: "복합 선반", op: "최민석", state: "inspect", since: 9, job: "WO-1230-01" },
  { id: "M-01", kind: "머시닝센터", op: "박용수", state: "run", since: 38, job: "WO-1229-11" },
  { id: "M-02", kind: "머시닝센터", op: "김태윤", state: "setup", since: 52, job: "WO-1230-07", note: "지그 수정 중" },
  { id: "M-03", kind: "머시닝센터", op: "박용수", state: "run", since: 21, job: "WO-1226-15" },
  { id: "M-04", kind: "머시닝센터", op: "라흐마트", state: "run", since: 64, job: "WO-1230-04" },
  { id: "M-05", kind: "머시닝센터", op: "김태윤", state: "wait", since: 35, note: "SUS304 판재 입고 대기 (14시 예정)" },
  { id: "M-06", kind: "머시닝센터", op: "-", state: "stop", since: 140, note: "스핀들 이음 · AS 접수 (내일 오전 방문)" },
  { id: "F-01", kind: "5축 가공기", op: "정광호", state: "tool", since: 6, job: "WO-1227-09" },
  { id: "M-07", kind: "머시닝센터", op: "아지즈", state: "idle", since: 18 },
  { id: "G-01", kind: "평면 연삭기", op: "최민석", state: "run", since: 15, note: "핀 외경 연삭 (WO-1229-03 후공정)" },
];

export const jobOf = (id?: string) => JOBS.find((j) => j.id === id);

// 오늘 이 작업의 상태 흐름 (작업 기록 화면용, 분 단위 구간)
export const TODAY_SEGMENTS: Record<string, { s: State; m: number }[]> = {
  "WO-1230-04": [
    { s: "setup", m: 72 },
    { s: "run", m: 58 },
    { s: "inspect", m: 12 },
    { s: "run", m: 96 },
    { s: "tool", m: 9 },
    { s: "run", m: 41 },
    { s: "wait", m: 14 },
    { s: "run", m: 64 },
  ],
};

// 지난 6개월 실제 기록 (견적 근거 화면용)
export type Past = {
  id: string;
  date: string;
  customer: string;
  name: string;
  material: string;
  size: string;
  op: string;
  qty: number;
  estSetup: number;
  estCycle: number;
  actSetup: number;
  actCycle: number;
  price: number; // 개당 받은 단가
  why: string[]; // 비슷하다고 본 이유
};

export const PAST: Past[] = [
  { id: "WO-1230-04", date: "진행 중", customer: "반도체장비 A사", name: "진공 챔버 플랜지", material: "AL6061-T6", size: "Ø120 × 18t", op: "선반 + MCT", qty: 60, estSetup: 40, estCycle: 6.0, actSetup: 72, actCycle: 7.4, price: 17000, why: ["소재 같음", "지름 차이 0%", "공정 같음"] },
  { id: "WO-1104-08", date: "11.04", customer: "반도체장비 A사", name: "챔버 플랜지 (구형)", material: "AL6061-T6", size: "Ø110 × 16t", op: "선반 + MCT", qty: 80, estSetup: 40, estCycle: 5.5, actSetup: 66, actCycle: 6.9, price: 15500, why: ["소재 같음", "지름 차이 8%", "공정 같음"] },
  { id: "WO-0918-02", date: "09.18", customer: "진공기기 F사", name: "KF 플랜지 어댑터", material: "AL6061-T6", size: "Ø130 × 20t", op: "선반 + MCT", qty: 40, estSetup: 45, estCycle: 6.5, actSetup: 70, actCycle: 7.8, price: 19500, why: ["소재 같음", "지름 차이 8%", "볼트 구멍 수 같음"] },
  { id: "WO-1021-05", date: "10.21", customer: "의료기기 B사", name: "회전 플랜지", material: "AL6061-T6", size: "Ø100 × 15t", op: "선반 + MCT", qty: 150, estSetup: 35, estCycle: 5.0, actSetup: 48, actCycle: 5.6, price: 13000, why: ["소재 같음", "지름 차이 17%", "공정 같음"] },
  { id: "WO-0802-11", date: "08.02", customer: "반도체장비 A사", name: "뷰포트 플랜지", material: "SUS304", size: "Ø120 × 18t", op: "선반 + MCT", qty: 30, estSetup: 50, estCycle: 9.0, actSetup: 81, actCycle: 11.2, price: 31000, why: ["크기 같음", "공정 같음", "소재 다름 (SUS)"] },
];

export const RATE = 52000; // 장비 시간당 가공비 (원)
export const MARGIN = 0.3; // 관리비·이윤

export const LOSSES = [
  { id: "WO-1227-09", name: "매니폴드 블록", over: 38, reason: "5축 셋업이 견적의 1.6배" },
  { id: "WO-1230-04", name: "진공 챔버 플랜지", over: 27, reason: "셋업 72분 (견적 40분)" },
  { id: "WO-1228-02", name: "구동축 (키홈)", over: 31, reason: "키홈 가공 사이클 +2.8분" },
  { id: "WO-1104-08", name: "챔버 플랜지 (구형)", over: 29, reason: "셋업 66분 (견적 40분)" },
  { id: "WO-0802-11", name: "뷰포트 플랜지", over: 25, reason: "SUS 공구 마모로 교환 잦음" },
];
