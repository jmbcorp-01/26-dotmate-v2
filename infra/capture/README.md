# dotmate-capture: MVP 화면 캡처 Lambda

관리자 포트폴리오의 "MVP 주소에서 캡처" 버튼이 `dotmate-sales-api`를 거쳐 이 함수를 부릅니다.
MVP 주소를 데스크톱(1440x900)·모바일(390x844)로 찍어 `dotmate-co-kr-web/uploads/portfolio/{slug}/`에 저장하고,
`https://dotmate.co.kr/uploads/portfolio/...` 주소를 돌려줍니다. 관리자의 "이미지 올리기"도 같은 곳에 저장합니다.

## 처음 한 번 (AWS 콘솔, 사용자 작업)
1. IAM → 역할 `dotmate-sales-api-role` → 권한 추가 → 인라인 정책 만들기(JSON) → `sales-api-role-add-policy.json` 붙여넣기, 이름 `dotmate-portfolio-media`
2. IAM → 사용자 `dotmate-deploy` → 권한 추가 → 인라인 정책 만들기(JSON) → `deploy-user-add-policy.json` 붙여넣기, 이름 `dotmate-capture-deploy`

기존 정책은 건드리지 않고 새 인라인 정책만 더합니다.

## 배포
- `npm ci --omit=dev` 후 `index.mjs`, `package.json`, `node_modules/`를 zip (약 70MB라 S3 `dotmate-admin-web/_deploy-tmp/`에 올린 뒤 S3에서 함수 코드로 지정)
- 함수 설정: Node.js 22, x86_64, 메모리 2048MB, 제한 시간 60초, 역할 `dotmate-sales-api-role`, 임시 저장 공간 1024MB
- 캡처 1회 비용은 1원 안팎입니다 (Lambda 실행 시간 기준)
