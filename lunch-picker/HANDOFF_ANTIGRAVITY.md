# Antigravity 작업 인계 문서

이 문서는 Claude Code가 만든 `lunch-picker` MVP를 Antigravity 에이전트가 이어서 작업할 수 있도록 정리한 것입니다.
아래 **「에이전트에게 붙여넣을 프롬프트」** 블록을 Antigravity 에이전트 대화창에 그대로 붙여넣으세요.

## 0. 로컬로 가져오기

```bash
git fetch origin claude/bold-hawking-ex4vg1
```

```bash
git checkout claude/bold-hawking-ex4vg1
```

```bash
agy .
```

## 1. 현재 상태 (완료된 것)

- 정적 HTML + Tailwind(Play CDN) + 바닐라 JS. 빌드 없이 `index.html`만 열어도 동작.
- 1단계: 카테고리 5종(랜덤 / 상황·인원 / 날씨·계절 / 예산·건강 / 프랜차이즈·간편) → 슬롯 + 카드 플립 애니메이션으로 메뉴 1개 추천.
- 2단계: 소프트 프롬프트 → Geolocation → 실패 시 서울시청(37.5663, 126.9779) 폴백 → 점수 상위 3곳 카드.
- 추천 점수: `평점×20 − 거리(m)÷25`, 반경 1km, 도보 분속 67m 가정.
- 광고 플레이스홀더 3곳: 상단 배너 / 결과↔TOP3 인피드 / 최하단.
- 식당 데이터는 가상(Mock). `RestaurantService` 어댑터로 분리되어 있음.
- Playwright로 위치 허용/거부, 다시 뽑기, 초기화, `file://` 실행 검증 완료(콘솔 에러 0).

## 2. 파일 맵

| 파일 | 역할 | 수정 시 주의 |
|---|---|---|
| `js/data/menus.js` | 카테고리·옵션·메뉴(태그) | 옵션 id와 메뉴 `tags`가 일치해야 후보에 잡힘 |
| `js/data/mockRestaurants.js` | 메뉴 id별 가상 상호명 | 모든 메뉴 id에 항목이 있어야 함 |
| `js/services/restaurantService.js` | 데이터 소스 추상화 | 반환 객체 형식(Restaurant) 유지 |
| `js/services/locationService.js` | 위치 + 폴백 + 5분 캐시 | `getPosition()`은 reject 금지(항상 resolve) |
| `js/core/recommend.js` | 순수 로직(거리·점수·랭킹) | DOM 접근 금지 |
| `js/app.js` | UI 상태·렌더·이벤트 | 외부 데이터는 반드시 `esc()`로 이스케이프 |

## 3. 에이전트에게 붙여넣을 프롬프트

```text
이 저장소의 lunch-picker/ 폴더는 위치 기반 점심 메뉴 추천 웹앱 MVP야.
먼저 lunch-picker/README.md 와 lunch-picker/HANDOFF_ANTIGRAVITY.md 를 읽고 구조를 파악해.

지켜야 할 규칙:
- 빌드 없이 index.html 을 열어 바로 실행되는 상태를 유지할 것 (ES 모듈 대신 classic script, window.LunchApp 네임스페이스).
- 데이터 조회는 반드시 LunchApp.RestaurantService 를 통해서만 할 것. UI가 데이터 소스를 직접 알면 안 됨.
- core/recommend.js 는 DOM에 접근하지 않는 순수 함수로 유지할 것.
- locationService.getPosition() 은 어떤 경우에도 reject 하지 말고 기본 위치로 resolve 할 것.
- 외부/사용자 데이터를 innerHTML 에 넣을 때는 app.js 의 esc() 로 이스케이프할 것.
- API 키를 프론트엔드 코드에 넣지 말 것.
- 모바일 퍼스트, 오렌지/코랄(brand-500 #FF7A59) + 화이트 톤 유지.

이번 작업: (여기에 원하는 작업을 적으세요. 아래 4번 후보 중 골라도 됩니다)

작업이 끝나면 python3 -m http.server 로 띄워 모바일 뷰포트에서
위치 허용 / 위치 거부 / 다시 뽑기 / 초기화 흐름이 콘솔 에러 없이 동작하는지 확인하고,
무엇을 바꿨고 무엇을 확인하지 못했는지 보고해.
```

## 4. 다음 작업 후보

1. **카카오 로컬 API 연동**: 서버리스 프록시(`/api/places`) 작성 → `RestaurantService.setAdapter(LunchApp.KakaoLocalAdapter)`.
   - 카카오 로컬 키워드 검색 응답에는 평점 필드가 없음 → 현재 코드는 평점 없을 때 3.5로 계산(사실상 거리순).
2. **Tailwind 빌드 전환**: Play CDN → Tailwind CLI로 빌드한 CSS 파일(운영 배포용).
3. **공유 기능**: 뽑은 메뉴를 링크/이미지로 공유(재방문·유입).
4. **애드센스 실제 코드 적용**: `index.html`의 `.ad-slot` 3곳 주석 참고.
5. **SEO 페이지**: 카테고리별 정적 랜딩 페이지(예: 비 오는 날 점심) — 애드센스 승인·검색 유입용 콘텐츠.
