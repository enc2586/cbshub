# AGENTS.md

충북과학고등학교 기숙사 기상음악 신청·관리 포털 **CBSHUB** 작업 가이드입니다.
(자습 신청 예약 WORKFLOW와 정보도서 기능은 2026년 12월에 삭제되었습니다.)

## 기술 스택 & 런타임

- **Node.js `>=22` 필수** (`.node-version` = `22`, `package.json` `engines.node` = `>=22`). Vitest 5(`>=22.12`)·ESLint 10(`>=22.13`)이 Node 20을 지원하지 않습니다.
- **프론트엔드**: Vite 8 (Rolldown) + React 19 + MUI 9 + React Router 7 + TypeScript 6 (`strict: true`, `allowJs: false`).
- **백엔드/호스팅**: Firebase Auth + Firestore (`firebase` 13), Cloudflare Pages (`master` 푸시 시 자동 배포).
- **외부 API**: 키가 필요 없는 iTunes Search API(`src/features/reveille/services/musicSearch.ts`). Last.fm API 키는 더 이상 사용하지 않습니다.

## 검증 명령

PR 전 아래 4가지를 모두 통과시켜야 합니다.

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint src (자동 수정: npm run lint:fix)
npm test            # vitest run (jsdom + Testing Library)
npm run build       # tsc --noEmit && vite build (출력: build/)
```

- 포맷팅: `npm run format` (`.prettierrc`: `semi: false`, `singleQuote: true`, `jsxSingleQuote: true`, `printWidth: 100`).
- `eslint.config.js`에서 `react-hooks/exhaustive-deps`, `@typescript-eslint/no-explicit-any`, `@typescript-eslint/no-unused-vars`는 레거시 코드 호환을 위해 `warn`으로 두었지만, 새로 작성·수정한 코드에는 경고를 추가하지 마세요.

## 로컬 개발 & 환경 변수

- Cloudflare Pages 설정과 호환하기 위해 `vite.config.ts`에서 `envPrefix: 'REACT_APP_'`를 유지합니다 (`src/vite-env.d.ts` 참조).
- `npm run dev` (포트 `3000`): `.env.local`의 Firebase 설정 사용.
- `npm run dev:test`: `.env.devproject.local`을 사용해 테스트 프로젝트(`cbshub-development`)에 연결.

## 프로젝트 구조

```text
src/
  App.tsx                  # 라우팅(Home·Lost 외 React.lazy), ThemeProvider, Notice, Toaster
  index.tsx                # 엔트리, 프로덕션 SW 등록, GA4 초기화(localhost 제외)
  pages/                   # 페이지 컴포넌트 (Home, Reveille, ReveilleManage, Account, SignIn/Up 등)
  features/
    authentication/        # AuthRequired 가드, UpdateSidModal, MissingProfile, 계정/학적 서비스
    reveille/              # 기상음악 검색·신청·대기열·이력·관리자 설정 및 스케줄 유틸
    error/                 # 404/권한 부족 화면
    introduction/          # 서비스·기상음악 안내
  components/              # 공용 UI (ResponsiveAppBar, Footer, Notice, Privacy*, SubjectBox)
  services/                # firebase.ts, firestore.ts(db), analytics.ts
  data/                    # dormitories.ts, contact.ts
  types/                   # 공용 타입 (dormitories.ts)
  utils/                   # getSidVer.ts(3월 학년도 전환), studentId.ts, datetimeFormatter.ts
firestore.rules            # Firestore 보안 규칙 (firebase.json에서 참조)
scripts/
  delete-inactive-accounts.mjs  # 1년 미접속 계정 자동 탈퇴 스크립트
.github/workflows/
  delete-inactive-accounts.yml  # 매달 1일 09:00 KST 자동 탈퇴 워크플로우
