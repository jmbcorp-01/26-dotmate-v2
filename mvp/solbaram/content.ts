import berry from "./img/berry.webp";
import berry2 from "./img/berry2.webp";
import tofu from "./img/tofu.webp";
import tofu2 from "./img/tofu2.webp";
import straw from "./img/straw.webp";
import straw2 from "./img/straw2.webp";
import meju from "./img/meju.webp";
import meju2 from "./img/meju2.webp";
import room from "./img/room.webp";
import byeol from "./img/byeol.webp";
import sarang from "./img/sarang.webp";

export const GALLERY: Record<string, [string, string]> = {
  berry: [berry, berry2],
  tofu: [tofu, tofu2],
  straw: [straw, straw2],
  meju: [meju, meju2],
};
export const ROOM_PHOTO: Record<string, string> = { hwangto: room, byeol, sarang };

// 체험 진행 순서와 포함 사항
export const STEPS: Record<string, { t: string; d: string }[]> = {
  berry: [
    { t: "마을회관 집결", d: "명단 확인 후 장갑과 바구니를 받습니다." },
    { t: "하우스 안내", d: "농장주가 딸기 고르는 법과 하우스에서 지킬 점을 알려 드립니다." },
    { t: "딸기 따기", d: "1인 500g까지 직접 땁니다. 따면서 맛보는 건 얼마든지 괜찮아요." },
    { t: "포장", d: "딴 딸기를 상자에 담아 가져갑니다." },
  ],
  tofu: [
    { t: "콩 갈기", d: "전날 불린 마을 콩을 맷돌에 갈아 콩물을 만듭니다." },
    { t: "가마솥 끓이기", d: "장작불에 콩물을 끓이고 비지를 걸러 냅니다." },
    { t: "간수 넣기", d: "간수를 넣어 몽글몽글 순두부가 되는 걸 지켜봅니다." },
    { t: "굳히고 맛보기", d: "틀에 굳힌 두부를 김치와 함께 그 자리에서 먹습니다." },
  ],
  straw: [
    { t: "새끼 꼬기", d: "어르신께 짚 고르는 법과 새끼 꼬는 법을 배웁니다." },
    { t: "계란꾸러미 만들기", d: "꼰 새끼로 작은 계란꾸러미를 엮어 가져갑니다." },
    { t: "화로 군고구마", d: "마당 화로에 고구마를 구워 나눠 먹습니다." },
  ],
  meju: [
    { t: "콩 찧기", d: "가마솥에 삶은 콩을 절구에 찧습니다." },
    { t: "메주 빚기", d: "네모나게 모양을 잡아 1인 1장씩 메주를 빚습니다." },
    { t: "짚으로 엮어 걸기", d: "짚으로 엮어 처마 밑에 겁니다." },
    { t: "2월 택배", d: "마을에서 말린 메주를 2월에 집으로 보내 드립니다." },
  ],
};
export const INCLUDES: Record<string, string[]> = {
  berry: ["딸기 500g (1인)", "장갑·바구니", "따뜻한 차"],
  tofu: ["만든 두부 맛보기", "두부 1모 포장", "앞치마 대여"],
  straw: ["계란꾸러미 1개", "군고구마", "핫팩"],
  meju: ["메주 1장 (2월 택배)", "앞치마 대여", "점심 된장국"],
};
