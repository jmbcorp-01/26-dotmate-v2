import { dayOffset, ymd } from "../shared/store";

export type Tech = { id: string; name: string; area: string; skills: string[]; phone: string };
export const TECHS: Tech[] = [
  { id: "t1", name: "정해준", area: "서울 서북", skills: ["식기세척기", "제빙기"], phone: "010-4120-3381" },
  { id: "t2", name: "오민규", area: "서울 동남", skills: ["커피머신", "제빙기"], phone: "010-2287-5512" },
  { id: "t3", name: "한상철", area: "고양·파주", skills: ["식기세척기", "냉장·냉동고"], phone: "010-9021-7740" },
  { id: "t4", name: "서지원", area: "서울 도심", skills: ["커피머신", "식기세척기"], phone: "010-6634-1209" },
];

export type Machine = { sn: string; model: string; kind: string; site: string; installed: string; warrantyTo: string };
export type Site = { id: string; name: string; addr: string; area: string; contact: string };
export const SITES: Site[] = [
  { id: "s1", name: "모란 브런치 연남점", addr: "서울 마포구 동교로 38길", area: "서울 서북", contact: "윤가영 점장" },
  { id: "s2", name: "온더그린 카페 성수", addr: "서울 성동구 연무장길", area: "서울 동남", contact: "김도윤 매니저" },
  { id: "s3", name: "킨텍스 구내식당", addr: "고양시 일산서구 킨텍스로", area: "고양·파주", contact: "문지영 영양사" },
  { id: "s4", name: "을지로 한식당 다솜", addr: "서울 중구 을지로 15길", area: "서울 도심", contact: "강민철 사장" },
  { id: "s5", name: "파주 출판단지 사내식당", addr: "파주시 회동길", area: "고양·파주", contact: "이수진 과장" },
  { id: "s6", name: "잠실 베이커리 하루", addr: "서울 송파구 백제고분로", area: "서울 동남", contact: "박하루 대표" },
];
const d = (n: number) => ymd(dayOffset(n));
export const MACHINES: Machine[] = [
  { sn: "DW-80H-22741", model: "도어형 식기세척기 DW-80H", kind: "식기세척기", site: "s1", installed: d(-420), warrantyTo: d(310) },
  { sn: "IM-120-11902", model: "공랭식 제빙기 IM-120", kind: "제빙기", site: "s1", installed: d(-700), warrantyTo: d(-335) },
  { sn: "CM-2G-30418", model: "2그룹 에스프레소 머신 CM-2G", kind: "커피머신", site: "s2", installed: d(-250), warrantyTo: d(480) },
  { sn: "IM-80-12177", model: "공랭식 제빙기 IM-80", kind: "제빙기", site: "s2", installed: d(-250), warrantyTo: d(480) },
  { sn: "DW-RK-40021", model: "랙 컨베이어 식기세척기 DW-RK", kind: "식기세척기", site: "s3", installed: d(-900), warrantyTo: d(-170) },
  { sn: "RF-45-55120", model: "45박스 냉장고 RF-45", kind: "냉장·냉동고", site: "s3", installed: d(-900), warrantyTo: d(-170) },
  { sn: "DW-60U-21880", model: "언더카운터 식기세척기 DW-60U", kind: "식기세척기", site: "s4", installed: d(-130), warrantyTo: d(600) },
  { sn: "DW-RK-40388", model: "랙 컨베이어 식기세척기 DW-RK", kind: "식기세척기", site: "s5", installed: d(-510), warrantyTo: d(220) },
  { sn: "CM-3G-30777", model: "3그룹 에스프레소 머신 CM-3G", kind: "커피머신", site: "s6", installed: d(-60), warrantyTo: d(670) },
];
export const MY_SITE = "s1";

export type Ticket = {
  id: string;
  sn: string;
  symptom: string;
  tags: string[];
  at: string; // 접수 시각
  prefer: string; // 희망 시간대
  status: "접수" | "배정" | "방문 중" | "완료";
  tech?: string;
  slot?: { date: string; start: number; len: number }; // 시 단위
  report?: { cause: string; work: string; parts: string; cost: number };
  urgent?: boolean;
};

export function seedTickets(): Ticket[] {
  return [
    { id: "AS-1225-07", sn: "IM-120-11902", symptom: "얼음이 반만 나오고 물이 흘러넘쳐요", tags: ["얼음 안 나옴", "누수"], at: `${d(0)} 09:10`, prefer: "오늘 오후", status: "배정", tech: "t1", slot: { date: d(0), start: 15, len: 1.5 } },
    { id: "AS-1225-06", sn: "CM-3G-30777", symptom: "2번 그룹 추출 압력이 안 올라감", tags: ["압력 이상"], at: `${d(0)} 08:52`, prefer: "오늘 오전", status: "방문 중", tech: "t2", slot: { date: d(0), start: 10, len: 1.5 }, urgent: true },
    { id: "AS-1225-05", sn: "DW-RK-40388", symptom: "헹굼 온도 60도에서 안 올라감", tags: ["온도 이상"], at: `${d(0)} 08:30`, prefer: "오늘 오후", status: "접수", urgent: true },
    { id: "AS-1225-04", sn: "RF-45-55120", symptom: "냉장 온도 9도까지 올라감", tags: ["온도 이상"], at: `${d(0)} 07:58`, prefer: "가능한 빨리", status: "접수", urgent: true },
    { id: "AS-1225-03", sn: "DW-60U-21880", symptom: "세제 자동 투입이 안 되는 것 같아요", tags: ["세제·린스"], at: `${d(0)} 07:40`, prefer: "내일 오전", status: "접수" },
    { id: "AS-1224-09", sn: "CM-2G-30418", symptom: "스팀 노즐에서 물만 나옴", tags: ["스팀"], at: `${d(-1)} 17:20`, prefer: "오늘 오전", status: "배정", tech: "t2", slot: { date: d(0), start: 13, len: 1 } },
    { id: "AS-1224-08", sn: "DW-RK-40021", symptom: "컨베이어 멈춤 에러 E3", tags: ["에러 코드"], at: `${d(-1)} 16:05`, prefer: "오늘 오전", status: "완료", tech: "t3", slot: { date: d(0), start: 9, len: 1.5 }, report: { cause: "컨베이어 구동 체인 이탈", work: "체인 재장착, 텐셔너 조정", parts: "없음", cost: 55000 } },
    { id: "AS-1224-04", sn: "DW-80H-22741", symptom: "세척 후 그릇에 얼룩", tags: ["세척 불량"], at: `${d(-1)} 11:00`, prefer: "오늘 오후", status: "배정", tech: "t1", slot: { date: d(0), start: 11, len: 1 } },
    { id: "AS-1220-02", sn: "DW-80H-22741", symptom: "배수가 느림", tags: ["배수"], at: `${d(-5)} 10:20`, prefer: "", status: "완료", tech: "t1", slot: { date: d(-5), start: 14, len: 1 }, report: { cause: "배수 필터 이물 막힘", work: "필터 세척, 배수 펌프 점검", parts: "없음", cost: 0 } },
    { id: "AS-1202-01", sn: "IM-120-11902", symptom: "얼음 크기가 작아짐", tags: ["얼음 이상"], at: `${d(-23)} 13:00`, prefer: "", status: "완료", tech: "t1", slot: { date: d(-22), start: 10, len: 1 }, report: { cause: "응축기 먼지 누적", work: "응축기 세척, 급수 밸브 점검", parts: "없음", cost: 45000 } },
  ];
}
