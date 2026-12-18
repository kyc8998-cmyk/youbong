# 오늘 점심 뭐 먹지? — 위치 기반 점심 메뉴 추천 (MVP)

빌드·백엔드·API 키 없이 브라우저에서 바로 실행되는 정적 웹앱입니다.

## 실행

- `index.html`을 브라우저로 직접 열면 됩니다. (Tailwind CDN 때문에 인터넷 연결은 필요)
- **위치 권한까지 테스트하려면** 로컬 서버로 여세요. Geolocation은 보안 컨텍스트(HTTPS 또는 localhost)에서만 동작합니다.

```bash
cd lunch-picker && python3 -m http.server 8000
```

→ http://localhost:8000

## 구조

```
lunch-picker/
├─ index.html                     # 레이아웃 + 광고 슬롯 3곳 + 하단 고정 액션 바
├─ css/app.css                    # 카드 플립·슬롯·스켈레톤 애니메이션, 광고 플레이스홀더
└─ js/
   ├─ data/menus.js               # 카테고리 5종·세부 옵션, 메뉴 40개(태그 기반)
   ├─ data/mockRestaurants.js     # 메뉴별 가상 상호명·대표 메뉴
   ├─ services/restaurantService.js  # ★ 데이터 조회 추상화 (Mock / 카카오 어댑터)
   ├─ services/locationService.js    # 위치 권한 + 기본 위치 폴백 + 5분 캐시
   ├─ core/recommend.js           # 후보 필터, 랜덤 선택, 거리·점수 계산 (순수 함수)
   └─ app.js                      # UI 상태·렌더링·이벤트
```

## 핵심 로직

- **추천 점수**: `평점×20 − 거리(m)÷25` (`core/recommend.js`의 `score`). 반경 1km 안에서 상위 3곳을 고르고, 1km 안에 3곳이 안 되면 반경 밖까지 포함해 채웁니다.
- **거리**: 하버사인 직선거리. **도보 시간**: 분속 67m(약 4km/h)로 잡은 추정치라 실제 경로보다 짧게 나올 수 있습니다.
- **위치 처리**: 먼저 앱 화면에서 안내(소프트 프롬프트)를 보여주고, 사용자가 누를 때만 브라우저 권한 팝업을 띄웁니다. 거부·시간 초과·미지원·비 HTTPS 환경에서는 서울시청 좌표로 정상 동작합니다. 이미 권한이 허용된 경우에는 안내를 건너뜁니다.

## 실데이터 연동 (카카오 로컬 API)

```js
LunchApp.KakaoLocalAdapter.endpoint = '/api/places'; // 직접 만든 프록시
LunchApp.RestaurantService.setAdapter(LunchApp.KakaoLocalAdapter);
```

- REST API 키는 브라우저에 두지 말고 서버리스 프록시에서 `Authorization: KakaoAK {키}` 헤더를 붙여 호출하세요.
- 카카오 로컬 검색 응답에는 **평점이 없습니다.** 평점이 없는 식당은 중립값 3.5로 계산되므로 사실상 거리 순 정렬이 됩니다. 평점 데이터를 쓰려면 별도 소스가 필요합니다.

## 애드센스

`index.html`의 `.ad-slot` 3곳(상단 배너 / 결과↔TOP3 인피드 / 하단)에 `<ins class="adsbygoogle">` 주석 예시가 있습니다. 승인 후 `<head>`의 스크립트 주석을 풀고 퍼블리셔 ID와 슬롯 ID를 넣으세요.
