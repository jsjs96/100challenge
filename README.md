# 우리 하늘 · 스쿼트 ✦

둘이 매일 스쿼트를 하면 별이 하나씩 켜지고, 그 별로 황도 12궁을 양자리부터 물고기자리까지 채워 가는 앱이에요.

- **별 켜기**: 같은 날 두 사람 모두 완료하면 그날의 별 1개가 켜져요. 한 명만 하면 그 사람 색으로 반짝여요.
- **별자리**: 각 별자리의 실제 주요 별만 써요. 12궁을 합쳐 별 112개, 모두 켤 때까지 계속돼요. 별자리를 완성하면 금색 그림과 이야기, 공유 카드가 나와요.
- **캐릭터**: 처음 실행할 때 생일을 물어보고, 그 별자리가 캐릭터가 돼요. 생일 날짜는 저장하지 않고 별자리만 저장해요. 색은 각자 골라요.
- **휴식 쿠폰**: 10일마다 1장. 쉰 날은 별이 켜지지 않지만 연속 기록은 이어져요.
- **유성**: 둘이 7일을 이어서 할 때마다 1개.
- **하루 기준**: 새벽 4시까지는 전날로 쳐요.
- 각자 자기 폰에서 자기 프로필만 고쳐요. 설정은 오른쪽 위 톱니바퀴에 있어요.

## 파일 구성

| 파일 | 하는 일 |
|---|---|
| `index.html` | 앱 화면 전체 |
| `sky.js` | 12궁 별 좌표·그림·이야기와 별 계산 (앱과 알림 스크립트가 함께 씀) |
| `sw.js` | 오프라인 저장, 푸시 알림 받기 |
| `manifest.json` | 홈 화면에 추가할 때 쓰는 앱 정보 |
| `icon.svg`, `icon-180.png`, `icon-192.png`, `icon-512.png` | 앱 아이콘 |
| `scripts/remind.mjs` | 예약 알림 보내는 스크립트 |
| `.github/workflows/remind.yml` | 위 스크립트를 15분마다 실행하는 설정 |

## 1. GitHub Pages로 올리기

1. GitHub에서 **공개(Public)** 저장소를 새로 만들어요.
2. 이 폴더의 파일을 **폴더 구조 그대로** 전부 올려요. `.github` 폴더도 꼭 같이 올려야 해요.
3. 저장소 **Settings → Pages**에서 Source를 `Deploy from a branch`, 브랜치를 `main` / `/ (root)`로 정하고 저장해요.
4. 1~2분 뒤 `https://아이디.github.io/저장소이름/` 주소로 열려요.

## 2. 예약 알림 켜기 (한 번만)

정해진 시각에 아직 안 했으면, 앱이 꺼져 있어도 폰으로 알림이 와요. 일요일 밤 9시 이후에는 한 주에 켠 별을 정리한 주간 요약도 와요(설정에서 끌 수 있어요). 비용은 들지 않아요.

