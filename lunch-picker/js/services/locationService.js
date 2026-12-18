/**
 * 위치 서비스
 * - getPosition()은 절대 reject 하지 않습니다.
 *   권한 거부 / 미지원 / 시간초과 / 비보안 컨텍스트 → 기본 위치(서울시청)로 resolve.
 * - 한 번 얻은 위치는 5분간 메모리에 캐시 → '다시 뽑기' 때마다 권한 팝업이 뜨지 않음.
 */
window.LunchApp = window.LunchApp || {};

(function (ns) {
  const DEFAULT_LOCATION = {
    lat: 37.5663, // 서울특별시청 (근사 좌표)
    lng: 126.9779,
    label: '서울시청',
  };
  const CACHE_TTL_MS = 5 * 60 * 1000;
  let cache = null; // { position, at }

  function fallback(reason) {
    return {
      lat: DEFAULT_LOCATION.lat,
      lng: DEFAULT_LOCATION.lng,
      source: 'default',
      label: DEFAULT_LOCATION.label,
      reason,
    };
  }

  const REASON_TEXT = {
    denied: '위치 권한이 거부되어 서울시청 기준으로 보여드려요.',
    unavailable: '현재 위치를 확인할 수 없어 서울시청 기준으로 보여드려요.',
    timeout: '위치 확인이 지연되어 서울시청 기준으로 보여드려요.',
    unsupported: '이 브라우저는 위치 기능을 지원하지 않아 서울시청 기준으로 보여드려요.',
    insecure: 'HTTPS가 아닌 환경이라 위치를 쓸 수 없어 서울시청 기준으로 보여드려요.',
    skipped: '기본 위치(서울시청) 기준으로 보여드려요.',
  };

  ns.LocationService = {
    DEFAULT_LOCATION,
    reasonText(reason) {
      return REASON_TEXT[reason] || '';
    },

    /** 캐시된 위치(유효 시) */
    getCached() {
      if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.position;
      return null;
    },

    /** 사용자가 '기본 위치로 보기'를 고른 경우 */
    useDefault() {
      const pos = fallback('skipped');
      cache = { position: pos, at: Date.now() };
      return pos;
    },

    /** 이미 권한이 허용돼 있는지 (지원 브라우저에서만, 아니면 'unknown') */
    async permissionState() {
      try {
        if (!navigator.permissions) return 'unknown';
        const status = await navigator.permissions.query({ name: 'geolocation' });
        return status.state; // 'granted' | 'denied' | 'prompt'
      } catch {
        return 'unknown';
      }
    },

    /**
     * 브라우저 Geolocation 요청 (권한 팝업 발생)
     * @returns {Promise<{lat, lng, source: 'gps'|'default', label, reason?}>}
     */
    getPosition({ timeout = 8000 } = {}) {
      return new Promise((resolve) => {
        const done = (pos) => {
          cache = { position: pos, at: Date.now() };
          resolve(pos);
        };

        if (!('geolocation' in navigator)) return done(fallback('unsupported'));
        if (window.isSecureContext === false) return done(fallback('insecure'));

        // 일부 브라우저는 팝업을 닫아도 콜백이 오지 않음 → 안전 타이머
        let settled = false;
        const guard = setTimeout(() => {
          if (!settled) {
            settled = true;
            done(fallback('timeout'));
          }
        }, timeout + 2000);

        navigator.geolocation.getCurrentPosition(
          (p) => {
            if (settled) return;
            settled = true;
            clearTimeout(guard);
            done({
              lat: p.coords.latitude,
              lng: p.coords.longitude,
              accuracy: p.coords.accuracy,
              source: 'gps',
              label: '내 위치',
            });
          },
          (err) => {
            if (settled) return;
            settled = true;
            clearTimeout(guard);
            const reason =
              err.code === 1 ? 'denied' : err.code === 3 ? 'timeout' : 'unavailable';
            done(fallback(reason));
          },
          { enableHighAccuracy: false, timeout, maximumAge: 60 * 1000 }
        );
      });
    },
  };
})(window.LunchApp);
