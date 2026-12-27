import { dayOffset, ymd } from "../shared/store";
import w1 from "./img/w1.webp";
import w2 from "./img/w2.webp";
import w3 from "./img/w3.webp";
import w4 from "./img/w4.webp";
import a2 from "../shared/art/a2.webp";
import a8 from "../shared/art/a8.webp";
import a5 from "../shared/art/a5.webp";
import a12 from "../shared/art/a12.webp";

const d = (n: number) => ymd(dayOffset(n));
export const SHOW = { title: "결, 겹", artist: "정윤오", from: d(-17), to: d(25), text: "정윤오는 같은 동작을 수천 번 되풀이해 화면에 시간을 쌓는다. 연필 선을 긋고, 한지를 붙이고, 물감을 얇게 덮는 일을 하루 여덟 시간씩 반복한 결과물은 멀리서는 고요한 색면으로, 가까이서는 손의 흔적으로 보인다. 이번 전시는 2024년부터 올해까지의 근작 여섯 점을 소개한다." };

export type Art = {
  id: string;
  title: string;
  artist: string;
  year: number;
  medium: string;
  size: string;
  price: number;
  img: string;
  show: boolean; // 이번 전시 출품
  status: "판매 가능" | "홀드" | "판매" | "작가 반환";
  location: string;
  history: string[];
  consign: number; // 작가 몫 비율
};
export const ARTS: Art[] = [
  { id: "JY-24-03", title: "결 24-03", artist: "정윤오", year: 2024, medium: "캔버스에 유채, 연필", size: "130.3×97cm", price: 18000000, img: w1, show: true, status: "판매", location: "전시장 1", history: ["2024 개인전 «선의 시간», 대구", "2025 아트부산 출품"], consign: 50 },
  { id: "JY-25-11", title: "밤의 바닥", artist: "정윤오", year: 2025, medium: "캔버스에 아크릴", size: "116.8×116.8cm", price: 15000000, img: w2, show: true, status: "홀드", location: "전시장 2", history: [], consign: 50 },
  { id: "JY-25-14", title: "겹 25-14", artist: "정윤오", year: 2025, medium: "캔버스에 한지, 혼합재료", size: "100×100cm", price: 12000000, img: w3, show: true, status: "판매 가능", location: "전시장 3", history: ["2025 단체전 «종이의 무게», 서울"], consign: 50 },
  { id: "JY-26-02", title: "해 질 녘의 면", artist: "정윤오", year: 2026, medium: "캔버스에 유채", size: "90.9×72.7cm", price: 8500000, img: w4, show: true, status: "판매 가능", location: "전시장 4", history: [], consign: 50 },
  { id: "JY-26-05", title: "한 줄", artist: "정윤오", year: 2026, medium: "리넨에 아크릴", size: "72.7×60.6cm", price: 6000000, img: a2, show: true, status: "판매", location: "전시장 5", history: [], consign: 50 },
  { id: "JY-26-07", title: "흰 바람", artist: "정윤오", year: 2026, medium: "캔버스에 유채", size: "80.3×80.3cm", price: 9000000, img: a8, show: true, status: "판매 가능", location: "전시장 6", history: [], consign: 50 },
  { id: "KH-23-01", title: "획 No.12", artist: "고하윤", year: 2023, medium: "한지에 먹", size: "97×130.3cm", price: 7000000, img: a5, show: false, status: "판매 가능", location: "수장고 B-2", history: ["2023 개인전 «획», 소연"], consign: 50 },
  { id: "MS-22-04", title: "나이테", artist: "민세아", year: 2022, medium: "캔버스에 혼합재료", size: "100×100cm", price: 11000000, img: a12, show: false, status: "작가 반환", location: "작가 작업실", history: ["2022 개인전 «둥근 시간», 소연"], consign: 50 },
];

export type Collector = { id: string; name: string; tag: string; phone: string; interest: string[]; bought: number; total: number; last?: string };
export const COLLECTORS: Collector[] = [
  { id: "k1", name: "이현석", tag: "단색화 위주 수집", phone: "010-****-2281", interest: ["정윤오", "고하윤"], bought: 4, total: 46000000, last: d(-9) },
  { id: "k2", name: "박소민", tag: "첫 구매 고객", phone: "010-****-7720", interest: ["정윤오"], bought: 1, total: 6000000, last: d(-12) },
  { id: "k3", name: "(주)도원건축 대표실", tag: "법인 · 사옥 로비", phone: "02-****-4410", interest: ["대형 회화"], bought: 2, total: 31000000, last: "2026-05-20" },
  { id: "k4", name: "최지안", tag: "30대 · 인스타그램 유입", phone: "010-****-0912", interest: ["정윤오", "민세아"], bought: 0, total: 0 },
  { id: "k5", name: "윤재민", tag: "아트페어에서 만남", phone: "010-****-3365", interest: ["고하윤"], bought: 1, total: 7500000, last: "2025-09-07" },
];

export type Inquiry = { id: string; at: string; art: string; who: string; kind: "가격·상태 문의" | "홀드 요청" | "구매 확정"; msg: string; status: "새 문의" | "답변함" | "홀드 중" | "판매" | "종료"; holdUntil?: string };
export const seedInquiries = (): Inquiry[] => [
  { id: "Q-1227-01", at: `${d(0)} 09:40`, art: "JY-25-14", who: "k4", kind: "가격·상태 문의", msg: "실제 색감이 화면보다 노란 편인가요? 액자 포함 가격인지도 궁금합니다.", status: "새 문의" },
  { id: "Q-1226-03", at: `${d(-1)} 21:15`, art: "JY-26-07", who: "k3", kind: "홀드 요청", msg: "로비 벽 실측 후 결정하려고 합니다. 이틀만 잡아 주실 수 있을까요?", status: "새 문의" },
  { id: "Q-1226-01", at: `${d(-1)} 11:02`, art: "JY-25-11", who: "k1", kind: "홀드 요청", msg: "주말에 직접 보고 결정하겠습니다.", status: "홀드 중", holdUntil: `${d(1)} 11:00` },
  { id: "Q-1222-02", at: `${d(-5)} 15:30`, art: "JY-26-02", who: "k5", kind: "가격·상태 문의", msg: "분할 결제가 가능한지요.", status: "답변함" },
  { id: "Q-1218-01", at: `${d(-9)} 13:10`, art: "JY-24-03", who: "k1", kind: "구매 확정", msg: "", status: "판매" },
  { id: "Q-1215-02", at: `${d(-12)} 18:44`, art: "JY-26-05", who: "k2", kind: "구매 확정", msg: "", status: "판매" },
];

export type Sale = { id: string; art: string; who: string; date: string; price: number; paid: "계약금" | "완납"; cert: boolean; artistPaid: boolean };
export const seedSales = (): Sale[] => [
  { id: "S-2612-04", art: "JY-24-03", who: "k1", date: d(-9), price: 18000000, paid: "완납", cert: true, artistPaid: false },
  { id: "S-2612-03", art: "JY-26-05", who: "k2", date: d(-12), price: 6000000, paid: "계약금", cert: false, artistPaid: false },
];