1. [Firebase 콘솔](https://console.firebase.google.com)에서 프로젝트(`project-3ecc2`)를 열어요.
2. 톱니바퀴 → **프로젝트 설정 → 서비스 계정** 탭 → **새 비공개 키 생성**을 누르면 JSON 파일이 받아져요.
3. GitHub 저장소 **Settings → Secrets and variables → Actions → New repository secret**에서
   - Name: `FIREBASE_SERVICE_ACCOUNT`
   - Secret: 받은 JSON 파일 내용을 **통째로** 붙여 넣어요.
4. 저장소 **Actions** 탭에서 "스쿼트 예약 알림"이 보이면 끝이에요. **Run workflow**로 바로 한 번 실행해 볼 수 있어요.

> JSON 파일은 비밀번호와 같아요. 저장소에 파일로 올리지 말고 Secrets에만 넣어요.

## 2-1. 알림이 제때 오게 하기 (꼭 해 주세요)

GitHub의 예약 실행(15분마다)은 **제때 돌지 않아요.** 실제로 하루 2~3번, 몇 시간씩 밀려서 돌았어요. 그래서 21시 알림이 거의 안 왔어요.
무료 외부 알람 서비스가 15분마다 GitHub에 "지금 실행해" 하고 찔러 주게 하면 정확해져요.

**① GitHub 토큰 만들기**
1. GitHub 오른쪽 위 프로필 → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**
2. Repository access: **Only select repositories** → 이 저장소만 고르기
3. Permissions → Repository permissions → **Actions: Read and write** (다른 건 건드리지 않아요)
4. 만료일(Expiration)을 정하고 만들기 → 나온 토큰(`github_pat_...`)을 복사해 둬요. 만료되면 새로 만들어 ②의 헤더만 바꾸면 돼요.

**② cron-job.org에 등록하기**
1. [cron-job.org](https://cron-job.org)에 무료 가입 → **Create cronjob**
2. URL: `https://api.github.com/repos/jsjs96/100challenge/actions/workflows/remind.yml/dispatches`
3. Schedule: **Every 15 minutes** (Custom이면 분 `0,15,30,45`, 시 `6-23`), Time zone은 **Asia/Seoul**
4. Advanced 탭
   - Request method: **POST**
   - Headers
     - `Authorization`: `Bearer 복사한토큰`
     - `Accept`: `application/vnd.github+json`
     - `Content-Type`: `application/json`
   - Request body: `{"ref":"main"}`
5. 저장 후 **Test run** → 응답 코드가 `204`면 성공이에요. 저장소 Actions 탭에 `workflow_dispatch` 실행이 새로 생겨요.

> 토큰도 비밀번호예요. cron-job.org 헤더에만 넣고 저장소나 채팅에 올리지 마세요.
> GitHub 자체 예약 실행도 예비로 그대로 둬요. 같은 날 두 번 알림이 가지는 않아요.

## 3. 폰에서 알림 받기 (각자 자기 폰에서)

1. 사이트를 열고 **홈 화면에 추가**해요.
   - 아이폰: Safari 공유 버튼 → 홈 화면에 추가 (iOS 16.4 이상)
   - 안드로이드: Chrome 메뉴(⋮) → 홈 화면에 추가
2. **홈 화면 아이콘으로 앱을 열고** 설정 → 알림에서 시각을 정한 뒤 **이 폰에서 알림 받기**를 눌러요.
3. 알림 허용 창이 뜨면 허용해요.

브라우저 탭으로 연 앱에서는 알림 버튼이 보이지 않아요. 설치한 폰에서만 울려요.

## 알아두면 좋은 것

- 알림은 15분마다 확인해서 보내기 때문에, 정한 시각보다 **최대 15분쯤** 늦게 올 수 있어요. (2-1을 안 했으면 몇 시간씩 늦거나 안 올 수 있어요)
- 한국 시각 오전 6시 ~ 밤 11시 59분 사이에만 확인해요.
- 저장소에 60일 동안 아무 변경이 없으면 GitHub이 자체 예약 실행을 멈춰요. 2-1의 외부 알람으로 부르는 실행은 멈추지 않아요.
- 상대가 완료했다는 알림은 앱이 열려 있을 때 와요 (ntfy 사용).
- 저장소를 비공개로 바꾸면 Actions 무료 시간 한도가 생겨요. 공개로 두는 걸 추천해요.

## 알림이 안 올 때

- Actions 실행 기록에 `Firebase Cloud Messaging API ... has not been used` 같은 말이 보이면: [Google Cloud 콘솔](https://console.cloud.google.com/apis/library/fcm.googleapis.com)에서 프로젝트를 고르고 **Firebase Cloud Messaging API**를 **사용**으로 바꿔요.
- `FIREBASE_SERVICE_ACCOUNT 시크릿이 비어 있어요`: 2번 단계의 Secret 이름이 정확한지 확인해요.
- 폰 설정에서 이 앱의 알림이 꺼져 있지 않은지 확인해요.
