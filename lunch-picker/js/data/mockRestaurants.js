/**
 * 가상(Mock) 식당 원본 데이터
 * - 메뉴 id별 가상 상호명 + 대표 메뉴. 실존 상호/브랜드가 아닌 예시 이름입니다.
 * - 좌표·평점·리뷰 수는 restaurantService의 Mock 어댑터가 "기준 위치 주변"에
 *   결정적(seeded)으로 생성합니다. → 어느 위치에서 테스트해도 주변 식당이 보이도록.
 * - 실제 API로 교체하면 이 파일은 더 이상 필요하지 않습니다.
 */
window.LunchApp = window.LunchApp || {};

LunchApp.MOCK_SHOPS = {
  kimchijjigae: { signature: '돼지고기 묵은지 김치찌개', names: ['골목 김치찌개 본점', '엄마손 찌개마을', '묵은지 한상', '정동 찌개집'] },
  sundaeguk: { signature: '토종 순댓국 특', names: ['옛날 순대국밥', '삼대 순댓국', '든든 국밥집', '피순대 명가'] },
  kongnamul: { signature: '전주식 콩나물국밥', names: ['전주 콩나물국밥', '새벽 국밥', '맑은 콩나물집', '수란 국밥'] },
  haejangguk: { signature: '감자 뼈해장국', names: ['24시 뼈해장국', '등뼈 감자탕', '우거지 해장국', '할매 해장국'] },
  jjamppong: { signature: '불맛 차돌 짬뽕', names: ['화룡 중화반점', '홍콩 반점', '불짬뽕 공방', '만리 중식당'] },
  kalguksu: { signature: '바지락 칼국수', names: ['명가 칼국수', '손칼국수 집', '바지락 한그릇', '시장 칼국수'] },
  sujebi: { signature: '항아리 수제비 + 해물파전', names: ['비오는날 수제비', '파전 골목', '항아리 수제비', '지글지글 전집'] },
  budae: { signature: '햄 가득 부대찌개', names: ['원조 부대찌개', '의정부식 부대찌개', '햄사리 부대집', '라면사리 찌개'] },
  samgyeop: { signature: '숙성 생삼겹살', names: ['숯불 고기집', '두툼 삼겹', '한돈 구이마당', '연탄 고깃간'] },
  naengmyeon: { signature: '평양 물냉면', names: ['평양 면옥', '함흥 냉면집', '살얼음 냉면', '메밀 면가'] },
  kongguksu: { signature: '검은콩 콩국수', names: ['서리태 콩국수', '고소 콩국수', '여름 면방', '콩물 한그릇'] },
  soba: { signature: '냉 판메밀', names: ['소바 하우스', '메밀꽃 소바', '판메밀 공방', '시원 소바'] },
  bibimbap: { signature: '산채 비빔밥', names: ['산채 비빔밥집', '돌솥 한그릇', '나물 정식', '전주 비빔'] },
  poke: { signature: '연어 아보카도 포케', names: ['포케 스튜디오', '알로하 보울', '그린 포케', '오늘의 보울'] },
  salad: { signature: '닭가슴살 콥 샐러드', names: ['샐러드 랩', '그린 테이블', '프레시 볼', '채소 공방'] },
  donkatsu: { signature: '수제 등심 돈까스', names: ['바삭 돈까스', '경양식 키친', '두툼 카츠', '돈까스 연구소'] },
  jeyuk: { signature: '직화 제육볶음 정식', names: ['직화 제육집', '백반 한상', '기사식당 제육', '불고기 밥집'] },
  pho: { signature: '양지 쌀국수', names: ['하노이 쌀국수', '포 하우스', '사이공 키친', '비엣 테이블'] },
  sushi: { signature: '점심 모둠 초밥 12p', names: ['스시 오마카세', '초밥 공방', '회전 초밥', '사케 스시'] },
  malatang: { signature: '마라탕 (1단계)', names: ['마라 공방', '얼얼 마라탕', '탕화 마라', '훠궈 키친'] },
  dakgalbi: { signature: '철판 닭갈비 + 볶음밥', names: ['춘천 닭갈비', '철판 닭갈비집', '숯불 닭갈비', '닭갈비 골목'] },
  fish: { signature: '고등어 구이 정식', names: ['생선구이 백반', '어부 밥상', '고등어 정식', '바다 한상'] },
  ramen: { signature: '돈코츠 라멘', names: ['멘야 라멘', '하카타 라멘', '라멘 공방', '츠케멘 하우스'] },
  hoedeop: { signature: '모둠 회덮밥', names: ['바다 회덮밥', '횟집 점심', '싱싱 수산', '초장 한그릇'] },
  galbitang: { signature: '왕갈비탕', names: ['한우 갈비탕', '진국 갈비탕', '맑은 탕집', '갈비 명가'] },
  udon: { signature: '붓카케 우동', names: ['사누키 우동', '우동 공방', '면장 우동', '튀김 우동집'] },
  burger: { signature: '더블 치즈버거 세트', names: ['수제버거 키친', '패티 하우스', '그릴 버거', '버거 스탠드'] },
  wolnamssam: { signature: '월남쌈 샤브 정식', names: ['월남쌈 샤브', '라이스페이퍼', '사이공 쌈', '채소 쌈밥'] },
  dosirak_k: { signature: '한상 도시락', names: ['든든도시락 ○○점', '오늘도시락 ○○점', '한끼도시락 ○○점', '밥상도시락 ○○점'] },
  dosirak_chicken: { signature: '치킨마요 덮밥', names: ['든든도시락 ○○점', '오늘도시락 ○○점', '한끼도시락 ○○점', '덮밥공장 ○○점'] },
  dosirak_jeyuk: { signature: '제육 볶음 도시락', names: ['든든도시락 ○○점', '오늘도시락 ○○점', '한끼도시락 ○○점', '밥상도시락 ○○점'] },
  sandwich_sub: { signature: '로스트 치킨 15cm', names: ['그린서브 ○○점', '샌드랩 ○○점', '브레드바 ○○점', '서브하우스 ○○점'] },
  toast: { signature: '햄치즈 에그 토스트', names: ['아침토스트 ○○점', '에그샌드 ○○점', '토스트랩 ○○점', '모닝빵집 ○○점'] },
  wrap: { signature: '치킨 부리또', names: ['부리또랩 ○○점', '타코앤랩 ○○점', '멕시칸볼 ○○점', '랩하우스 ○○점'] },
  juk_abalone: { signature: '전복죽', names: ['죽한그릇 ○○점', '건강죽집 ○○점', '본가죽 ○○점', '든든죽 ○○점'] },
  juk_beef: { signature: '소고기 야채죽', names: ['죽한그릇 ○○점', '건강죽집 ○○점', '본가죽 ○○점', '든든죽 ○○점'] },
  juk_pumpkin: { signature: '단호박죽', names: ['죽한그릇 ○○점', '건강죽집 ○○점', '본가죽 ○○점', '든든죽 ○○점'] },
  tteokbokki: { signature: '국물 떡볶이 + 순대', names: ['동네분식 ○○점', '떡볶이공장 ○○점', '분식왕 ○○점', '즉석떡볶이 ○○점'] },
  gimbap: { signature: '참치김밥 + 라면', names: ['김밥천하 ○○점', '동네분식 ○○점', '꼬마김밥 ○○점', '분식왕 ○○점'] },
  jjolmyeon: { signature: '쫄면 + 군만두', names: ['동네분식 ○○점', '쫄면명가 ○○점', '분식왕 ○○점', '만두가게 ○○점'] },
};
