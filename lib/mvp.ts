// 24시간 MVP 상담 흐름. 메인, 상담하기, FAQ, llms.txt가 같은 내용을 씁니다.
// 24시간은 MVP 범위를 정한 때부터 영업일 기준(주말·공휴일 제외)으로 셉니다.
export const mvpSteps: { title: string; body: string; hot?: boolean }[] = [
  { title: "문의", body: "상담하기에서 “요구사항 보내기”를 고릅니다. 3분이면 됩니다." },
  { title: "요구사항 정의", body: "만들고 싶은 것, 쓰는 사람, 꼭 되어야 하는 기능을 함께 정리합니다." },
  { title: "MVP 범위 결정", body: "24시간 안에 만들 핵심 화면과 핵심 기능을 정해 알려 드리고, 함께 확정합니다." },
  { title: "24시간 안에 개발", body: "범위를 정한 때부터 24시간 안에 직접 써 볼 수 있는 MVP 링크를 보내 드립니다. 주말·공휴일은 빼고 셉니다.", hot: true },
  { title: "고객사 확인", body: "직접 눌러 보고 고칠 점과 더할 기능을 정리합니다." },
  { title: "계약 여부 결정", body: "계약하면 비용을 협의하고 본 개발로 이어 갑니다. 계약하지 않아도 비용은 없습니다." },
];

export const mvpTerms: { title: string; body: string }[] = [
  { title: "MVP에 들어가는 것", body: "핵심 화면과 핵심 주요 기능까지. 실제로 눌러 보고 판단할 수 있는 수준으로 만듭니다." },
  { title: "비용", body: "MVP를 확인하는 단계까지는 비용이 없습니다. 계약할 때 범위에 맞춰 협의해 정합니다." },
  { title: "소유와 소스 코드", body: "MVP의 도메인과 소스 코드는 닷메이트 소유입니다. 계약 후 개발이 끝나면 소스 코드 전체를 넘겨 드립니다." },
  { title: "계약하지 않으면", body: "비용은 받지 않습니다. 대신 만든 MVP는 닷메이트 포트폴리오의 ‘MVP 개발’ 사례로 쓰일 수 있습니다. 회사명은 고객 동의 없이 밝히지 않고, 받은 자료는 삭제합니다." },
];

// 무료 MVP 운영 규칙. 무료 남용과 접수 폭주를 막기 위해 메인, 상담하기, FAQ에 같은 값을 씁니다.
export const mvpRules = { perCompany: 1, freeRevisions: 1, linkDays: 14, dailySlots: 2 };
export const mvpRuleList: string[] = [
  `무료 MVP는 회사당 ${mvpRules.perCompany}회 만들어 드립니다.`,
  `MVP를 받은 뒤 무료 수정은 ${mvpRules.freeRevisions}회입니다. 그 밖의 변경은 계약 후 본 개발에서 이어 갑니다.`,
  `MVP 링크는 보내 드린 날부터 ${mvpRules.linkDays}일 동안 열어 둡니다.`,
  `하루 ${mvpRules.dailySlots}건까지 착수합니다. 접수가 많으면 착수일을 먼저 알려 드립니다.`,
  "계약하지 않으면 보내 주신 자료는 삭제합니다.",
];
