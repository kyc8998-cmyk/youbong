/**
 * 메뉴 · 카테고리 정의 (정적 데이터)
 * - tags: 카테고리 옵션 id와 매칭되어 후보 필터링에 사용됩니다.
 * - price: 1인 기준 평균 가격(원, 가상 값)
 * - keyword: (선택) 카카오 장소 검색어. 없으면 name의 '·' 앞부분을 사용
 */
window.LunchApp = window.LunchApp || {};

LunchApp.CATEGORIES = [
  {
    id: 'random',
    icon: '🎲',
    label: '오늘 뭐 먹지?',
    desc: '고민될 땐 전체 메뉴에서 랜덤으로 뽑아드려요.',
    options: [],
  },
  {
    id: 'situation',
    icon: '👥',
    label: '상황·인원별',
    desc: '누구와, 어떤 상황에서 먹나요?',
    options: [
      { id: 'solo', label: '🙋 혼밥' },
      { id: 'team', label: '👨‍👩‍👧 팀 점심' },
      { id: 'hangover', label: '🥴 해장' },
      { id: 'quick', label: '⚡ 간편식' },
      { id: 'dinner', label: '🍻 회식' },
    ],
  },
  {
    id: 'weather',
    icon: '🌦️',
    label: '날씨·계절별',
    desc: '오늘 날씨에 딱 맞는 메뉴를 골라드려요.',
    options: [
      { id: 'rainy', label: '☔ 비 오는 날' },
      { id: 'cold', label: '🥶 추운 날 국물' },
      { id: 'hot', label: '🥵 더운 날 시원하게' },
    ],
  },
  {
    id: 'health',
    icon: '💪',
    label: '예산·건강별',
    desc: '지갑과 컨디션을 함께 챙겨요.',
    options: [
      { id: 'under10k', label: '💰 1만 원 이하' },
      { id: 'diet', label: '🥗 다이어트' },
      { id: 'antiSleepy', label: '😪 식곤증 방지' },
      { id: 'gentle', label: '🤍 속 편한 메뉴' },
    ],
  },
  {
    id: 'franchise',
    icon: '🍱',
    label: '프랜차이즈·간편',
    desc: '빠르고 무난하게! 간편식 매장을 비교해 드려요.',
    options: [
      { id: 'dosirak', label: '🍱 도시락' },
      { id: 'sandwich', label: '🥪 샌드위치' },
      { id: 'porridge', label: '🥣 죽' },
      { id: 'bunsik', label: '🍢 분식' },
    ],
  },
];

