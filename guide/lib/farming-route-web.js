'use strict';
window.FarmingRouteWeb = (() => {
  const L = (ko, en) => window.I18N ? I18N.L(ko, en) : ko;
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
  const faction = id => id === 'archmother' ? L('아치마더', 'Archmother') : L('히든 킹', 'Hidden King');
  const lanes = { yellow:['노랑', 'Yellow'], blue:['파랑', 'Blue'], green:['초록', 'Green'] };
  const routeName = route => [faction(route.faction), L(...lanes[route.lane]),
    route.variant === 'crates-only' ? L('상자와 간식','Crates and snacks') : L('슬롯머신 포함','With slot machines')].join(' · ');
  const clock = seconds => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  const sourceLink = (url, name) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a>`;
  function landmarks(id) {
    const objectives = window.MAP_OBJECTIVES?.objectives || [];
    const vaults = window.MAP_ATLAS?.layers.vault || [];
    const objective = (kind, team, lane) => objectives.filter(p => p.kind === kind && p.team === team && p.lane === lane);
    switch (id) {
      case 'fairfax-tower': return objective('guardian', 1, 'yellow');
      case 'theater-crates': return vaults.filter(p => p.id === 'theater_balcony_camp');
      case 'green-zipline': return objective('walker', 0, 'green');
      case 'mid-boss-upper-crates': return objectives.filter(p => p.kind === 'mid_boss');
      case 'sunken-plaza-double-camp': return vaults.filter(p => p.id === 'plaza_pit_vault1');
      default: return [];
    }
  }

  function mount(root, focus) {
    const catalog = window.FARMING_ROUTES;
    if (!root || root.querySelector('.fr-web') || !catalog?.routes.length) return;
    const references = window.FarmingRouteReferences || [];
    const items = new Map([
      ...catalog.routes.map(r => ['route:' + r.id, { type:'route', ...r }]),
      ...references.map(r => ['reference:' + r.id, { type:'reference', ...r }])
    ]);
    const sidebar = root.querySelector('.ma-side');
    const controls = document.createElement('div');
    controls.className = 'fr-web-tabs';
    controls.innerHTML = `<button type="button" aria-pressed="true">${L('지도 정보', 'Map layers')}</button><button type="button" aria-pressed="false">${L('상자·정글 동선', 'Farming routes')}</button>`;
    sidebar.prepend(controls);
    const [layers, routes] = controls.querySelectorAll('button');
    const panel = document.createElement('section');
    panel.className = 'fr-web';
    panel.hidden = true;
    const routeOptions = id => catalog.routes.filter(r => r.faction === id)
      .map(r => `<option value="route:${esc(r.id)}">${esc(routeName(r))}</option>`).join('');
    const referenceOptions = group => references.filter(r => r.group === group)
      .map(r => `<option value="reference:${esc(r.id)}">${esc(L(...r.title))}</option>`).join('');
    panel.innerHTML = `<label>${L('동선 선택', 'Choose a route')}<select>
      <optgroup label="${L('히든 킹 · 게임 적용 가능', 'Hidden King · In-game routes')}">${routeOptions('hidden-king')}</optgroup>
      <optgroup label="${L('아치마더 · 게임 적용 가능', 'Archmother · In-game routes')}">${routeOptions('archmother')}</optgroup>
      <optgroup label="${L('영상 참고 · 상자', 'Source references · Crates')}">${referenceOptions('boxes')}</optgroup>
      <optgroup label="${L('출처 참고 · 정글', 'Source references · Jungle')}">${referenceOptions('jungle')}</optgroup>
    </select></label><div class="fr-web-detail"></div><button type="button" class="fr-web-copy">${L('동선 링크 복사', 'Copy route link')}</button><label class="fr-web-fallback" hidden>${L('공유 링크', 'Share link')}<input type="url" readonly></label><p class="fr-web-status" role="status"></p>`;
    sidebar.append(panel);
    const select = panel.querySelector('select');
    const detail = panel.querySelector('.fr-web-detail');
    const status = panel.querySelector('[role="status"]');
    const fallback = panel.querySelector('.fr-web-fallback');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    svg.classList.add('fr-web-paths');
    svg.setAttribute('aria-hidden', 'true');
    root.querySelector('.ma-lines').append(svg);

    function draw(item) {
      svg.replaceChildren();
      if (!item?.points) return;
      const point = FarmingRouteLink.point;
      const path = item.points.map(point).map(([x,y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
      svg.dataset.faction = item.faction;
      const stops = [item.start];
      // Avoid stacks of labels on neighbouring crates. The numbered locations
      // are stops on the route, never a promise that a crate is still there.
      for (const p of item.markers) {
        if (!stops.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1]) < 320)) stops.push(p);
      }
      svg.innerHTML = `<path class="fr-web-halo" d="${path}"/><path class="fr-web-line" d="${path}"/>` + stops.map((p,i) => {
        const [x,y] = point(p);
        return `<circle cx="${x}" cy="${y}" r="${i ? 7 : 5}"/>${i ? `<text x="${x}" y="${y + 3.4}">${i}</text>` : ''}`;
      }).join('');
    }

    function show(item, center) {
      fallback.hidden = true;
      status.textContent = '';
      draw(item);
      if (item.type === 'reference') {
        const anchors = landmarks(item.id);
        svg.innerHTML = anchors.map(p => `<circle class="fr-web-landmark" cx="${p.x * 1000}" cy="${p.y * 1000}" r="12"/>`).join('');
        if (center && anchors.length) focus?.(anchors.map(p => [(p.x * 2 - 1) * 10752, (1 - p.y * 2) * 10752]));
        detail.innerHTML = `<b>${esc(L(...item.title))}</b><p>${esc(L(...item.detail))}</p>${anchors.length ? `<p>${L('점선 원은 구역을 찾기 위한 기준점입니다.', 'The dashed circle marks a nearby landmark.')}</p>` : ''}<p>${L('출처에서 경유지를 확인할 수 있습니다. 이 동선은 웹에서만 볼 수 있습니다.', 'See the source for the stops. Reference routes cannot be imported into the game.')}</p>${sourceLink(item.source, L('원본 보기', 'Open source'))}${item.second ? ' · ' + sourceLink(item.second, L('히든 킹 구간', 'Hidden King chapter')) : ''}`;
        return;
      }
      const sources = item.sources.map(id => catalog.sources.find(s => s.id === id)).filter(Boolean);
      detail.innerHTML = `<b>${esc(routeName(item))}</b><p>${clock(item.variant === 'crates-and-slots' ? 480 : item.first)} ${L('이후', 'onward')} · ${L('예상 소요 시간', 'Estimated duration')} ${Math.ceil(item.model.totalSeconds)}${L('초', 's')}</p><p>${L('숫자는 들를 수 있는 위치, 작은 점은 출발과 복귀 지점입니다. 시간은 지형을 기준으로 계산한 예상치입니다.', 'Numbers mark stops. The small dot marks the start and return. Times are estimates based on map geometry.')}</p>${item.requiresLaneCover ? `<p>${L('아군이 전선을 대신 받을 때 선택하세요.', 'Choose this only when a teammate covers the lane.')}</p>` : ''}<p>${L('오버레이에서 쓰려면 링크를 복사한 뒤 앱의 전체 지도 → 파밍 경로 → 공유 동선 가져오기에 붙여 넣으세요.', 'For the overlay, copy this link and paste it in Full map → Farming routes → Import shared route in Lookout.')}</p>${sources.length ? `<details><summary>${L('참고 영상', 'Source videos')}</summary>${sources.map(s => sourceLink(s.url, s.creator)).join(' · ')}</details>` : ''}`;
      if (center) focus?.(item.points);
    }

    function address(item) {
      return FarmingRouteLink.url(item, location.pathname, location.origin);
    }
    function mode(active, write = true) {
      layers.setAttribute('aria-pressed', String(!active));
      routes.setAttribute('aria-pressed', String(active));
      root.classList.toggle('fr-web-active', active);
      root.classList.toggle('fr-web-route', active && select.value.startsWith('route:'));
      panel.hidden = !active;
      const item = items.get(select.value);
      if (active && item) {
        panel.querySelector('.fr-web-copy').disabled=false;
        show(item, true);
        if (write) history.replaceState(null, '', address(item));
      } else {
        draw(null);
        if (write) {
          const url = new URL(location.href);
          url.searchParams.delete('route');url.searchParams.delete('reference');
          history.replaceState(null, '', url.href);
        }
      }
    }
    layers.addEventListener('click', () => mode(false));
    routes.addEventListener('click', () => mode(true));
    select.addEventListener('change', () => mode(true));
    panel.querySelector('.fr-web-copy').addEventListener('click', async () => {
      const item = items.get(select.value);
      const url = address(item);
      try {
        await navigator.clipboard.writeText(url);
        if (items.get(select.value) === item) status.textContent = L('링크를 복사했습니다.', 'Link copied.');
      } catch {
        if (items.get(select.value) !== item) return;
        fallback.hidden = false;
        const input = fallback.querySelector('input');
        input.value = url;
        input.focus();input.select();
        status.textContent = L('선택된 링크를 복사하세요.', 'Copy the selected link.');
      }
    });
    const requested = FarmingRouteLink.read(location.href, location.origin);
    if (requested) {
      const key = requested.type + ':' + requested.id;
      if (items.has(key)) { select.value = key; mode(true, false); }
      if (!items.has(key)) { mode(true,false); draw(null); detail.replaceChildren(); select.selectedIndex = -1; panel.querySelector('.fr-web-copy').disabled=true; }
      if (!items.has(key)) status.textContent = L('이 링크의 동선을 찾을 수 없습니다.', 'This route is unavailable.');
    }
  }
  return { mount };
})();
