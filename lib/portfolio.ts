// 포트폴리오 데이터. 항목을 추가하면 /portfolio 목록과 /portfolio/[slug] 상세 페이지가 자동으로 만들어집니다.
// image(상세 대표 화면)와 thumb(목록 썸네일)는 public/portfolio/ 아래 파일 경로 (예: "/portfolio/brand-a.jpg"). 16:10 비율을 권장합니다.
export type ServiceSlug = "commerce" | "erp" | "app" | "web";

export type Project = {
  slug: string; // 상세 페이지 주소 (/portfolio/{slug}/)
  client: string; // 고객사 이름 (공개 동의 받은 경우만)
  category: string; // 서비스 구분 (예: 커머스, 출입 관리)
  service?: ServiceSlug; // 연결되는 서비스 (없으면 비워 둠)
  industry: string; // 업종 (예: 패션, 제조)
  year: number;
  month: number; // 정렬용
  period: string; // 화면에 보이는 진행 시기 (예: "2026년 10월")
  title: string; // 프로젝트 한 줄 제목
  summary: string; // 목록 카드에 쓰는 요약
  image?: string; // 상세 페이지 대표 화면 (사이트 캡처)
  thumb?: string; // 목록 카드 썸네일 (로고 기반, public/portfolio/thumb/). 없으면 image 사용
  video?: { src: string; poster: string }; // 대표 영상 (21:9 가로 영상, 소리 없음). 있으면 메인과 상세에서 image 대신 재생
  gallery?: { src: string; alt: string }[]; // 상세 페이지 앱 화면 (세로 캡처)
  galleryWeb?: boolean; // gallery가 웹 페이지 시안이면 true: 넓은 2열로 보여 줍니다
  reelTitle?: string; // 메인 대표 사례 제목 (줄바꿈 위치는 | 로 표시). 없으면 title
  imageNote?: string; // 대표 이미지 설명 (예: 비공개 사례의 대체 이미지)
  url?: string; // 공개 사이트 주소
  ax?: boolean; // AI 적용 사례 여부 (기존 구축 사례는 false)
  mvp?: boolean; // MVP 개발 사례 (포트폴리오 'MVP 개발' 카테고리). 계약하지 않은 MVP도 이력으로 올립니다.
  mvpCase?: MvpCase; // MVP 사례의 단계별 기록. 있으면 상세 페이지를 개발 절차 순서로 보여 줍니다.
  status?: string; // 진행 상태 배지 (예: "개발 중"). 완료된 사례는 비워 둠
  problem: string[]; // 고객이 겪던 문제
  solution: string[]; // 닷메이트가 바꾼 점
  metrics?: { value: string; label: string }[]; // 숫자로 보이는 성과
  results: string[]; // 성과
  tech: { title: string; body: string }[]; // 사용 기술과 AI 적용
  testimonial?: { quote: string; author: string };
  note?: string; // 페이지 하단 안내 문구
};

// MVP 사례 결과: 본 계약 · 검토 중 · 계약 안 함. 홈페이지에는 본 계약과 검토 중만 배지로 보이고, 계약 안 함은 과정만 보입니다.
export type MvpOutcome = "contracted" | "reviewing" | "declined";
export const MVP_OUTCOME: Record<MvpOutcome, { label: string; shown: boolean }> = {
  contracted: { label: "본 계약", shown: true },
  reviewing: { label: "검토 중", shown: true },
  declined: { label: "계약 안 함", shown: false },
};

// MVP 사례는 홍보영상과 같은 개발 절차 순서로 기록합니다: 요구사항 → 분석 → 설계·계획 → 제작 → 고객 확인 → 그다음.
// 속도("24시간" 등)는 쓰지 않고, 단계마다 무엇을 했는지만 씁니다. 고객 의견은 공개 동의를 받은 실제 말만 넣습니다.
export type MvpCase = {
  requirement: { summary: string; materials?: string[] }; // 고객이 보낸 요구사항 요약 (원문 아님), 함께 받은 자료
  analysis: { problem: string; roles?: { name: string; body: string }[]; scope: string[]; later?: string[] }; // 핵심 문제, 쓰는 사람, 이번 MVP에 넣은 것, 본 개발로 미룬 것
  design: { flow: { name: string; body: string }[]; plan?: { title: string; body: string }[] }; // 화면 흐름(순서대로), 개발 계획
  build: { features: string[]; tech?: string[]; screens?: { src: string; alt: string }[]; video?: { src: string; poster: string } }; // 핵심 기능, 사용 기술, MVP 화면, 화면 녹화(선택)
  review: { checked: string[]; revision?: string[]; quote?: string }; // 고객이 확인한 것, 무료 수정 1회 내용, 고객 의견(공개 동의 받은 것만)
  next: { outcome: MvpOutcome; roadmap?: string[] }; // 결과, 본 개발에서 이어 만들 것
};

export const MVP_STAGES = [
  { id: "requirement", label: "요구사항" },
  { id: "analysis", label: "분석" },
  { id: "design", label: "설계·계획" },
  { id: "build", label: "제작" },
  { id: "review", label: "고객 확인" },
  { id: "next", label: "그다음" },
] as const;
// 홈페이지에 보이는 단계: 계약 안 한 MVP는 "그다음"(큰길)을 빼고 고객 확인에서 끝냅니다.
export const mvpStagesOf = (m: MvpCase) => MVP_STAGES.filter((s) => s.id !== "next" || m.next.outcome !== "declined");

// 목록 카드·사실 칸에 쓰는 MVP 범위: 화면 흐름 수와 핵심 기능 수
export const mvpScope = (m: MvpCase) => `핵심 화면 ${m.design.flow.length} · 핵심 기능 ${m.build.features.length}`;