LunchApp.MENUS = [
  { id: 'kimchijjigae', name: '김치찌개', emoji: '🍲', price: 8500, desc: '묵은지 듬뿍, 실패 없는 국민 점심', tags: ['solo', 'team', 'cold', 'rainy', 'under10k'] },
  { id: 'sundaeguk', name: '순댓국', emoji: '🥘', price: 9500, desc: '든든한 국물에 밥 한 그릇 말아서', tags: ['solo', 'hangover', 'cold', 'under10k'] },
  { id: 'kongnamul', name: '콩나물국밥', emoji: '🍜', price: 8000, desc: '시원 칼칼, 해장엔 이만한 게 없죠', tags: ['solo', 'hangover', 'cold', 'under10k', 'gentle', 'quick'] },
  { id: 'haejangguk', keyword: '해장국', name: '뼈해장국', emoji: '🍖', price: 10000, desc: '푹 고은 등뼈와 우거지의 조화', tags: ['hangover', 'cold', 'team', 'under10k'] },
  { id: 'jjamppong', name: '짬뽕', emoji: '🌶️', price: 9000, desc: '불맛 가득 얼큰한 국물', tags: ['hangover', 'rainy', 'team', 'cold', 'under10k'] },
  { id: 'kalguksu', name: '칼국수', emoji: '🍜', price: 9000, desc: '비 오는 날엔 역시 뜨끈한 면', tags: ['rainy', 'cold', 'solo', 'under10k', 'gentle'] },
  { id: 'sujebi', name: '수제비·파전', emoji: '🥞', price: 9000, desc: '빗소리엔 지글지글 파전이 국룰', tags: ['rainy', 'team', 'gentle', 'under10k'] },
  { id: 'budae', name: '부대찌개', emoji: '🫕', price: 11000, desc: '여럿이 둘러앉아 라면사리 추가', tags: ['team', 'dinner', 'cold', 'rainy'] },
  { id: 'samgyeop', keyword: '삼겹살', name: '삼겹살', emoji: '🥓', price: 15000, desc: '오늘은 고기 굽는 날', tags: ['dinner', 'team'] },
  { id: 'naengmyeon', name: '냉면', emoji: '🥶', price: 11000, desc: '살얼음 동동, 더위가 싹', tags: ['hot', 'quick', 'team'] },
  { id: 'kongguksu', name: '콩국수', emoji: '🥛', price: 10000, desc: '고소하고 시원한 여름 별미', tags: ['hot', 'solo', 'gentle', 'diet', 'under10k'] },
  { id: 'soba', name: '메밀소바', emoji: '🍱', price: 9500, desc: '가볍고 시원하게 후루룩', tags: ['hot', 'solo', 'diet', 'quick', 'under10k'] },
  { id: 'bibimbap', name: '비빔밥', emoji: '🥗', price: 9000, desc: '나물 듬뿍, 오후까지 가볍게', tags: ['solo', 'diet', 'antiSleepy', 'under10k', 'quick'] },
  { id: 'poke', name: '포케', emoji: '🥙', price: 11500, desc: '단백질 + 채소, 깔끔한 한 그릇', tags: ['diet', 'antiSleepy', 'solo', 'hot'] },
  { id: 'salad', name: '샐러드', emoji: '🥬', price: 10500, desc: '오후 회의 전 가벼운 선택', tags: ['diet', 'antiSleepy', 'solo', 'quick', 'hot'] },
  { id: 'donkatsu', name: '돈까스', emoji: '🍛', price: 10000, desc: '바삭한 튀김옷, 모두가 좋아하는 맛', tags: ['solo', 'team', 'quick', 'under10k'] },
  { id: 'jeyuk', name: '제육볶음', emoji: '🍚', price: 9000, desc: '밥도둑 매콤 제육', tags: ['solo', 'team', 'under10k', 'quick'] },
  { id: 'pho', name: '쌀국수', emoji: '🍜', price: 10500, desc: '진한 육수로 속을 달래요', tags: ['hangover', 'solo', 'gentle', 'rainy'] },
  { id: 'sushi', name: '초밥', emoji: '🍣', price: 15000, desc: '오늘은 나를 위한 작은 사치', tags: ['team', 'dinner', 'solo'] },
  { id: 'malatang', name: '마라탕', emoji: '🌶️', price: 11000, desc: '얼얼하게 스트레스 해소', tags: ['solo', 'cold', 'rainy'] },
  { id: 'dakgalbi', name: '닭갈비', emoji: '🍗', price: 13000, desc: '철판 위에 볶음밥까지 완벽', tags: ['team', 'dinner'] },
  { id: 'fish', keyword: '생선구이', name: '생선구이 정식', emoji: '🐟', price: 11000, desc: '담백한 생선과 집밥 반찬', tags: ['team', 'diet', 'antiSleepy', 'gentle'] },
  { id: 'ramen', name: '라멘', emoji: '🍜', price: 11000, desc: '진한 돈코츠 국물 한 사발', tags: ['solo', 'cold', 'rainy'] },
  { id: 'hoedeop', name: '회덮밥', emoji: '🐟', price: 12000, desc: '새콤달콤 초장에 쓱쓱', tags: ['hot', 'diet', 'antiSleepy', 'solo'] },
  { id: 'galbitang', name: '갈비탕', emoji: '🍲', price: 13000, desc: '맑고 진한 국물로 몸보신', tags: ['team', 'cold', 'gentle'] },
  { id: 'udon', name: '우동', emoji: '🍥', price: 8000, desc: '탱글한 면발, 부담 없는 한 끼', tags: ['quick', 'gentle', 'rainy', 'under10k', 'solo'] },
  { id: 'burger', name: '햄버거', emoji: '🍔', price: 9500, desc: '빠르고 확실한 만족감', tags: ['quick', 'solo', 'under10k'] },
  { id: 'wolnamssam', name: '월남쌈', emoji: '🥗', price: 13000, desc: '싱싱한 채소를 돌돌 말아', tags: ['diet', 'antiSleepy', 'team', 'hot'] },

  // ── 프랜차이즈·간편 (도시락 / 샌드위치 / 죽 / 분식)
  { id: 'dosirak_k', keyword: '도시락', name: '한식 도시락', emoji: '🍱', price: 6500, desc: '반찬 골고루, 가성비 최고', tags: ['dosirak', 'quick', 'solo', 'under10k'] },
  { id: 'dosirak_chicken', keyword: '도시락', name: '치킨마요 덮밥', emoji: '🍗', price: 5500, desc: '달달 짭짤, 실패 없는 조합', tags: ['dosirak', 'quick', 'solo', 'under10k'] },
  { id: 'dosirak_jeyuk', keyword: '도시락', name: '제육 도시락', emoji: '🍱', price: 6000, desc: '사무실에서 먹기 좋은 든든함', tags: ['dosirak', 'quick', 'under10k'] },
  { id: 'sandwich_sub', keyword: '샌드위치', name: '서브 샌드위치', emoji: '🥪', price: 8500, desc: '빵·채소·소스 내 맘대로', tags: ['sandwich', 'quick', 'solo', 'diet', 'under10k'] },
  { id: 'toast', name: '토스트·에그샌드', emoji: '🍞', price: 5000, desc: '들고 가며 먹기 좋은 한 끼', tags: ['sandwich', 'quick', 'solo', 'under10k'] },
  { id: 'wrap', keyword: '부리또', name: '랩·부리또', emoji: '🌯', price: 8000, desc: '한 손으로 간편하게', tags: ['sandwich', 'quick', 'solo', 'under10k'] },
  { id: 'juk_abalone', keyword: '전복죽', name: '전복죽', emoji: '🥣', price: 13000, desc: '고소하고 든든한 보양 죽', tags: ['porridge', 'gentle', 'hangover'] },
  { id: 'juk_beef', keyword: '죽', name: '소고기 야채죽', emoji: '🥣', price: 10000, desc: '속이 편안해지는 부드러움', tags: ['porridge', 'gentle', 'solo', 'under10k', 'hangover'] },
  { id: 'juk_pumpkin', keyword: '호박죽', name: '호박죽', emoji: '🎃', price: 9500, desc: '달콤하고 가벼운 한 그릇', tags: ['porridge', 'gentle', 'diet', 'under10k'] },
  { id: 'tteokbokki', name: '떡볶이·순대', emoji: '🍢', price: 7000, desc: '매콤달콤 분식의 정석', tags: ['bunsik', 'quick', 'under10k', 'team'] },
  { id: 'gimbap', keyword: '김밥', name: '김밥·라면', emoji: '🍙', price: 6500, desc: '빠르게 해결하는 국민 세트', tags: ['bunsik', 'quick', 'solo', 'under10k'] },
  { id: 'jjolmyeon', keyword: '쫄면', name: '쫄면·만두', emoji: '🥟', price: 7500, desc: '새콤한 쫄면에 군만두 한 접시', tags: ['bunsik', 'quick', 'hot', 'under10k'] },
];
