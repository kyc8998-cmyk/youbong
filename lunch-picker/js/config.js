/**
 * 앱 설정
 * - dataSource: 'auto'(카카오 시도 → 실패 시 가상 데이터) | 'kakao' | 'mock'
 * - placesEndpoint: 카카오 로컬 API 프록시 주소 (api/places.js)
 */
window.LunchApp = window.LunchApp || {};
LunchApp.CONFIG = {
  dataSource: 'auto',
  placesEndpoint: '/api/places',
};
