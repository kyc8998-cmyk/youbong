/**
 * UI 컨트롤러: 상태 관리 + 렌더링 + 이벤트
 */
(function (ns) {
  const { CATEGORIES, MENUS, Recommend, RestaurantService, LocationService } = ns;
  const $ = (id) => document.getElementById(id);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HISTORY_KEY = 'lunchPicker.history.v1';

  const state = {
    categoryId: 'random',
    optionId: null,
    menu: null,
    spinning: false,
    position: null, // { lat, lng, source, label, reason? }
  };

  // ── 유틸 ────────────────────────────────────────────
  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const won = (n) => (typeof n === 'number' ? `${n.toLocaleString('ko-KR')}원` : '');
  const category = () => CATEGORIES.find((c) => c.id === state.categoryId);

  // ── 1단계: 카테고리 탭 / 옵션 ───────────────────────
  function renderTabs() {
    $('categoryTabs').innerHTML = CATEGORIES.map(
      (c, i) => `
      <button class="tab-btn" role="tab" data-cat="${c.id}" aria-selected="${c.id === state.categoryId}">
        <span class="mr-0.5">${c.icon}</span>${i + 1}. ${esc(c.label)}
      </button>`
    ).join('');
  }

  function renderOptions() {
    const cat = category();
    $('categoryDesc').textContent = cat.desc;
    $('optionChips').innerHTML = cat.options
      .map(
        (o) => `<button class="chip" role="radio" data-opt="${o.id}" aria-checked="${o.id === state.optionId}">${esc(o.label)}</button>`
      )
      .join('');
    $('optionChips').classList.toggle('hidden', cat.options.length === 0);
    const n = Recommend.getCandidates(state.categoryId, state.optionId).length;
    $('candidateCount').textContent = `후보 메뉴 ${n}개 중에서 뽑아요`;
  }

  function selectCategory(catId) {
    state.categoryId = catId;
    const cat = category();
    state.optionId = cat.options[0]?.id || null; // 첫 옵션 기본 선택 → 바로 뽑기 가능
    renderTabs();
    renderOptions();
    document.querySelector(`[data-cat="${catId}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }

  // ── 룰렛 + 카드 플립 ────────────────────────────────
  async function spinTo(finalMenu, candidates) {
    const slot = $('slotText');
    const reel = candidates.length >= 4 ? candidates : MENUS; // 후보가 적으면 전체 메뉴로 연출
    const steps = reducedMotion ? 4 : 22;
    $('slotHint').textContent = '두구두구두구…';

    for (let i = 0; i < steps; i++) {
      const m = i === steps - 1 ? finalMenu : reel[Math.floor(Math.random() * reel.length)];
      slot.textContent = `${m.emoji} ${m.name}`;
      slot.classList.remove('tick');
      void slot.offsetWidth; // 애니메이션 재시작
      slot.classList.add('tick');
      // ease-out: 점점 느려지는 간격 (총 약 2초)
      const t = i / steps;
      await sleep(reducedMotion ? 120 : 40 + Math.pow(t, 3) * 260);
    }
    slot.parentElement.classList.add('shake');
    await sleep(reducedMotion ? 50 : 350);
    slot.parentElement.classList.remove('shake');
  }

  function fillResult(menu) {
    $('resultEmoji').textContent = menu.emoji;
    $('resultName').textContent = menu.name;
    $('resultDesc').textContent = menu.desc;
    const tagLabels = CATEGORIES.flatMap((c) => c.options)
      .filter((o) => menu.tags.includes(o.id))
      .slice(0, 4)
      .map((o) => `<span class="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">${esc(o.label)}</span>`)
      .join('');
    $('resultMeta').innerHTML =
      `<span class="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">평균 ${won(menu.price)}</span>` + tagLabels;
  }

  async function draw() {
    if (state.spinning) return;
    const candidates = Recommend.getCandidates(state.categoryId, state.optionId);
    if (!candidates.length) return;

    state.spinning = true;
    const btn = $('btnDraw');
    btn.disabled = true;

    const card = $('flipCard');
    if (card.classList.contains('is-flipped')) {
      card.classList.remove('is-flipped');
      await sleep(reducedMotion ? 0 : 450);
    }
    card.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });

    const menu = Recommend.pickMenu(candidates, state.menu?.id);
    await spinTo(menu, candidates);

    state.menu = menu;
    fillResult(menu);
    card.classList.add('is-flipped');
    $('slotHint').textContent = '아래 버튼을 눌러 메뉴를 뽑아보세요';
    pushHistory(menu);

    btn.textContent = '🔄 다시 뽑기';
    btn.disabled = false;
    state.spinning = false;

    await sleep(reducedMotion ? 0 : 500);
    if (state.menu === menu) startStep2(); // 대기 중 초기화/다시 뽑기 시 무시
  }

  // ── 2단계: 위치 + 주변 식당 ─────────────────────────
  async function startStep2() {
    if (!state.menu) return;
    $('step2Menu').textContent = state.menu.name;
    $('step2').classList.remove('hidden');
    $('infeedAdWrap').classList.remove('hidden');

    // 이미 위치를 받았으면(5분 캐시) 바로 조회 → 다시 뽑기 때 팝업 반복 없음
    const cached = state.position || LocationService.getCached();
    if (cached) return loadRestaurants(cached);

    // 이미 권한이 허용된 브라우저면 안내 없이 바로 위치 요청 (팝업 안 뜸)
    if ((await LocationService.permissionState()) === 'granted') return requestLocation();

    showLocationPrompt(true);
  }

  function showLocationPrompt(show) {
    $('locationPrompt').classList.toggle('hidden', !show);
    if (show) {
      $('restaurantList').innerHTML = '';
      $('locationBar').classList.add('hidden');
      $('locationBar').classList.remove('flex');
      $('locationNotice').classList.add('hidden');
      $('sourceNotice').classList.add('hidden');
    }
  }

  async function requestLocation() {
    showLocationPrompt(false);
    renderSkeleton('📍 위치를 확인하고 있어요…');
    const pos = await LocationService.getPosition();
    if (!state.menu) return; // 위치 확인 중 초기화됨
    await loadRestaurants(pos);
  }

  function useDefaultLocation() {
    showLocationPrompt(false);
    loadRestaurants(LocationService.useDefault());
  }

  function renderSkeleton(message) {
    $('restaurantList').innerHTML =
      `<li class="text-center text-sm text-gray-500 py-1">${esc(message)}</li>` +
      [0, 1, 2].map(() => '<li class="skeleton h-[132px] rounded-2xl"></li>').join('');
  }

  function renderLocationStatus(pos) {
    const bar = $('locationBar');
    bar.classList.remove('hidden');
    bar.classList.add('flex');
    $('locationLabel').textContent =
      pos.source === 'gps' ? `📍 내 위치 기준 (오차 약 ${Math.round(pos.accuracy || 0)}m)` : '📍 서울시청 기준 (기본 위치)';
    const notice = $('locationNotice');
    const msg = pos.source === 'default' && pos.reason !== 'skipped' ? LocationService.reasonText(pos.reason) : '';
    notice.textContent = msg;
    notice.classList.toggle('hidden', !msg);
  }

  async function loadRestaurants(pos) {
    state.position = pos;
    const menu = state.menu;
    if (!menu) return;
    renderLocationStatus(pos);
    renderSkeleton(`${menu.name} 파는 곳을 찾는 중…`);

    try {
      const result = await RestaurantService.searchByMenu({ menu, lat: pos.lat, lng: pos.lng, radius: Recommend.MAX_DISTANCE_M });
      if (state.menu !== menu) return; // 그 사이 다시 뽑기를 눌렀다면 무시
      const top = Recommend.rankRestaurants(result.restaurants, pos, { limit: 3 });
      renderSourceInfo(result);
      renderRestaurants(top);
    } catch (e) {
      console.error(e);
      $('restaurantList').innerHTML = `
        <li class="rounded-2xl bg-gray-50 p-5 text-center text-sm text-gray-600">
          식당 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.
          <button class="retry mt-3 block mx-auto rounded-lg bg-brand-500 px-4 py-2 font-semibold text-white">다시 시도</button>
        </li>`;
      $('restaurantList').querySelector('.retry').onclick = () => loadRestaurants(pos);
    }
  }

  /** 데이터 출처 안내: 카카오 실데이터 / 가상 데이터(+대체 사유) */
  function renderSourceInfo({ source, notice }) {
    const n = $('sourceNotice');
    n.textContent = notice || '';
    n.classList.toggle('hidden', !notice);
    $('dataFootnote').innerHTML =
      source === 'kakao'
        ? '※ 식당 정보: 카카오 로컬 검색. 카카오 API는 평점을 제공하지 않아 <b>평점 3.5 고정값으로 계산</b>되며, 사실상 가까운 순으로 정렬됩니다.'
        : '※ 현재 식당 정보는 <b>테스트용 가상 데이터</b>이며 실제 매장과 무관합니다.';
  }

  function stars(rating) {
    const pct = Math.max(0, Math.min(100, (rating / 5) * 100));
    return `<span class="relative inline-block leading-none text-gray-200" aria-hidden="true">★★★★★
      <span class="absolute inset-0 overflow-hidden text-amber-400" style="width:${pct}%">★★★★★</span></span>`;
  }

  function mapUrl(r) {
    // 임시 링크: 카카오맵 URL 스킴(이름, 위도, 경도)로 좌표에 핀 표시. 실데이터 연동 시 placeUrl 사용
    return r.placeUrl || `https://map.kakao.com/link/map/${encodeURIComponent(r.name)},${r.lat.toFixed(6)},${r.lng.toFixed(6)}`;
  }

  function renderRestaurants(list) {
    if (!list.length) {
      $('restaurantList').innerHTML = `<li class="rounded-2xl bg-gray-50 p-5 text-center text-sm text-gray-600">
        근처에 ${esc(state.menu.name)} 식당을 찾지 못했어요 😢<br/>다른 메뉴를 뽑아볼까요?</li>`;
      return;
    }
    const medals = ['🥇', '🥈', '🥉'];
    $('restaurantList').innerHTML = list
      .map(
        (r, i) => `
      <li class="fade-up rounded-2xl border ${i === 0 ? 'border-brand-300 bg-brand-50/40' : 'border-gray-100'} p-4 shadow-sm" style="animation-delay:${i * 90}ms">
        <div class="flex items-start gap-3">
          <div class="text-3xl leading-none pt-0.5">${medals[i] || i + 1}</div>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <h3 class="truncate text-base font-extrabold text-gray-900">${esc(r.name)}</h3>
              ${r.isMock ? '<span class="shrink-0 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-500">가상</span>' : ''}
            </div>
            <p class="mt-0.5 truncate text-sm text-gray-600">${r.isMock ? '대표 메뉴' : '분류'} · ${esc(r.signature)} ${r.price ? `<span class="text-gray-400">${won(r.price)}</span>` : ''}</p>
            <div class="mt-1.5 flex items-center gap-1.5 text-sm">
              ${typeof r.rating === 'number' ? `${stars(r.rating)}<b class="text-gray-800">${r.rating.toFixed(1)}</b>` : '<span class="text-gray-400">평점 정보 없음</span>'}
              ${r.reviewCount ? `<span class="text-xs text-gray-400">(${r.reviewCount.toLocaleString('ko-KR')})</span>` : ''}
            </div>
            <div class="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
              <span class="rounded-full bg-white border border-gray-200 px-2 py-1 font-semibold text-gray-700">📏 ${r.distance.toLocaleString('ko-KR')}m</span>
              <span class="rounded-full ${r.walkMin <= 10 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-white text-gray-700 border-gray-200'} border px-2 py-1 font-semibold">🚶 도보 약 ${r.walkMin}분</span>
              <span class="rounded-full bg-brand-100 px-2 py-1 font-bold text-brand-700">추천 ${r.score}점</span>
            </div>
            <p class="mt-1.5 truncate text-[11px] text-gray-400">${esc(r.address)}</p>
          </div>
        </div>
        <a href="${esc(mapUrl(r))}" target="_blank" rel="noopener noreferrer"
           class="mt-3 flex items-center justify-center gap-1 rounded-xl bg-gray-900 py-2.5 text-sm font-bold text-white active:scale-[0.99] transition">
          🗺️ 지도에서 보기 ${r.placeUrl ? '' : '<span class="font-normal opacity-60">(임시 링크)</span>'}
        </a>
      </li>`
      )
      .join('');
  }

  // ── 최근 뽑은 메뉴 (localStorage) ───────────────────
  function readHistory() {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
    } catch {
      return [];
    }
  }
  function pushHistory(menu) {
    const next = [{ id: menu.id, at: Date.now() }, ...readHistory().filter((h) => h.id !== menu.id)].slice(0, 8);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      /* 저장 불가(시크릿 모드 등) 시 무시 */
    }
    renderHistory();
  }
  function renderHistory() {
    const items = readHistory()
      .map((h) => MENUS.find((m) => m.id === h.id))
      .filter(Boolean);
    $('historyWrap').classList.toggle('hidden', items.length === 0);
    $('historyList').innerHTML = items
      .map(
        (m) => `<li><button class="history-btn rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 active:bg-gray-50" data-menu="${m.id}">${m.emoji} ${esc(m.name)}</button></li>`
      )
      .join('');
  }
  function showMenuDirectly(menuId) {
    if (state.spinning) return;
    const menu = MENUS.find((m) => m.id === menuId);
    if (!menu) return;
    state.menu = menu;
    fillResult(menu);
    $('slotText').textContent = `${menu.emoji} ${menu.name}`;
    $('flipCard').classList.add('is-flipped');
    $('btnDraw').textContent = '🔄 다시 뽑기';
    $('flipCard').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
    startStep2();
  }

  // ── 초기화 ──────────────────────────────────────────
  function resetAll() {
    if (state.spinning) return;
    state.menu = null;
    selectCategory('random');
    $('flipCard').classList.remove('is-flipped');
    $('slotText').textContent = '🤔 ?';
    $('step2').classList.add('hidden');
    $('infeedAdWrap').classList.add('hidden');
    $('restaurantList').innerHTML = '';
    $('btnDraw').textContent = '🎰 점심 메뉴 뽑기';
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  }

  // ── 헤더 시계: 점심시간 카운트다운 ─────────────────
  function tickClock() {
    const now = new Date();
    const lunch = new Date(now);
    lunch.setHours(12, 0, 0, 0);
    const diffMin = Math.round((lunch - now) / 60000);
    let text;
    if (diffMin > 0 && diffMin <= 240) text = `점심까지 ${Math.floor(diffMin / 60) ? Math.floor(diffMin / 60) + '시간 ' : ''}${diffMin % 60}분`;
    else if (diffMin <= 0 && diffMin > -60) text = '🔔 지금은 점심시간!';
    else text = now.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    $('clock').textContent = text;
  }

  // ── 이벤트 바인딩 ───────────────────────────────────
  function bind() {
    $('categoryTabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat]');
      if (b && !state.spinning) selectCategory(b.dataset.cat);
    });
    $('optionChips').addEventListener('click', (e) => {
      const b = e.target.closest('[data-opt]');
      if (!b || state.spinning) return;
      state.optionId = b.dataset.opt;
      renderOptions();
    });
    $('btnDraw').addEventListener('click', draw);
    $('btnReset').addEventListener('click', resetAll);
    $('btnAllowLocation').addEventListener('click', requestLocation);
    $('btnSkipLocation').addEventListener('click', useDefaultLocation);
    $('btnRelocate').addEventListener('click', () => {
      state.position = null;
      requestLocation();
    });
    $('historyList').addEventListener('click', (e) => {
      const b = e.target.closest('[data-menu]');
      if (b) showMenuDirectly(b.dataset.menu);
    });
    $('btnClearHistory').addEventListener('click', () => {
      try {
        localStorage.removeItem(HISTORY_KEY);
      } catch {}
      renderHistory();
    });
  }

  // ── 시작 ────────────────────────────────────────────
  renderTabs();
  renderOptions();
  renderHistory();
  bind();
  tickClock();
  setInterval(tickClock, 30 * 1000);
})(window.LunchApp);
