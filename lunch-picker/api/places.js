/**
 * 카카오 로컬 키워드 검색 프록시  GET /api/places?query=김치찌개&x=127.0&y=37.5&radius=1000
 *
 * - REST API 키(KAKAO_REST_API_KEY)는 서버 환경변수에만 둡니다. 브라우저로 내려가지 않습니다.
 * - 의존성 없음 (Node 18+ 내장 fetch). Node 기본 req/res API만 사용하므로
 *   로컬 server.js 와 Vercel 서버리스 함수(/api/places) 양쪽에서 그대로 동작하도록 작성했습니다.
 *
 * 응답:
 *   200 { documents: [{ id, place_name, category_name, phone, address_name,
 *                       road_address_name, x, y, place_url, distance }], meta }
 *   400 잘못된 파라미터 / 405 GET 외 / 502 카카오 오류 / 503 키 미설정 / 504 시간 초과
 */
const KAKAO_BASE = process.env.KAKAO_LOCAL_BASE_URL || 'https://dapi.kakao.com';
const TIMEOUT_MS = 6000;

function send(res, status, body, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(JSON.stringify(body));
}

function parseParams(req) {
  const url = new URL(req.url, 'http://localhost');
  const p = url.searchParams;
  const query = (p.get('query') || '').trim();
  const x = Number(p.get('x')); // 경도
  const y = Number(p.get('y')); // 위도
  const radius = Math.round(Number(p.get('radius') || 1000));

  if (!query || query.length > 50) return { error: 'query는 1~50자여야 합니다.' };
  if (!Number.isFinite(x) || x < -180 || x > 180) return { error: 'x(경도)가 올바르지 않습니다.' };
  if (!Number.isFinite(y) || y < -90 || y > 90) return { error: 'y(위도)가 올바르지 않습니다.' };
  if (!Number.isFinite(radius) || radius < 1 || radius > 20000) return { error: 'radius는 1~20000(m)이어야 합니다.' };
  return { query, x, y, radius };
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'Method Not Allowed' }, { Allow: 'GET' });

  const key = process.env.KAKAO_REST_API_KEY;
  if (!key) return send(res, 503, { error: 'KAKAO_REST_API_KEY_NOT_SET' });

  const params = parseParams(req);
  if (params.error) return send(res, 400, { error: params.error });

  const upstream = new URL('/v2/local/search/keyword.json', KAKAO_BASE);
  upstream.search = new URLSearchParams({
    query: params.query,
    category_group_code: 'FD6', // 음식점
    x: String(params.x),
    y: String(params.y),
    radius: String(params.radius),
    sort: 'distance',
    size: '15', // 카카오 허용 최대값
  }).toString();

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(upstream, {
      headers: { Authorization: `KakaoAK ${key}` },
      signal: ctrl.signal,
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      // 카카오 오류 메시지는 서버 로그에만 남기고, 클라이언트에는 상태만 전달
      console.error('[kakao]', r.status, data.errorType || '', data.message || '');
      return send(res, 502, { error: 'KAKAO_UPSTREAM_ERROR', upstreamStatus: r.status });
    }
    const documents = (data.documents || []).map((d) => ({
      id: d.id,
      place_name: d.place_name,
      category_name: d.category_name,
      phone: d.phone,
      address_name: d.address_name,
      road_address_name: d.road_address_name,
      x: d.x,
      y: d.y,
      place_url: d.place_url,
      distance: d.distance,
    }));
    // 같은 검색은 CDN에서 1분간 재사용 (호출량 절감)
    return send(res, 200, { documents, meta: data.meta || null }, { 'Cache-Control': 'public, s-maxage=60' });
  } catch (e) {
    if (e.name === 'AbortError') return send(res, 504, { error: 'KAKAO_TIMEOUT' });
    console.error('[kakao] fetch failed', e.message);
    return send(res, 502, { error: 'KAKAO_FETCH_FAILED' });
  } finally {
    clearTimeout(timer);
  }
};
