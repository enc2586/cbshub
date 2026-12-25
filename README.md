# cbshub

[![visit cbshub](https://img.shields.io/badge/visit-cbshub-purple.svg?style=flat-square)](https://cbshub.pages.dev)

충북과학고등학교의 편리한 기상음악 신청을 위해 2022년 4월경부터 개시된 서비스입니다.

회원가입된 학생들은 서비스에 로그인하여 전 세계의 음악들을 검색(iTunes Search API)하고 신청하거나, 이미 신청했던 음악을 취소할 수 있습니다. 음악의 신청자는 익명으로 표시됩니다. 기상음악 관리 권한이 있는 학생들은 큐의 음악들을 재생처리 또는 검열처리할 수 있으며, 검열처리 시 해당 학생을 최대 14일간 밴할 수 있습니다.

회원 권한이 필요하지 않은 홈 페이지에서는 기숙사별 기상음악 대기열(최대 8곡)과 교내 생활에 유용한 사이트들로 연결되는 링크들을 볼 수 있습니다.

## Table of Contents

- [cbshub](#cbshub)
  - [Table of Contents](#table-of-contents)
  - [Background](#background)
  - [Installation](#installation)

## Background

과거 기상음악 신청 방식은 복도에 있는 칠판에 학번과 함께 음악을 적는 것이었습니다. 기상음악을 신청하기 위해 복도 칠판까지 가는 것은 귀찮은 일이며, 신청된 음악이 마음에 들지 않는 누군가가 남의 음악을 지우거나 학교에서 재생할 수 없는 수위의 음악을 신청하는 경우도 있었습니다.

처음에는 기상음악 신청 과정에서의 문제와 불편함을 해결하고자 시작한 프로젝트였지만, 더 나아가 교내 생활 전반에 도움을 줄 수 있는 사이트로 발전하는 것이 목표입니다.

자습 신청 예약(WORKFLOW)과 정보도서 대출 기능은 2026년 12월에 종료·삭제되었습니다.

reactJS로 프론트를 개발했으며, 백엔드 데이터베이스/Auth는 BaaS인 Firebase를 활용합니다. Cloudflare Pages를 통해 페이지를 서빙하며, Github과의 연결 설정을 통해 master 브랜치로의 푸시과 동시에 빌드를 트리거합니다.

## Installation

이 프로젝트는 [node](http://nodejs.org)(20 이상)와 [npm](https://npmjs.com)을 활용합니다. 로컬에 미리 설치하셔야 실행할 수 있습니다.

```sh
$ npm i
```

`.env.local`에 Firebase 설정 값을 입력해야 합니다. (Cloudflare Pages 환경변수와 같은 이름을 씁니다.)

```sh
REACT_APP_apiKey=...
REACT_APP_authDomain=...
REACT_APP_projectId=...
REACT_APP_storageBucket=...
REACT_APP_messagingSenderId=...
REACT_APP_appId=...
REACT_APP_measurementId=...
```

> 2026년 12월부터 Last.fm API가 유료(Pro) 계정에서만 동작하게 되어, 음악 검색을 키가 필요 없는 [iTunes Search API](https://performance-partners.apple.com/search-api)로 바꿨습니다. Last.fm 키는 더 이상 필요하지 않습니다.

## Firestore 보안 규칙

규칙은 `firestore.rules`에 있습니다. 배포:

```bash
npx firebase-tools deploy --only firestore:rules --project cbshub-development   # 먼저 테스트 프로젝트
npx firebase-tools deploy --only firestore:rules --project cbshub-76d52         # 운영
```

- 학생은 자기 회원정보만 읽고, 학번 관련 필드만 고칠 수 있습니다. 권한(`authority`)은 관리자만 `reveilleManager`를 주고 뺄 수 있습니다.
- 학생은 [내 정보] 페이지에서 이름·성별·학번을 고치고 탈퇴할 수 있습니다. 탈퇴하면 회원정보, 학번 문서, 대기 중인 신청곡이 지워집니다.
- 중복 학번 검사는 `studentIds/{학년도}_{학번}` 문서로 합니다. 가입·학적 수정 때 회원정보와 같은 batch로 만들어집니다.
- 학번 문서는 자기 회원정보에 적힌 올해 학번으로만 만들 수 있습니다. 학번을 바꾸거나 탈퇴할 때는 올해 학번 문서를 같은 batch에서 지워야 합니다. 학번 범위(3학년·3반·20번)는 `src/utils/studentId.ts`와 `firestore.rules`에 함께 적혀 있으니 같이 고쳐야 합니다.
- 대기열 신청은 본인 uid로만, 밴 기간이 아닐 때만 가능합니다. 신청자 이름은 저장하지 않습니다. 비로그인 사용자는 홈 화면에서 기숙사별 대기열 상위 8곡(`limit <= 8`)까지만 읽을 수 있습니다.

## Scripts

| 명령               | 설명                                                                                                                       |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`      | 개발 서버 (http://localhost:3000)                                                                                          |
| `npm run build`    | 타입 체크 후 `build/`에 프로덕션 빌드 (Cloudflare Pages 출력 폴더 그대로)                                                  |
| `npm test`         | 단위·컴포넌트 테스트 (Vitest)                                                                                              |
| `npm run lint`     | ESLint                                                                                                                     |
| `npm run dev:test` | 테스트용 Firebase 프로젝트(cbshub-development)에 붙여 개발 서버 실행. `.env.devproject.local`에 그 프로젝트의 웹 설정 필요 |

Vite + React 19 + MUI 9 + Firebase로 구성되어 있습니다.

## 미접속 계정 자동 탈퇴

개인정보 수집·이용 동의서대로, 1년 동안 접속하지 않은 계정은 1년이 되는 달의 다음 달 1일에 지웁니다. GitHub Actions(`.github/workflows/delete-inactive-accounts.yml`)가 매달 1일 09:00 KST에 `scripts/delete-inactive-accounts.mjs`를 실행합니다.

- 접속 기준은 Firebase Auth의 가입·마지막 로그인·마지막 토큰 갱신 중 가장 늦은 시각입니다. 로그인 상태로 사이트를 열기만 해도 갱신됩니다.
- 사이트 관리자(`administrator`)와 학번 9999 계정은 지우지 않습니다.
- 인증은 키 없이 Workload Identity Federation(`github` 풀, master 브랜치만 허용)으로 `inactive-account-cleanup` 서비스 계정을 씁니다.
- Actions 탭에서 수동 실행하면 기본은 dry run입니다. 로컬 dry run:

```bash
GOOGLE_ACCESS_TOKEN=$(gcloud auth print-access-token) QUOTA_PROJECT=cbshub-76d52 \
  node scripts/delete-inactive-accounts.mjs cbshub-76d52 --now=2027-01-01
```

공개 저장소의 예약 workflow는 저장소에 60일 동안 활동이 없으면 GitHub이 끕니다. 이 workflow는 실행할 때마다 API로 자신을 다시 활성화해 그 타이머를 초기화하므로, 매달 돌기만 하면 꺼지지 않습니다.
