import { dayOffset, ymd } from "../shared/store";
import d1 from "./img/defect1.webp";
import d2 from "./img/defect2.webp";

export const STEPS = ["접수", "원인 분석", "임시 조치", "재발 방지", "고객 회신", "종결"] as const;
export const TYPES = ["찍힘·스크래치", "버(Burr)", "치수 불량", "용접 불량", "이물·오염", "조립 누락"];
export const PARTS: { pno: string; part: string; img: string; customer: string }[] = [
  { pno: "CV-3120", part: "콘솔 커버 (사출)", img: d1, customer: "대원오토" },
  { pno: "HB-0715", part: "히트싱크 블록", img: d2, customer: "그린모빌" },
  { pno: "SB-2210", part: "시트 브래킷", img: d2, customer: "한성시트" },
  { pno: "DT-0904", part: "도어 트림 클립", img: d1, customer: "대원오토" },
];
export const PEOPLE = ["김현수 대리 (품질)", "박지영 과장 (품질)", "이태준 주임 (생산)", "정우성 대리 (생산기술)"];

export type Issue = {
  id: string;
  src: "고객 클레임" | "사내 발견" | "수입 검사";
  pno: string;
  type: string;
  qty: number;
  found: string; // 발견일
  where: string;
  desc: string;
  step: number;
  owner: string;
  due: string; // 고객 회신 기한
  cause?: string;
  contain?: string;
  prevent?: string;
  log: { at: string; text: string }[];
  img: string;
};

const d = (n: number) => ymd(dayOffset(n));
export function seedIssues(): Issue[] {
  const P = Object.fromEntries(PARTS.map((p) => [p.pno, p]));
  const mk = (x: Omit<Issue, "img" | "log"> & { log?: Issue["log"] }): Issue => ({ ...x, img: P[x.pno].img, log: x.log ?? [{ at: x.found, text: `${x.src} 접수 · ${x.qty}개` }] });
  return [
    mk({ id: "NC-1225-02", src: "사내 발견", pno: "CV-3120", type: "찍힘·스크래치", qty: 14, found: d(0), where: "사출 2호기 → 포장 전 검사", desc: "표면 상단 우측에 길이 5~8mm 스크래치. 취출 로봇 그리퍼 접촉 부위로 추정.", step: 0, owner: "김현수 대리 (품질)", due: d(3) }),
    mk({ id: "NC-1224-05", src: "고객 클레임", pno: "HB-0715", type: "버(Burr)", qty: 60, found: d(-1), where: "그린모빌 수입 검사", desc: "핀 측면 모서리 버 잔존으로 조립 시 걸림. 로트 HB-1219-2.", step: 1, owner: "박지영 과장 (품질)", due: d(2), log: [{ at: d(-1), text: "고객 클레임 접수 · 60개" }, { at: d(-1), text: "재고 선별 지시 (창고 1,200개)" }] }),
    mk({ id: "NC-1223-01", src: "고객 클레임", pno: "CV-3120", type: "찍힘·스크래치", qty: 32, found: d(-2), where: "대원오토 조립 라인", desc: "같은 위치 스크래치. 이번 달 같은 품번 세 번째.", step: 2, owner: "김현수 대리 (품질)", due: d(1), cause: "취출 로봇 그리퍼 패드 마모로 금속면이 제품에 닿음", log: [{ at: d(-2), text: "고객 클레임 접수 · 32개" }, { at: d(-1), text: "원인: 그리퍼 패드 마모 확인" }] }),
    mk({ id: "NC-1222-03", src: "수입 검사", pno: "SB-2210", type: "치수 불량", qty: 8, found: d(-3), where: "원소재 수입 검사", desc: "판재 두께 2.3t 규격인데 2.18t 측정 (하한 2.2t).", step: 3, owner: "이태준 주임 (생산)", due: d(4), cause: "소재 공급사 롤링 공정 편차", contain: "해당 코일 전량 반품, 대체 코일 입고", log: [{ at: d(-3), text: "수입 검사 불합격 · 8매" }, { at: d(-2), text: "원인: 공급사 롤링 편차 (공급사 회신)" }, { at: d(-2), text: "임시 조치: 코일 반품" }] }),
    mk({ id: "NC-1219-04", src: "고객 클레임", pno: "DT-0904", type: "조립 누락", qty: 5, found: d(-6), where: "대원오토 출고 검사", desc: "클립 고무 패킹 누락.", step: 4, owner: "정우성 대리 (생산기술)", due: d(0), cause: "수작업 조립 공정에 누락 감지 장치 없음", contain: "출고 대기 재고 전수 검사 (2,400개 중 누락 3개 추가 발견)", prevent: "패킹 유무 비전 센서 설치, 작업 표준서 개정", log: [{ at: d(-6), text: "고객 클레임 접수 · 5개" }, { at: d(-5), text: "원인 분석 완료" }, { at: d(-5), text: "재고 전수 검사" }, { at: d(-2), text: "비전 센서 설치 완료" }] }),
    mk({ id: "NC-1218-02", src: "사내 발견", pno: "HB-0715", type: "버(Burr)", qty: 22, found: d(-7), where: "CNC 3호기 자주 검사", desc: "공구 마모로 버 발생.", step: 3, owner: "정우성 대리 (생산기술)", due: d(2), cause: "엔드밀 교체 주기 초과 (기준 800개 → 실제 1,150개)", contain: "공구 교체, 해당 로트 디버링 재작업" }),
    mk({ id: "NC-1216-01", src: "고객 클레임", pno: "CV-3120", type: "찍힘·스크래치", qty: 18, found: d(-9), where: "대원오토 조립 라인", desc: "상단 우측 스크래치.", step: 5, owner: "김현수 대리 (품질)", due: d(-4), cause: "포장 시 제품끼리 마찰", contain: "칸막이 트레이로 변경", prevent: "포장 표준 개정" }),
    mk({ id: "NC-1211-03", src: "사내 발견", pno: "SB-2210", type: "용접 불량", qty: 11, found: d(-14), where: "용접 1라인", desc: "용접 비드 기공.", step: 5, owner: "이태준 주임 (생산)", due: d(-9), cause: "보호가스 유량 부족", contain: "유량계 교체", prevent: "일일 점검표에 유량 확인 추가" }),
    mk({ id: "NC-1205-01", src: "고객 클레임", pno: "CV-3120", type: "찍힘·스크래치", qty: 25, found: d(-20), where: "대원오토", desc: "스크래치.", step: 5, owner: "김현수 대리 (품질)", due: d(-15), cause: "금형 이젝터 핀 흔적", contain: "금형 연마", prevent: "금형 점검 주기 단축" }),
    mk({ id: "NC-1202-02", src: "수입 검사", pno: "HB-0715", type: "이물·오염", qty: 40, found: d(-23), where: "수입 검사", desc: "알루미늄 소재 표면 유분.", step: 5, owner: "박지영 과장 (품질)", due: d(-18), cause: "공급사 세척 공정 누락", contain: "재세척", prevent: "공급사 성적서에 세척 확인 항목 추가" }),
  ];
}
