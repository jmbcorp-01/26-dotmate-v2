# 닷메이트 영업 관리 (admin.dotmate.co.kr)

영업 관리 시스템 1단계: 관리자 로그인과 CRM. 기획·설계는 프로젝트의 "영업 관리 시스템 기획·설계서" 문서를 따릅니다.

| 화면 | 하는 일 |
| --- | --- |
| `/` 대시보드 | 이번 달 퍼널(목표: 발굴 100 → 계약 2), 다음 할 일, 예상 금액 |
| `/pipeline/` | 영업 건 칸반 (발굴 → 진단 → 미니 제안 → 미팅·데모 → PoC → 본계약·운영, 보류) |
| `/companies/` | 타겟 기업 목록, 산업·등급 필터, 기업 추가 |
| `/company/?id=` | 기업 정보, 100점 스코어링(A/B/C 자동), 영업 건, 담당자(수신 동의·거부), 활동 기록 |
| `/inquiry/` | 무료 진단 신청 메일 본문 붙여넣기 → 기업·담당자·영업 건 등록 |
| `/import/` | 엑셀·구글 시트 표 붙여넣기로 기업 일괄 등록 (중복 건너뜀) |
| `/outreach/` | 홍보 대상: 묶음(Claude 추천·직접) → 모이는 곳 찾기(유튜브·지역 업체·지원사업·채용공고·셀러) → 무료 진단 리포트·시안 → 맞춤 제안 메일 초안 → 대표가 메일 앱으로 직접 발송 후 기록 |
| `/partners/` | 소개 파트너: 소개 링크(`dotmate.co.kr/?src=r-코드`), 소개 문의·계약·수수료 정산 |
| `/bids/` | 입찰: 매일 09:00(EventBridge `dotmate-bids-daily`)에 나라장터 용역 공고(공공데이터포털 "조달청_나라장터 입찰공고정보서비스")와 Claude 웹 검색(대기업·기관 자체 공고)에서 개발 관련 공고만 모음. 발주처·공고명·요약·예산·마감·원문 링크, 관심·참여 검토·제외 표시와 메모 — `infra/sales-api/bids.mjs` |
| `/portfolio/` | 포트폴리오: 기본 정보(고객, 주소, 한 줄 설명, 메모) → "Claude로 사례 초안 쓰기"(버튼 누를 때만 AI, 공개 주소를 직접 읽음) → 확인 후 저장. "MVP 개발" 사례는 요구사항 → 분석 → 설계·계획 → 제작 → 고객 확인 → 그다음 단계 탭으로 기록하고(`mvpCase`), 필수 칸이 비면 홈페이지 올리기를 막음. 고객 의견은 공개 동의 체크 시에만 저장. 제작 단계의 "이미지 올리기"·"MVP 주소에서 캡처"는 홈페이지 버킷 `uploads/portfolio/`에 저장(`infra/sales-api/media.mjs`, 캡처는 Lambda `dotmate-capture` — `infra/capture/`). 저장 즉시 제안서 레퍼런스로 고를 수 있고(DynamoDB `PORT`), "홈페이지에 올리기"를 켠 사례는 사이트 배포 때 Lambda를 `{"job":"portfolio-dump"}`로 호출해 받아 `lib/portfolio.ts`로 옮기고 사이트 캡처를 붙여 올림 — `infra/sales-api/portfolio.mjs` |
| `/u/`, `/r/`, `/m/` | 고객용(로그인 없음): 수신거부, 무료 진단 리포트, 메인 화면 시안 |

홍보 메일은 서버가 보내지 않습니다. 제목 "(광고)", 보내는 사람 정보, 수신거부 링크는 서버가 항상 붙이고(`infra/sales-api/outreach.mjs`의 `composeMail`), 수신거부 주소는 초안·발송 기록이 막힙니다. 유튜브 검색과 속도 진단은 "보내는 사람·검색 키"에 넣는 Google API 키(YouTube Data API v3, PageSpeed Insights API)를 씁니다.

## 구성

- 화면: Next.js 정적 export → S3 `dotmate-admin-web` + CloudFront (검색 차단 헤더) — `infra/admin-site/`
- API: Lambda `dotmate-sales-api` (Function URL), DynamoDB `dotmate-sales` 한 테이블 — `infra/sales-api/`
- 로그인: Cognito 사용자 풀 `dotmate-admin`. 관리자가 만든 계정만, 비밀번호 + 인증 앱 2단계. API는 허용된 이메일만 받습니다.
- 홈페이지 진단 신청은 지금처럼 SES 메일로만 받습니다. 저장은 이 화면에 붙여넣을 때만 일어납니다.

## 로컬 개발

```bash
cd infra/sales-api && npm install && cd ../../admin && npm install
npm run mock                                   # 모의 API (메모리 저장) http://localhost:3002
NEXT_PUBLIC_API_URL=http://localhost:3002 NEXT_PUBLIC_DEV_FAKE_AUTH=1 npm run dev   # http://localhost:3001
```

`NEXT_PUBLIC_DEV_FAKE_AUTH`는 개발 서버에서만 로그인을 건너뜁니다. 운영 빌드에서는 무시됩니다.

## 처음 배포 (한 번)

1. AWS 콘솔(IAM)에서 준비 (사용자 작업)
   - 역할 `dotmate-sales-api-role` 만들기: 신뢰 정책 `infra/sales-api/role-trust.json`, 인라인 정책 `infra/sales-api/role-policy.json`
   - `dotmate-deploy` 사용자에 인라인 정책 추가: `infra/sales-api/deploy-user-policy.json`
2. `ADMIN_EMAIL=<관리자 이메일> infra/sales-api/deploy.sh` → 테이블, 로그인 풀, 관리자 계정(임시 비밀번호 메일 발송), API 생성. `admin/.env.production` 작성
3. `infra/admin-site/setup.sh` → 버킷, 인증서, CloudFront, `admin.dotmate.co.kr` DNS
4. `infra/admin-site/deploy.sh` → 화면 빌드·업로드

이후 화면 수정은 4번만, API 수정은 2번만 다시 실행합니다.
