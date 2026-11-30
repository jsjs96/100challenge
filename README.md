# 말랑말랑 스쿼트 100일 💕

둘이 함께 100일 동안 매일 스쿼트하고 도장을 찍는 앱이에요.

## 파일 구성

| 파일 | 하는 일 |
|---|---|
| `index.html` | 앱 화면 전체 |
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

정해진 시각에 아직 도장을 안 찍었으면, 앱이 꺼져 있어도 폰으로 알림이 와요. 비용은 들지 않아요.

1. [Firebase 콘솔](https://console.firebase.google.com)에서 프로젝트(`project-3ecc2`)를 열어요.
2. 톱니바퀴 → **프로젝트 설정 → 서비스 계정** 탭 → **새 비공개 키 생성**을 누르면 JSON 파일이 받아져요.
3. GitHub 저장소 **Settings → Secrets and variables → Actions → New repository secret**에서
   - Name: `FIREBASE_SERVICE_ACCOUNT`
   - Secret: 받은 JSON 파일 내용을 **통째로** 붙여 넣어요.
4. 저장소 **Actions** 탭에서 "스쿼트 예약 알림"이 보이면 끝이에요. **Run workflow**로 바로 한 번 실행해 볼 수 있어요.

> JSON 파일은 비밀번호와 같아요. 저장소에 파일로 올리지 말고 Secrets에만 넣어요.

## 3. 폰에서 알림 받기 (각자 자기 폰에서)

1. 사이트를 열고 **홈 화면에 추가**해요.
   - 아이폰: Safari 공유 버튼 → 홈 화면에 추가 (iOS 16.4 이상)
   - 안드로이드: Chrome 메뉴(⋮) → 홈 화면에 추가
2. **홈 화면 아이콘으로 앱을 열고** 설정 → 알림에서 시각을 정한 뒤 **이 폰에서 알림 받기**를 눌러요.
3. 알림 허용 창이 뜨면 허용해요.

브라우저 탭으로 연 앱에서는 알림 버튼이 보이지 않아요. 설치한 폰에서만 울려요.

## 알아두면 좋은 것

- 알림은 15분마다 확인해서 보내기 때문에, 정한 시각보다 **최대 15분쯤, GitHub이 바쁠 땐 더 늦게** 올 수 있어요.
- 한국 시각 오전 6시 ~ 밤 11시 59분 사이에만 확인해요.
- 저장소에 60일 동안 아무 변경이 없으면 GitHub이 예약 실행을 멈춰요. Actions 탭에서 다시 켜거나 파일을 한 번 수정하면 돼요.
- 콕 찌르기·하트·반응 알림은 앱이 열려 있을 때 와요 (ntfy 사용).
- 저장소를 비공개로 바꾸면 Actions 무료 시간 한도가 생겨요. 공개로 두는 걸 추천해요.

## 알림이 안 올 때

- Actions 실행 기록에 `Firebase Cloud Messaging API ... has not been used` 같은 말이 보이면: [Google Cloud 콘솔](https://console.cloud.google.com/apis/library/fcm.googleapis.com)에서 프로젝트를 고르고 **Firebase Cloud Messaging API**를 **사용**으로 바꿔요.
- `FIREBASE_SERVICE_ACCOUNT 시크릿이 비어 있어요`: 2번 단계의 Secret 이름이 정확한지 확인해요.
- 폰 설정에서 이 앱의 알림이 꺼져 있지 않은지 확인해요.
