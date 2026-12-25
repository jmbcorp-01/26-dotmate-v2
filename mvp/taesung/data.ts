import { dayOffset, rng, ymd } from "../shared/store";

export type CheckItem = { id: string; label: string; unit?: string; min?: number; max?: number };
const CL: Record<string, CheckItem[]> = {
  press: [
    { id: "oil", label: "유압 작동유 레벨", unit: "", min: undefined },
    { id: "pres", label: "유압 압력", unit: "MPa", min: 18, max: 22 },
    { id: "leak", label: "배관 누유 없음" },
    { id: "safety", label: "광전 안전장치 작동" },
    { id: "noise", label: "이상 소음·진동 없음" },
  ],
  cnc: [
    { id: "cool", label: "절삭유 농도", unit: "%", min: 5, max: 8 },
    { id: "lube", label: "습동유 보충 상태" },
    { id: "chip", label: "칩 컨베이어 작동" },
    { id: "air", label: "공압", unit: "MPa", min: 0.5, max: 0.7 },
    { id: "door", label: "도어 인터록 작동" },
  ],
  weld: [
    { id: "gas", label: "보호가스 유량", unit: "L/min", min: 15, max: 20 },
    { id: "tip", label: "팁 마모 상태" },
    { id: "cable", label: "케이블 피복 손상 없음" },
    { id: "fan", label: "흄 집진기 작동" },
  ],
  comp: [
    { id: "pres", label: "토출 압력", unit: "bar", min: 7, max: 8.5 },
    { id: "temp", label: "토출 온도", unit: "℃", min: 70, max: 95 },
    { id: "drain", label: "드레인 배출" },
    { id: "filter", label: "흡입 필터 막힘 없음" },
  ],
};

export type Equip = { id: string; name: string; type: keyof typeof CL; loc: string; maker: string; year: number; status: "정상" | "고장" | "점검 필요" };
export const EQUIPS: Equip[] = [
  { id: "PR-01", name: "유압 프레스 200T", type: "press", loc: "A동 1라인", maker: "한국유압", year: 2016, status: "정상" },
  { id: "PR-02", name: "유압 프레스 300T", type: "press", loc: "A동 1라인", maker: "한국유압", year: 2019, status: "고장" },
  { id: "PR-03", name: "크랭크 프레스 110T", type: "press", loc: "A동 2라인", maker: "동진기계", year: 2012, status: "정상" },
  { id: "MC-01", name: "머시닝센터 VX-500", type: "cnc", loc: "B동 가공실", maker: "대성정밀기계", year: 2020, status: "정상" },
  { id: "MC-02", name: "머시닝센터 VX-500", type: "cnc", loc: "B동 가공실", maker: "대성정밀기계", year: 2020, status: "정상" },
  { id: "MC-03", name: "CNC 선반 L-250", type: "cnc", loc: "B동 가공실", maker: "대성정밀기계", year: 2017, status: "점검 필요" },
  { id: "WD-01", name: "CO2 용접기 1", type: "weld", loc: "C동 용접장", maker: "선진용접", year: 2018, status: "정상" },
  { id: "WD-02", name: "로봇 용접 셀", type: "weld", loc: "C동 용접장", maker: "선진용접", year: 2021, status: "정상" },
  { id: "CP-01", name: "공기압축기 50HP", type: "comp", loc: "유틸리티실", maker: "에어텍", year: 2015, status: "정상" },
];
export const checklistOf = (e: Equip) => CL[e.type];

export type Check = { eid: string; date: string; by: string; ok: boolean; note?: string };
export type Repair = { id: string; eid: string; at: string; symptom: string; reporter: string; tech?: string; status: "신고" | "수리 중" | "완료"; cause?: string; parts?: { pid: string; qty: number }[]; downMin?: number; done?: string };
export type Part = { id: string; name: string; spec: string; stock: number; min: number; for: string };

