# CLAUDE.md

이 저장소의 에이전트 작업 지침은 [`AGENTS.md`](./AGENTS.md)를 단일 기준 문서로 사용합니다. 작업 전 반드시 [`AGENTS.md`](./AGENTS.md)를 읽으세요.

@AGENTS.md

## 빠른 요약

- **Node.js `>=22`** 필수 (`.node-version` = `22`)
- **검증**: `npm run typecheck && npm run lint && npm test && npm run build`
- **Firestore 규칙 배포**: `cbshub-development` 먼저 검증 후 `cbshub-76d52` 배포
- **호스팅 불변**: Cloudflare Pages 출력 폴더 `build/`, 환경 변수 접두사 `REACT_APP_*`, SW 경로 `/service-worker.js` 유지
