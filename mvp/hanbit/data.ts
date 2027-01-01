import { dayOffset, rng, ymd } from "../shared/store";

export const PARISHES = ["1교구", "2교구", "3교구", "4교구"];
export const PASTORS = ["김요한 목사", "이은혜 전도사", "박성훈 목사", "정다니엘 강도사"];
const AREA = ["판교동", "삼평동", "백현동", "운중동", "정자동", "수내동", "서현동", "이매동"];
const LAST = "김이박최정강조윤장임한오서신권황안송류홍";
const MALE = ["성호", "준영", "민수", "재혁", "동현", "상민", "영훈", "태경", "진우", "현석"];
const FEMALE = ["은정", "미영", "수진", "혜원", "지영", "선미", "보람", "예진", "희정", "소연"];
const KID = ["하준", "서윤", "도윤", "지아", "시우", "하윤", "은우", "서아", "예준", "수아"];

export type Group = { id: string; name: string; parish: string; leader: string; day: string; att: number[] };
const gr = rng(50);
export const GROUPS: Group[] = Array.from({ length: 20 }, (_, i) => {
  const r = gr;
  return {
    id: "g" + i,
    name: `${["감사", "소망", "기쁨", "온유", "충성"][i % 5]} ${Math.floor(i / 5) + 1}목장`,
    parish: PARISHES[i % 4],
    leader: LAST[(i * 3) % LAST.length] + (i % 2 ? MALE : FEMALE)[(i * 7) % 10] + (i % 2 ? " 집사" : " 권사"),
    day: ["금 20:00", "토 19:30", "주일 13:30", "수 20:00"][i % 4],
    att: Array.from({ length: 4 }, () => 0.55 + r() * 0.4),
  };
});

export type Person = { name: string; rel: "본인" | "배우자" | "자녀" | "부모"; birth: number; role: string; bap: "세례" | "유아세례" | "입교" | "학습" | "—"; phone?: string };
export type Family = { id: string; head: string; area: string; parish: string; group: string; since: string; newcomer?: "등록" | "환영" | "새가족반" | "목장 배정"; members: Person[]; lastVisit?: string };

export function seedFamilies(): Family[] {
  const r = rng(77);
  const used = new Set<string>();
  return Array.from({ length: 64 }, (_, i) => {
    const g = GROUPS[i % GROUPS.length];
    let last = LAST[(i * 7) % LAST.length];
    let male = last + MALE[(i * 3) % 10];
    for (let k = 1; used.has(male); k++) { last = LAST[(i * 7 + k) % LAST.length]; male = last + MALE[(i * 3 + k) % 10]; }
    used.add(male);
    const wifeLast = LAST[(i * 11 + 4) % LAST.length];
    const wife = wifeLast + FEMALE[(i * 7) % 10];
    const by = 1958 + Math.floor(r() * 35);
    const newc = i >= 56 ? (["등록", "등록", "환영", "환영", "새가족반", "새가족반", "새가족반", "목장 배정"] as const)[i - 56] : undefined;
    const roles = newc ? ["성도", "성도"] : by < 1972 ? ["장로", "권사"] : by < 1982 ? ["안수집사", "권사"] : ["집사", "집사"];
    const kids = Math.floor(r() * 3);
    const members: Person[] = [
      { name: male, rel: "본인", birth: by, role: roles[0], bap: newc ? "—" : "세례", phone: `010-${3000 + i * 61}-${2100 + i * 97}` },
      { name: wife, rel: "배우자", birth: by + 2, role: roles[1], bap: newc ? "학습" : "세례", phone: `010-${4100 + i * 53}-${5200 + i * 41}` },
      ...Array.from({ length: kids }, (_, k) => ({ name: last + KID[(i + k * 3) % 10], rel: "자녀" as const, birth: by + 28 + k * 3, role: by + 28 + k * 3 > 2008 ? "주일학교" : "청년", bap: (k ? "유아세례" : "입교") as Person["bap"] })),
    ];
    if (r() < 0.12) members.push({ name: LAST[(i * 5) % LAST.length] + "옥순", rel: "부모", birth: by - 28, role: "권사", bap: "세례" });
    return {
      id: "F" + (1200 + i),
      head: male,
      area: AREA[i % AREA.length],
      parish: g.parish,
      group: newc && newc !== "목장 배정" ? "" : g.id,
      since: ymd(dayOffset(newc ? -(64 - i) * 3 : -(400 + Math.floor(r() * 4000)))),
      newcomer: newc,
      members,
      lastVisit: newc ? undefined : r() < 0.86 ? ymd(dayOffset(-Math.floor(r() * 300))) : undefined,
    };
  });
}

