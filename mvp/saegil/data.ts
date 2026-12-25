import { dayOffset, rng, ymd } from "../shared/store";

export type Supplier = { id: string; name: string; city: string; items: string[]; contact: string };
export const SUPPLIERS: Supplier[] = [
  { id: "v1", name: "동진정공", city: "화성", items: ["P-31020", "P-31044"], contact: "김태윤 과장" },
  { id: "v2", name: "삼우사출", city: "평택", items: ["P-52110", "P-52118"], contact: "이현주 대리" },
  { id: "v3", name: "한일프레스", city: "아산", items: ["P-20871"], contact: "박정훈 차장" },
  { id: "v4", name: "대명러버", city: "안산", items: ["P-70305", "P-70311"], contact: "최윤서 대리" },
  { id: "v5", name: "성광전장", city: "천안", items: ["P-88012"], contact: "정민호 과장" },
];
export const ME = "v1";

export type Item = { pn: string; name: string; snp: number; unit: number };
export const ITEMS: Item[] = [
  { pn: "P-31020", name: "브레이크 캘리퍼 브래킷", snp: 40, unit: 6820 },
  { pn: "P-31044", name: "너클 암 부시 하우징", snp: 60, unit: 3150 },
  { pn: "P-52110", name: "도어 트림 클립", snp: 500, unit: 92 },
  { pn: "P-52118", name: "콘솔 커버 LH", snp: 24, unit: 4380 },
  { pn: "P-20871", name: "시트 레일 브래킷", snp: 50, unit: 2740 },
  { pn: "P-70305", name: "엔진 마운트 인슐레이터", snp: 20, unit: 11900 },
  { pn: "P-70311", name: "도어 웨더스트립 FR", snp: 30, unit: 5260 },
  { pn: "P-88012", name: "도어 하니스 커넥터", snp: 100, unit: 1870 },
];

export type Po = { id: string; vid: string; pn: string; qty: number; due: string; shipped: number; received: number };
export type Asn = { id: string; po: string; qty: number; boxes: number; lot: string; eta: string; truck: string; status: "출하" | "입고 완료" | "검사 보류" };
export type Claim = { id: string; vid: string; pn: string; date: string; qty: number; defect: string; status: "회신 대기" | "대책 검토" | "종결"; reply?: string };

const d = (n: number) => ymd(dayOffset(n));
export function seedPos(): Po[] {
  const r = rng(77);
  const out: Po[] = [];
  let n = 1;
  for (const v of SUPPLIERS)
    for (const pn of v.items)
      for (const off of [-20, -17, -14, -11, -8, -6, -3, -1, 0, 1, 2, 4, 6]) {
        if (dayOffset(off).getDay() === 0) continue;
        const it = ITEMS.find((i) => i.pn === pn)!;
        const qty = it.snp * (4 + Math.floor(r() * 10));
        const past = off < 0 || (off === 0 && (v.id === "v1" || v.id === "v5"));
        const late = off < 0 && r() < 0.12;
        const received = past && !late ? qty : late ? Math.floor(qty / it.snp / 2) * it.snp : 0;
        out.push({ id: `PO${d(off).slice(2).replace(/-/g, "")}-${String(n++).padStart(3, "0")}`, vid: v.id, pn, qty, due: d(off), shipped: received, received });
      }
  return out;
}
export function seedAsns(pos: Po[]): Asn[] {
  const mine = pos.filter((p) => p.vid === ME && p.due === d(0));
  return [
    ...mine.map((p, i) => ({ id: `ASN-${d(0).slice(5).replace("-", "")}-${i + 1}`, po: p.id, qty: p.qty, boxes: p.qty / ITEMS.find((x) => x.pn === p.pn)!.snp, lot: `L${d(-1).slice(2).replace(/-/g, "")}A`, eta: "10:30", truck: "경기 85바 4021", status: (p.received ? "입고 완료" : "출하") as Asn["status"] })),
    ...pos
      .filter((p) => p.vid === "v2" && p.due === d(0))
      .map((p, i) => ({ id: `ASN-${d(0).slice(5).replace("-", "")}-${4 + i}`, po: p.id, qty: p.qty, boxes: p.qty / ITEMS.find((x) => x.pn === p.pn)!.snp, lot: `L${d(-1).slice(2).replace(/-/g, "")}C`, eta: i ? "15:30" : "14:00", truck: "경기 90아 3308", status: "출하" as Asn["status"] })),
    { id: `ASN-${d(0).slice(5).replace("-", "")}-7`, po: pos.find((p) => p.vid === "v4" && p.due === d(0))!.id, qty: 200, boxes: 10, lot: `L${d(-1).slice(2).replace(/-/g, "")}B`, eta: "13:00", truck: "경기 82사 1177", status: "검사 보류" },
  ];
}
export const seedClaims = (): Claim[] => [
  { id: "CL-1222-01", vid: "v1", pn: "P-31020", date: d(-3), qty: 12, defect: "브래킷 홀 위치 +0.3mm 벗어남 (라인 조립 불가)", status: "회신 대기" },
  { id: "CL-1215-02", vid: "v1", pn: "P-31044", date: d(-10), qty: 40, defect: "표면 녹 발생 (방청유 누락 의심)", status: "대책 검토", reply: "세척 후 방청 공정 순서 변경, 출하 전 육안 검사 추가" },
  { id: "CL-1218-01", vid: "v4", pn: "P-70305", date: d(-7), qty: 6, defect: "고무 경도 기준 미달 (55 → 기준 60±5 하한 근접)", status: "회신 대기" },
  { id: "CL-1203-01", vid: "v2", pn: "P-52110", date: d(-22), qty: 800, defect: "클립 다리 미성형 (쇼트숏)", status: "종결", reply: "금형 게이트 청소 주기 2주 → 1주" },
];
