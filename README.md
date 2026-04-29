# 프롬프트 검색·복사 대시보드

Google 스프레드시트는 아래 둘 중 하나 형식이면 이 앱에서 검색·복사할 수 있습니다.

1. **신규(권장)**: **A열 = 항목**(카테고리: 연구·분석·해석·코딩·기타 등), **B열 = 프롬프트**. 1행은 `항목` / `프롬프트` 헤더, 2행부터 한 줄에 한 개의 프롬프트.
2. **레거시**: **B~F열**에 카테고리 헤더(1행), **2행부터** 각 열 아래로 프롬프트를 적는 형식.

## 요구 사항

- **Node.js** 18 이상
- 스프레드시트는 아래 중 하나여야 CSV 내보내기가 가능합니다.
  - **링크가 있는 모든 사용자: 보기 가능**으로 공유, 또는
  - 파일 → **웹에 게시**(CSV/HTML 등)

배포 후 모든 방문자가 로그인 없이 `/api/prompts`를 통해 동일 데이터를 읽습니다. 민감한 내용은 올리지 마세요.

## 로컬 실행

```bash
npm install
cp .env.example .env.local
# 필요 시 .env.local 에서 SPREADSHEET_ID / SHEET_GID 수정
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000) 을 엽니다.

## 환경 변수

| 변수 | 설명 |
|------|------|
| `SPREADSHEET_ID` | 시트 URL의 `/d/` 와 `/edit` 사이 문자열 |
| `SHEET_GID` | 시트 하단 탭별 ID (`gid=` 값, 첫 탭은 보통 `0`) |

미설정 시 저장소 기본 예제 ID가 사용됩니다.

## 배포 (예: Vercel)

1. 저장소를 GitHub 등에 푸시합니다.
2. Vercel에서 프로젝트를 가져와 빌드 명령 `npm run build`, 출력 디렉터리 기본값을 사용합니다.
3. 프로젝트 설정 → Environment Variables에 `SPREADSHEET_ID`, `SHEET_GID`를 넣습니다.

## 디자인·폰트

- 색·반경·그림자 등은 [DESIGN.md](./DESIGN.md)의 CSS 변수와 [app/globals.css](./app/globals.css)에 맞춰 있습니다.
- 본문은 [Outfit](https://fonts.google.com/specimen/Outfit), 코드·모노는 [Space Mono](https://fonts.google.com/specimen/Space+Mono)를 `next/font`로 로드합니다.

## API

- `GET /api/prompts` — CSV를 파싱한 `{ categories, prompts[] }` JSON. 서버에서 구글 시트를 가져오므로 브라우저 CORS 문제를 피합니다. 응답은 약 60초간 재검증됩니다.