export type Visit = { id: string; fid: string; date: string; by: string; kind: "대심방" | "병문안" | "새가족" | "이사" | "출산" | "장례"; note: string; follow?: string };
export function seedVisits(fs: Family[]): Visit[] {
  const r = rng(9);
  const notes: [Visit["kind"], string, string?][] = [
    ["병문안", "무릎 수술 후 회복 중. 다음 주 퇴원 예정, 목장 식구들이 반찬 당번을 정함.", "퇴원 후 전화"],
    ["새가족", "분당에서 이사 오셔서 등록. 자녀 둘 주일학교 연결 원함.", "주일학교 담당에게 연결"],
    ["대심방", "가정 예배 드림. 사업 확장으로 기도 요청.", undefined],
    ["출산", "둘째 출산. 산모와 아기 모두 건강.", "백일 감사 예배 일정"],
    ["이사", "같은 교구 안으로 이사. 목장 유지.", undefined],
    ["병문안", "어머니 요양병원 입원. 주중 방문 어려워 영상 통화로 기도.", "2주 뒤 다시 방문"],
    ["대심방", "큰아들 군 입대 앞두고 가족 예배. 입대일 12월 28일.", "입대 주일 광고"],
    ["새가족", "직장 때문에 일산으로 이사. 부부 모두 모태신앙, 성가대 관심.", "찬양대 지휘자 소개"],
    ["장례", "부친 소천. 발인 예배 인도, 교구 식구 30여 명 조문.", "한 달 뒤 위로 심방"],
    ["대심방", "자녀 대입 수시 결과 기다리는 중. 함께 기도.", undefined],
    ["병문안", "항암 3차 진행 중. 식사는 잘 하심. 권사회에서 죽 준비.", "다음 항암 일정 확인"],
    ["이사", "판교로 이사, 교구 변경 원함. 2교구 목장 소개.", "2교구 목사에게 인계"],
    ["대심방", "부부 결혼 20주년. 가정 예배와 축복 기도.", undefined],
    ["출산", "첫째 출산, 산후조리원 방문. 유아세례 문의.", "유아세례 신청 안내"],
    ["대심방", "남편 실직 후 재취업 준비 중. 교회 취업 모임 안내.", "취업 모임 담당 연결"],
    ["병문안", "낙상으로 손목 골절. 깁스 6주. 주일 차량 필요.", "주일 차량 배정"],
    ["새가족", "아내 먼저 등록, 남편은 이번에 처음 예배. 목장 모임 부담스러워함.", "새가족반 먼저 권유"],
    ["대심방", "연로하신 어머니 모시고 사는 가정. 주일 예배 동행 어려움.", undefined],
  ];
  return Array.from({ length: 18 }, (_, i) => {
    const [kind, note, follow] = notes[i];
    return { id: "V" + (300 + i), fid: fs[(i * 7) % fs.length].id, date: ymd(dayOffset(-Math.floor(i * 2.3 + r() * 2))), by: PASTORS[i % 4], kind, note, follow };
  });
}

export type Event = { id: string; title: string; who: string; d: number; cap: number; joined: number; place: string; img: "retreat" | "mokjang" | "hero" | "kimjang" };
export const seedEvents = (): Event[] => [
  { id: "e1", title: "청년부 겨울 수련회", who: "청년", d: 37, cap: 180, joined: 141, place: "양평 수련원 · 2박 3일", img: "retreat" },
  { id: "e2", title: "새가족 4주 과정 (1월반)", who: "새가족", d: 18, cap: 40, joined: 22, place: "비전홀 2층 · 주일 13:30", img: "mokjang" },
  { id: "e3", title: "성탄 감사 예배 찬양대", who: "전 교인", d: 9, cap: 120, joined: 118, place: "본당 · 연습 매주 토 오후 3시", img: "hero" },
  { id: "e4", title: "김장 나눔 봉사", who: "전 교인", d: 4, cap: 80, joined: 64, place: "교육관 식당", img: "kimjang" },
];
