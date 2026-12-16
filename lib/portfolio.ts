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
  // <관리자에서 올린 사례: scripts/sync-admin-portfolio.mjs가 씁니다>
  {
    "mvp": true,
    "industry": "액셀러레이터",
    "solution": [
      "지원서 접수와 마감 관리",
      "심사역별 점수 집계와 동점 표시",
      "보육 기업 지표 추이 그래프"
    ],
    "period": "2026년 12월",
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
    "client": "초기 스타트업 액셀러레이터 (비공개)",
    "month": 12,
    "year": 2026,
    "category": "액셀러레이터",
    "metrics": [],
    "title": "모집부터 심사, 보육 지표까지 한 곳에서",
    "ax": true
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
    "client": "청년창업센터 (비공개)",
    "month": 12,
    "category": "청년창업센터",
    "year": 2026,
    "metrics": [],
    "title": "회의실 예약과 입주사 관리를 한 포털로",
    "ax": true
  },
  {
    "mvp": true,
    "industry": "평생학습관",
    "solution": [
      "관내 주민 먼저 뽑는 추첨",
      "취소 즉시 대기 1번 자동 승급과 문자",
      "출석률로 수료 자동 판정"
    ],
    "period": "2026년 12월",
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
    "client": "지자체 평생학습관 (비공개)",
    "month": 12,
    "year": 2026,
    "category": "평생학습관",
    "metrics": [],
    "title": "어르신도 쉽게 쓰는 강좌 신청과 추첨",
    "ax": true
  },
  // </관리자에서 올린 사례>
];

/** 최신순 정렬 */
export const sortedProjects = () => [...projects].sort((a, b) => b.year * 100 + b.month - (a.year * 100 + a.month));

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