export const PARTS: Part[] = [
  { id: "SEAL-P", name: "유압 실린더 패킹 세트", spec: "Ø80", stock: 1, min: 2, for: "프레스" },
  { id: "HOSE-H", name: "고압 유압 호스", spec: "1/2\" 1.2m", stock: 4, min: 2, for: "프레스" },
  { id: "FLT-O", name: "작동유 리턴 필터", spec: "10μm", stock: 6, min: 4, for: "프레스" },
  { id: "TIP-W", name: "용접 팁", spec: "1.2mm", stock: 120, min: 100, for: "용접" },
  { id: "BLT-C", name: "칩 컨베이어 벨트", spec: "W300", stock: 0, min: 1, for: "CNC" },
  { id: "FLT-A", name: "압축기 흡입 필터", spec: "50HP용", stock: 3, min: 2, for: "압축기" },
  { id: "SNS-L", name: "광전 안전센서", spec: "24V", stock: 2, min: 1, for: "프레스" },
];

const d = (n: number) => ymd(dayOffset(n));
const WHO = ["최성민", "윤태호", "강지훈"];
export function seedChecks(): Check[] {
  const r = rng(9);
  const out: Check[] = [];
  for (let k = -20; k <= -1; k++) {
    const dt = dayOffset(k);
    if (dt.getDay() === 0) continue;
    for (const e of EQUIPS) if (r() > 0.1) out.push({ eid: e.id, date: d(k), by: WHO[Math.floor(r() * 3)], ok: r() > 0.06 });
  }
  // 오늘 일부 완료
  for (const id of ["PR-01", "PR-03", "MC-01", "WD-01"]) out.push({ eid: id, date: d(0), by: "최성민", ok: true });
  return out;
}

export function seedRepairs(): Repair[] {
  return [
    { id: "RP-1225-01", eid: "PR-02", at: `${d(0)} 08:42`, symptom: "램 하강 속도 느려지고 실린더 쪽에서 누유", reporter: "김민석 (프레스 2반)", tech: "윤태호", status: "수리 중", cause: "실린더 패킹 마모" },
    { id: "RP-1224-02", eid: "MC-03", at: `${d(-1)} 15:20`, symptom: "칩 컨베이어 벨트 찢어짐, 칩 걸림 반복", reporter: "이도현 (가공)", status: "신고" },
    { id: "RP-1222-01", eid: "WD-02", at: `${d(-3)} 10:05`, symptom: "로봇 원점 복귀 에러 E-204", reporter: "박성호 (용접)", tech: "강지훈", status: "완료", cause: "엔코더 케이블 커넥터 접촉 불량", parts: [], downMin: 95, done: `${d(-3)} 11:40` },
    { id: "RP-1218-03", eid: "PR-01", at: `${d(-7)} 13:10`, symptom: "광전 안전장치 오작동으로 수시 정지", reporter: "정재훈 (프레스 1반)", tech: "윤태호", status: "완료", cause: "센서 렌즈 오염 + 센서 노후", parts: [{ pid: "SNS-L", qty: 1 }], downMin: 70, done: `${d(-7)} 14:20` },
    { id: "RP-1215-01", eid: "CP-01", at: `${d(-10)} 07:50`, symptom: "토출 온도 102℃ 경보", reporter: "최성민 (설비)", tech: "최성민", status: "완료", cause: "흡입 필터 막힘", parts: [{ pid: "FLT-A", qty: 1 }], downMin: 40, done: `${d(-10)} 08:30` },
    { id: "RP-1209-02", eid: "PR-02", at: `${d(-16)} 16:30`, symptom: "유압 호스 연결부 누유", reporter: "김민석 (프레스 2반)", tech: "윤태호", status: "완료", cause: "호스 피팅 풀림·호스 노화", parts: [{ pid: "HOSE-H", qty: 1 }], downMin: 120, done: `${d(-16)} 18:30` },
    { id: "RP-1203-01", eid: "MC-01", at: `${d(-22)} 09:15`, symptom: "주축 이상 소음", reporter: "이도현 (가공)", tech: "강지훈", status: "완료", cause: "주축 벨트 장력 부족", parts: [], downMin: 55, done: `${d(-22)} 10:10` },
  ];
}