```

- **절대 임포트 규칙**: `vite.config.ts`가 `src/` 직속 디렉터리를 자동으로 alias(`pages/*`, `features/*`, `services/*` 등)합니다. `src/` 아래 새 최상위 디렉터리를 추가할 때는 `tsconfig.json`의 `compilerOptions.paths`도 함께 갱신하세요.
- **인증 가드(`AuthRequired`)**: 로그인 여부 → Firestore 프로필 존재(`MissingProfile`) → `authority` 검증(`administrator`는 모든 권한 통과) → 연간 학적 업데이트 필요 여부(`UpdateSidModal`) 순서로 처리합니다.

## Firestore 규칙 & 배포 주의점

보안 규칙(`firestore.rules`)을 수정하면 **반드시 테스트 프로젝트에 먼저 배포·검증한 뒤 운영에 배포**하세요.

```bash
npx firebase-tools deploy --only firestore:rules --project cbshub-development   # 1. 스테이징 먼저
npx firebase-tools deploy --only firestore:rules --project cbshub-76d52         # 2. 운영
```

클라이언트 코드와 `firestore.rules`가 강하게 결합된 핵심 불변 조건:

- **학번 중복 방지(`studentIds/{infoVersion}_{학번}`)**: 가입(`SignUp.tsx`)과 학적 수정(`account.ts`, `UpdateSidModal.tsx`) 시 반드시 `user/{uid}` 쓰기와 **같은 `writeBatch`**에서 claim 문서를 함께 생성해야 합니다(`claimedByMe` 규칙). 학년도(`infoVersion`)는 3월 기준 전환(`getInfoVersion`), 고정 학번 `9999`는 일반 학번 변경 대상에서 제외됩니다.
- **회원 문서(`user/{uid}`)**: 가입 시 허용 키 9개 화이트리스트와 `authority == ['student']`를 강제합니다. 권한 수정은 `isManager()`(`reveilleManager` 또는 `administrator`)가 타인의 `reveilleManager` 역할만 부여·회수할 수 있으며, 본인 회수 및 `administrator` 변경·자가 탈퇴는 금지됩니다. 레거시 `number` 필드는 학번 수정 시 `deleteField()`로 제거합니다.
- **기상음악 대기열(`reveille/{sareum|chungwoon}/queue/{id}`)**:
  - 비로그인 홈 미리보기는 `limit <= 8`(`HOME_QUEUE_PREVIEW_LIMIT`)인 목록 조회만 허용됩니다.
  - 신청 생성 시 `user == request.auth.uid`, `appliedOn == request.time`, 허용 필드 화이트리스트(`title`, `artist`, `user`, `appliedOn`, `duration` — 신청자 이름 저장 금지), 밴 만료 여부(`reveille/configuration.bannedUsers`)를 검증합니다.
- **설정(`reveille/configuration`)**: `dailyLimit` 저장 시 구버전 클라이언트 호환용 `playsPerDay`도 동기화합니다.
- **기본 차단(`/{document=**}`)**: 명시되지 않은 모든 컬렉션(삭제된 workflow·books 포함)은 읽기·쓰기 전면 차단입니다. Admin SDK 기반 배치 작업은 규칙을 우회합니다.

## 호스팅 · PWA · 운영 자동화 주의점

- **Cloudflare Pages 호환**: 출력 디렉터리 `build/`(`vite.config.ts` `build.outDir`)와 `REACT_APP_*` 환경 변수 접두사를 변경하지 마세요.
- **Service Worker 경로 고정**: `vite-plugin-pwa`는 레거시 CRA와 동일한 `/service-worker.js` 경로로 워커를 생성(`skipWaiting` + `clientsClaim`)합니다. 파일명·경로를 바꾸면 기존 설치 클라이언트가 구버전 캐시에 남을 수 있습니다.
- **미접속 계정 정리**: `scripts/delete-inactive-accounts.mjs`는 기본이 dry-run이며 `--apply`를 줄 때만 삭제합니다(`administrator`·학번 `9999` 제외). GitHub Actions OIDC는 `master` 브랜치만 허용합니다.
