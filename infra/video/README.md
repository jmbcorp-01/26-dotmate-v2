# dotmate-video: 유튜브 매일 발행 영상 만들기 Lambda

관리자 "유튜브"(`infra/sales-api/youtube.mjs`)가 대본을 쓴 뒤 이 함수를 비동기로 부릅니다.
ElevenLabs 음성 → fal LatentSync 립싱크 → 편집(장면 4종, 단어 자막, 전환, 효과음) → `dotmate-co-kr-web/uploads/yt/` 저장 → DynamoDB 항목을 "검토 대기"로 바꿉니다.

## 처음 한 번 (AWS 콘솔, 사용자 작업)
1. IAM → 역할 `dotmate-sales-api-role` → 인라인 정책 추가(JSON) → `sales-api-role-add-policy.json`, 이름 `dotmate-youtube-video`
2. IAM → 사용자 `dotmate-deploy` → 인라인 정책 추가(JSON) → `deploy-user-add-policy.json`, 이름 `dotmate-video-deploy`

## 배포
- `ASSETS=<assets 폴더> ./build.sh` → `/tmp/dotmate-video.zip`. 그림·글꼴·배경음은 저장소에 넣지 않고 프로젝트 파일 `youtube-daily/assets/`에 있습니다.
- S3 `dotmate-admin-web/_deploy-tmp/`에 올린 뒤 S3에서 함수 코드로 지정합니다.
- 설정: Python 3.12, x86_64, handler `handler.handler`, 메모리 4096MB, 제한 시간 900초, 임시 저장 2048MB, 역할 `dotmate-sales-api-role`
- 비동기 재시도 0회(`PutFunctionEventInvokeConfig MaximumRetryAttempts=0`): 립싱크 비용이 두 번 나가지 않게 합니다.

## 장면 종류
`talk` 캐릭터 · `image` 실제 화면 · `big` 큰 글자 · `list` 쌓이는 목록. 립싱크는 `talk` 구간에만 쓰여 비용이 영상 길이보다 적게 듭니다.
