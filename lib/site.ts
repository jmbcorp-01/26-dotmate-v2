// 회사 정보와 검색 노출(SEO/GEO) 설정을 한곳에 모읍니다.
import type { Metadata } from "next";

export const site = {
  url: "https://dotmate.co.kr",
  name: "닷메이트",
  nameEn: "dotmate",
  slogan: "먼저 보고, 그다음에 정하세요",
  defaultTitle: "닷메이트 | 24시간 MVP 개발, 먼저 보고 정하세요",
  description:
    "닷메이트는 2017년부터 웹, 앱, 쇼핑몰, 사내 시스템을 만들어 온 개발 회사입니다. 요구사항을 받으면 24시간 안에 핵심 화면과 핵심 기능이 들어간 MVP를 보여 드리고, 고객이 확인한 뒤 계약해 본 개발과 운영까지 맡습니다.",
  businessNumber: "328-31-00498",
  foundingYear: "2017",
  email: "dotmate@dotmate.co.kr",
  ceo: "이은정",
  phone: "031-812-0706",
  address: {
    region: "경기도",
    locality: "고양시 일산동구",
    street: "중앙로1275번길 60-30, B동 401-103호",
  },
};

/** 회사가 직접 운영하는 외부 프로필 주소 (구조화 데이터 sameAs). AI 검색이 같은 회사로 묶어 보도록 확인된 주소만 넣습니다. */
export const sameAs: string[] = ["https://kmong.com/@%EB%8B%B7%EB%A9%94%EC%9D%B4%ED%8A%B8"]; // 크몽 @닷메이트 (2026-12-31 대표 확인)

/** 한 줄 주소 (푸터, llms.txt) */
export const fullAddress = `${site.address.region} ${site.address.locality} ${site.address.street}`;

// 검색엔진 소유 확인 코드. 네이버 서치어드바이저, 구글 서치 콘솔에서 받은 "content" 값만 넣으세요.
// 비워 두면 태그가 나가지 않습니다.
export const verification = {
  google: "",
  bing: "", // Bing 웹마스터 도구 msvalidate.01 값. ChatGPT 검색이 Bing 색인을 씁니다. 구글 서치 콘솔에서 가져오기로 등록하면 비워 둬도 됩니다.
  naver: "fd1be0680f65434e713b623841470d39e59f744e",
};

type PageMetaInput = {
  title?: string; // 비우면 기본 제목
  description: string;
  path: string; // "/services/erp/" 처럼 끝에 / 포함
  image?: string; // public/og/ 아래 파일 이름 (확장자 제외)
  imagePath?: string; // 사례 대표 화면처럼 public/ 아래 다른 이미지를 쓸 때 (예: "/portfolio/kyde.jpg")
};

/** 페이지별 메타: 제목, 설명, 대표 주소(canonical), 공유 카드(OG/Twitter) */
export function pageMeta({ title, description, path, image = "home", imagePath }: PageMetaInput): Metadata {
  const ogImage = imagePath
    ? { url: imagePath, alt: title ?? site.slogan }
    : { url: `/og/${image}.png`, width: 1200, height: 630, alt: title ?? site.slogan };
  const fullTitle = title ? `${title} | ${site.name}` : site.defaultTitle;
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "ko_KR",
      siteName: site.name,
      url: path,
      title: fullTitle,
      description,
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [ogImage.url],
    },
  };
}

export const orgId = `${site.url}/#organization`;