export const projects: Project[] = [
  {
    slug: "noddot",
    client: "nod. (노드닷)",
    category: "AI 커머스 플랫폼",
    service: "commerce",
    industry: "생활용품 유통",
    year: 2026,
    month: 12,
    period: "2026년 12월 (개발 중)",
    title: "AI 비서가 우리 집 생필품을 대신 사는 직거래 플랫폼",
    summary:
      "집에 있는 제품을 찍어 올리면 재고와 재구매 목록이 되고, AI 비서가 떨어질 때쯤 제조사에서 중간 유통 없이 주문합니다. 사용자 앱, AI 비서 연결(MCP), 판매자 콘솔을 하나의 플랫폼으로 만들었습니다.",
    image: "/portfolio/noddot.jpg",
    thumb: "/portfolio/thumb/noddot.png",
    url: "https://noddot.app/",
    ax: true,
    status: "개발 중",
    problem: [
      "유산균, 샴푸, 세제처럼 집에서 늘 쓰는 제품도 떨어질 때마다 사람이 직접 기억하고, 검색하고, 가격을 비교해 다시 주문해야 했습니다.",
      "제품이 소비자에게 가기까지 여러 유통 단계를 거치면서, 제조사는 자기 제품을 쓰는 집과 직접 이어질 방법이 없었습니다.",
      "AI 비서가 장을 대신 보는 시대가 오고 있지만, AI가 상품을 찾고 비교하고 사용자 허락 안에서 주문할 수 있는 표준 창구가 없었습니다.",
    ],
    solution: [
      "사용자, AI 비서, 제조사 셋이 역할을 나눠 맡는 플랫폼을 기획부터 설계, 개발까지 만들었습니다.",
      "사용자 앱에서 제품을 사진으로 등록하면 '우리 집' 재고가 되고, 남은 기간을 계산해 '곧 떨어져요'와 재구매 목록을 보여 줍니다.",
      "AI 비서는 표준 규약(MCP)으로 연결해 상품을 찾고, 배송비를 포함한 총액과 도착일을 비교한 뒤 사용자가 허락한 범위 안에서만 주문합니다.",
      "제조사·판매자는 판매자 콘솔에서 상품과 가격, 대량 등록, 주문 확인, 정산을 직접 관리하고 중간 유통 없이 바로 보냅니다.",
    ],
    metrics: [
      { value: "3", label: "사용자·AI 비서·제조사를 잇는 하나의 플랫폼" },
      { value: "13", label: "AI 비서용 MCP 도구" },
      { value: "0단계", label: "거쳐 가는 중간 유통" },
    ],
    results: [
      "집 안 생필품의 재구매를 AI 비서가 챙기고, 제조사가 소비자에게 직접 보내는 구조가 하나의 플랫폼으로 이어졌습니다.",
      "어떤 AI 비서든 MCP로 붙어 상품 검색, 가격 비교, 허락 확인, 주문까지 처리할 수 있는 개발 문서와 샌드박스를 공개했습니다.",
      "현재 샌드박스로 운영하며 사용자 인증(OAuth)과 실제 결제 연동을 이어서 개발하고 있습니다.",
    ],
    tech: [
      { title: "사진으로 우리 집 재고 등록", body: "제품을 찍어 올리면 우리 집 재고가 되고, 사용 주기로 남은 기간을 계산해 다시 살 때를 알려 줍니다." },
      { title: "AI 비서 연결(MCP)", body: "상품 찾기, 판매 조건 비교, 허락 확인, 주문·취소·반품까지 13개 도구를 표준 규약으로 제공합니다." },
      { title: "허락 범위 안에서만 주문", body: "결제 전에 사용자가 허락한 범위인지 반드시 확인하고, 판매자 문구는 그대로 믿지 않으며 광고는 광고라고 밝힙니다." },
      { title: "판매자 콘솔과 리워드", body: "제조사는 상품·가격·정산을 직접 관리하고, 사용자는 첫 등록과 제조사 연결, 첫 거래 때 리워드를 받습니다." },
    ],
  },
  {
    slug: "saenggak",
    client: "생각 (Saenggak)",
    category: "소셜 플랫폼",
    service: "app",
    industry: "소셜·커뮤니티",
    year: 2026,
    month: 11,
    period: "2026년 11월",
    title: "AI 시대, 사람이 직접 쓴 생각만 남는 SNS",
    reelTitle: "AI 시대,|사람이 직접 쓴 생각만 남는 SNS",
    summary:
      "AI가 쓴 글과 붙여넣기를 막고, 사람이 손으로 친 생각만 기록하고 나누는 플랫폼입니다. 글마다 쓰는 데 걸린 시간이 함께 남고, 웹과 iOS·Android 앱으로 한국어와 영어를 지원합니다.",
    image: "/portfolio/saenggak/poster.jpg",
    thumb: "/portfolio/thumb/saenggak.jpg",
    video: { src: "/portfolio/saenggak/header.mp4", poster: "/portfolio/saenggak/poster.jpg" },
    gallery: [
      { src: "/portfolio/saenggak/app-1.jpg", alt: "시작 화면: 사람이 직접 쓴 생각만" },
      { src: "/portfolio/saenggak/app-2.jpg", alt: "피드: 하루 한 생각, 다른 언어 글은 번역되어 보임" },
      { src: "/portfolio/saenggak/app-3.jpg", alt: "글쓰기: 붙여넣기 차단, 타이핑 시간 기록" },
      { src: "/portfolio/saenggak/app-4.jpg", alt: "게시 결과: 비슷한 생각을 한 사람 수와 처음 쓴 문장" },
      { src: "/portfolio/saenggak/app-5.jpg", alt: "의미 검색: 단어가 달라도 비슷한 생각 찾기" },
      { src: "/portfolio/saenggak/app-6.jpg", alt: "프로필: 쓴 날이 쌓이면 팔로우가 열림" },
    ],
    url: "https://saenggak.app/",
    problem: [
      "AI가 글을 대신 써 주면서, SNS에 올라오는 글이 사람의 생각인지 기계가 만든 문장인지 구분하기 어려워졌습니다.",
      "좋아요와 팔로워 경쟁 속에서 짧더라도 자기 생각을 꾸준히 기록하고 나누는 공간이 사라지고 있었습니다.",
    ],
    solution: [
      "붙여넣기와 AI 글을 막고, 사람이 직접 타이핑한 글만 올라가는 SNS를 기획부터 설계, 개발까지 만들었습니다.",
      "글마다 쓰는 데 걸린 시간을 함께 보여 줘, 그 글이 사람의 손으로 쓰였다는 것을 누구나 확인할 수 있게 했습니다.",
      "비슷한 생각을 한 사람의 수는 보여 주되 누구인지는 숨기고, 아무도 쓴 적 없는 문장에는 'First' 표시를 붙였습니다.",
      "웹과 iOS·Android 앱을 함께 출시하고, 한국어와 영어 글이 서로 번역되어 한 피드에서 읽히도록 했습니다.",
    ],
    metrics: [
      { value: "7일", label: "기획부터 스토어 출시까지" },
      { value: "100%", label: "사람이 직접 타이핑한 글" },
      { value: "3", label: "웹·iOS·Android 동시 지원" },
      { value: "2", label: "지원 언어 (한국어·영어)" },
    ],
    results: [
      "AI 글과 붙여넣기 없이, 하루 한 줄이라도 사람이 직접 쓴 생각만 쌓이는 플랫폼이 열렸습니다.",
      "타이핑 시간, 'First' 문장, 익명 공감 수로 글을 쓴 사람의 존재가 화면에 그대로 기록됩니다.",
      "saenggak.app 웹과 App Store, Google Play 앱으로 서비스하고 있습니다.",
    ],
    tech: [
      { title: "직접 타이핑 인증", body: "붙여넣기를 막고 AI가 쓴 글을 걸러내며, 글마다 쓰는 데 걸린 시간을 함께 남깁니다." },
      { title: "의미 검색", body: "문장의 뜻을 AI로 분석해, 쓰는 단어가 달라도 비슷한 생각을 찾아 줍니다." },
      { title: "공감 수와 'First' 문장", body: "비슷한 생각을 한 사람 수를 익명으로 보여 주고, 처음 쓰인 표현을 찾아 표시합니다." },
      { title: "자동 번역과 꾸준히 쓰기", body: "다른 언어로 쓴 글을 번역해 피드에 보여 주고, 쓴 날이 쌓이면 팔로우 기능이 열립니다." },
    ],
  },
  {
    slug: "noriva",
    client: "Noriva",
    category: "글로벌 웹툰 플랫폼",
    service: "web",
    industry: "웹툰·콘텐츠",
    year: 2026,
    month: 11,
    period: "2026년 11월 (개발 중)",
    title: "한국 역사와 설화를 담은 글로벌 K-웹툰 플랫폼",
    reelTitle: "한국 역사와 설화를 담은|글로벌 K-웹툰 플랫폼",
    summary:
      "시장 분석, 소재 발굴, 저작권 검증, 작화 검증처럼 제작을 늦추던 작업을 AI가 맡아 작품 출시 기간을 70% 이상 줄인 글로벌 웹툰 플랫폼입니다.",
    image: "/portfolio/noriva.jpg",
    thumb: "/portfolio/thumb/noriva.jpg",
    url: "https://k-noriva.com/",
    ax: true,
    status: "개발 중",
    problem: [
      "웹툰 한 편을 내려면 시장 분석, 소재 발굴, 작화 검증까지 사람이 처리해야 하는 작업이 많아 곳곳에서 병목이 생겼습니다.",
      "이 과정에 시간이 너무 많이 들어 작품 출시가 계속 늦어졌고, AI로 빠르게 움직이는 시장 속도를 따라가기 어려웠습니다.",
    ],
    solution: [
      "한국 역사와 설화를 중심으로 한 글로벌 K-웹툰 플랫폼을 구축하고 있습니다.",
      "시장 분석, 소재 발굴, 저작권 검증, 작화 검증처럼 사람이 하던 제작 지원 업무를 AI가 맡도록 만들었습니다.",
      "창작팀은 반복 검토 대신 스토리와 작화에 시간을 쓰도록 제작 흐름을 다시 짰습니다.",
    ],
    metrics: [{ value: "70%+", label: "작품 출시 기간 단축" }],
    results: [
      "사람이 하던 시장 분석, 소재 발굴, 저작권 검증, 작화 검증을 AI가 맡게 되었습니다.",
      "창작팀이 스토리와 작화에 더 많은 시간을 쓰면서도, 작품 출시 기간은 기존보다 70% 이상 짧아졌습니다.",
      "현재 플랫폼 개발을 이어 가고 있습니다.",
    ],
    tech: [
      { title: "시장 분석 에이전트", body: "국내외 웹툰 시장의 장르와 독자 반응을 분석해 어떤 작품이 통할지 판단 근거를 만듭니다." },
      { title: "소재 발굴 에이전트", body: "한국 역사와 설화 자료에서 작품이 될 만한 인물과 이야기를 찾아 정리합니다." },
      { title: "저작권·작화 검증", body: "소재와 이미지의 저작권 문제를 미리 점검하고, 캐릭터와 화풍이 일관되게 유지되는지 확인합니다." },
      { title: "글로벌 플랫폼", body: "한국어와 영어로 작품을 연재하고, 장르와 테마로 작품을 찾을 수 있는 웹툰 서비스를 만듭니다." },
    ],
    testimonial: {
      quote:
        "작품 하나를 내기까지 분석과 검증에 쓰는 시간이 가장 큰 부담이었습니다. 그 일을 AI가 맡으면서 저희는 이야기와 그림에 집중할 수 있게 되었고, 작품을 선보이는 속도도 눈에 띄게 빨라졌습니다.",
      author: "Noriva 운영 담당자",
    },
  },
  {
    slug: "matchum",
    client: "(주)제이엠비코퍼레이션",
    category: "커머스",
    service: "commerce",
    industry: "K-뷰티 글로벌 커머스",
    year: 2026,
    month: 11,
    period: "2026년 11월",
    title: "쇼피파이를 떠나 자체 글로벌 이커머스로",
    summary:
      "쇼피파이의 각종 수수료를 걷어내고 자체 글로벌 이커머스로 전환했습니다. 상품 등록부터 수출 신고, 배송까지 AI 에이전트가 맡아 운영 업무가 90% 이상 줄었습니다.",
    image: "/portfolio/matchum.jpg",
    thumb: "/portfolio/thumb/matchum.jpg",
    url: "https://trymatchum.com/",
    ax: true,
    problem: [
      "쇼피파이 이용료, 판매 수수료, 결제 수수료, 기능별 앱(플러그인) 이용료가 해마다 올라 마진이 계속 줄었습니다.",
      "플랫폼이 정한 구조 안에서는 우리 고객에게 맞춘 화면과 구매 경험(UI/UX)을 마음대로 바꾸기 어려웠습니다.",
      "상품 등록, 홍보 영상 제작, 주문 관리, 배송 처리를 모두 사람이 하다 보니 직원들이 운영 업무에 묶여 고정비만 늘어났습니다.",
    ],
    solution: [
      "플랫폼 대신 직접 소유하는 자체 글로벌 이커머스를 구축했습니다.",
      "고객의 피부 고민을 듣고 맞는 루틴을 추천하는 상담형 구매 경험을 고객 관점에서 새로 설계했습니다.",
      "상품 등록, 홍보 콘텐츠, 주문 처리, 배송까지 운영의 전 과정을 AI 에이전트가 맡도록 전환했습니다.",
    ],
    metrics: [
      { value: "0원", label: "결제(PG) 수수료 외 플랫폼 수수료" },
      { value: "90%+", label: "내부 운영 업무 감소" },
    ],
    results: [
      "결제대행(PG) 수수료를 제외한 플랫폼 이용료와 판매·플러그인 수수료가 모두 사라졌습니다.",
      "운영 자동화로 내부 직원의 반복 업무가 90% 이상 줄었습니다.",
      "직원들이 상품 기획과 고객 확보처럼 성장에 필요한 일에 시간을 쓰게 되었습니다.",
    ],
    tech: [
      { title: "자체 글로벌 커머스", body: "해외 고객을 위한 결제, 배송 정책, 주문 흐름을 직접 설계해 플랫폼 수수료 없이 운영합니다." },
      { title: "AI 상담과 루틴 추천", body: "고객이 자신의 피부 상태를 말하면 AI가 맞는 스킨케어 루틴을 구성하고 이유를 설명합니다." },
      { title: "상품·홍보 에이전트", body: "상품 정보로 상세 콘텐츠를 만들어 등록하고, 홍보용 영상과 문구를 자동으로 제작합니다." },
      { title: "주문·배송 에이전트", body: "주문 접수부터 수출 신고, 배송사 접수까지 사람 손을 거치지 않고 처리합니다." },
    ],
    testimonial: {
      quote:
        "매달 늘어나는 수수료를 보면서도 플랫폼을 옮길 엄두를 못 냈습니다. 전환 후에는 결제 수수료 말고는 나가는 비용이 없고, 직원들이 반복 업무 대신 상품과 고객을 고민하는 데 시간을 씁니다.",
      author: "(주)제이엠비코퍼레이션 운영 담당자",
    },
  },
  {
    slug: "alion",
    client: "알리온",
    category: "출입 관리 플랫폼",
    service: "app",
    industry: "돌봄·교육",
    year: 2026,
    month: 10,
    period: "2026년 10월",
    title: "돌봄센터 전용 아이 입·퇴실 관리 플랫폼",
    summary:
      "수기로 관리하던 아이들의 입·퇴실을 앱 플랫폼으로 전환했습니다. 기록은 자동으로 남고, 선생님은 행정 대신 아이들에게 더 집중합니다.",
    image: "/portfolio/alion.jpg",
    thumb: "/portfolio/thumb/alion.jpg",
    url: "https://alionhub.com/",
    ax: true,
    problem: [
      "돌봄센터의 출입 관리 시스템은 도입과 유지 비용이 과도해 센터 운영에 부담이 됐습니다.",
      "아이마다 하원 시간이 매일 달라지는데, 입·퇴실 기록은 선생님이 수기로 관리하고 있었습니다.",
      "기록과 확인에 손이 많이 가 선생님들이 아이들을 돌보는 데 온전히 집중하기 어려웠습니다.",
    ],
    solution: [
      "입·퇴실 관리를 AI와 자동화로 바꾼 돌봄센터 전용 앱 플랫폼을 개발했습니다.",
      "아이의 입·퇴실을 체크하면 기록이 자동으로 남고, 매일 바뀌는 하원 일정을 한 화면에서 관리합니다.",
      "출석 집계와 보호자 알림처럼 반복되던 행정 업무를 플랫폼이 대신 처리합니다.",
    ],
    results: [
      "수기로 하던 입·퇴실 관리를 시스템으로 옮겨 아이들의 출입을 더 안전하게 관리합니다.",
      "기록, 확인, 연락 같은 불필요한 업무가 줄어 선생님들이 아이들에게 더 신경 쓸 수 있게 되었습니다.",
    ],
    tech: [
      { title: "모바일 입·퇴실 체크", body: "앱에서 아이의 입·퇴실을 바로 기록하고 시간대별 현황을 한눈에 보여줍니다." },
      { title: "유동 하원 일정 관리", body: "요일과 날짜마다 달라지는 하원 시간을 반영해 놓치는 아이가 없도록 알려줍니다." },
      { title: "보호자 자동 알림", body: "입·퇴실 시점에 보호자에게 자동으로 알림을 보내 연락 업무를 덜어줍니다." },
      { title: "행정 자동화", body: "출석 집계와 반복 행정 업무를 자동으로 정리해 선생님의 업무 시간을 줄입니다." },
    ],
    testimonial: {
      quote:
        "아이들 하원 시간이 매일 달라서 늘 시계와 장부를 번갈아 봐야 했습니다. 지금은 기록과 알림이 알아서 정리되니 선생님들이 아이들 곁에 있는 시간이 늘었습니다.",
      author: "알리온 운영 담당자",
    },
  },
  {
    slug: "nongbujangteo",
    client: "(주)농부장터",
    category: "커머스",
    service: "commerce",
    industry: "농산물 유통",
    year: 2026,
    month: 10,
    period: "2026년 10월",
    title: "12개월 걸릴 농산물 경매 플랫폼을 2개월 만에 출시",
    summary:
      "중간 유통 단계를 줄여 농가 수익을 높이는 B2B 농산물 경매 플랫폼입니다. 1년으로 예상되던 과업을 기획부터 출시까지 2개월 만에 마쳤습니다.",
    image: "/portfolio/nongbujangteo.jpg",
    thumb: "/portfolio/thumb/nongbujangteo.jpg",
    url: "https://nongbujangteo.kr/",
    ax: true,
    problem: [
      "소농부터 대농까지 유통 단계를 줄여 농가의 이익을 높이는 플랫폼이 필요했습니다.",
      "주 사용자가 60대 이상 농업인이라 누구나 쉽게 쓸 수 있는 화면이어야 했습니다.",
      "반면 농가, 구매자, 운영자 등 여러 이해관계자가 얽힌 관리 기능은 로직이 복잡해, 개발에만 1년 가까이 걸릴 것으로 예상됐습니다.",
    ],
    solution: [
      "AI 기반 개발 방식으로 기획, 설계, 개발, 검수를 동시에 진행해 일정을 크게 앞당겼습니다.",
      "고령 사용자도 헤매지 않도록 회원가입부터 경매 등록, 낙찰, 계약, 정산까지 한 흐름으로 단순하게 설계했습니다.",
      "복잡한 이해관계자별 업무는 관리자 화면 뒤에서 처리되도록 나눠, 사용자 화면은 쉽게 유지했습니다.",
    ],
    metrics: [
      { value: "2개월", label: "기획부터 출시까지" },
      { value: "10개월", label: "예상 대비 단축한 기간" },
    ],
    results: [
      "12개월로 예상되던 개발 기간을 2개월로 줄여 10개월을 앞당겼습니다.",
      "남은 시간을 서비스 검증과 영업에 쓸 수 있게 되었고, 2026년 11월 현재 서비스 운영과 영업을 진행하고 있습니다.",
    ],
    tech: [
      { title: "실시간 경매", body: "산지 농가와 전국 구매자가 중간 유통 없이 실시간 입찰과 낙찰로 거래합니다." },
      { title: "고령 사용자 중심 UI/UX", body: "큰 글씨, 단순한 단계, 명확한 버튼으로 60대 이상 농업인도 혼자 쓸 수 있게 만들었습니다." },
      { title: "거래 전 과정 자동화", body: "경매 등록, 낙찰, 계약, 정산으로 이어지는 흐름을 시스템이 자동으로 이어 처리합니다." },
      { title: "AI 기반 개발 프로세스", body: "AI 에이전트로 설계, 코드 작성, 테스트를 병렬로 진행해 개발 기간을 단축했습니다." },
    ],
    testimonial: {
      quote:
        "1년은 걸릴 거라 생각했던 플랫폼이 두 달 만에 열렸습니다. 저희에게는 비용보다 시간이 더 중요했는데, 그 10개월 덕분에 일찍 현장 반응을 확인하고 영업에 나설 수 있었습니다.",
      author: "(주)농부장터 대표",
    },
  },
  {
    slug: "kyde",
    client: "(주)네이처블레스",
    category: "커머스",
    service: "commerce",
    industry: "향수·뷰티",
    year: 2026,
    month: 10,
    period: "2026년 10월",
    title: "오픈 2주 전, 카페24 브랜드 전용 스킨과 향 추천 퀴즈",
    summary:
      "향수 브랜드 KYDE(카이드)의 카페24 전용 스킨과 시그니처 향 추천 퀴즈를 AI로 2주 만에 만들어, 예정된 런칭 일정을 지켰습니다.",
    image: "/portfolio/kyde.jpg",
    thumb: "/portfolio/thumb/kyde.jpg",
    url: "https://kyde.kr/",
    ax: true,
    problem: [
      "오픈까지 2주밖에 남지 않은 상황에서 브랜드 정체성을 담은 쇼핑몰 스킨이 필요했습니다.",
      "기존 스킨 제작 업체의 견적과 일정으로는 비용도, 런칭 일정도 맞출 수 없었습니다.",
    ],
    solution: [
      "AI를 활용해 카페24 기반 브랜드 전용 스킨을 빠르게 디자인하고 개발했습니다.",
      "고객이 자신에게 맞는 향을 찾도록 돕는 KYDE 전용 퀴즈 시스템을 함께 만들었습니다.",
    ],
    metrics: [{ value: "2주", label: "스킨과 전용 기능 제작·적용" }],
    results: [
      "2주라는 짧은 기간 안에 스킨과 각종 전용 기능을 만들어 적용했습니다.",
      "예정된 서비스 런칭 일정을 그대로 지킬 수 있었습니다.",
    ],
    tech: [
      { title: "카페24 전용 스킨", body: "카페24 쇼핑몰 구조 위에 브랜드의 분위기와 제품 라인업을 살린 전용 디자인을 입혔습니다." },
      { title: "AI 디자인·개발", body: "AI로 디자인 시안과 화면 코드를 빠르게 만들고 검수해 제작 기간을 줄였습니다." },
      { title: "시그니처 향 추천 퀴즈", body: "몇 가지 질문으로 고객의 취향을 파악해 SURGE, GLEAM, SHADE 중 맞는 향을 추천합니다." },
      { title: "반응형 화면", body: "모바일과 PC 어디서든 같은 브랜드 경험을 주도록 화면을 구성했습니다." },
    ],
    testimonial: {
      quote:
        "오픈까지 2주밖에 남지 않아 일정이 가장 큰 걱정이었습니다. 브랜드 분위기를 살린 스킨에 향 추천 퀴즈까지 기한 안에 완성돼, 계획한 날짜에 문을 열 수 있었습니다.",
      author: "(주)네이처블레스 KYDE 브랜드 담당자",
    },
  },
  {
    slug: "ai-trading",
    client: "개인 고객(비공개)",
    category: "AI 트레이딩",
    industry: "주식 트레이딩",
    year: 2026,
    month: 10,
    period: "2026년 10월",
    title: "전업 트레이더의 매매 기법을 AI 자동매매로",
    summary:
      "전업 트레이더 고객의 매매 기법을 하네스 에이전트 방식으로 옮겨, 10여 개의 AI 에이전트가 시장 분석부터 매매까지 자동으로 운용합니다.",
    image: "/portfolio/ai-trading.jpg",
    thumb: "/portfolio/thumb/ai-trading.jpg",
    imageNote: "고객 보호를 위해 실제 화면 대신 구성 개념을 담은 이미지를 사용했습니다.",
    ax: true,
    problem: [
      "고객이 오랜 기간 다듬어 온 매매 기법은 사람이 직접 시장을 보고 판단해 주문해야만 실행할 수 있었습니다.",
      "국내, 미국, 아시아 시장의 각종 지표를 동시에 분석하고 매매 시점을 잡는 일은 한 사람이 감당하기에 한계가 있었습니다.",
    ],
    solution: [
      "고객 고유의 매매 기법을 AI 에이전트로 옮겨, 정한 규칙에 따라 자동으로 거래하도록 구성했습니다.",
      "기법을 역할별로 나눠 하네스(Harness) 에이전트 구조로 설계하고, 각 에이전트가 맡은 판단을 함께 내리도록 했습니다.",
    ],
    metrics: [{ value: "10+", label: "운용 중인 AI 에이전트" }],
    results: [
      "국내·미국·아시아 시장 분석, 매수·매도 타이밍, 스캘핑 등 10여 개 에이전트를 운용하고 있습니다.",
      "승률을 높여 가고 있으며, 고객과 함께 알고리즘을 계속 업데이트하고 있습니다.",
    ],
    tech: [
      { title: "하네스 멀티 에이전트", body: "분석, 판단, 주문을 맡은 에이전트들을 하나의 구조로 묶어 고객의 기법대로 움직이게 합니다." },
      { title: "시장별 분석 에이전트", body: "국내, 미국, 아시아 시장의 흐름과 각종 지표를 각각 분석해 판단 근거를 만듭니다." },
      { title: "매매 타이밍·스캘핑 에이전트", body: "매수와 매도 시점을 판단하고, 짧은 구간의 단타 매매(스캘핑)를 별도로 운용합니다." },
      { title: "지속 개선", body: "운용 결과를 바탕으로 고객과 함께 알고리즘과 규칙을 계속 고쳐 나갑니다." },
    ],
    testimonial: {
      quote:
        "제 기법을 그대로 옮길 수 있을까 싶었는데, 에이전트들이 시장을 나눠 보고 타이밍을 잡아 주니 화면 앞에 붙어 있는 시간이 크게 줄었습니다. 지금도 함께 알고리즘을 다듬고 있습니다.",
      author: "전업 트레이더 (비공개)",
    },
    note: "투자 성과는 시장 상황에 따라 달라질 수 있으며, 이 사례는 특정 수익을 보장하지 않습니다.",
  },
  {
    slug: "fastfive",
    client: "(주)패스트파이브",
    category: "기업 홈페이지",
    service: "web",
    industry: "공유오피스",
    year: 2023,
    month: 4,
    period: "2023년 4월",
    title: "지점 찾기부터 투어 신청까지, 공유오피스 홈페이지 리뉴얼",
    summary:
      "워드프레스를 커스텀해 패스트파이브 홈페이지를 리뉴얼하고, 지도 기반 지점 찾기와 지점 관리 시스템을 개발했습니다. 투어 신청은 세일즈포스로 바로 연결됩니다.",
    image: "/portfolio/fastfive/site.jpg",
    galleryWeb: true,
    gallery: [
      { src: "/portfolio/fastfive/page-1.jpg", alt: "지점 상세: 지점 사진, 시설, 지점 혜택, 입주 후기, 무료 투어 신청" },
      { src: "/portfolio/fastfive/page-2.jpg", alt: "지점 위치: 지역별 지점 목록과 지도" },
    ],
    problem: [
      "지점이 계속 늘어나는데, 지점마다 사진, 시설, 혜택, 위치 정보를 바꾸려면 홈페이지를 매번 손봐야 했습니다.",
      "방문자가 가까운 지점을 찾고 바로 투어를 신청할 수 있는 지점 찾기 기능이 필요했습니다.",
      "홈페이지로 들어온 투어 신청을 영업팀이 쓰는 세일즈포스로 옮기는 과정이 따로 필요했습니다.",
    ],
    solution: [
      "받은 디자인 시안을 바탕으로 퍼블리싱과 개발을 맡아, 워드프레스를 커스텀해 홈페이지를 리뉴얼했습니다.",
      "지점 정보를 관리자 화면에서 등록하고 고치면 홈페이지 지점 목록, 지도, 지점 상세에 함께 반영되는 지점 관리 시스템을 만들었습니다.",
      "지역별 지점 목록과 지도를 함께 보여 주는 지점 찾기 기능을 개발했습니다.",
      "무료 투어 신청을 세일즈포스와 연동해, 신청 내용이 영업팀에 바로 전달되도록 했습니다.",
    ],
    results: [
      "지점 정보 수정이 개발 작업 없이 관리자 화면에서 끝나게 됐습니다.",
      "방문자는 지점을 찾고 시설과 혜택을 본 뒤 같은 화면에서 투어를 신청할 수 있습니다.",
      "투어 신청이 세일즈포스로 바로 들어가 영업팀이 따로 옮겨 적지 않게 됐습니다.",
    ],
    tech: [
      { title: "워드프레스 커스텀", body: "시안에 맞춘 커스텀 테마로 퍼블리싱하고, 지점 콘텐츠 구조를 따로 설계했습니다." },
      { title: "지점 관리 시스템", body: "지점별 사진, 시설, 혜택, 위치를 관리자 화면에서 등록하고 수정합니다." },
      { title: "지점 찾기", body: "지역 선택과 지점 목록, 지도를 함께 보여 줘 가까운 지점을 찾게 합니다." },
      { title: "세일즈포스 연동", body: "무료 투어 신청을 세일즈포스 리드로 넘깁니다." },
    ],
  },
  {
    slug: "mbc14f",
    client: "문화방송 MBC",
    category: "미디어 플랫폼",
    service: "app",
    industry: "방송·미디어",
    year: 2025,
    month: 7,
    period: "2025년 7월까지 2년 6개월",
    title: "멈춘 프로젝트를 이어받아 완성한 MBC 14F 앱·웹 플랫폼",
    summary:
      "다른 개발사가 마치지 못한 MBC 14F 플랫폼을 이어받아 1차 개발을 끝내고, 앱·웹 리뉴얼과 운영관리 시스템 고도화, 작가 콘텐츠 관리 시스템 개발까지 2년 6개월 동안 맡았습니다.",
    image: "/portfolio/mbc14f/site.jpg",
    gallery: [
      { src: "/portfolio/mbc14f/app-1.jpg", alt: "앱 메인: PICK 콘텐츠와 오늘의 뉴스레터" },
      { src: "/portfolio/mbc14f/app-2.jpg", alt: "앱 메인: 카드뉴스와 하단 메뉴" },
      { src: "/portfolio/mbc14f/app-3.jpg", alt: "비디오: 채널별 영상과 채널 소개" },
      { src: "/portfolio/mbc14f/app-4.jpg", alt: "검색 결과: 뉴스레터" },
      { src: "/portfolio/mbc14f/app-5.jpg", alt: "검색 결과: 비디오" },
      { src: "/portfolio/mbc14f/app-6.jpg", alt: "마이오피스: 스크랩한 콘텐츠" },
    ],
    problem: [
      "기존 개발사가 프로젝트를 마치지 못한 상태라, 이미 만들어진 코드를 파악하고 남은 개발을 끝내야 했습니다.",
      "뉴스레터, 카드뉴스, 비디오, 먼지Talk 콘텐츠를 앱과 웹에서 함께 서비스해야 했습니다.",
      "작가가 콘텐츠를 올리고 관리할 시스템과, 운영팀이 쓰는 운영관리 도구가 더 필요했습니다.",
    ],
    solution: [
      "1차로 기존 개발분을 이어받아 남은 기능을 개발하고 서비스를 완성했습니다.",
      "2차로 앱과 웹을 리뉴얼하고 기능을 고도화했습니다.",
      "운영관리 시스템을 고도화했습니다.",
      "작가 콘텐츠 관리 시스템을 새로 개발했습니다.",
      "2년 6개월 동안 유지보수를 함께 맡았습니다.",
    ],
    results: [
      "멈춰 있던 프로젝트가 1차 개발을 마치고 서비스를 이어 갈 수 있게 됐습니다.",
      "뉴스레터, 카드뉴스, 비디오, 먼지Talk를 앱과 웹에서 같은 구성으로 볼 수 있습니다.",
      "작가는 콘텐츠 관리 시스템에서, 운영팀은 운영관리 시스템에서 각자 일을 처리합니다.",
    ],
    tech: [
      { title: "기존 코드 인수", body: "다른 개발사가 남긴 코드를 파악해 이어서 개발하고 1차 오픈을 마쳤습니다." },
      { title: "앱·웹 리뉴얼", body: "뉴스레터, 카드뉴스, 비디오, 먼지Talk, 검색, 스크랩 화면을 앱과 웹에서 새로 구성했습니다." },
      { title: "운영관리 시스템", body: "콘텐츠 편성과 회원·구독 운영을 위한 관리 기능을 고도화했습니다." },
      { title: "작가 콘텐츠 관리", body: "작가가 직접 콘텐츠를 올리고 고치는 관리 시스템을 개발했습니다." },
    ],
  },
  {
    slug: "monlab",
    client: "(주)몬랩",
    category: "기업 홈페이지",
    service: "web",
    industry: "데이터베이스",
    year: 2024,
    month: 9,
    period: "2024년 9월",
    title: "오래된 디자인과 불편한 관리를 함께 바꾼 데이터베이스 기업 홈페이지 리뉴얼",
    summary:
      "디자인이 낡고 콘텐츠 관리 기능이 부족했던 몬랩 홈페이지를 리뉴얼했습니다. 공지사항, 제품, 고객사례, 블로그를 담당자가 직접 올리고 고칠 수 있게 관리 기능을 개선했습니다.",
    image: "/portfolio/monlab/site.jpg",
    galleryWeb: true,
    gallery: [
      { src: "/portfolio/monlab/page-1.jpg", alt: "메인: 제품 소개, 공지사항, 제품, 고객사, 고객사례, 블로그" },
    ],
    problem: [
      "디자인이 오래되어 데이터베이스·오픈소스 기술 기업의 인상을 전하기 어려웠습니다.",
      "기존 콘텐츠 관리 기능이 부족해 공지사항, 제품, 고객사례를 올리고 고치기가 번거로웠습니다.",
    ],
    solution: [
      "홈페이지 디자인을 새로 정리하고 리뉴얼했습니다.",
      "공지사항, 제품, 고객사례, 블로그를 관리자에서 직접 올리고 고칠 수 있게 콘텐츠 관리 기능을 개선했습니다.",
      "메인에서 제품, 고객사, 고객사례, 블로그로 바로 이어지도록 구성했습니다.",
    ],
    results: [
      "담당자가 개발사를 거치지 않고 콘텐츠를 직접 관리할 수 있게 됐습니다.",
      "제품과 고객사례를 한 화면에서 보여 주는 홈페이지로 바뀌었습니다.",
    ],
    tech: [
      { title: "홈페이지 리뉴얼", body: "낡은 디자인을 정리하고 메인과 하위 화면을 새로 구성했습니다." },
      { title: "콘텐츠 관리 개선", body: "공지사항, 제품, 고객사례, 블로그를 관리자에서 등록·수정할 수 있게 했습니다." },
    ],
  },
  // <관리자에서 올린 사례: scripts/sync-admin-portfolio.mjs가 씁니다>
  {
    "mvp": true,
    "industry": "액셀러레이터",
    "solution": [
      "지원서 접수와 마감 관리",
      "심사역별 점수 집계와 동점 표시",
      "보육 기업 지표 추이 그래프"
    ],
    "period": "2026년 11월",
    "url": "https://dotmate.co.kr/mvp/batchlab/",
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "problem": [
      "지원서는 구글폼, 심사는 엑셀, 보육 기업 지표는 메일로 받아 기수마다 정리에 시간이 많이 들었습니다."
    ],
    "image": "/portfolio/admin/mvp-batchlab.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "투자 검토 파이프라인",
          "멘토링 일정 예약"
        ],
        "problem": "지원서는 구글폼, 심사는 엑셀, 보육 기업 지표는 메일로 받아 기수마다 정리에 시간이 많이 들었습니다.",
        "roles": [
          {
            "body": "모집 공고를 보고 지원서를 냅니다",
            "name": "창업팀"
          },
          {
            "body": "항목별 점수를 매기고 순위를 봅니다",
            "name": "심사역"
          },
          {
            "body": "보육 기업의 매출·고용 지표를 모읍니다",
            "name": "운영팀"
          }
        ],
        "scope": [
          "기수 모집 페이지와 지원서",
          "심사 항목별 점수와 자동 순위",
          "보육 기업 월간 지표 입력과 추이"
        ]
      },
      "build": {
        "features": [
          "지원서 접수와 마감 관리",
          "심사역별 점수 집계와 동점 표시",
          "보육 기업 지표 추이 그래프"
        ],
        "screens": [
          {
            "alt": "모집 페이지",
            "src": "/portfolio/admin/mvp-batchlab.jpg"
          },
          {
            "alt": "관리자 지원서 목록",
            "src": "/portfolio/admin/mvp-batchlab-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "일정, 혜택, 선발 기준",
            "name": "모집 페이지"
          },
          {
            "body": "팀·제품·지표 입력",
            "name": "지원서"
          },
          {
            "body": "심사역 점수 평균으로 정렬",
            "name": "심사·순위"
          },
          {
            "body": "기업별 월 매출·인원 추이",
            "name": "보육 지표"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "투자 검토 파이프라인",
          "멘토링 일정 예약"
        ]
      },
      "requirement": {
        "summary": "지원서는 구글폼, 심사는 엑셀, 보육 기업 지표는 메일로 받아 기수마다 정리에 시간이 많이 들었습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "기수 모집 페이지와 지원서 접수, 심사위원 점수와 순위, 보육 기업 월간 지표를 한 곳에서 관리하는 액셀러레이팅 플랫폼입니다.",
    "slug": "mvp-batchlab",
    "service": "web",
    "client": "스타트업 액셀러레이터 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "year": 2026,
    "category": "액셀러레이터",
    "metrics": [],
    "title": "모집부터 심사, 보육 지표까지 한 곳에서",
    "ax": true
  },
  {
    "mvp": true,
    "industry": "제조 생산 현황",
    "period": "2026년 12월",
    "solution": [
      "태블릿 입력이 현황판에 바로 반영",
      "납기 하루 전 진척 70% 미만이면 위험 표시",
      "비가동 사유와 시간 기록"
    ],
    "url": "https://dotmate.co.kr/mvp/daon/",
    "problem": [
      "작업일보를 종이에 적어 퇴근 전에 엑셀로 옮기다 보니, 납기가 밀리는 작업지시를 다음 날에야 알았습니다."
    ],
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "image": "/portfolio/admin/mvp-daon.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "설비 PLC 카운터 자동 수집",
          "ERP 작업지시 연동"
        ],
        "problem": "작업일보를 종이에 적어 퇴근 전에 엑셀로 옮기다 보니, 납기가 밀리는 작업지시를 다음 날에야 알았습니다.",
        "roles": [
          {
            "body": "라인 태블릿에서 양품·불량·비가동을 누릅니다",
            "name": "현장 작업자"
          },
          {
            "body": "현황판에서 진척과 납기 위험을 보고 작업지시를 냅니다",
            "name": "생산관리 담당"
          },
          {
            "body": "불량 사유별 집계를 봅니다",
            "name": "품질 담당"
          }
        ],
        "scope": [
          "라인 태블릿 양품·불량·비가동 입력",
          "라인별 진척과 가동 상태 현황판",
          "시간대별 생산량",
          "납기 위험 작업지시 표시",
          "작업지시 등록과 불량 사유 집계"
        ]
      },
      "build": {
        "features": [
          "태블릿 입력이 현황판에 바로 반영",
          "납기 하루 전 진척 70% 미만이면 위험 표시",
          "비가동 사유와 시간 기록"
        ],
        "screens": [
          {
            "alt": "사무실 생산 현황판",
            "src": "/portfolio/admin/mvp-daon.jpg"
          },
          {
            "alt": "라인 태블릿 입력 화면",
            "src": "/portfolio/admin/mvp-daon-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "큰 버튼으로 양품 +1/+10, 불량 사유, 비가동",
            "name": "라인 태블릿"
          },
          {
            "body": "라인별 진척, 시간대별 생산량, 납기 위험",
            "name": "생산 현황판"
          },
          {
            "body": "품목·수량·납기 등록과 라인 배정",
            "name": "작업지시"
          },
          {
            "body": "불량 사유별·라인별 집계",
            "name": "품질"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "설비 PLC 카운터 자동 수집",
          "ERP 작업지시 연동"
        ]
      },
      "requirement": {
        "summary": "작업일보를 종이에 적어 퇴근 전에 엑셀로 옮기다 보니, 납기가 밀리는 작업지시를 다음 날에야 알았습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "현장 작업자가 라인 태블릿에서 양품·불량·비가동을 누르면 사무실 현황판에 라인별 진척, 시간대별 생산량, 납기 위험 작업지시가 바로 표시되는 생산 현황 시스템입니다.",
    "slug": "mvp-daon",
    "service": "web",
    "client": "부품 조립 제조사 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "year": 2026,
    "category": "제조 생산 현황",
    "ax": true,
    "metrics": [],
    "title": "종이 작업일보 대신 라인 태블릿으로 보는 생산 현황판"
  },
  {
    "mvp": true,
    "industry": "대학 공동기기 예약",
    "solution": [
      "뒤 시간 예약과 겹치면 확정 막음",
      "교내·외부 단가 자동 적용",
      "교육 미이수 기기는 교육 신청으로 연결"
    ],
    "period": "2026년 12월",
    "url": "https://dotmate.co.kr/mvp/dasom/",
    "problem": [
      "기기 예약을 엑셀 공유 시트와 전화로 받아 겹치는 예약이 생겼고, 교육을 안 받은 사용자 확인과 월말 연구실별 사용료 계산을 손으로 했습니다."
    ],
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "image": "/portfolio/admin/mvp-dasom.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "출입 카드 연동 사용 시간 기록",
          "연구비 시스템 자동 청구"
        ],
        "problem": "기기 예약을 엑셀 공유 시트와 전화로 받아 겹치는 예약이 생겼고, 교육을 안 받은 사용자 확인과 월말 연구실별 사용료 계산을 손으로 했습니다.",
        "roles": [
          {
            "body": "빈 시간을 골라 예약하고 사용료를 봅니다",
            "name": "연구자"
          },
          {
            "body": "외부·특수 조건 예약을 승인합니다",
            "name": "기기 담당 연구원"
          },
          {
            "body": "연구실별 사용료를 정산합니다",
            "name": "공동기기원 행정"
          }
        ],
        "scope": [
          "기기 목록과 오늘 빈 시간",
          "기기별 주간 예약표와 시간 선택",
          "교육 이수한 기기만 예약",
          "외부 기관 예약 승인",
          "연구실·과제별 사용료 정산과 기기 가동률"
        ]
      },
      "build": {
        "features": [
          "뒤 시간 예약과 겹치면 확정 막음",
          "교내·외부 단가 자동 적용",
          "교육 미이수 기기는 교육 신청으로 연결"
        ],
        "screens": [
          {
            "alt": "연구자 기기 예약표",
            "src": "/portfolio/admin/mvp-dasom.jpg"
          },
          {
            "alt": "공동기기원 오늘 일정",
            "src": "/portfolio/admin/mvp-dasom-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "기기 목록, 주간 예약표, 예약",
            "name": "기기 예약"
          },
          {
            "body": "다가오는 예약, 사용 기록, 교육 이수",
            "name": "내 예약"
          },
          {
            "body": "기기별 타임라인",
            "name": "오늘 일정"
          },
          {
            "body": "연구실별 사용료, 일별 가동률",
            "name": "정산·가동률"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "출입 카드 연동 사용 시간 기록",
          "연구비 시스템 자동 청구"
        ]
      },
      "requirement": {
        "summary": "기기 예약을 엑셀 공유 시트와 전화로 받아 겹치는 예약이 생겼고, 교육을 안 받은 사용자 확인과 월말 연구실별 사용료 계산을 손으로 했습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "연구자는 기기별 주간 예약표에서 빈 시간을 골라 연구비 과제를 지정해 예약하고, 공동기기원은 기기별 오늘 일정, 외부 기관 예약 승인, 연구실별 사용료 정산과 가동률을 보는 공동기기 예약 시스템입니다.",
    "slug": "mvp-dasom",
    "service": "web",
    "client": "대학 공동기기원 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "year": 2026,
    "category": "대학 공동기기 예약",
    "ax": true,
    "metrics": [],
    "title": "교육 이수와 연구비까지 한 번에 되는 공동기기 예약"
  },
  {
    "mvp": true,
    "industry": "청년창업센터",
    "solution": [
      "예약 겹침과 월 30시간 한도 자동 확인",
      "대형 공간만 승인제로 운영",
      "계약 종료 임박 입주사 표시"
    ],
    "period": "2026년 12월",
    "url": "https://dotmate.co.kr/mvp/doyak/",
    "problem": [
      "회의실 예약은 단톡방과 엑셀, 입주 계약 만료는 담당자 기억에 의존해 겹침과 누락이 잦았습니다."
    ],
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "image": "/portfolio/admin/mvp-doyak.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "출입 카드 연동",
          "입주사 성과 보고서"
        ],
        "problem": "회의실 예약은 단톡방과 엑셀, 입주 계약 만료는 담당자 기억에 의존해 겹침과 누락이 잦았습니다.",
        "roles": [
          {
            "body": "빈 시간을 보고 회의실을 예약하고 프로그램에 신청합니다",
            "name": "입주사"
          },
          {
            "body": "세미나실·스튜디오 예약을 승인하고 입주 계약을 관리합니다",
            "name": "센터 매니저"
          }
        ],
        "scope": [
          "공간별 30분 단위 예약표",
          "겹침·월 사용 한도 확인",
          "프로그램 신청",
          "관리자 예약 승인, 입주사 계약 D-day"
        ]
      },
      "build": {
        "features": [
          "예약 겹침과 월 30시간 한도 자동 확인",
          "대형 공간만 승인제로 운영",
          "계약 종료 임박 입주사 표시"
        ],
        "screens": [
          {
            "alt": "입주사 예약 화면",
            "src": "/portfolio/admin/mvp-doyak.jpg"
          },
          {
            "alt": "관리자 오늘 현황",
            "src": "/portfolio/admin/mvp-doyak-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "날짜와 공간을 고르고 빈 칸 선택",
            "name": "예약"
          },
          {
            "body": "세미나·멘토링 신청",
            "name": "프로그램"
          },
          {
            "body": "변경·취소",
            "name": "내 예약"
          },
          {
            "body": "오늘, 예약 승인, 입주사, 프로그램",
            "name": "관리자"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "출입 카드 연동",
          "입주사 성과 보고서"
        ]
      },
      "requirement": {
        "summary": "회의실 예약은 단톡방과 엑셀, 입주 계약 만료는 담당자 기억에 의존해 겹침과 누락이 잦았습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "입주사가 회의실·스튜디오를 30분 단위로 예약하고, 센터는 승인과 입주 계약, 프로그램을 관리하는 입주사 포털입니다.",
    "slug": "mvp-doyak",
    "service": "web",
    "client": "청년창업센터 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "category": "청년창업센터",
    "year": 2026,
    "metrics": [],
    "title": "회의실 예약과 입주사 관리를 한 포털로",
    "ax": true
  },
  {
    "mvp": true,
    "industry": "대학 비교과",
    "solution": [
      "QR 출석이 끝나면 마일리지와 역량 점수가 바로 쌓임",
      "가장 적게 쌓인 역량의 모집 중 프로그램 추천",
      "학기 운영 실적 엑셀로 내려받기"
    ],
    "period": "2026년 12월",
    "url": "https://dotmate.co.kr/mvp/gaon/",
    "problem": [
      "프로그램 신청은 구글폼, 출석은 종이 명단, 마일리지는 엑셀로 따로 관리해 학생은 자기 이력을 모르고 담당자는 학기 말 실적 보고서를 손으로 만들었습니다."
    ],
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "image": "/portfolio/admin/mvp-gaon.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "학사 시스템 학적 연동",
          "만족도 설문 자동 발송",
          "e-포트폴리오 연계"
        ],
        "problem": "프로그램 신청은 구글폼, 출석은 종이 명단, 마일리지는 엑셀로 따로 관리해 학생은 자기 이력을 모르고 담당자는 학기 말 실적 보고서를 손으로 만들었습니다.",
        "roles": [
          {
            "body": "프로그램을 신청하고 QR로 출석해 마일리지와 역량 이력을 확인합니다",
            "name": "학생"
          },
          {
            "body": "신청 현황을 보고 당일 QR로 출석을 받습니다",
            "name": "프로그램 담당"
          },
          {
            "body": "역량별·학과별 참여 실적을 봅니다",
            "name": "센터 관리자"
          }
        ],
        "scope": [
          "역량별 프로그램 찾기와 신청",
          "1분마다 바뀌는 출석 QR",
          "마일리지와 장학 기준까지 남은 점수",
          "핵심역량 6개 이력 차트",
          "출석 명단과 QR 스캔",
          "역량별·학년별·학과별 운영 보고"
        ]
      },
      "build": {
        "features": [
          "QR 출석이 끝나면 마일리지와 역량 점수가 바로 쌓임",
          "가장 적게 쌓인 역량의 모집 중 프로그램 추천",
          "학기 운영 실적 엑셀로 내려받기"
        ],
        "screens": [
          {
            "alt": "학생 앱 홈",
            "src": "/portfolio/admin/mvp-gaon.jpg"
          },
          {
            "alt": "운영자 프로그램 목록",
            "src": "/portfolio/admin/mvp-gaon-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "마일리지, 오늘 일정, 부족한 역량 추천",
            "name": "홈"
          },
          {
            "body": "역량 필터와 신청",
            "name": "프로그램"
          },
          {
            "body": "역량 차트, 신청·이수 내역, 이수 확인서",
            "name": "내 활동"
          },
          {
            "body": "QR 스캔과 수동 출석",
            "name": "출석 체크"
          },
          {
            "body": "연인원·실인원, 역량별 참여",
            "name": "운영 보고"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "학사 시스템 학적 연동",
          "만족도 설문 자동 발송",
          "e-포트폴리오 연계"
        ]
      },
      "requirement": {
        "summary": "프로그램 신청은 구글폼, 출석은 종이 명단, 마일리지는 엑셀로 따로 관리해 학생은 자기 이력을 모르고 담당자는 학기 말 실적 보고서를 손으로 만들었습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "학생은 역량별 비교과 프로그램을 신청하고 QR로 출석해 마일리지와 핵심역량 이력을 쌓고, 운영 부서는 출석 명단과 학기 운영 실적을 바로 뽑는 비교과 통합 플랫폼입니다.",
    "slug": "mvp-gaon",
    "service": "web",
    "client": "대학교 비교과 운영 부서 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "year": 2026,
    "ax": true,
    "category": "대학 비교과",
    "metrics": [],
    "title": "비교과 신청·QR 출석·마일리지를 한 앱으로"
  },
  {
    "mvp": true,
    "industry": "평생학습관",
    "solution": [
      "관내 주민 먼저 뽑는 추첨",
      "취소 즉시 대기 1번 자동 승급과 문자",
      "출석률로 수료 자동 판정"
    ],
    "period": "2026년 11월",
    "url": "https://dotmate.co.kr/mvp/garam/",
    "problem": [
      "인기 강좌는 선착순 접속 경쟁이 심하고, 어르신 수강생은 신청 화면이 어려워 전화 문의가 몰렸습니다."
    ],
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "image": "/portfolio/admin/mvp-garam.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "수강료 결제",
          "강사 정산"
        ],
        "problem": "인기 강좌는 선착순 접속 경쟁이 심하고, 어르신 수강생은 신청 화면이 어려워 전화 문의가 몰렸습니다.",
        "roles": [
          {
            "body": "강좌를 골라 추첨·선착순·대기로 신청합니다",
            "name": "수강생"
          },
          {
            "body": "추첨을 돌리고 출석과 수료를 관리합니다",
            "name": "담당 주무관"
          }
        ],
        "scope": [
          "강좌 찾기와 글자 크게 보기",
          "추첨·선착순·대기 신청",
          "전화번호로 내 신청 조회",
          "관내 우선 추첨, 취소 시 대기자 자동 승급",
          "출석부와 수료"
        ]
      },
      "build": {
        "features": [
          "관내 주민 먼저 뽑는 추첨",
          "취소 즉시 대기 1번 자동 승급과 문자",
          "출석률로 수료 자동 판정"
        ],
        "screens": [
          {
            "alt": "강좌 신청 화면",
            "src": "/portfolio/admin/mvp-garam.jpg"
          },
          {
            "alt": "관리자 강좌·신청자",
            "src": "/portfolio/admin/mvp-garam-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "요일·대상·분야로 찾기",
            "name": "강좌 목록"
          },
          {
            "body": "신청 방식과 남은 자리",
            "name": "강좌 상세"
          },
          {
            "body": "추첨 결과와 대기 순번",
            "name": "내 신청"
          },
          {
            "body": "강좌·신청자, 추첨, 출석·수료",
            "name": "관리자"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "수강료 결제",
          "강사 정산"
        ]
      },
      "requirement": {
        "summary": "인기 강좌는 선착순 접속 경쟁이 심하고, 어르신 수강생은 신청 화면이 어려워 전화 문의가 몰렸습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "큰 글씨로 강좌를 찾고 신청하며, 관내 우선 추첨과 대기 순번, 출석과 수료까지 처리하는 평생학습관 수강 신청 시스템입니다.",
    "slug": "mvp-garam",
    "service": "web",
    "client": "지자체 평생학습관 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "year": 2026,
    "category": "평생학습관",
    "metrics": [],
    "title": "어르신도 쉽게 쓰는 강좌 신청과 추첨",
    "ax": true
  },
  {
    "mvp": true,
    "industry": "선교단체·NGO",
    "period": "2026년 11월",
    "solution": [
      "출금 실패 건만 모아 재시도",
      "기부금 영수증 미리보기",
      "후원 기간·금액으로 소식 대상 필터"
    ],
    "url": "https://dotmate.co.kr/mvp/hamkke/",
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "problem": [
      "CMS 출금 실패와 영수증 요청을 전화로 처리하고, 후원자 소식 발송 대상을 엑셀로 골랐습니다."
    ],
    "image": "/portfolio/admin/mvp-hamkke.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "국세청 연말정산 간소화 자동 제출",
          "해외 현장 보고 앱"
        ],
        "problem": "CMS 출금 실패와 영수증 요청을 전화로 처리하고, 후원자 소식 발송 대상을 엑셀로 골랐습니다.",
        "roles": [
          {
            "body": "캠페인을 보고 후원하고, 마이페이지에서 금액과 영수증을 관리합니다",
            "name": "후원자"
          },
          {
            "body": "출금 실패를 다시 시도하고 소식을 보냅니다",
            "name": "후원 담당"
          }
        ],
        "scope": [
          "캠페인 페이지, 모금액과 쓰임",
          "정기·일시 후원",
          "마이페이지 금액 변경·일시 중지·영수증",
          "출금 실패 재시도",
          "소식 받을 대상 고르기"
        ]
      },
      "build": {
        "features": [
          "출금 실패 건만 모아 재시도",
          "기부금 영수증 미리보기",
          "후원 기간·금액으로 소식 대상 필터"
        ],
        "screens": [
          {
            "alt": "캠페인 후원 페이지",
            "src": "/portfolio/admin/mvp-hamkke.jpg"
          },
          {
            "alt": "관리자 후원자",
            "src": "/portfolio/admin/mvp-hamkke-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "모금 현황과 후원하기",
            "name": "캠페인"
          },
          {
            "body": "금액, 중지, 영수증",
            "name": "내 후원"
          },
          {
            "body": "후원자, 이번 달 출금, 캠페인, 소식",
            "name": "관리자"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "국세청 연말정산 간소화 자동 제출",
          "해외 현장 보고 앱"
        ]
      },
      "requirement": {
        "summary": "CMS 출금 실패와 영수증 요청을 전화로 처리하고, 후원자 소식 발송 대상을 엑셀로 골랐습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "캠페인 페이지에서 정기·일시 후원을 받고, 후원자는 금액 변경과 기부금 영수증을, 단체는 출금 실패 재시도와 소식 발송을 관리합니다.",
    "slug": "mvp-hamkke",
    "service": "web",
    "client": "해외 구호 NGO (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "year": 2026,
    "category": "선교단체·NGO",
    "metrics": [],
    "title": "정기후원 관리와 기부금 영수증까지",
    "ax": true
  },
  {
    "mvp": true,
    "industry": "대형교회",
    "period": "2026년 12월",
    "solution": [
      "새가족 단계 보드와 목장 배정",
      "미보고 목장에 한 번에 알림",
      "1년 넘게 심방 없는 가정 표시"
    ],
    "url": "https://dotmate.co.kr/mvp/hanbit/",
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "problem": [
      "새가족이 등록 후 목장에 배정되기까지 담당이 바뀌며 놓치는 경우가 많고, 심방 기록이 교역자 수첩에만 남았습니다."
    ],
    "image": "/portfolio/admin/mvp-hanbit.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "헌금 기록과 영수증",
          "주보·설교 영상"
        ],
        "problem": "새가족이 등록 후 목장에 배정되기까지 담당이 바뀌며 놓치는 경우가 많고, 심방 기록이 교역자 수첩에만 남았습니다.",
        "roles": [
          {
            "body": "앱에서 행사에 가족과 함께 신청합니다",
            "name": "성도"
          },
          {
            "body": "교적과 심방 기록, 새가족 단계를 관리합니다",
            "name": "교역자"
          },
          {
            "body": "목장 출석을 보고합니다",
            "name": "목자"
          }
        ],
        "scope": [
          "교적과 가족 상세",
          "새가족 등록→환영→새가족반→목장 배정 보드",
          "목장 출석 추이와 보고 요청",
          "심방 기록과 후속 조치",
          "성도 앱 행사 신청"
        ]
      },
      "build": {
        "features": [
          "새가족 단계 보드와 목장 배정",
          "미보고 목장에 한 번에 알림",
          "1년 넘게 심방 없는 가정 표시"
        ],
        "screens": [
          {
            "alt": "성도 앱",
            "src": "/portfolio/admin/mvp-hanbit.jpg"
          },
          {
            "alt": "교역자 교적 화면",
            "src": "/portfolio/admin/mvp-hanbit-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "가정 검색, 1년 넘게 심방 없는 가정",
            "name": "교적"
          },
          {
            "body": "단계별 카드 이동",
            "name": "새가족"
          },
          {
            "body": "4주 출석, 미보고 알림",
            "name": "목장"
          },
          {
            "body": "행사 가족 신청",
            "name": "성도 앱"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "헌금 기록과 영수증",
          "주보·설교 영상"
        ]
      },
      "requirement": {
        "summary": "새가족이 등록 후 목장에 배정되기까지 담당이 바뀌며 놓치는 경우가 많고, 심방 기록이 교역자 수첩에만 남았습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "교적과 가족 정보, 새가족 정착 단계, 목장 출석과 보고, 심방 기록, 성도 앱 행사 신청을 하나로 묶은 교회 행정 플랫폼입니다.",
    "slug": "mvp-hanbit",
    "service": "app",
    "client": "대형 교회 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "year": 2026,
    "category": "대형교회",
    "metrics": [],
    "title": "교적과 새가족, 목장을 한 화면에서",
    "ax": true
  },
  {
    "mvp": true,
    "industry": "제조 견적·수주",
    "solution": [
      "단가표 기반 견적 자동 계산과 희망 납기 초과 경고",
      "견적 발송 즉시 고객 포털에 표시, 포털에서 발주",
      "공정 단계를 넘기면 고객 화면 진행 막대가 함께 바뀜"
    ],
    "period": "2026년 12월",
    "url": "https://dotmate.co.kr/mvp/hangyeol/",
    "problem": [
      "도면이 메일과 카톡으로 흩어져 들어와 견적 회신이 늦고, 지난 견적과 주문 진행 상황을 묻는 전화가 계속 왔습니다."
    ],
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "image": "/portfolio/admin/mvp-hangyeol.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "ERP 품목·재고 연동",
          "3D 도면 자동 분석으로 가공 시간 추정",
          "검사 성적서 자동 생성"
        ],
        "problem": "도면이 메일과 카톡으로 흩어져 들어와 견적 회신이 늦고, 지난 견적과 주문 진행 상황을 묻는 전화가 계속 왔습니다.",
        "roles": [
          {
            "body": "도면을 올려 견적을 요청하고 발주한 주문의 진행 단계를 봅니다",
            "name": "고객사 구매 담당"
          },
          {
            "body": "도면을 보고 중량·가공 시간을 넣어 견적을 보내고 공정 단계를 넘깁니다",
            "name": "공장 영업·생산 담당"
          }
        ],
        "scope": [
          "도면 업로드와 견적 요청 (가공 방식·소재·수량·후처리·납기)",
          "소재비·가공비·셋업·후처리로 계산되는 견적서",
          "고객 포털의 견적 확인과 발주",
          "자재 입고→가공→후처리→검사→출하 진행판",
          "설비·소재·후처리 단가표"
        ]
      },
      "build": {
        "features": [
          "단가표 기반 견적 자동 계산과 희망 납기 초과 경고",
          "견적 발송 즉시 고객 포털에 표시, 포털에서 발주",
          "공정 단계를 넘기면 고객 화면 진행 막대가 함께 바뀜"
        ],
        "screens": [
          {
            "alt": "고객 견적 요청 포털",
            "src": "/portfolio/admin/mvp-hangyeol.jpg"
          },
          {
            "alt": "공장 견적 작성 화면",
            "src": "/portfolio/admin/mvp-hangyeol-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "도면, 가공 방식, 소재, 수량, 희망 납기",
            "name": "견적 요청"
          },
          {
            "body": "중량과 가공 시간을 넣으면 단가 자동 계산",
            "name": "견적 작성"
          },
          {
            "body": "고객이 견적을 보고 바로 발주, 단계별 진행 확인",
            "name": "견적·주문"
          },
          {
            "body": "공정 단계별 보드와 납기 임박 주문",
            "name": "생산 진행"
          },
          {
            "body": "설비 시간당 단가, 소재 kg당 단가",
            "name": "단가표"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "ERP 품목·재고 연동",
          "3D 도면 자동 분석으로 가공 시간 추정",
          "검사 성적서 자동 생성"
        ]
      },
      "requirement": {
        "summary": "도면이 메일과 카톡으로 흩어져 들어와 견적 회신이 늦고, 지난 견적과 주문 진행 상황을 묻는 전화가 계속 왔습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "고객이 도면을 올려 견적을 요청하면 공장은 단가표로 견적을 만들어 보내고, 발주 뒤에는 자재 입고부터 출하까지 진행 상황을 고객이 직접 확인하는 주문제작 견적·수주 포털입니다.",
    "slug": "mvp-hangyeol",
    "service": "web",
    "client": "정밀가공 제조사 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "year": 2026,
    "category": "제조 견적·수주",
    "ax": true,
    "metrics": [],
    "title": "도면 견적부터 출하까지 고객이 직접 보는 수주 포털"
  },
  {
    "mvp": true,
    "industry": "불교용품 셀러",
    "period": "2026년 11월",
    "solution": [
      "사찰 계정만 보이는 가격과 단가표",
      "외상 한도 넘으면 주문 막기",
      "견적 회신을 주문으로 바로 전환"
    ],
    "url": "https://dotmate.co.kr/mvp/hyangdan/",
    "problem": [
      "사찰 납품은 전화 주문과 외상 장부로 관리해 가격 적용 실수와 미수금 누락이 있었습니다."
    ],
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "image": "/portfolio/admin/mvp-hyangdan.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "세금계산서 자동 발행",
          "택배 송장 연동"
        ],
        "problem": "사찰 납품은 전화 주문과 외상 장부로 관리해 가격 적용 실수와 미수금 누락이 있었습니다.",
        "roles": [
          {
            "body": "향·염주 등을 바로 삽니다",
            "name": "일반 고객"
          },
          {
            "body": "사찰 가격으로 주문하고 견적을 요청합니다",
            "name": "사찰 종무소"
          },
          {
            "body": "견적을 주문으로 바꾸고 미수금을 관리합니다",
            "name": "판매자"
          }
        ],
        "scope": [
          "일반·사찰 가격 분리",
          "사찰 최소 수량과 수량별 단가",
          "월 외상 한도와 재주문",
          "견적 요청·회신",
          "사찰 미수금"
        ]
      },
      "build": {
        "features": [
          "사찰 계정만 보이는 가격과 단가표",
          "외상 한도 넘으면 주문 막기",
          "견적 회신을 주문으로 바로 전환"
        ],
        "screens": [
          {
            "alt": "불교용품 스토어",
            "src": "/portfolio/admin/mvp-hyangdan.jpg"
          },
          {
            "alt": "관리자 주문",
            "src": "/portfolio/admin/mvp-hyangdan-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "상품과 사찰 로그인",
            "name": "스토어"
          },
          {
            "body": "재주문, 견적 요청",
            "name": "사찰 주문"
          },
          {
            "body": "주문, 견적, 재고, 사찰 미수금",
            "name": "관리자"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "세금계산서 자동 발행",
          "택배 송장 연동"
        ]
      },
      "requirement": {
        "summary": "사찰 납품은 전화 주문과 외상 장부로 관리해 가격 적용 실수와 미수금 누락이 있었습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "일반 고객 판매와 함께, 사찰은 로그인하면 사찰 가격과 최소 수량, 월 외상 한도, 재주문과 견적 요청을 쓰는 B2B 스토어입니다.",
    "slug": "mvp-hyangdan",
    "service": "commerce",
    "client": "불교용품 도소매 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "year": 2026,
    "category": "불교용품 셀러",
    "metrics": [],
    "title": "개인 판매와 사찰 납품을 한 스토어로",
    "ax": true
  },
  {
    "mvp": true,
    "industry": "대학 현장실습",
    "period": "2026년 12월",
    "solution": [
      "내 전공 공고만 먼저 보기",
      "정원이 차면 확정 버튼 잠금",
      "미제출 일지 학생에게 알림"
    ],
    "url": "https://dotmate.co.kr/mvp/ieum/",
    "problem": [
      "실습 공고는 게시판에, 지원서는 메일로, 실습일지는 한글 파일로 받다 보니 선발 진행과 일지 미제출 학생을 매번 엑셀로 맞춰 봤습니다."
    ],
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "image": "/portfolio/admin/mvp-ieum.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "실습기관 전용 화면",
          "학점 인정 자동 처리"
        ],
        "problem": "실습 공고는 게시판에, 지원서는 메일로, 실습일지는 한글 파일로 받다 보니 선발 진행과 일지 미제출 학생을 매번 엑셀로 맞춰 봤습니다.",
        "roles": [
          {
            "body": "공고를 보고 지원하고 진행 상태를 봅니다",
            "name": "학생"
          },
          {
            "body": "서류 통과·확정과 일지 승인을 합니다",
            "name": "현장실습지원센터"
          },
          {
            "body": "공고를 내고 실습생을 지도합니다",
            "name": "실습기관"
          }
        ],
        "scope": [
          "전공 맞춤 공고 목록과 공고 상세",
          "학사 정보가 들어간 지원서",
          "지원→서류 통과→확정 단계",
          "공고별 지원자 선발과 정원 관리",
          "16주 주간 실습일지 제출·승인 표"
        ]
      },
      "build": {
        "features": [
          "내 전공 공고만 먼저 보기",
          "정원이 차면 확정 버튼 잠금",
          "미제출 일지 학생에게 알림"
        ],
        "screens": [
          {
            "alt": "학생 앱 공고 목록",
            "src": "/portfolio/admin/mvp-ieum.jpg"
          },
          {
            "alt": "현장실습지원센터 선발 화면",
            "src": "/portfolio/admin/mvp-ieum-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "공고, 공고 상세, 지원, 내 지원",
            "name": "학생 앱"
          },
          {
            "body": "공고별 확정 인원, 지원자 서류 통과·확정",
            "name": "공고·선발"
          },
          {
            "body": "주간 실습일지 제출·승인·미제출",
            "name": "실습 중"
          },
          {
            "body": "기관별 실습생·선발·지원",
            "name": "실습기관"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "실습기관 전용 화면",
          "학점 인정 자동 처리"
        ]
      },
      "requirement": {
        "summary": "실습 공고는 게시판에, 지원서는 메일로, 실습일지는 한글 파일로 받다 보니 선발 진행과 일지 미제출 학생을 매번 엑셀로 맞춰 봤습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "학생은 앱에서 전공에 맞는 실습 공고를 보고 지원하며 진행 상태를 확인하고, 현장실습지원센터는 공고별 선발과 실습생 주간 일지 승인, 실습기관 현황을 관리하는 플랫폼입니다.",
    "slug": "mvp-ieum",
    "service": "web",
    "client": "대학 현장실습지원센터 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "ax": true,
    "year": 2026,
    "category": "대학 현장실습",
    "metrics": [],
    "title": "현장실습 공고·선발과 주간 실습일지를 한곳에서"
  },
  {
    "mvp": true,
    "industry": "불교대학",
    "solution": [
      "영상 80% 이상 보면 출석 자동 처리",
      "현장·온라인·결석 출석부 한 번에",
      "반별 공지 문자"
    ],
    "period": "2026년 12월",
    "url": "https://dotmate.co.kr/mvp/malgeun/",
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "problem": [
      "입학 원서는 종이, 출석은 반장 수기 기록이라 결석 확인과 수료 판정에 시간이 걸렸습니다."
    ],
    "image": "/portfolio/admin/mvp-malgeun.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "수업료 납부",
          "법명 수계 기록"
        ],
        "problem": "입학 원서는 종이, 출석은 반장 수기 기록이라 결석 확인과 수료 판정에 시간이 걸렸습니다.",
        "roles": [
          {
            "body": "입학을 신청하고 온라인으로 수업을 듣습니다",
            "name": "학인"
          },
          {
            "body": "입학을 승인하고 출석부와 공지를 관리합니다",
            "name": "교무"
          }
        ],
        "scope": [
          "과정 소개와 입학 신청",
          "온라인 강의실, 80% 시청 시 출석",
          "반별 출석부",
          "입학 승인",
          "공지 보내기"
        ]
      },
      "build": {
        "features": [
          "영상 80% 이상 보면 출석 자동 처리",
          "현장·온라인·결석 출석부 한 번에",
          "반별 공지 문자"
        ],
        "screens": [
          {
            "alt": "불교대학 홈",
            "src": "/portfolio/admin/mvp-malgeun.jpg"
          },
          {
            "alt": "관리자 출석부",
            "src": "/portfolio/admin/mvp-malgeun-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "과정과 반 소개",
            "name": "홈"
          },
          {
            "body": "반 선택과 신청서",
            "name": "입학 신청"
          },
          {
            "body": "영상 시청과 출석",
            "name": "강의실"
          },
          {
            "body": "출석부, 입학 신청, 공지",
            "name": "관리자"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "수업료 납부",
          "법명 수계 기록"
        ]
      },
      "requirement": {
        "summary": "입학 원서는 종이, 출석은 반장 수기 기록이라 결석 확인과 수료 판정에 시간이 걸렸습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "불교대학 입학 신청과 온라인 강의실, 시청률 기반 출석, 반별 출석부와 공지를 관리하는 학사 플랫폼입니다.",
    "slug": "mvp-malgeun",
    "service": "web",
    "client": "사찰 불교대학 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "year": 2026,
    "category": "불교대학",
    "metrics": [],
    "title": "입학부터 온라인 수업 출석까지",
    "ax": true
  },
  {
    "mvp": true,
    "industry": "커머스 운영",
    "period": "2026년 11월",
    "solution": [
      "주문 파일 업로드 후 채널 구분 없이 한 목록",
      "안전재고 아래 상품 자동 표시",
      "정산 예정 금액과 입금액 비교, 차이 건 표시"
    ],
    "url": "https://dotmate.co.kr/mvp/moa-ops/",
    "problem": [
      "채널마다 관리자 화면을 따로 열고 엑셀로 합치느라 출고와 정산 확인에 매일 2–3시간을 쓰고 있었습니다."
    ],
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "image": "/portfolio/admin/mvp-moa-ops.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "채널 API 자동 연동",
          "택배사 송장 자동 등록"
        ],
        "problem": "채널마다 관리자 화면을 따로 열고 엑셀로 합치느라 출고와 정산 확인에 매일 2–3시간을 쓰고 있었습니다.",
        "roles": [
          {
            "body": "오늘 출고할 주문과 품절 위험 상품을 먼저 봅니다",
            "name": "운영 담당"
          },
          {
            "body": "채널별 매출과 정산 차이를 확인합니다",
            "name": "대표"
          }
        ],
        "scope": [
          "채널별 주문 파일 올리기와 통합 주문 목록",
          "상품별 재고와 안전재고 알림",
          "채널 정산 금액과 실제 입금 대사",
          "최근 14일 채널별 매출"
        ]
      },
      "build": {
        "features": [
          "주문 파일 업로드 후 채널 구분 없이 한 목록",
          "안전재고 아래 상품 자동 표시",
          "정산 예정 금액과 입금액 비교, 차이 건 표시"
        ],
        "screens": [
          {
            "alt": "운영센터 홈",
            "src": "/portfolio/admin/mvp-moa-ops.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "오늘 출고 건수, 품절 위험, 정산 차이",
            "name": "홈"
          },
          {
            "body": "채널을 섞어 오래 기다린 순으로 출고",
            "name": "통합 주문"
          },
          {
            "body": "안전재고 아래 상품 발주",
            "name": "재고"
          },
          {
            "body": "차이 난 건만 골라 확인",
            "name": "정산 대사"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "채널 API 자동 연동",
          "택배사 송장 자동 등록"
        ]
      },
      "requirement": {
        "summary": "채널마다 관리자 화면을 따로 열고 엑셀로 합치느라 출고와 정산 확인에 매일 2–3시간을 쓰고 있었습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "스마트스토어·쿠팡·자사몰·카카오 주문을 한 목록으로 모으고, 안전재고 알림과 채널별 정산 차이를 매일 아침 확인하는 운영센터입니다.",
    "slug": "mvp-moa-ops",
    "service": "commerce",
    "client": "생활용품 커머스 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "category": "커머스 운영",
    "year": 2026,
    "metrics": [],
    "title": "여러 판매 채널 주문·재고·정산을 한 화면에서",
    "ax": true
  },
  {
    "mvp": true,
    "industry": "방문요양",
    "period": "2026년 11월",
    "solution": [
      "기록을 남겨야 방문 종료",
      "앞뒤 일정과 이동 시간이 겹치지 않는 대체 인력만 표시",
      "월 한도 넘을 어르신 미리 표시"
    ],
    "url": "https://dotmate.co.kr/mvp/neulgyeot/",
    "problem": [
      "보호자는 오늘 무엇을 해 드렸는지 알 길이 없어 센터로 전화가 잦고, 요양보호사 결근 시 대체 인력 찾기가 오래 걸렸습니다."
    ],
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "image": "/portfolio/admin/mvp-neulgyeot.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "공단 시스템 자동 전송",
          "급여 정산"
        ],
        "problem": "보호자는 오늘 무엇을 해 드렸는지 알 길이 없어 센터로 전화가 잦고, 요양보호사 결근 시 대체 인력 찾기가 오래 걸렸습니다.",
        "roles": [
          {
            "body": "방문을 시작·종료하고 돌봄 기록을 남깁니다",
            "name": "요양보호사"
          },
          {
            "body": "매일 기록과 이용 내역을 봅니다",
            "name": "보호자"
          },
          {
            "body": "오늘 방문 상태와 배치표, 청구를 관리합니다",
            "name": "센터장"
          }
        ],
        "scope": [
          "요양보호사 앱 방문 시작·기록·종료",
          "보호자 앱 돌봄 기록과 월 한도",
          "시작 안 한 방문 알림",
          "주간 배치표와 대체 배정",
          "공단 청구 집계"
        ]
      },
      "build": {
        "features": [
          "기록을 남겨야 방문 종료",
          "앞뒤 일정과 이동 시간이 겹치지 않는 대체 인력만 표시",
          "월 한도 넘을 어르신 미리 표시"
        ],
        "screens": [
          {
            "alt": "보호자 앱",
            "src": "/portfolio/admin/mvp-neulgyeot.jpg"
          },
          {
            "alt": "센터장 오늘 방문",
            "src": "/portfolio/admin/mvp-neulgyeot-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "오늘 방문, 이번 주, 내 근무",
            "name": "요양보호사 앱"
          },
          {
            "body": "돌봄 기록, 이용 내역, 센터",
            "name": "보호자 앱"
          },
          {
            "body": "오늘 방문, 배치표, 어르신, 요양보호사, 청구",
            "name": "센터장"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "공단 시스템 자동 전송",
          "급여 정산"
        ]
      },
      "requirement": {
        "summary": "보호자는 오늘 무엇을 해 드렸는지 알 길이 없어 센터로 전화가 잦고, 요양보호사 결근 시 대체 인력 찾기가 오래 걸렸습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "요양보호사는 태그로 방문을 시작하고 돌봄 기록을 남겨 종료하며, 보호자는 매일 기록과 한도 사용을 보고, 센터장은 지각 알림과 주간 배치, 청구를 관리합니다.",
    "slug": "mvp-neulgyeot",
    "service": "app",
    "client": "방문요양센터 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "year": 2026,
    "category": "방문요양",
    "metrics": [],
    "title": "방문 기록을 보호자에게 매일 그대로",
    "ax": true
  },
  {
    "mvp": true,
    "industry": "프리미엄 요양원",
    "solution": [
      "직원 기록이 보호자 앱에 바로 보임",
      "면회 시간대별 인원 제한",
      "상담 신청 단계 관리"
    ],
    "period": "2026년 12월",
    "url": "https://dotmate.co.kr/mvp/ondam/",
    "problem": [
      "보호자는 면회 때만 부모님 상태를 알 수 있었고, 면회 예약과 상담 문의를 전화로 받았습니다."
    ],
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "image": "/portfolio/admin/mvp-ondam.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "간호 기록 연동",
          "비용 청구서"
        ],
        "problem": "보호자는 면회 때만 부모님 상태를 알 수 있었고, 면회 예약과 상담 문의를 전화로 받았습니다.",
        "roles": [
          {
            "body": "오늘 기록을 보고 면회를 예약합니다",
            "name": "보호자"
          },
          {
            "body": "식사·활동·건강 기록을 남깁니다",
            "name": "직원"
          },
          {
            "body": "입소 상담을 관리합니다",
            "name": "상담 담당"
          }
        ],
        "scope": [
          "입소 상담 홈페이지",
          "보호자 앱 오늘 기록",
          "면회 예약",
          "직원 기록 입력과 상담 관리"
        ]
      },
      "build": {
        "features": [
          "직원 기록이 보호자 앱에 바로 보임",
          "면회 시간대별 인원 제한",
          "상담 신청 단계 관리"
        ],
        "screens": [
          {
            "alt": "요양원 홈페이지",
            "src": "/portfolio/admin/mvp-ondam.jpg"
          },
          {
            "alt": "직원용 화면",
            "src": "/portfolio/admin/mvp-ondam-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "생활 소개와 상담 신청",
            "name": "홈페이지"
          },
          {
            "body": "오늘, 면회 예약",
            "name": "보호자 앱"
          },
          {
            "body": "기록, 상담",
            "name": "직원용"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "간호 기록 연동",
          "비용 청구서"
        ]
      },
      "requirement": {
        "summary": "보호자는 면회 때만 부모님 상태를 알 수 있었고, 면회 예약과 상담 문의를 전화로 받았습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "입소 상담 홈페이지와 보호자 앱(오늘 기록, 면회 예약), 직원용 기록 화면으로 요양원 하루를 보호자와 나누는 플랫폼입니다.",
    "slug": "mvp-ondam",
    "service": "web",
    "client": "프리미엄 요양원 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "category": "프리미엄 요양원",
    "year": 2026,
    "metrics": [],
    "title": "부모님의 하루를 매일 보여 드리는 요양원",
    "ax": true
  },
  {
    "mvp": true,
    "industry": "B2B AS·출장 수리",
    "period": "2026년 12월",
    "solution": [
      "보증 기간이면 무상으로 자동 표시",
      "같은 시간 기사 일정 겹치면 경고",
      "같은 장비 이전 AS 원인 함께 표시"
    ],
    "url": "https://dotmate.co.kr/mvp/ongyeol/",
    "problem": [
      "AS 요청을 전화로 받아 화이트보드에 기사 일정을 적다 보니, 매장은 기사가 언제 오는지 몰라 다시 전화했고 장비별 수리 이력도 남지 않았습니다."
    ],
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "image": "/portfolio/admin/mvp-ongyeol.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "기사 위치 실시간 표시",
          "부품 재고 연동"
        ],
        "problem": "AS 요청을 전화로 받아 화이트보드에 기사 일정을 적다 보니, 매장은 기사가 언제 오는지 몰라 다시 전화했고 장비별 수리 이력도 남지 않았습니다.",
        "roles": [
          {
            "body": "장비를 골라 증상·사진·희망 시간을 접수하고 방문 일정을 봅니다",
            "name": "매장 점장"
          },
          {
            "body": "대기 건을 기사 일정에 배정합니다",
            "name": "AS 센터 배차 담당"
          },
          {
            "body": "원인·조치·청구 금액을 기록합니다",
            "name": "출장 기사"
          }
        ],
        "scope": [
          "매장 장비 목록과 보증 기간",
          "증상 선택·사진 첨부 AS 접수",
          "기사별 시간대 배차표와 겹침 경고",
          "장비 종류·권역에 맞는 기사 추천",
          "작업 완료 보고와 청구 금액"
        ]
      },
      "build": {
        "features": [
          "보증 기간이면 무상으로 자동 표시",
          "같은 시간 기사 일정 겹치면 경고",
          "같은 장비 이전 AS 원인 함께 표시"
        ],
        "screens": [
          {
            "alt": "AS 센터 배차 화면",
            "src": "/portfolio/admin/mvp-ongyeol.jpg"
          },
          {
            "alt": "매장 AS 접수 화면",
            "src": "/portfolio/admin/mvp-ongyeol-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "우리 매장 장비, 접수, 진행 상태, 지난 AS",
            "name": "매장 AS 접수"
          },
          {
            "body": "배정 대기, 기사별 일정",
            "name": "배차"
          },
          {
            "body": "매장·장비·증상·상태",
            "name": "AS 내역"
          },
          {
            "body": "S/N, 설치일, 보증, AS 횟수",
            "name": "설치 장비"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "기사 위치 실시간 표시",
          "부품 재고 연동"
        ]
      },
      "requirement": {
        "summary": "AS 요청을 전화로 받아 화이트보드에 기사 일정을 적다 보니, 매장은 기사가 언제 오는지 몰라 다시 전화했고 장비별 수리 이력도 남지 않았습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "매장이 휴대폰으로 장비를 골라 증상과 사진을 올리면 AS 센터가 장비 종류와 권역에 맞는 기사를 시간대별로 배차하고, 작업 완료 보고가 매장 화면에 바로 보이는 AS 관리 시스템입니다.",
    "slug": "mvp-ongyeol",
    "service": "web",
    "client": "업소용 주방기기 유통·AS 업체 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "year": 2026,
    "category": "B2B AS·출장 수리",
    "ax": true,
    "metrics": [],
    "title": "매장 AS 접수부터 기사 배차·작업 보고까지"
  },
  {
    "mvp": true,
    "industry": "와디즈 메이커",
    "period": "2026년 11월",
    "solution": [
      "서포터 인증 후 전용 가격 적용",
      "배치별 예약 주문과 출고 순서",
      "재고가 들어오면 알림 대기자에게 문자"
    ],
    "url": "https://dotmate.co.kr/mvp/orot/",
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "problem": [
      "펀딩마다 모인 서포터가 펀딩이 끝나면 흩어지고, 다음 제품 때 처음부터 다시 모아야 했습니다."
    ],
    "image": "/portfolio/admin/mvp-orot.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "회원 등급별 쿠폰",
          "펀딩 플랫폼 데이터 자동 가져오기"
        ],
        "problem": "펀딩마다 모인 서포터가 펀딩이 끝나면 흩어지고, 다음 제품 때 처음부터 다시 모아야 했습니다.",
        "roles": [
          {
            "body": "서포터 인증 후 혜택가로 사거나 다음 배치를 예약합니다",
            "name": "고객"
          },
          {
            "body": "예약 주문과 재입고 알림 대기를 보고 생산량을 정합니다",
            "name": "메이커"
          }
        ],
        "scope": [
          "상품 상세와 서포터 인증 혜택",
          "다음 생산 배치 예약 주문",
          "재입고 알림 신청",
          "관리자 주문·재고·입고 알림"
        ]
      },
      "build": {
        "features": [
          "서포터 인증 후 전용 가격 적용",
          "배치별 예약 주문과 출고 순서",
          "재고가 들어오면 알림 대기자에게 문자"
        ],
        "screens": [
          {
            "alt": "브랜드 스토어 상품 상세",
            "src": "/portfolio/admin/mvp-orot.jpg"
          },
          {
            "alt": "관리자 홈",
            "src": "/portfolio/admin/mvp-orot-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "옵션, 배치별 출고 시기",
            "name": "상품 상세"
          },
          {
            "body": "펀딩 후원 번호로 확인",
            "name": "서포터 인증"
          },
          {
            "body": "결제 후 배치 순번 안내",
            "name": "주문·예약"
          },
          {
            "body": "서포터가 고객이 된 비율, 입고 알림 발송",
            "name": "관리자"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "회원 등급별 쿠폰",
          "펀딩 플랫폼 데이터 자동 가져오기"
        ]
      },
      "requirement": {
        "summary": "펀딩마다 모인 서포터가 펀딩이 끝나면 흩어지고, 다음 제품 때 처음부터 다시 모아야 했습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "펀딩이 끝난 뒤에도 서포터가 자사몰에서 다시 사도록, 서포터 인증 혜택과 예약 주문, 재입고 알림을 갖춘 브랜드 스토어입니다.",
    "slug": "mvp-orot",
    "service": "commerce",
    "client": "펀딩 출신 소형가전 브랜드 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "year": 2026,
    "category": "와디즈 메이커",
    "metrics": [],
    "title": "펀딩 서포터를 자사몰 고객으로",
    "ax": true
  },
  {
    "mvp": true,
    "industry": "로컬푸드·공공급식",
    "solution": [
      "부족 품목을 농가 앱에 바로 알림",
      "검수 결과가 정산에 자동 반영",
      "학교별 배분표 자동 계산"
    ],
    "period": "2026년 11월",
    "url": "https://dotmate.co.kr/mvp/purundeul/",
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "problem": [
      "학교 발주량과 농가 출하량을 전화로 맞추다 보니 부족분을 납품 전날에야 알게 됐습니다."
    ],
    "image": "/portfolio/admin/mvp-purundeul.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "학교 영양사용 발주 화면 고도화",
          "친환경 인증 서류 관리"
        ],
        "problem": "학교 발주량과 농가 출하량을 전화로 맞추다 보니 부족분을 납품 전날에야 알게 됐습니다.",
        "roles": [
          {
            "body": "출하를 등록하고 정산을 확인합니다",
            "name": "농가"
          },
          {
            "body": "품목별 확보율을 보고 부족분을 농가에 요청합니다",
            "name": "센터"
          },
          {
            "body": "주간 발주를 넣습니다",
            "name": "학교"
          }
        ],
        "scope": [
          "농가 출하 등록 앱",
          "품목별 발주 대비 확보율",
          "입고 검수",
          "학교별 배분·배송",
          "농가 월 정산"
        ]
      },
      "build": {
        "features": [
          "부족 품목을 농가 앱에 바로 알림",
          "검수 결과가 정산에 자동 반영",
          "학교별 배분표 자동 계산"
        ],
        "screens": [
          {
            "alt": "농가 출하 앱",
            "src": "/portfolio/admin/mvp-purundeul.jpg"
          },
          {
            "alt": "센터 수급 현황",
            "src": "/portfolio/admin/mvp-purundeul-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "출하 등록, 내 출하, 정산",
            "name": "농가 앱"
          },
          {
            "body": "품목별 발주와 확보",
            "name": "수급 현황"
          },
          {
            "body": "등급·수량 확인",
            "name": "입고 검수"
          },
          {
            "body": "학교별 배송표",
            "name": "배분·배송"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "학교 영양사용 발주 화면 고도화",
          "친환경 인증 서류 관리"
        ]
      },
      "requirement": {
        "summary": "학교 발주량과 농가 출하량을 전화로 맞추다 보니 부족분을 납품 전날에야 알게 됐습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "농가는 휴대폰으로 출하를 등록하고, 센터는 학교 발주 대비 수급과 입고 검수, 배분·배송, 농가 정산을 관리합니다.",
    "slug": "mvp-purundeul",
    "service": "app",
    "client": "공공급식지원센터 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "category": "로컬푸드·공공급식",
    "year": 2026,
    "metrics": [],
    "title": "농가 출하부터 학교 배분, 정산까지",
    "ax": true
  },
  {
    "mvp": true,
    "industry": "인디 레이블",
    "period": "2026년 12월",
    "solution": [
      "회원 선오픈 시간 동안 비회원 구매 잠금",
      "한정판 시리얼 번호 발급",
      "주문 여러 건 상태 한 번에 변경"
    ],
    "url": "https://dotmate.co.kr/mvp/saebyeok/",
    "problem": [
      "한정판이 열리면 일반 쇼핑몰에서 순식간에 품절되고, 정작 오래된 팬은 사지 못한다는 불만이 컸습니다."
    ],
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "image": "/portfolio/admin/mvp-saebyeok.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "음원 다운로드 판매",
          "공연 티켓 좌석 선택"
        ],
        "problem": "한정판이 열리면 일반 쇼핑몰에서 순식간에 품절되고, 정작 오래된 팬은 사지 못한다는 불만이 컸습니다.",
        "roles": [
          {
            "body": "회원 선오픈 시간에 한정판을 삽니다",
            "name": "팬"
          },
          {
            "body": "주문 상태를 묶어서 바꾸고 재고와 회원을 관리합니다",
            "name": "레이블"
          }
        ],
        "scope": [
          "회원 먼저 구매 잠금과 남은 시간",
          "장바구니·결제",
          "새벽회원 가입",
          "공연 일정",
          "관리자 주문 일괄 처리, 한정판 재고"
        ]
      },
      "build": {
        "features": [
          "회원 선오픈 시간 동안 비회원 구매 잠금",
          "한정판 시리얼 번호 발급",
          "주문 여러 건 상태 한 번에 변경"
        ],
        "screens": [
          {
            "alt": "공식 스토어",
            "src": "/portfolio/admin/mvp-saebyeok.jpg"
          },
          {
            "alt": "관리자 대시보드",
            "src": "/portfolio/admin/mvp-saebyeok-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "새 한정판과 회원 선오픈",
            "name": "스토어"
          },
          {
            "body": "남은 시간과 수량",
            "name": "상품"
          },
          {
            "body": "시리얼 번호가 붙은 완료 화면",
            "name": "결제"
          },
          {
            "body": "대시보드, 주문, 상품, 회원",
            "name": "관리자"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "음원 다운로드 판매",
          "공연 티켓 좌석 선택"
        ]
      },
      "requirement": {
        "summary": "한정판이 열리면 일반 쇼핑몰에서 순식간에 품절되고, 정작 오래된 팬은 사지 못한다는 불만이 컸습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "LP·굿즈 한정판을 회원 먼저 판매하고, 공연 일정과 회원제를 함께 운영하는 레이블 공식 스토어입니다.",
    "slug": "mvp-saebyeok",
    "service": "commerce",
    "client": "인디 음반 레이블 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "year": 2026,
    "category": "인디 레이블",
    "metrics": [],
    "title": "한정판 굿즈와 팬 회원을 직접 운영하는 공식 스토어",
    "ax": true
  },
  {
    "mvp": true,
    "industry": "B2B 거래처 주문",
    "period": "2026년 12월",
    "solution": [
      "거래처마다 다른 단가가 주문 화면과 명세서에 자동 적용",
      "마감 시간 전까지 주문 수정 가능",
      "오늘 주문을 품목별 합계와 거래처별 수량으로 바로 피킹"
    ],
    "url": "https://dotmate.co.kr/mvp/saecham/",
    "problem": [
      "거래처 주문이 밤늦게 카톡과 문자로 들어와 엑셀로 옮겨 적었고, 거래처마다 다른 단가와 미수금을 따로 관리해 출고 실수와 정산 누락이 잦았습니다."
    ],
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "image": "/portfolio/admin/mvp-saecham.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "가상계좌 입금 자동 대사",
          "배송 기사 앱과 도착 사진",
          "재고·매입 관리"
        ],
        "problem": "거래처 주문이 밤늦게 카톡과 문자로 들어와 엑셀로 옮겨 적었고, 거래처마다 다른 단가와 미수금을 따로 관리해 출고 실수와 정산 누락이 잦았습니다.",
        "roles": [
          {
            "body": "약정 단가로 품목을 담아 마감 전에 주문하고 명세서와 미결제 금액을 봅니다",
            "name": "거래처 (식당 사장님)"
          },
          {
            "body": "주문을 확인하고 품목별 출고 수량과 배송 순서를 뽑습니다",
            "name": "도매사 사무실"
          },
          {
            "body": "거래처 단가 등급과 미수금을 관리합니다",
            "name": "영업·정산 담당"
          }
        ],
        "scope": [
          "거래처 전용 주문 앱 (자주 사는 품목, 지난 주문 다시 담기, 마감 시간 안내)",
          "거래처별 단가 등급과 약정가",
          "오늘 주문 확인과 미주문 거래처 알림",
          "품목별 출고 피킹 리스트",
          "차량별 배송 순서",
          "거래처 미수금과 명세서"
        ]
      },
      "build": {
        "features": [
          "거래처마다 다른 단가가 주문 화면과 명세서에 자동 적용",
          "마감 시간 전까지 주문 수정 가능",
          "오늘 주문을 품목별 합계와 거래처별 수량으로 바로 피킹"
        ],
        "screens": [
          {
            "alt": "거래처 주문 앱",
            "src": "/portfolio/admin/mvp-saecham.jpg"
          },
          {
            "alt": "도매사 오늘 주문 화면",
            "src": "/portfolio/admin/mvp-saecham-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "약정가가 적용된 품목, 지난 주문 그대로 담기",
            "name": "주문하기"
          },
          {
            "body": "거래명세서 확인과 내려받기",
            "name": "주문 내역"
          },
          {
            "body": "이번 달 거래액, 미결제 금액, 입금 계좌",
            "name": "정산"
          },
          {
            "body": "마감까지 남은 시간, 확인 안 한 주문, 미주문 거래처",
            "name": "오늘 주문"
          },
          {
            "body": "품목별 합계 피킹과 차량별 배송 순서",
            "name": "출고·배송"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "가상계좌 입금 자동 대사",
          "배송 기사 앱과 도착 사진",
          "재고·매입 관리"
        ]
      },
      "requirement": {
        "summary": "거래처 주문이 밤늦게 카톡과 문자로 들어와 엑셀로 옮겨 적었고, 거래처마다 다른 단가와 미수금을 따로 관리해 출고 실수와 정산 누락이 잦았습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "식당 거래처는 자기 단가가 적용된 앱에서 지난 주문을 그대로 담아 주문하고, 도매사는 마감 시간 기준으로 주문을 모아 출고 피킹, 배송 순서, 거래처별 미수금을 관리하는 B2B 주문 플랫폼입니다.",
    "slug": "mvp-saecham",
    "service": "web",
    "client": "식자재 도매 유통사 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "year": 2026,
    "ax": true,
    "category": "B2B 거래처 주문",
    "metrics": [],
    "title": "카톡·전화 주문을 거래처 전용 주문 앱으로"
  },
  {
    "mvp": true,
    "industry": "B2B 협력사 포털",
    "period": "2026년 12월",
    "solution": [
      "협력사 출하 등록이 입고 화면에 바로 도착 예정으로 표시",
      "출하 등록 없는 오늘 납기 확인 요청",
      "입고 확정분만 협력사 정산에 반영"
    ],
    "url": "https://dotmate.co.kr/mvp/saegil/",
    "problem": [
      "납품 일정과 출하 정보를 전화·메일로 주고받아 도크에서 어떤 차량이 언제 오는지 몰랐고, 클레임 회신과 납기 실적도 엑셀로 따로 관리했습니다."
    ],
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "image": "/portfolio/admin/mvp-saegil.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "ERP 발주 자동 연동",
          "바코드 스캔 입고"
        ],
        "problem": "납품 일정과 출하 정보를 전화·메일로 주고받아 도크에서 어떤 차량이 언제 오는지 몰랐고, 클레임 회신과 납기 실적도 엑셀로 따로 관리했습니다.",
        "roles": [
          {
            "body": "납품 요청을 보고 출하 등록, 클레임 회신, 정산을 확인합니다",
            "name": "협력사 담당"
          },
          {
            "body": "도착 예정 차량을 보고 입고 확정·보류합니다",
            "name": "구매·입고 담당"
          },
          {
            "body": "협력사 납기·품질 점수를 봅니다",
            "name": "구매 팀장"
          }
        ],
        "scope": [
          "협력사 포털 납품 요청 (납기 지남 표시)",
          "출하 등록 (박스·로트·차량)과 라벨 미리보기",
          "도착 예정 차량과 입고 확정·검사 보류",
          "품질 클레임 회신과 승인·종결",
          "협력사 평가 (납기 70점 + 품질 30점)"
        ]
      },
      "build": {
        "features": [
          "협력사 출하 등록이 입고 화면에 바로 도착 예정으로 표시",
          "출하 등록 없는 오늘 납기 확인 요청",
          "입고 확정분만 협력사 정산에 반영"
        ],
        "screens": [
          {
            "alt": "협력사 포털 납품 요청",
            "src": "/portfolio/admin/mvp-saegil.jpg"
          },
          {
            "alt": "구매·입고 오늘 입고 화면",
            "src": "/portfolio/admin/mvp-saegil-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "납품 요청, 출하 내역, 품질 클레임, 정산",
            "name": "협력사 포털"
          },
          {
            "body": "도착 예정 차량, 출하 등록 없는 납기",
            "name": "오늘 입고"
          },
          {
            "body": "납기 준수율, 클레임, 점수",
            "name": "협력사 평가"
          },
          {
            "body": "미입고 발주, 클레임 진행",
            "name": "발주·클레임"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "ERP 발주 자동 연동",
          "바코드 스캔 입고"
        ]
      },
      "requirement": {
        "summary": "납품 일정과 출하 정보를 전화·메일로 주고받아 도크에서 어떤 차량이 언제 오는지 몰랐고, 클레임 회신과 납기 실적도 엑셀로 따로 관리했습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "협력사는 포털에서 납품 요청을 보고 출하 등록과 라벨 인쇄, 품질 클레임 회신, 정산 확인을 하고, 구매·입고 담당은 도착 예정 차량을 보고 입고 확정과 협력사 평가를 하는 협력사 포털입니다.",
    "slug": "mvp-saegil",
    "service": "web",
    "client": "자동차 부품 1차 협력사 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "category": "B2B 협력사 포털",
    "ax": true,
    "year": 2026,
    "metrics": [],
    "title": "협력사가 직접 출하 등록하는 납품·입고 포털"
  },
  {
    "mvp": true,
    "industry": "제조 품질 관리",
    "solution": [
      "사진 한 장으로 접수",
      "단계별 기한과 지연 표시",
      "반복 불량 자동 묶음"
    ],
    "period": "2026년 12월",
    "url": "https://dotmate.co.kr/mvp/sejin/",
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "problem": [
      "불량 보고가 카톡 사진과 엑셀 시트로 흩어져, 같은 불량이 반복되는지와 대책 기한이 지났는지를 회의 때마다 다시 찾았습니다."
    ],
    "image": "/portfolio/admin/mvp-sejin.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "고객사 8D 보고서 양식 출력",
          "검사 장비 측정값 연동"
        ],
        "problem": "불량 보고가 카톡 사진과 엑셀 시트로 흩어져, 같은 불량이 반복되는지와 대책 기한이 지났는지를 회의 때마다 다시 찾았습니다.",
        "roles": [
          {
            "body": "불량 사진과 품번, 유형을 휴대폰으로 올립니다",
            "name": "현장 작업자"
          },
          {
            "body": "원인과 대책을 적고 단계를 넘깁니다",
            "name": "품질 담당"
          },
          {
            "body": "기한 지난 이슈와 반복 불량을 봅니다",
            "name": "품질 팀장"
          }
        ],
        "scope": [
          "휴대폰 불량 등록 (사진·품번·유형·수량)",
          "접수→원인 분석→임시 조치→재발 방지→종결 보드",
          "이슈 상세의 원인·임시 조치·재발 방지 기록",
          "30일 내 같은 품번·유형 반복 불량 묶음",
          "기한 임박·초과 표시"
        ]
      },
      "build": {
        "features": [
          "사진 한 장으로 접수",
          "단계별 기한과 지연 표시",
          "반복 불량 자동 묶음"
        ],
        "screens": [
          {
            "alt": "품질팀 처리 보드",
            "src": "/portfolio/admin/mvp-sejin.jpg"
          },
          {
            "alt": "현장 불량 등록 화면",
            "src": "/portfolio/admin/mvp-sejin-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "사진, 품번, 유형, 수량",
            "name": "불량 등록"
          },
          {
            "body": "단계별 칸반과 기한",
            "name": "처리 보드"
          },
          {
            "body": "원인, 임시 조치, 재발 방지, 단계 넘기기",
            "name": "이슈 상세"
          },
          {
            "body": "30일 내 같은 품번·유형 묶음",
            "name": "반복 불량"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "고객사 8D 보고서 양식 출력",
          "검사 장비 측정값 연동"
        ]
      },
      "requirement": {
        "summary": "불량 보고가 카톡 사진과 엑셀 시트로 흩어져, 같은 불량이 반복되는지와 대책 기한이 지났는지를 회의 때마다 다시 찾았습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "현장에서 휴대폰으로 불량 사진과 품번을 올리면 품질팀 보드에 접수되고, 원인 분석·임시 조치·재발 방지·종결 단계와 반복 불량을 한곳에서 관리하는 품질 이슈 시스템입니다.",
    "slug": "mvp-sejin",
    "service": "web",
    "client": "자동차 부품 제조사 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "category": "제조 품질 관리",
    "ax": true,
    "year": 2026,
    "metrics": [],
    "title": "불량 사진 한 장으로 시작하는 품질 이슈 처리판"
  },
  {
    "mvp": true,
    "industry": "농촌체험마을",
    "solution": [
      "날짜별 정원과 남은 자리 자동 계산",
      "단체·기관 예약 표시",
      "확정 시 예약자에게 안내 문자"
    ],
    "period": "2026년 11월",
    "url": "https://dotmate.co.kr/mvp/solbaram/",
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "problem": [
      "전화와 문자로 예약을 받아 수첩에 적다 보니 중복 예약과 단체 예약 누락이 생겼습니다."
    ],
    "image": "/portfolio/admin/mvp-solbaram.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "단체 견적",
          "지역화폐 결제"
        ],
        "problem": "전화와 문자로 예약을 받아 수첩에 적다 보니 중복 예약과 단체 예약 누락이 생겼습니다.",
        "roles": [
          {
            "body": "날짜를 골라 체험이나 숙박을 예약합니다",
            "name": "방문객"
          },
          {
            "body": "새 예약을 확정하고 당일 명단을 봅니다",
            "name": "마을 사무장"
          }
        ],
        "scope": [
          "체험·숙박 프로그램 소개",
          "날짜별 남은 자리 예약",
          "관리자 새 예약 확정·거절",
          "날짜별 명단"
        ]
      },
      "build": {
        "features": [
          "날짜별 정원과 남은 자리 자동 계산",
          "단체·기관 예약 표시",
          "확정 시 예약자에게 안내 문자"
        ],
        "screens": [
          {
            "alt": "마을 예약 홈페이지",
            "src": "/portfolio/admin/mvp-solbaram.jpg"
          },
          {
            "alt": "관리자 새 예약 확인",
            "src": "/portfolio/admin/mvp-solbaram-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "계절 체험과 숙소",
            "name": "마을 홈"
          },
          {
            "body": "날짜, 인원, 연락처",
            "name": "예약"
          },
          {
            "body": "새 예약 확인, 날짜별 명단",
            "name": "관리자"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "단체 견적",
          "지역화폐 결제"
        ]
      },
      "requirement": {
        "summary": "전화와 문자로 예약을 받아 수첩에 적다 보니 중복 예약과 단체 예약 누락이 생겼습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "딸기 따기 같은 체험과 마을 숙박을 날짜별 남은 자리로 바로 예약하고, 사무장은 새 예약 확정과 날짜별 명단을 보는 예약 시스템입니다.",
    "slug": "mvp-solbaram",
    "service": "web",
    "client": "농촌체험휴양마을 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "category": "농촌체험마을",
    "year": 2026,
    "metrics": [],
    "title": "체험·숙박 예약을 마을 홈페이지에서 바로",
    "ax": true
  },
  {
    "mvp": true,
    "industry": "요양 법인 체인",
    "solution": [
      "두 지점 동시 대기",
      "빈 침대에 1지망 대기자 먼저 추천",
      "모자란 근무조에 여유 지점 인력 보내기"
    ],
    "period": "2026년 11월",
    "url": "https://dotmate.co.kr/mvp/solbit/",
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "problem": [
      "지점마다 대기자 명단을 따로 관리해, 한 지점에 빈 침대가 나도 다른 지점 대기자에게 연결되지 않았습니다."
    ],
    "image": "/portfolio/admin/mvp-solbit.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "입소 계약 전자서명",
          "지점별 손익"
        ],
        "problem": "지점마다 대기자 명단을 따로 관리해, 한 지점에 빈 침대가 나도 다른 지점 대기자에게 연결되지 않았습니다.",
        "roles": [
          {
            "body": "빈자리를 보고 상담과 대기를 신청합니다",
            "name": "보호자"
          },
          {
            "body": "지점 현황과 인력 기준을 봅니다",
            "name": "본부"
          },
          {
            "body": "빈 침대에 대기자를 배정합니다",
            "name": "지점 원장"
          }
        ],
        "scope": [
          "지점별 빈자리·대기 인원 공개",
          "1·2지망 대기 신청과 순번 조회",
          "지점 방 배치도",
          "통합 대기 침대 배정",
          "근무조별 인력 기준과 지점 간 지원"
        ]
      },
      "build": {
        "features": [
          "두 지점 동시 대기",
          "빈 침대에 1지망 대기자 먼저 추천",
          "모자란 근무조에 여유 지점 인력 보내기"
        ],
        "screens": [
          {
            "alt": "보호자 사이트",
            "src": "/portfolio/admin/mvp-solbit.jpg"
          },
          {
            "alt": "본부 전체 지점",
            "src": "/portfolio/admin/mvp-solbit-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "지점 찾기, 상담 신청, 순번 조회",
            "name": "보호자 사이트"
          },
          {
            "body": "입소율, 빈 침대, 인력, 사고",
            "name": "전체 지점"
          },
          {
            "body": "상담 단계와 침대 배정",
            "name": "통합 대기"
          },
          {
            "body": "근무조 부족과 지원 보내기",
            "name": "인력 배치"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "입소 계약 전자서명",
          "지점별 손익"
        ]
      },
      "requirement": {
        "summary": "지점마다 대기자 명단을 따로 관리해, 한 지점에 빈 침대가 나도 다른 지점 대기자에게 연결되지 않았습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "보호자는 지점별 빈자리를 보고 두 지점에 함께 대기 신청하며, 본부는 지점 입소율과 방 배치, 통합 대기 배정, 근무조 인력 기준을 관리합니다.",
    "slug": "mvp-solbit",
    "service": "web",
    "client": "요양원 운영 법인 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "category": "요양 법인 체인",
    "year": 2026,
    "metrics": [],
    "title": "여러 지점 빈자리와 대기를 본부에서 한눈에",
    "ax": true
  },
  {
    "mvp": true,
    "industry": "템플스테이",
    "solution": [
      "한·영 전환",
      "성별과 정원을 지키는 자동 방 배정",
      "참가자 언어에 맞춘 입재 안내 문자"
    ],
    "period": "2026년 11월",
    "url": "https://dotmate.co.kr/mvp/solhyang/",
    "problem": [
      "외국인 문의는 이메일로 오가고, 방 배정은 입재 전날 종이로 맞추느라 손이 많이 갔습니다."
    ],
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "image": "/portfolio/admin/mvp-solhyang.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "해외 카드 결제",
          "후기 모음"
        ],
        "problem": "외국인 문의는 이메일로 오가고, 방 배정은 입재 전날 종이로 맞추느라 손이 많이 갔습니다.",
        "roles": [
          {
            "body": "언어를 골라 프로그램과 날짜를 예약합니다",
            "name": "참가자"
          },
          {
            "body": "방을 배정하고 입재 안내를 보냅니다",
            "name": "종무소"
          }
        ],
        "scope": [
          "한국어·영어 예약 사이트",
          "날짜별 남은 자리",
          "방 배정판, 성별·정원 규칙과 자동 배정",
          "참가자 명단, 취소, 안내 문자"
        ]
      },
      "build": {
        "features": [
          "한·영 전환",
          "성별과 정원을 지키는 자동 방 배정",
          "참가자 언어에 맞춘 입재 안내 문자"
        ],
        "screens": [
          {
            "alt": "템플스테이 예약 홈",
            "src": "/portfolio/admin/mvp-solhyang.jpg"
          },
          {
            "alt": "관리자 방 배정",
            "src": "/portfolio/admin/mvp-solhyang-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "프로그램과 하루 일정",
            "name": "홈"
          },
          {
            "body": "날짜, 인원, 국적, 음식 제한",
            "name": "예약"
          },
          {
            "body": "방 배정, 참가자 명단",
            "name": "관리자"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "해외 카드 결제",
          "후기 모음"
        ]
      },
      "requirement": {
        "summary": "외국인 문의는 이메일로 오가고, 방 배정은 입재 전날 종이로 맞추느라 손이 많이 갔습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "한국어·영어로 프로그램과 날짜별 남은 자리를 보고 예약하며, 사찰은 성별·정원 규칙에 맞춰 방을 배정하고 참가자 명단을 관리합니다.",
    "slug": "mvp-solhyang",
    "service": "web",
    "client": "사찰 템플스테이 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "category": "템플스테이",
    "year": 2026,
    "metrics": [],
    "title": "외국인도 예약하는 템플스테이",
    "ax": true
  },
  {
    "mvp": true,
    "industry": "갤러리 뷰잉룸·작품 관리",
    "period": "2026년 12월",
    "solution": [
      "판매 확정하면 뷰잉룸에 빨간 점과 같은 작품 다른 문의 종료",
      "보류 중인 작품은 남은 시간 표시",
      "완납 후에만 보증서 발행과 작가 지급"
    ],
    "url": "https://dotmate.co.kr/mvp/soyeon/",
    "problem": [
      "전시 작품 가격을 문의해야만 알 수 있었고, 문의와 보류 요청이 문자와 DM으로 흩어져 같은 작품에 두 사람이 동시에 결정하는 일이 생겼습니다."
    ],
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "image": "/portfolio/admin/mvp-soyeon.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "온라인 결제",
          "작품 보증서 블록체인 기록"
        ],
        "problem": "전시 작품 가격을 문의해야만 알 수 있었고, 문의와 보류 요청이 문자와 DM으로 흩어져 같은 작품에 두 사람이 동시에 결정하는 일이 생겼습니다.",
        "roles": [
          {
            "body": "뷰잉룸에서 가격과 전시 이력을 보고 문의하거나 보류를 요청합니다",
            "name": "컬렉터"
          },
          {
            "body": "문의에 답하고 보류 승인·판매 확정을 합니다",
            "name": "갤러리 디렉터"
          },
          {
            "body": "결제·보증서·작가 지급과 컬렉터 목록을 관리합니다",
            "name": "갤러리 매니저"
          }
        ],
        "scope": [
          "가격과 판매 상태를 보여 주는 온라인 뷰잉룸",
          "구매 문의와 48시간 보류 요청",
          "문의·보류 처리와 판매 확정",
          "작품 재고와 위치·작가 몫",
          "결제 확인, 보증서 발행, 작가 지급",
          "컬렉터 목록과 뷰잉룸 링크 보내기"
        ]
      },
      "build": {
        "features": [
          "판매 확정하면 뷰잉룸에 빨간 점과 같은 작품 다른 문의 종료",
          "보류 중인 작품은 남은 시간 표시",
          "완납 후에만 보증서 발행과 작가 지급"
        ],
        "screens": [
          {
            "alt": "온라인 뷰잉룸",
            "src": "/portfolio/admin/mvp-soyeon.jpg"
          },
          {
            "alt": "갤러리 문의·보류 화면",
            "src": "/portfolio/admin/mvp-soyeon-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "전시 소개, 작품별 가격·상태, 문의·보류 요청",
            "name": "온라인 뷰잉룸"
          },
          {
            "body": "컬렉터 정보, 답장, 보류 승인, 판매 확정",
            "name": "문의·보류"
          },
          {
            "body": "이번 전시와 전체 재고",
            "name": "작품"
          },
          {
            "body": "결제·보증서·작가 지급, 컬렉터 관리",
            "name": "판매·컬렉터"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "온라인 결제",
          "작품 보증서 블록체인 기록"
        ]
      },
      "requirement": {
        "summary": "전시 작품 가격을 문의해야만 알 수 있었고, 문의와 보류 요청이 문자와 DM으로 흩어져 같은 작품에 두 사람이 동시에 결정하는 일이 생겼습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "전시 작품을 가격과 함께 온라인 뷰잉룸에 공개하고, 컬렉터의 구매 문의와 48시간 보류 요청을 받아 판매 확정, 보증서 발행, 작가 정산, 컬렉터 관리까지 하는 갤러리 운영 플랫폼입니다.",
    "slug": "mvp-soyeon",
    "service": "web",
    "client": "현대미술 갤러리 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "category": "갤러리 뷰잉룸·작품 관리",
    "ax": true,
    "year": 2026,
    "metrics": [],
    "title": "가격을 공개하는 온라인 뷰잉룸과 문의·보류·판매 관리"
  },
  {
    "mvp": true,
    "industry": "제조 설비 보전",
    "period": "2026년 12월",
    "solution": [
      "기준 범위 벗어난 측정값은 바로 이상 표시",
      "수리 완료 때 쓴 부품만큼 재고 차감",
      "고장이 잦은 설비 표시"
    ],
    "url": "https://dotmate.co.kr/mvp/taesung/",
    "problem": [
      "일상 점검표는 종이로 걸어 두고 고장은 전화로 받아, 어떤 설비가 자주 서는지와 예비 부품이 얼마나 남았는지 알기 어려웠습니다."
    ],
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "image": "/portfolio/admin/mvp-taesung.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "설비 가동 신호 자동 수집",
          "예방 보전 일정 자동 생성"
        ],
        "problem": "일상 점검표는 종이로 걸어 두고 고장은 전화로 받아, 어떤 설비가 자주 서는지와 예비 부품이 얼마나 남았는지 알기 어려웠습니다.",
        "roles": [
          {
            "body": "QR로 점검표를 열어 OK/NG와 측정값을 넣고 고장을 신고합니다",
            "name": "현장 작업자·보전 담당"
          },
          {
            "body": "고장을 배정하고 수리 완료 때 원인과 부품을 기록합니다",
            "name": "보전 팀장"
          }
        ],
        "scope": [
          "설비 QR 점검표 (OK/NG, 측정값 기준 범위)",
          "고장 신고와 수리 배정·완료",
          "설비별 고장 이력과 정지 시간",
          "최근 2주 점검 이행 표",
          "예비 부품 재고와 최소 수량 알림"
        ]
      },
      "build": {
        "features": [
          "기준 범위 벗어난 측정값은 바로 이상 표시",
          "수리 완료 때 쓴 부품만큼 재고 차감",
          "고장이 잦은 설비 표시"
        ],
        "screens": [
          {
            "alt": "설비 현황 관리 화면",
            "src": "/portfolio/admin/mvp-taesung.jpg"
          },
          {
            "alt": "현장 점검 앱",
            "src": "/portfolio/admin/mvp-taesung-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "오늘 점검할 설비, QR 찍기, 점검표, 고장 신고",
            "name": "현장 점검 앱"
          },
          {
            "body": "상태, 오늘 점검, 고장 횟수, 평균 수리 시간",
            "name": "설비 현황"
          },
          {
            "body": "배정, 원인, 사용 부품, 정지 시간",
            "name": "고장·수리"
          },
          {
            "body": "재고와 입고",
            "name": "예비 부품"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "설비 가동 신호 자동 수집",
          "예방 보전 일정 자동 생성"
        ]
      },
      "requirement": {
        "summary": "일상 점검표는 종이로 걸어 두고 고장은 전화로 받아, 어떤 설비가 자주 서는지와 예비 부품이 얼마나 남았는지 알기 어려웠습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "설비 옆 QR을 찍으면 점검표와 고장 이력이 열리고, 점검 결과와 고장 신고가 관리 화면의 설비 현황·수리 배정·예비 부품 재고로 이어지는 설비 보전 시스템입니다.",
    "slug": "mvp-taesung",
    "service": "web",
    "client": "프레스·가공 제조사 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "year": 2026,
    "category": "제조 설비 보전",
    "ax": true,
    "metrics": [],
    "title": "설비 QR로 하는 일상 점검과 고장 수리 기록"
  },
  {
    "mvp": true,
    "industry": "미술품 렌탈·큐레이션",
    "period": "2026년 12월",
    "solution": [
      "요청의 분위기·예산·벽 크기에 잘 맞는 작품 먼저 표시",
      "교체 완료하면 작품 위치와 고객 공간이 함께 바뀜",
      "구매 시 낸 대여료 일부 차감 계산"
    ],
    "url": "https://dotmate.co.kr/mvp/yeobaek/",
    "problem": [
      "상담은 전화와 카톡으로, 작품 위치와 교체 일정은 엑셀로 관리해 어떤 작품이 어느 공간에 걸려 있는지, 언제 바꿔야 하는지, 작가에게 얼마를 줘야 하는지 매번 다시 맞춰 봤습니다."
    ],
    "tech": [
      {
        "body": "React, TypeScript, 반응형 화면",
        "title": "웹 앱"
      }
    ],
    "image": "/portfolio/admin/mvp-yeobaek.jpg",
    "mvpCase": {
      "analysis": {
        "later": [
          "벽 사진 위에 작품 합성 미리보기",
          "정기 결제 연동"
        ],
        "problem": "상담은 전화와 카톡으로, 작품 위치와 교체 일정은 엑셀로 관리해 어떤 작품이 어느 공간에 걸려 있는지, 언제 바꿔야 하는지, 작가에게 얼마를 줘야 하는지 매번 다시 맞춰 봤습니다.",
        "roles": [
          {
            "body": "벽 사진과 분위기로 상담을 신청하고, 다음 교체 작품을 고르거나 구매합니다",
            "name": "공간 고객"
          },
          {
            "body": "분위기·예산·벽 크기에 맞는 작품을 골라 제안합니다",
            "name": "큐레이터"
          },
          {
            "body": "설치·교체 일정과 작품 위치, 작가 정산을 관리합니다",
            "name": "운영 담당"
          }
        ],
        "scope": [
          "공간 상담 신청 (공간 종류, 벽 사진·크기, 분위기, 월 예산)",
          "분위기·예산·크기로 정렬되는 작품 제안 도구",
          "고객 공간 화면: 걸린 작품, 다음 교체 후보 선택, 구매 상담",
          "설치·교체 일정과 작품 위치 자동 반영",
          "작가별 대여료 정산"
        ]
      },
      "build": {
        "features": [
          "요청의 분위기·예산·벽 크기에 잘 맞는 작품 먼저 표시",
          "교체 완료하면 작품 위치와 고객 공간이 함께 바뀜",
          "구매 시 낸 대여료 일부 차감 계산"
        ],
        "screens": [
          {
            "alt": "고객 사이트",
            "src": "/portfolio/admin/mvp-yeobaek.jpg"
          },
          {
            "alt": "큐레이터 상담·제안 화면",
            "src": "/portfolio/admin/mvp-yeobaek-2.jpg"
          }
        ],
        "tech": [
          "React",
          "TypeScript",
          "Tailwind CSS"
        ]
      },
      "design": {
        "flow": [
          {
            "body": "작품 둘러보기, 공간 상담 신청, 우리 공간",
            "name": "고객 사이트"
          },
          {
            "body": "요청별 작품 추천과 제안서 발송",
            "name": "상담·제안"
          },
          {
            "body": "방문 일정, 회수·설치 작품, 완료 처리",
            "name": "설치·교체"
          },
          {
            "body": "작품 위치와 대여 횟수, 작가 정산",
            "name": "작품·정산"
          }
        ]
      },
      "next": {
        "outcome": "declined",
        "roadmap": [
          "벽 사진 위에 작품 합성 미리보기",
          "정기 결제 연동"
        ]
      },
      "requirement": {
        "summary": "상담은 전화와 카톡으로, 작품 위치와 교체 일정은 엑셀로 관리해 어떤 작품이 어느 공간에 걸려 있는지, 언제 바꿔야 하는지, 작가에게 얼마를 줘야 하는지 매번 다시 맞춰 봤습니다. 이 문제를 줄이는 화면을 먼저 MVP로 확인하고 싶다는 요구입니다."
      },
      "review": {
        "checked": [
          "사용자 화면과 관리자 화면을 실제 데이터 흐름대로 확인"
        ]
      }
    },
    "results": [],
    "summary": "사무실, 병원, 카페가 벽 사진과 크기, 분위기, 월 예산을 보내면 큐레이터가 맞는 작품 3점을 골라 제안하고, 설치·3개월 교체·구매 전환과 작가 정산까지 이어지는 미술품 렌탈 플랫폼입니다.",
    "slug": "mvp-yeobaek",
    "service": "web",
    "client": "미술품 렌탈·큐레이션 업체 (고객사 업체명 비공개- 임시 브랜드명 사용)",
    "month": 12,
    "year": 2026,
    "ax": true,
    "category": "미술품 렌탈·큐레이션",
    "metrics": [],
    "title": "공간 사진으로 시작하는 기업·매장 미술품 렌탈"
  },
  // </관리자에서 올린 사례>
];

/** 최신순 정렬 */
export const sortedProjects = () => [...projects].sort((a, b) => b.year * 100 + b.month - (a.year * 100 + a.month));

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
