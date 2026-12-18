/**
 * 식당 데이터 조회 서비스 (데이터 소스 추상화 계층)
 *
 * UI와 추천 로직은 오직 `RestaurantService.searchByMenu()`만 호출합니다.
 * 데이터 소스는 js/config.js 의 `dataSource`로 고릅니다:
 *   'auto'  카카오 프록시 시도 → 실패 시 Mock (기본값)
 *   'kakao' 카카오만 사용 (실패 시 오류 표시)
 *   'mock'  가상 데이터만 사용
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
  // 2) 카카오 로컬 API 어댑터 — 직접 호출하지 않고 우리 프록시(/api/places)를 호출
  //    (REST API 키는 서버 환경변수에만 존재. api/places.js 참고)
  //  ⚠ 카카오 로컬 검색 응답에는 '평점' 필드가 없습니다 → rating=null.
  //    recommend.js가 평점 없으면 중립값 3.5로 계산하므로 사실상 거리순이 됩니다.
  // ─────────────────────────────────────────────────────────
  class AdapterError extends Error {
    constructor(code, message) {
      super(message);
      this.code = code; // 'NOT_CONFIGURED' | 'NO_PROXY' | 'UPSTREAM' | 'NETWORK'
    }
  }

  /** 메뉴명 → 검색어 ('수제비·파전' → '수제비', keyword가 있으면 우선) */
  function keywordFor(menu) {
    return menu.keyword || menu.name.split('·')[0].trim();
  }

  const KakaoLocalAdapter = {
    name: 'kakao',
    get endpoint() {
      return (ns.CONFIG && ns.CONFIG.placesEndpoint) || '/api/places';
    },
    async searchByMenu({ menu, lat, lng, radius = 1000 }) {
      const params = new URLSearchParams({
        query: keywordFor(menu),
        x: String(lng), // 카카오는 x=경도, y=위도
        y: String(lat),
        radius: String(radius),
      });
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      let res;
      try {
        res = await fetch(`${this.endpoint}?${params}`, { signal: ctrl.signal });
      } catch (e) {
        throw new AdapterError('NETWORK', e.message);
      } finally {
        clearTimeout(timer);
      }
      if (res.status === 404) throw new AdapterError('NO_PROXY', '프록시(/api/places)가 없습니다.');
      if (res.status === 503) throw new AdapterError('NOT_CONFIGURED', 'KAKAO_REST_API_KEY 미설정');
      if (!res.ok) throw new AdapterError('UPSTREAM', `장소 검색 실패 (${res.status})`);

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
  // 3) Auto: 카카오 시도 → 실패 시 Mock으로 대체
  //    프록시가 없거나(404) 키가 없으면(503) 이번 방문 동안은 카카오를 다시 부르지 않음.
  //    일시 오류(502/504/네트워크)는 다음 검색 때 다시 시도.
  // ─────────────────────────────────────────────────────────
  const FALLBACK_TEXT = {
    NO_PROXY: '실시간 식당 검색 서버가 연결되지 않아 가상 데이터로 보여드려요.',
    NOT_CONFIGURED: '실시간 식당 검색이 설정되지 않아 가상 데이터로 보여드려요.',
    UPSTREAM: '실시간 식당 검색이 잠시 원활하지 않아 가상 데이터로 보여드려요.',
    NETWORK: '네트워크 문제로 실시간 검색에 실패해 가상 데이터로 보여드려요.',
  };
  let kakaoDisabled = null; // 비활성화 사유 코드 (null이면 활성)

  function resolveMode() {
    const mode = (ns.CONFIG && ns.CONFIG.dataSource) || 'auto';
    // file:// 로 연 경우 프록시가 있을 수 없으므로 바로 Mock
    if (mode === 'auto' && location.protocol === 'file:') return 'mock';
    return mode;
  }

  // ─────────────────────────────────────────────────────────
  // 공개 API
  // ─────────────────────────────────────────────────────────
  ns.MockAdapter = MockAdapter;
  ns.KakaoLocalAdapter = KakaoLocalAdapter;
  ns.RestaurantService = {
    keywordFor,
    /**
     * 메뉴를 파는 주변 식당 목록 조회
     * @param {{menu: object, lat: number, lng: number, radius?: number}} query
     * @returns {Promise<{restaurants: Array, source: 'kakao'|'mock', notice: string}>}
     */
    async searchByMenu(query) {
      const mode = resolveMode();
      if (mode === 'mock' || (mode === 'auto' && kakaoDisabled)) {
        const notice = mode === 'auto' ? FALLBACK_TEXT[kakaoDisabled] : '';
        return { restaurants: await MockAdapter.searchByMenu(query), source: 'mock', notice };
      }
      try {
        return { restaurants: await KakaoLocalAdapter.searchByMenu(query), source: 'kakao', notice: '' };
      } catch (e) {
        if (mode === 'kakao') throw e; // 강제 카카오 모드면 그대로 오류 표시
        if (e.code === 'NO_PROXY' || e.code === 'NOT_CONFIGURED') kakaoDisabled = e.code;
        console.warn('[RestaurantService] 카카오 실패 → Mock 대체:', e.code, e.message);
        return {
          restaurants: await MockAdapter.searchByMenu(query),
          source: 'mock',
          notice: FALLBACK_TEXT[e.code] || FALLBACK_TEXT.UPSTREAM,
        };
      }
    },
  };
})(window.LunchApp);
