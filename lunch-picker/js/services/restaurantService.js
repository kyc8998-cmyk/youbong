/**
 * 식당 데이터 조회 서비스 (데이터 소스 추상화 계층)
 *
 * UI와 추천 로직은 오직 `RestaurantService.searchByMenu()`만 호출합니다.
 * 데이터 소스를 바꾸려면 어댑터만 교체하면 됩니다:
 *
 *   LunchApp.RestaurantService.setAdapter(LunchApp.KakaoLocalAdapter);
 *
 * ── 반환 형식 (Restaurant) ───────────────────────────────
 * {
 *   id: string,            // 고유 id
 *   name: string,          // 상호명
 *   signature: string,     // 대표 메뉴
 *   price: number|null,    // 대표 메뉴 가격(원)
 *   rating: number|null,   // 평점 0~5.0 (없으면 null)
 *   reviewCount: number|null,
 *   lat: number, lng: number,
 *   address: string,
 *   placeUrl: string|null, // 상세/지도 링크(없으면 UI가 좌표 기반 임시 링크 생성)
 *   isMock: boolean
 * }
 */
window.LunchApp = window.LunchApp || {};

(function (ns) {
  // ── 유틸: 문자열 → 32bit 시드, mulberry32 PRNG (결정적 랜덤)
  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function mulberry32(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const BRANCHES = ['시청역', '광화문', '을지로', '종각', '서소문', '무교동', '명동', '중앙'];
  const DIRS = ['동쪽', '북동쪽', '북쪽', '북서쪽', '서쪽', '남서쪽', '남쪽', '남동쪽'];

  /** 기준 좌표에서 (동쪽 dx m, 북쪽 dy m) 떨어진 좌표 */
  function offsetLatLng(lat, lng, dxMeters, dyMeters) {
    const dLat = dyMeters / 111320;
    const dLng = dxMeters / (111320 * Math.cos((lat * Math.PI) / 180));
    return { lat: lat + dLat, lng: lng + dLng };
  }

  // ─────────────────────────────────────────────────────────
  // 1) Mock 어댑터: 기준 위치 주변에 가상 식당을 결정적으로 생성
  //    (같은 메뉴는 항상 같은 상대 위치·평점 → 다시 뽑기 시에도 일관성 유지)
  // ─────────────────────────────────────────────────────────
  const MockAdapter = {
    name: 'mock',
    async searchByMenu({ menu, lat, lng }) {
      const raw = ns.MOCK_SHOPS[menu.id];
      if (!raw) return [];
      const rand = mulberry32(hashString(menu.id));

      const list = raw.names.map((baseName, i) => {
        const distance = 120 + rand() * 1080; // 120m ~ 1.2km
        const angle = rand() * Math.PI * 2;
        const pos = offsetLatLng(lat, lng, Math.cos(angle) * distance, Math.sin(angle) * distance);
        const rating = Math.round((3.3 + rand() * 1.65) * 10) / 10; // 3.3 ~ 4.9
        const reviewCount = Math.floor(15 + rand() * 780);
        const priceJitter = Math.round(((rand() - 0.5) * 2000) / 500) * 500;
        const branch = BRANCHES[Math.floor(rand() * BRANCHES.length)];
        // 각도(라디안, 동쪽=0, 반시계) → 8방위 라벨
        const dirIdx = Math.round(((angle * 180) / Math.PI) / 45) % 8;

        return {
          id: `${menu.id}-${i}`,
          name: baseName.replace('○○', branch),
          signature: raw.signature,
          price: Math.max(3000, menu.price + priceJitter),
          rating,
          reviewCount,
          lat: pos.lat,
          lng: pos.lng,
          address: `기준 위치에서 ${DIRS[dirIdx]} 약 ${Math.round(distance / 10) * 10}m (가상)`,
          placeUrl: null,
          isMock: true,
        };
      });

      // 네트워크 호출 느낌을 주는 짧은 지연 (로딩 UI 확인용)
      await new Promise((r) => setTimeout(r, 450));
      return list;
    },
  };

  // ─────────────────────────────────────────────────────────
  // 2) 카카오 로컬 API 어댑터 (교체용 예시, 기본값 아님)
  //  - 키워드 검색: GET https://dapi.kakao.com/v2/local/search/keyword.json
  //    헤더 Authorization: KakaoAK {REST_API_KEY}
  //  - ⚠ REST API 키를 브라우저에 노출하면 안 되므로, 실제로는 서버/서버리스
  //    프록시(예: /api/places)를 두고 이 어댑터는 그 프록시를 호출하세요.
  //  - ⚠ 카카오 로컬 검색 응답에는 '평점' 필드가 없습니다. 추천 점수 공식에
  //    평점이 필요하면 별도 데이터 소스가 필요하며, 없을 때는 rating=null 로
  //    두고 recommend.js가 거리 위주로 점수를 매깁니다.
  // ─────────────────────────────────────────────────────────
  const KakaoLocalAdapter = {
    name: 'kakao',
    endpoint: '/api/places', // ← 직접 만든 프록시 엔드포인트
    async searchByMenu({ menu, lat, lng, radius = 1000 }) {
      const params = new URLSearchParams({
        query: menu.name,
        x: String(lng), // 카카오는 x=경도, y=위도
        y: String(lat),
        radius: String(radius),
        sort: 'distance',
        category_group_code: 'FD6', // 음식점
      });
      const res = await fetch(`${this.endpoint}?${params}`);
      if (!res.ok) throw new Error(`장소 검색 실패 (${res.status})`);
      const data = await res.json();
      return (data.documents || []).map((d) => ({
        id: d.id,
        name: d.place_name,
        signature: (d.category_name || '').split('>').pop().trim() || menu.name,
        price: null,
        rating: null,
        reviewCount: null,
        lat: Number(d.y),
        lng: Number(d.x),
        address: d.road_address_name || d.address_name || '',
        placeUrl: d.place_url || null,
        isMock: false,
      }));
    },
  };

  // ─────────────────────────────────────────────────────────
  // 공개 API
  // ─────────────────────────────────────────────────────────
  let adapter = MockAdapter;

  ns.MockAdapter = MockAdapter;
  ns.KakaoLocalAdapter = KakaoLocalAdapter;
  ns.RestaurantService = {
    setAdapter(next) {
      adapter = next;
    },
    getAdapterName() {
      return adapter.name;
    },
    /**
     * 메뉴를 파는 주변 식당 목록 조회
     * @param {{menu: object, lat: number, lng: number, radius?: number}} query
     * @returns {Promise<Array>} Restaurant[]
     */
    searchByMenu(query) {
      return adapter.searchByMenu(query);
    },
  };
})(window.LunchApp);
