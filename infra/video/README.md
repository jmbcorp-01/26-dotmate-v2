# dotmate-video: 유튜브 매일 발행 영상 만들기 Lambda

관리자 "유튜브"(`infra/sales-api/youtube.mjs`)가 대본을 쓴 뒤 이 함수를 비동기로 부릅니다.
ElevenLabs 음성 → 편집(장면 7종, 단어 자막, 전환, 효과음) → `dotmate-co-kr-web/uploads/yt/` 저장 → DynamoDB 항목을 "검토 대기"로 바꿉니다.

## 처음 한 번 (AWS 콘솔, 사용자 작업)
1. IAM → 역할 `dotmate-sales-api-role` → 인라인 정책 추가(JSON) → `sales-api-role-add-policy.json`, 이름 `dotmate-youtube-video`
2. IAM → 정책 → 정책 생성(JSON) → `deploy-user-add-policy.json`, 이름 `dotmate-video-deploy` → 사용자 `dotmate-deploy`에 연결 (사용자 인라인 정책은 합계 2,048자 제한이라 넘칩니다)

## 배포
- `ASSETS=<assets 폴더> ./build.sh` → `/tmp/dotmate-video.zip`. 그림·글꼴·배경음은 저장소에 넣지 않고 프로젝트 파일 `youtube-daily/assets/`에 있습니다.
- S3 `dotmate-admin-web/_deploy-tmp/`에 올린 뒤 S3에서 함수 코드로 지정합니다.
- 설정: Python 3.12, x86_64, handler `handler.handler`, 메모리 3008MB(계정 한도), 제한 시간 900초, 임시 저장 2048MB, 역할 `dotmate-sales-api-role`
- 비동기 재시도 0회(`PutFunctionEventInvokeConfig MaximumRetryAttempts=0`): 음성 비용이 두 번 나가지 않게 합니다.

## 장면 종류
`say` 말하는 글자 · `demo` MVP를 누르는 화면 녹화 · `image` 사진 · `big` 큰 글자 · `list` 쌓이는 목록 · `compare` 둘 비교 · `chat` 예시 대화.
캐릭터와 립싱크는 어색해 보여 뺐습니다. 외부 유료 호출은 ElevenLabs 음성뿐입니다.

`demo` 녹화는 `tools/record-demos.cjs <assets>/demo`로 다시 만듭니다(실제 dotmate.co.kr/mvp 화면을 누르며 녹화, 로고는 흐리게). 새 녹화를 넣으면 `infra/sales-api/youtube.mjs`의 `DEMOS`에도 이름과 설명을 적어야 대본이 고릅니다.

## 배경 음악
장면마다 `mood`(tense·curious·calm·warm·bright·drive)를 대본이 고르고, 이야기가 바뀌는 곳에서 음악도 바뀝니다. `assets/music/{mood}-{번호}.mp3`를 쓰며, 파일이 없으면 음악 없이 만듭니다.
