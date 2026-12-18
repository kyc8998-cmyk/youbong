# 오늘 점심 뭐 먹지? — 위치 기반 점심 메뉴 추천 (MVP)

빌드 없이 실행되는 웹앱입니다. 식당 정보는 카카오 로컬 API(서버 프록시 경유)를 쓰고, 키가 없으면 가상 데이터로 동작합니다.

## 실행

**가장 간단히:** `index.html`을 브라우저로 직접 열기 → 가상 데이터로 동작 (Tailwind CDN 때문에 인터넷 필요)

**카카오 실데이터 + 위치 권한까지 (권장):** Node 18 이상

```bash
cd lunch-picker
```

```bash
cp .env.example .env
```

`.env`의 `KAKAO_REST_API_KEY=` 뒤에 REST API 키를 넣고:

```bash
node server.js
```

→ http://localhost:8000 (키가 없으면 자동으로 가상 데이터로 동작하고 화면에 안내가 뜹니다)

## 구조

```
lunch-picker/
├─ index.html                     # 레이아웃 + 광고 슬롯 3곳 + 하단 고정 액션 바
├─ css/app.css                    # 카드 플립·슬롯·스켈레톤 애니메이션, 광고 플레이스홀더
├─ server.js                      # 로컬 개발 서버: 정적 파일 + /api/places 연결 (의존성 없음)
├─ api/places.js                  # ★ 카카오 로컬 API 프록시 (키는 서버 환경변수에만)
├─ .env.example                   # KAKAO_REST_API_KEY 자리 (.env는 git 제외)
└─ js/
   ├─ config.js                   # dataSource: 'auto' | 'kakao' | 'mock'
   ├─ data/menus.js               # 카테고리 5종·세부 옵션, 메뉴 40개(태그 기반)
   ├─ data/mockRestaurants.js     # 메뉴별 가상 상호명·대표 메뉴
   ├─ services/restaurantService.js  # 데이터 조회 추상화 (카카오 → 실패 시 가상 데이터)
   ├─ services/locationService.js    # 위치 권한 + 기본 위치 폴백 + 5분 캐시
   ├─ core/recommend.js           # 후보 필터, 랜덤 선택, 거리·점수 계산 (순수 함수)
   └─ app.js                      # UI 상태·렌더링·이벤트
```

## 핵심 로직

- **추천 점수**: `평점×20 − 거리(m)÷25` (`core/recommend.js`의 `score`). 반경 1km 안에서 상위 3곳을 고르고, 1km 안에 3곳이 안 되면 반경 밖까지 포함해 채웁니다.
- **거리**: 하버사인 직선거리. **도보 시간**: 분속 67m(약 4km/h)로 잡은 추정치라 실제 경로보다 짧게 나올 수 있습니다.
- **위치 처리**: 먼저 앱 화면에서 안내(소프트 프롬프트)를 보여주고, 사용자가 누를 때만 브라우저 권한 팝업을 띄웁니다. 거부·시간 초과·미지원·비 HTTPS 환경에서는 서울시청 좌표로 정상 동작합니다. 이미 권한이 허용된 경우에는 안내를 건너뜁니다.

## 카카오 로컬 API 연동

```
브라우저 ──GET /api/places?query=&x=&y=&radius=──▶ api/places.js ──KakaoAK 키──▶ dapi.kakao.com
                                                    (키는 여기에만)
```

- 사용 API: 키워드로 장소 검색 `GET /v2/local/search/keyword.json`, `category_group_code=FD6`(음식점), `sort=distance`, `size=15`.
- 검색어: 메뉴의 `keyword`가 있으면 그것을, 없으면 메뉴명의 `·` 앞부분을 씁니다 (예: `수제비·파전` → `수제비`).
- **데이터 소스 동작 (`js/config.js`의 `dataSource`)**
  - `auto` (기본): 카카오를 시도하고, 실패하면 가상 데이터로 대체해 안내 문구를 띄웁니다.
    - 프록시가 없거나(404) 키가 없으면(503) 그 방문 동안 카카오를 다시 부르지 않습니다.
    - 일시 오류(502/504/네트워크)는 다음 검색 때 다시 시도합니다.
    - `file://`로 열면 바로 가상 데이터를 씁니다.
  - `kakao`: 카카오만 사용하고, 실패하면 오류를 표시합니다.
  - `mock`: 가상 데이터만 사용합니다.
- **평점 없음:** 카카오 로컬 검색 응답에는 평점 필드가 없습니다. 평점이 없으면 3.5로 계산하므로 사실상 가까운 순이 되며, 화면에도 그렇게 안내합니다. 평점을 반영하려면 별도 데이터 소스가 필요합니다.
- **프록시 안전장치:** GET만 허용하고, 파라미터를 검증합니다(검색어 1~50자, 좌표 범위, 반경 1~20000m). 카카오 오류 내용은 서버 로그에만 남기고, 타임아웃은 6초입니다. **호출량 제한(rate limit)은 아직 없습니다.**
- 키 발급: Kakao Developers에서 앱을 만들고 REST API 키를 사용합니다. 콘솔 화면 구성은 바뀔 수 있으니 공식 문서를 확인하세요. 키가 맞는데도 403이 나면 콘솔에서 카카오맵(로컬) 사용 설정이 필요한지 확인해 보세요.

### 배포 (Vercel 예시)

`lunch-picker/`를 프로젝트 루트로 두면 `api/places.js`가 서버리스 함수(`/api/places`)가 되도록 작성했습니다. 환경변수에 `KAKAO_REST_API_KEY`를 등록하세요. 다른 호스팅이라면 `api/places.js`의 핸들러(`(req, res)` Node 기본 API만 사용)를 해당 플랫폼 함수로 감싸면 됩니다. **실제 배포 테스트는 아직 하지 않았습니다.**

## 애드센스

`index.html`의 `.ad-slot` 3곳(상단 배너 / 결과↔TOP3 인피드 / 하단)에 `<ins class="adsbygoogle">` 주석 예시가 있습니다. 승인 후 `<head>`의 스크립트 주석을 풀고 퍼블리셔 ID와 슬롯 ID를 넣으세요.
