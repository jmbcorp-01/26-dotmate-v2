// 제때 · 소규모 식품(반찬·소스) 공장의 CCP 기록
// 시드 데이터는 '오늘' 기준으로 만들어져 언제 열어도 하루가 진행 중인 모습입니다.

export type Lang = "ko" | "vi" | "ne" | "en";

export type CcpKind = "wash" | "heat" | "cool" | "metal" | "fridge";

export type Ccp = {
  kind: CcpKind;
  code: string; // 법정 일지의 CCP 번호
  name: string;
  limit: string; // 한계기준 (사람이 읽는 문장)
  unit: string;
  min?: number;
  max?: number;
};

export const CCPS: Record<CcpKind, Ccp> = {
  wash: { kind: "wash", code: "CCP-1B", name: "세척·소독", limit: "유효염소 50~100ppm, 침지 5분 이상", unit: "ppm", min: 50, max: 100 },
  heat: { kind: "heat", code: "CCP-2B", name: "가열", limit: "제품 중심온도 85.0℃ 이상, 1분 이상 유지", unit: "℃", min: 85 },
  cool: { kind: "cool", code: "CCP-3B", name: "냉각", limit: "가열 후 2시간 안에 중심온도 15.0℃ 이하", unit: "℃", max: 15 },
  metal: { kind: "metal", code: "CCP-4P", name: "금속검출", limit: "시편 Fe 2.0mm, SUS 2.5mm 모두 검출", unit: "" },
  fridge: { kind: "fridge", code: "PRP", name: "원료 냉장고", limit: "0~10℃ 유지", unit: "℃", min: 0, max: 10 },
};

export type Worker = { id: string; name: string; lang: Lang; role: string };

export const WORKERS: Worker[] = [
  { id: "w1", name: "박순자", lang: "ko", role: "조리" },
  { id: "w2", name: "응우옌 티 마이", lang: "vi", role: "조리" },
  { id: "w3", name: "타파 수닐", lang: "ne", role: "포장·금속검출" },
  { id: "w4", name: "김영호", lang: "ko", role: "세척" },
  { id: "w5", name: "쩐 반 득", lang: "vi", role: "냉각·포장" },
];
export const MANAGER = "정미경 (품질 담당)";

export const PRODUCTS = ["깻잎조림", "우엉조림", "멸치볶음", "메추리알장조림", "어묵볶음", "연근조림"];

export type Action = "reheat" | "discard" | "hold" | "adjust";

export type Check = {
  id: string;
  kind: CcpKind;
  batch: string; // 배치 번호
  product: string;
  due: number; // 하루 중 분 (예: 8*60+30)
  status: "pending" | "done";
  value?: number;
  pass?: boolean; // 금속검출: 두 시편 모두 검출되면 true
  ok?: boolean; // 한계기준 충족 여부
  at?: number; // 기록한 시각 (분)
  by?: string;
  action?: Action;
  actionNote?: string;
  recheck?: number;
  verified?: boolean; // 품질 담당 확인
};

export const nowMin = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};
// 근무 시간(08:00~18:00) 밖에 열어도 하루가 진행 중인 모습이 되도록 화면 기준 시각을 잡습니다.
export const virtualNow = () => {
  const real = nowMin();
  return real < 9 * 60 + 40 || real > 17 * 60 ? 13 * 60 + 47 : real;
};
export const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export function judge(kind: CcpKind, v: number) {
  const c = CCPS[kind];
  if (c.min != null && v < c.min) return false;
  if (c.max != null && v > c.max) return false;
  return true;
}

// 오늘 하루 점검 일정: 배치 6개 × (세척, 가열, 냉각) + 금속검출 2시간마다 + 냉장고 4시간마다
export function seedChecks(): Check[] {
  const now = virtualNow();
  const out: Check[] = [];
  const starts = [8 * 60, 9 * 60 + 10, 10 * 60 + 20, 12 * 60 + 40, 13 * 60 + 50, 15 * 60];
  starts.forEach((s, i) => {
    const batch = `B${String(i + 1).padStart(2, "0")}`;
    const product = PRODUCTS[i];
    out.push({ id: `${batch}-wash`, kind: "wash", batch, product, due: s, status: "pending" });
    out.push({ id: `${batch}-heat`, kind: "heat", batch, product, due: s + (i === 3 ? 66 : 55), status: "pending" });
    out.push({ id: `${batch}-cool`, kind: "cool", batch, product, due: s + 165, status: "pending" });
  });
  for (let t = 9 * 60; t <= 17 * 60; t += 120)
    out.push({ id: `M-${t}`, kind: "metal", batch: "포장실", product: "금속검출기 1호", due: t, status: "pending" });
  for (const t of [8 * 60 + 5, 12 * 60 + 5, 16 * 60 + 5])
    out.push({ id: `F-${t}`, kind: "fridge", batch: "원료실", product: "냉장고 A", due: t, status: "pending" });

  const val: Record<CcpKind, number[]> = {
    wash: [72, 81, 68, 77, 85, 74],
    heat: [87.4, 88.1, 86.9, 89.0, 87.6, 88.3],
    cool: [11.2, 9.8, 12.6, 10.4, 13.1, 9.9],
    metal: [],
    fridge: [3.4, 4.1, 3.8],
  };
  const who: Record<CcpKind, string> = { wash: "w4", heat: "w2", cool: "w5", metal: "w3", fridge: "w1" };
  const idx: Record<string, number> = {};
  out.sort((a, b) => a.due - b.due);
  for (const c of out) {
    if (c.due > now - 4) continue;
    const i = (idx[c.kind] = (idx[c.kind] ?? -1) + 1);
    const late = c.kind === "metal" && c.due === 13 * 60 ? 26 : c.id === "B02-cool" ? 18 : 0;
    c.status = "done";
    c.at = c.due + 1 + (i % 3) + late;
    c.by = who[c.kind];
    if (c.kind === "metal") c.pass = true;
    else c.value = val[c.kind][i % val[c.kind].length];
    c.ok = c.kind === "metal" ? true : judge(c.kind, c.value!);
  }
  // 오늘 있었던 이탈 1건: B03 가열 첫 측정 83.6℃ → 재가열 후 86.8℃
  const dev = out.find((c) => c.id === "B03-heat");
  if (dev && dev.status === "done") {
    dev.value = 83.6;
    dev.ok = false;
    dev.action = "reheat";
    dev.actionNote = "솥 화력 올려 6분 추가 가열";
    dev.recheck = 86.8;
    dev.verified = false;
  }
  return out;
}

// 지난 28일 기록에서 뽑은 요약 (분석 화면용)
export const WEEKDAY_FIRST_HEAT = [
  { d: "월", v: 85.6, n: 4, dev: 2 },
  { d: "화", v: 87.2, n: 4, dev: 0 },
  { d: "수", v: 87.5, n: 4, dev: 0 },
  { d: "목", v: 87.0, n: 4, dev: 0 },
  { d: "금", v: 87.3, n: 4, dev: 0 },
];
export const LATE_BY_HOUR = [
  { h: "09", late: 1, n: 20 },
  { h: "11", late: 2, n: 20 },
  { h: "13", late: 11, n: 20 },
  { h: "15", late: 2, n: 20 },
  { h: "17", late: 3, n: 20 },
];

export const fmtV = (k: CcpKind, v: number, unit = true) => (k === "wash" ? String(Math.round(v)) : v.toFixed(1)) + (unit ? CCPS[k].unit : "");
