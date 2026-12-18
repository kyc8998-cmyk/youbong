/**
 * 추천 로직 (순수 함수 위주 — UI/데이터 소스와 무관)
 */
window.LunchApp = window.LunchApp || {};

(function (ns) {
  const WALK_METERS_PER_MIN = 67; // 도보 약 4km/h 가정
  const MAX_DISTANCE_M = 1000; // 추천 반경

  /** 하버사인 공식: 두 좌표 사이 직선거리(m) */
  function distanceMeters(a, b) {
    const R = 6371000;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  /** 예상 도보 시간(분). 직선거리 기준이라 실제 경로보다 짧게 나올 수 있음 */
  function walkMinutes(meters) {
    return Math.max(1, Math.round(meters / WALK_METERS_PER_MIN));
  }

  /**
   * 추천 점수 = (평점 × 20) − (거리m ÷ 25)
   *  예) 평점 4.5, 400m → 90 − 16 = 74점
   *      평점 4.0, 100m → 80 −  4 = 76점  (가까우면 평점이 조금 낮아도 역전 가능)
   *  평점이 없는 데이터(rating=null)는 중립값 3.5로 계산
   */
  function score(rating, meters) {
    const r = typeof rating === 'number' ? rating : 3.5;
    return r * 20 - meters / 25;
  }

  /** 카테고리/옵션 → 메뉴 후보 */
  function getCandidates(categoryId, optionId) {
    if (categoryId === 'random' || !optionId) return ns.MENUS.slice();
    return ns.MENUS.filter((m) => m.tags.includes(optionId));
  }

  /** 후보 중 1개 랜덤 선택 (직전 메뉴는 가능하면 제외 → 다시 뽑기 체감 향상) */
  function pickMenu(candidates, excludeId) {
    const pool =
      candidates.length > 1 ? candidates.filter((m) => m.id !== excludeId) : candidates;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /** 거리·점수 계산 후 반경 내 상위 N개 */
  function rankRestaurants(restaurants, origin, { limit = 3, maxDistance = MAX_DISTANCE_M } = {}) {
    const enriched = restaurants.map((r) => {
      const meters = Math.round(distanceMeters(origin, r));
      return {
        ...r,
        distance: meters,
        walkMin: walkMinutes(meters),
        score: Math.round(score(r.rating, meters) * 10) / 10,
      };
    });
    const within = enriched.filter((r) => r.distance <= maxDistance);
    // 반경 내 식당이 limit보다 적으면 반경 밖까지 포함해 채움
    const pool = within.length >= limit ? within : enriched;
    return pool.sort((a, b) => b.score - a.score).slice(0, limit);
  }

  ns.Recommend = {
    WALK_METERS_PER_MIN,
    MAX_DISTANCE_M,
    distanceMeters,
    walkMinutes,
    score,
    getCandidates,
    pickMenu,
    rankRestaurants,
  };
})(window.LunchApp);
