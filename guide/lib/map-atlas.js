'use strict';
// 전체 지도: everything on the map in one zoomable picture, with a list of kinds to show or hide
// (like the Mobalytics interactive map). Places: ui/map-atlas-data.js (tools/build-map-atlas.cjs) and
// the lane and base structures in ui/map-objectives.js; pictures: the game's minimap
// (assets/atlas, work/map-blender/export_atlas.py).
//
// page() gives an empty slot; mount() puts the map in it. The map element is made once and moved into
// each new slot, so a page re-render (the app redraws on every state change) keeps the zoom, the
// shown kinds and the picked marker.
window.MapAtlas = (() => {
  const esc = s =>
    String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const num = n => Number(n).toLocaleString('ko-KR');
  const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const A = () => window.MAP_ATLAS || { layers: {}, ziplines: [] };
  const O = () => window.MAP_OBJECTIVES || { objectives: [], buildings: [], health: {} };
  const rule = k => window.JUNGLE_DATA?.rules?.[k];
  const campName = p => (window.jungleUI?.name ? window.jungleUI.name({ id: p.id }) : p.id);
  // Display language (ui/i18n.js); Korean when it is not loaded. Tables keep the Korean beside the
  // English and are read when the map is built or a card opens.
  const L = (ko, en) => (window.I18N ? window.I18N.L(ko, en) : ko),
    english = () => !!window.I18N?.foreign,
    lang = () => window.I18N?.lang || 'ko';
  // Search: English ignores case; Korean matches as typed.
  const simplify = s => s.toLowerCase().replace(/\s+/g,'');
  const has = (s,q) => simplify(s).includes(simplify(q));
  const TEAM = { 0: '히든 킹(아래쪽 기지)', 1: '아치마더(위쪽 기지)' },
    TEAM_EN = { 0: 'Hidden King (bottom base)', 1: 'Archmother (top base)' };
  const TEAM_COLOR = { 0: '#f0a03c', 1: '#5b9cf0' };
  const LANE = { yellow: '노란색 전선', blue: '파란색 전선', green: '초록색 전선' },
    LANE_EN = { yellow: 'Yellow lane', blue: 'Blue lane', green: 'Green lane' };
  const GROUP_EN = { 구조물: 'Structures', 정글: 'Jungle', 목표: 'Objectives', 상점: 'Shops', 이동: 'Movement', 아이템: 'Pickups', 지형: 'Terrain' };
  // Building notes (map-objectives.js, generated, Korean only) by building id.
  const NOTE_EN = {
    chinatown_bell: 'Sacrifice at the top of the tower, 3 bells around the floor below',
    plaza_pit: 'Two in the underground pit, one above the other',
    slums_garage_up: 'Upper floor of the garage',
    theater_balcony: "The theater's upper balcony",
    drug_store: 'Inside the store, ground floor',
    hotel: 'Lobby, ground floor',
    park_library: 'Inside, ground floor',
    york_radio: 'Inside, ground floor',
    dock_authority: 'Inside, ground floor',
    park_club: 'Inside, ground floor'
  };
  const LANE_COLOR = { yellow: '#f1cc30', blue: '#29b1cc', green: '#59b247' };

  // Drawn marks (24×24) for kinds the game has no minimap picture for.
  const G = {
    crate: '<rect x="5" y="7" width="14" height="11" rx="1.5"/><path d="M5 11h14M10 11v2h4v-2"/>',
    tough: '<rect x="5" y="7" width="14" height="11" rx="1.5"/><path d="M12 7v11M5 12.5h14"/>',
    snack: '<path d="M12 6v12M6 12h12" stroke-width="3"/>',
    powerup: '<path d="M12 3l5 9-5 9-5-9z" fill="currentColor"/>',
    rift: '<circle cx="12" cy="12" r="7"/><path d="M12 7a5 5 0 1 0 5 5"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>',
    teleporter: '<path d="M5 9h13l-3-3M19 15H6l3 3"/>',
    jump: '<path d="M12 19V6M7 11l5-5 5 5M7 19h10"/>',
    rope: '<path d="M12 3v18"/><circle cx="12" cy="8" r="1.6" fill="currentColor"/><circle cx="12" cy="14" r="1.6" fill="currentColor"/>',
    vent: '<path d="M8 19c0-3 2.5-3.5 2.5-6.5S8 9 8 6M14 19c0-3 2.5-3.5 2.5-6.5S14 9 14 6"/>',
    veil: '<circle cx="12" cy="12" r="7" stroke-dasharray="3 2.5"/>',
    bell: '<path d="M7 16h10l-1.6-2.2V10a3.4 3.4 0 0 0-6.8 0v3.8zM10.5 18.5h3"/>',
    sentry: '<path d="M7 19h10v-5H7zM12 14V9h5"/>',
    shrine: '<path d="M12 3l8 9-8 9-8-9z" fill="currentColor"/>',
    patron: '<path d="M12 2l10 10-10 10L2 12z" fill="currentColor"/><path d="M12 7l5 5-5 5-5-5z" fill="#111"/>',
    line: '<path d="M3 17C8 15 9 8 21 7" stroke-width="3"/>'
  };
  const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${G[k]}</svg>`;
  const img = f => `<img src="assets/${f}" alt="">`;

  const obj = kind => O().objectives.filter(o => o.kind === kind);
  const hp = kind => O().health?.[kind];
  const at = (k, p) => [
    L(`첫 생성 ${mmss(rule(k)?.first ?? 0)}`, `First spawn ${mmss(rule(k)?.first ?? 0)}`),
    L(`전부 처치 후 ${mmss(rule(k)?.respawn ?? 0)} 뒤 다시`, `Back ${mmss(rule(k)?.respawn ?? 0)} after a full clear`)
  ];
  const side = p =>
    [p.team != null ? L(TEAM[p.team], TEAM_EN[p.team]) : '', p.lane ? L(LANE[p.lane], LANE_EN[p.lane]) : ''].filter(Boolean).join(' · ');

  // Every kind on the map: its group in the list, name, mark, colour, whether it starts shown, its
  // places, and the lines of the card a click opens.
  const KINDS = [
    { group: '구조물', id: 'guardian', name: '가디언', en: 'Guardian', mark: img('objectives/guardian.png'), color: '#3b4048', on: 1, pts: () => obj('guardian'),
      sub: side, lines: () => [L('전선의 첫 방어 타워', "The lane's first defense tower"), L(`체력 ${num(hp('guardian'))}`, `${num(hp('guardian'))} HP`), L('부수면 영혼 1,375 (근처 영웅 25%, 팀 전원 75%)', 'Destroyed: 1,375 Souls (25% to nearby heroes, 75% to the whole team)')] },
    { group: '구조물', id: 'walker', name: '워커', en: 'Walker', mark: img('objectives/walker.png'), color: '#3b4048', on: 1, pts: () => obj('walker'),
      sub: side, lines: () => [L('전선 안쪽 2차 방어선. 걸어 다니는 큰 로봇 포탑', 'Second line of defense, deeper in the lane. A big walking robot turret'), L(`체력 ${num(hp('walker'))}`, `${num(hp('walker'))} HP`), L('부수면 영혼 3,675 + 팀에 플렉스 슬롯 1칸', 'Destroyed: 3,675 Souls + 1 Flex slot for the team')] },
    { group: '구조물', id: 'base_guardian', name: '기지 가디언', en: 'Base Guardian', mark: img('objectives/guardian.png'), color: '#4a3f2c', on: 1, pts: () => obj('base_guardian'),
      sub: side, lines: () => [L('기지 입구를 지키는 가디언', 'Guardian at the base entrance'), L(`체력 ${num(hp('base_guardian'))}`, `${num(hp('base_guardian'))} HP`), L('부수면 영혼 1,000 · 공격 팀 집라인이 빨라짐', "Destroyed: 1,000 Souls · the attacking team's ziplines get faster")] },
    { group: '구조물', id: 'shrine', name: '성지', en: 'Shrine', mark: svg('shrine'), color: '#c49bff', on: 1, pts: () => obj('shrine'), team: 1,
      sub: side, lines: () => [L('패트런을 지키는 보호막 장치', 'Shield device protecting the Patron'), L('2개 모두 부서져야 패트런을 칠 수 있음', 'The Patron can be hit only once both are destroyed'), L('부수면 영혼 2,000', 'Destroyed: 2,000 Souls')] },
    { group: '구조물', id: 'patron', name: '패트런', en: 'Patron', mark: svg('patron'), color: '#ff9f5a', on: 1, pts: () => obj('patron'), team: 1, big: 1,
      sub: side, lines: () => [L('최종 목표. 부수면 승리', 'The final objective. Destroy it to win'), L(`체력 ${num(hp('patron') || 12000)} · 레이저 초당 440 + 체력 5%`, `${num(hp('patron') || 12000)} HP · laser 440 per sec + 5% health`), L('체력 절반부터는 구덩이 안에서만 피해가 들어감', 'From half health, damage only lands from inside the pit')] },
    { group: '구조물', id: 'sentry', name: '센트리 포탑', en: 'Sentry Turret', mark: svg('sentry'), color: '#5d6570', on: 0, pts: () => A().layers.sentry, team: 1,
      sub: side, lines: () => [L('기지 안을 지키는 포탑', 'Turret guarding the inside of the base')] },

    { group: '정글', id: 'camp-small', name: '소형 캠프', en: 'Small camp', mark: img('atlas/camp-small.png'), color: '#2f6b55', on: 1, pts: () => A().layers['camp-small'],
      title: campName, lines: () => [...at('weak'), L('소형 3마리 · 1기 기본 43, 분당 기본값의 1.5% 증가 (1기당 내림)', '3 small creeps · base 43 each, +1.5% of base per min (floor per unit)')] },
    { group: '정글', id: 'camp-medium', name: '중형 캠프', en: 'Medium camp', mark: img('atlas/camp-medium.png'), color: '#2d5a8a', on: 1, pts: () => A().layers['camp-medium'],
      title: campName, lines: () => [...at('medium'), L('1단계(기본 43)·2단계(기본 85) 혼합 · 분당 기본값의 1.5% 증가 (1기당 내림)', 'Mixed tier 1 (base 43) and tier 2 (base 85) · +1.5% of base per min (floor per unit)')] },
    { group: '정글', id: 'camp-large', name: '대형 캠프', en: 'Large camp', mark: img('atlas/camp-large.png'), color: '#8a6a22', on: 1, pts: () => A().layers['camp-large'],
      title: campName, lines: () => [...at('strong'), L('대형 1기 기본 189, 분당 기본값의 1.5% 증가 (1기당 내림) · 캠프 합계는 구성에 따라 다름', 'Large creep: base 189, +1.5% of base per min (floor per unit) · camp total depends on the mix')] },
    { group: '정글', id: 'vault', name: '영혼 슬롯머신', en: "Sinner's Sacrifice", mark: img('atlas/vault.png'), color: '#a3512b', on: 1, pts: () => A().layers.vault,
      title: campName, building: p => O().buildings.find(b => b.vaults.includes(p.id)),
      lines: () => [...at('vault'), L('영혼 310 + 분당 3.35', '310 Souls + 3.35 per min'), L('강한 근거리 공격 4번 또는 약한 근거리 공격 8번', '4 Heavy Melee or 8 Light Melee hits'), L('잭팟이면 영구 능력치', 'Jackpot: a permanent stat bonus')] },
    { group: '정글', id: 'bell', name: '종', en: 'Bell', mark: svg('bell'), color: '#8a6a22', on: 0, pts: () => A().layers.bell,
      lines: () => [L('차이나타운 종탑의 종', 'A bell in the Chinatown Bell Tower'), L('때리거나 주변을 부수면 종이 울려 모두에게 들림', 'Hitting it or breaking things nearby rings it for everyone to hear')] },

    { group: '목표', id: 'mid_boss', name: '중앙 보스', en: 'Mid-Boss', mark: img('atlas/mid-boss.png'), color: '#7a2630', on: 1, big: 1, pts: () => obj('mid_boss').map(p => ({ ...p, u: 1 })),
      lines: () => [L('파란색 전선 아래 지하 하수도', 'Underground sewer below the Blue lane'), L('경기 시작부터 있음 · 처치 후 7분 → 6분 → 5분 뒤 부활', 'Up from the start · back 7 min → 6 min → 5 min after a kill'), L('영혼 1,500 + 분당 25 (팀 분배)', '1,500 Souls + 25 per min (split across the team)'), L('처치 6.5초 후 구덩이 둘레에 수정 3개 · 각각 강한 근거리 공격 1회로 파괴', '3 crystals land around the pit 6.5 sec after the kill · 1 heavy melee breaks each'), L('수정마다 영혼 500 + 분당 9를 팀 전원에게 균등 분배 · 깬 플레이어는 비궁극기 약화 효과 해제 후 완전 회복 · 팀 소생의 보석 1개', 'Each crystal: 500 Souls + 9 per min split evenly across the team; its breaker dispels non-ult debuffs and fully heals; 1 team Rejuvenator'), L('소생의 보석 1개당 3분 안에 한 명이 한 번, 죽은 자리에서 3초 뒤 부활', 'Each Rejuvenator lets one hero revive once within 3 min, where they died after 3 sec')] },
    { group: '목표', id: 'urn', name: '영혼 단지', en: 'Soul Urn', mark: img('atlas/urn.png'), color: '#1f5f6b', on: 1, pts: () => A().layers.urn,
      lines: () => [L('영혼 단지가 나오는 자리', 'Where the Soul Urn appears'), L('10:00부터 5분마다 · 노란색 전선 쪽 먼저, 그다음 초록색 쪽과 번갈아', 'Every 5 min from 10:00 · Yellow lane side first, then alternating with the Green side'), L('배달하면 영혼 250 + 분당 70과 영구 능력치 4개', 'Delivered: 250 Souls + 70 per min and 4 permanent stat bonuses')] },
    { group: '목표', id: 'rift', name: '불안정한 균열', en: 'Unstable Rift', mark: svg('rift'), color: '#6b3fa0', on: 1, pts: () => A().layers.rift,
      lines: () => [L('첫 균열 11:20~13:20', 'First rift 11:20~13:20'), L('영혼 1,482, 13분부터 분당 +222 (팀 분배)', '1,482 Souls, +222 per min from 13 min (split across the team)'), L('확보 팀: 균열 트루퍼 5명 (뒤처지면 최대 14명)', 'Securing team: 5 Rift Troopers (up to 14 when behind)'), L('구역 안 영웅은 미니맵에 노출', 'Heroes in the zone show on the minimap')] },
    { group: '목표', id: 'powerup', name: '기운의 파편', en: 'Power-up', mark: svg('powerup'), color: '#7b5bd6', on: 1, pts: () => A().layers.powerup,
      lines: () => [L('다리 위 버프', 'Buff on the bridge'), L('5:00부터 5분마다 · 강한 근거리 공격으로 획득', 'Every 5 min from 5:00 · claim it with Heavy Melee')] },

    { group: '상점', id: 'shop', name: '상점', en: 'Shop', mark: img('atlas/shop.png'), color: '#2a6f4e', on: 1, pts: () => A().layers.shop,
      title: p => (p.kind === 'base' ? L('기지 상점', 'Base shop') : L('전선 상점', 'Lane shop')), sub: side, lines: () => [L('아이템 구매 · 상점 범위를 벗어나기 전이면 전액 환불', 'Buy items · full refund until you leave the shop area')] },
    { group: '상점', id: 'secret-shop', name: '지하 상점', en: 'Underground shop', mark: img('atlas/shop.png'), color: '#5a3b8a', on: 1, pts: () => A().layers['secret-shop'],
      lines: () => [L('지하 터널 안의 상점', 'A shop inside the underground tunnels'), L('터널 안 이동 속도 +50%', 'Move speed in tunnels +50%')] },

    { group: '이동', id: 'zipline', name: '집라인', en: 'Zipline', mark: svg('line'), color: '#29b1cc', on: 1, line: 1, pts: () => [],
      lines: () => [L('전선마다 기지에서 앞쪽까지 이어진 집라인', 'Each lane has a zipline from the base to the front')] },
    { group: '이동', id: 'teleporter', name: '텔레포터', en: 'Teleporter', mark: svg('teleporter'), color: '#2b6c8f', on: 1, pts: () => A().layers.teleporter,
      lines: () => [L('지하 터널의 텔레포터', 'Teleporter in the underground tunnels'), L('반대편 텔레포터로 순간이동 (점선)', 'Takes you to the teleporter on the other side (dotted line)')] },
    { group: '이동', id: 'jump-pad', name: '점프 패드', en: 'Jump Pad', mark: svg('jump'), color: '#3d6b2f', on: 0, pts: () => A().layers['jump-pad'],
      lines: () => [L('밟으면 화살표 끝으로 날아감', 'Step on it to fly to the end of the arrow')] },
    { group: '이동', id: 'rope', name: '등반 로프', en: 'Climbing rope', mark: svg('rope'), color: '#6b5a3d', on: 0, small: 1, pts: () => A().layers.rope,
      lines: () => [L('잡고 위층으로 올라가는 로프', 'Grab it to climb to the floor above')] },

    { group: '아이템', id: 'crate', name: '상자', en: 'Crate', mark: svg('crate'), color: '#7a5532', on: 0, small: 1, pts: () => A().layers.crate,
      title: p => (p.n > 1 ? L(`상자 ${p.n}개`, `${p.n} crates`) : L('상자', 'Crate')),
      lines: () => [L('3:00 첫 생성 · 부순 뒤 2분 45초 (터널 상자는 5분)', 'First spawn 3:00 · respawn 2 min 45 sec (tunnel crates every 5 min)'), L('부수면 60% 확률로 영혼 18 + 분당 2', 'Broken: 60% chance of 18 Souls + 2 per min')] },
    { group: '아이템', id: 'tough', name: '튼튼한 상자', en: 'Tough crate', mark: svg('tough'), color: '#6b3a2a', on: 0, small: 1, pts: () => A().layers.tough,
      title: p => (p.n > 1 ? L(`튼튼한 상자 ${p.n}개`, `${p.n} tough crates`) : L('튼튼한 상자', 'Tough crate')),
      lines: () => [L('강한 근거리 공격으로만 부서짐', 'Breaks only to Heavy Melee'), L('100% 영혼 36 + 분당 4', '100%: 36 Souls + 4 per min')] },
    { group: '아이템', id: 'statue', name: '황금 조각상', en: 'Golden Statue', mark: img('atlas/statue.png'), color: '#9a7a1c', on: 0, small: 1, pts: () => A().layers.statue,
      lines: () => [L('황금 조각상이 생길 수 있는 자리', 'Where a Golden Statue can appear'), L('3:00 첫 생성 · 부순 뒤 3:00', 'First spawn 3:00 · back 3:00 after broken'), L('부수면 50% 확률로 영구 능력치', 'Broken: 50% chance of a permanent stat bonus')] },
    { group: '아이템', id: 'snack', name: '치유 간식', en: 'Healing Snack', mark: svg('snack'), color: '#2f7a3a', on: 1, small: 1, pts: () => A().layers.snack,
      lines: () => [L('주우면 최대 체력의 14% 회복', 'Pick it up to heal 14% of max HP')] },

    { group: '지형', id: 'vent', name: '증기 구멍', en: 'Steam vent', mark: svg('vent'), color: '#4f5b66', on: 0, small: 1, pts: () => A().layers.vent,
      lines: () => [L('위에 서 있으면 은신, 체력이 조금 회복됨', 'Stand on it to turn invisible and heal a little')] },
    { group: '지형', id: 'veil', name: '우주 장막', en: 'Cosmic veil', mark: svg('veil'), color: '#4a3f73', on: 0, small: 1, pts: () => A().layers.veil,
      lines: () => [L('시야를 가리는 막. 그대로 지나갈 수 있음', 'A curtain that blocks sight. You can walk right through it')] }
  ];
  const kind = id => KINDS.find(k => k.id === id);
  // A building with slot machines in English: its name from its id (ui/jungle-ui.js), counts and note.
  const buildingEn = b => {
    const n = b.vaults.length,
      note = window.I18N ? I18N.tr(NOTE_EN[b.id]) : NOTE_EN[b.id];
    return `<p><b>${esc(window.jungleUI?.name ? window.jungleUI.name({ id: b.id }) : b.id)}</b> · ${(I18N.foreign ? I18N.count(n, '', "Sinner's Sacrifice") : `영혼 슬롯머신 ${n}개`)}${
      b.bells ? ` · ${(I18N.foreign ? I18N.count(b.bells, '', 'bell') : `종 ${b.bells}개`)}` : ''
    }.${note ? ' ' + esc(note) : ''}</p>`;
  };
  // Display name and group of a kind (the Korean `name` and `group` stay the keys).
  const nameOf = k => L(k.name, k.en),
    groupOf = g => L(g, GROUP_EN[g]);
  const titleOf = (k, p) => (k.title ? k.title(p) : nameOf(k));
  const colorOf = (k, p) => (p.team != null && k.team ? TEAM_COLOR[p.team] : p.lane && !k.team && k.group === '구조물' ? LANE_COLOR[p.lane] : k.color);

  // What the viewer chose: shown kinds (kept in this browser), floor, zoom and pan, the picked marker.
  const text4 = (ko, en, zh, ru) => ({ko,en,zh,ru})[window.I18N?.lang || 'ko'] || en;
  // A view is just a set of layers. Custom checkboxes and shared links still use the same state.
  const presets = () => [
    ['lane', text4('기본','Lanes','兵线','Линии'), 'guardian walker patron camp-small zipline'],
    ['camp', text4('정글','Camps','野区','Лес'), 'camp-small camp-medium camp-large vault zipline'],
    ['crate', text4('상자','Crates','箱子','Ящики'), 'crate tough statue zipline'],
    ['heal', text4('회복·상점','Heal & buy','回复和商店','Лечение'), 'snack shop secret-shop zipline'],
    ['goal', text4('목표','Objectives','目标','Цели'), 'guardian walker base_guardian shrine patron mid_boss urn rift powerup zipline'],
    ['move', text4('이동','Travel','移动','Пути'), 'teleporter jump-pad rope zipline']
  ].map(([id, label, keys]) => ({id,label,keys:keys.split(' ')}));
  function shortcuts() {
    return `<div class="ma-picks" role="group" aria-label="${text4('지도에 표시할 항목','Map presets','地图预设','Слои карты')}">${presets().map(({id,label}) =>
      `<button type="button" data-preset="${id}">${label}</button>`).join('')}</div>`;
  }
  const KEY = 'lookout.atlas';
  const view = { z: 1, x: 0, y: 0, flip: false, floor: 'all', q: '', pick: null, shown: null };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved?.shown) view.shown = new Set(saved.shown);
    if (saved?.floor) view.floor = saved.floor;
  } catch {}
  if (!view.shown) view.shown = new Set(presets()[0].keys);
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ shown: [...view.shown], floor: view.floor }));
    } catch {}
  };

  let root = null;
  const $ = s => root.querySelector(s);
  const $$ = s => [...root.querySelectorAll(s)];

  function markers() {
    return KINDS.filter(k => !k.line)
      .map(k =>
        (k.pts() || [])
          .map((p, i) => {
            const cls = ['ma-m', 'k-' + k.id, p.u ? 'u' : '', k.small ? 'sm' : '', k.big ? 'big' : ''].filter(Boolean).join(' ');
            return `<button class="${cls}" data-k="${k.id}" data-i="${i}" style="left:${p.x * 100}%;top:${p.y * 100}%;--c:${colorOf(k, p)}" aria-label="${esc(titleOf(k, p))}${p.u ? L(' · 지하', ' · underground') : ''}">${k.mark}${p.n > 1 ? `<b>${p.n}</b>` : ''}</button>`;
          })
          .join('')
      )
      .join('');
  }
  // Lines under the markers, in a 1000×1000 box over the map: ziplines in lane colours, the teleporter
  // pairs and the jump pads' flights.
  function lines() {
    const P = ([x, y]) => `${(x * 1000).toFixed(1)},${(y * 1000).toFixed(1)}`;
    const zip = A()
      .ziplines.map(z => `<polyline class="ma-zip" points="${z.pts.map(P).join(' ')}" style="--c:${LANE_COLOR[z.lane] || '#888'}"/>`)
      .join('');
    const link = (id, cls) =>
      (A().layers[id] || []).map((p, i) => `<line class="${cls}" data-k="${id}" data-i="${i}" x1="${p.x * 1000}" y1="${p.y * 1000}" x2="${p.to[0] * 1000}" y2="${p.to[1] * 1000}"/>`).join('');
    return `<svg class="ma-lines" viewBox="0 0 1000 1000" preserveAspectRatio="none"><defs><marker id="ma-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#9fd47a"/></marker></defs><g data-k="zipline">${zip}</g>${link('teleporter', 'ma-tp')}${link('jump-pad', 'ma-jp')}</svg>`;
  }
  function list() {
    const groups = [...new Set(KINDS.map(k => k.group))];
    return groups
      .map(
        g =>
          `<details class="ma-group"><summary>${groupOf(g)}<small></small></summary>${KINDS.filter(k => k.group === g)
            .map(
              k =>
                `<label class="ma-row" data-row="${k.id}"><input type="checkbox" data-kind="${k.id}" ${view.shown.has(k.id) ? 'checked' : ''}><span class="ma-ico" style="--c:${k.color}">${k.mark}</span><span>${nameOf(k)}</span><small>${k.line ? A().ziplines.length : (k.pts() || []).length}</small></label>`
            )
            .join('')}</details>`
      )
      .join('');
  }
  function build() {
    root = document.createElement('div');
    root.className = 'ma';
    root.dataset.lang = lang();
    root.innerHTML = `<aside class="ma-side">${shortcuts()}<p class="ma-hint" hidden></p><div class="ma-search"><input type="search" id="ma-q" aria-label="${text4('지도 검색','Search map','搜索地图','Поиск по карте')}" placeholder="${L('찾기: 상점, 종탑, 상자…', 'Find: shop, bell tower, crate…')}" autocomplete="off"></div><div class="ma-all"><button data-ma="all">${L('전체 보기', 'Show all')}</button><button data-ma="none">${L('전체 숨기기', 'Hide all')}</button></div><div class="ma-floor" role="group" aria-label="${L('층', 'Floor')}"><button data-floor="all">${L('전체', 'All')}</button><button data-floor="street">${L('지상', 'Street')}</button><button data-floor="under">${L('지하', 'Underground')}</button></div><div class="ma-list"><p class="ma-empty" role="status" hidden></p>${list()}</div><details class="ma-src"><summary>${text4("지도 출처","Map sources","地图来源","Источники")}</summary>${L(`위치: deadlock-api 맵 데이터(${esc(A().checked || '')}) · 지도 그림·아이콘: 게임 파일 · 수치: deadlock.wiki · 점선 테두리 = 지하`, `Places: deadlock-api map data (${esc(A().checked || '')}) · map picture and icons: game files · numbers: deadlock.wiki · dashed outline = underground`)}</details></aside><div class="ma-view" tabindex="0" aria-label="${L('지도. 휠로 확대, 끌어서 이동', 'Map. Scroll to zoom, drag to move')}"><div class="ma-stage"><img class="ma-base street" src="assets/atlas/street.webp" alt="" draggable="false"><img class="ma-base tun" src="assets/atlas/tunnels.webp" alt="" draggable="false"><img class="ma-base rat" src="assets/atlas/rat-tunnels.webp" alt="" draggable="false">${lines()}<span class="ma-label top">${L('아치마더 기지', 'Archmother base')}</span><span class="ma-label bottom">${L('히든 킹 기지', 'Hidden King base')}</span>${markers()}</div><div class="ma-tools"><button data-ma="in" title="${L('확대', 'Zoom in')}" aria-label="${L('확대', 'Zoom in')}">+</button><button data-ma="out" title="${L('축소', 'Zoom out')}" aria-label="${L('축소', 'Zoom out')}">−</button><button data-ma="fit" title="${L('전체 맞춤', 'Fit to view')}" aria-label="${L('전체 맞춤', 'Fit to view')}">⤢</button><button data-ma="flip" title="${L('위쪽 기지 시점으로 뒤집기', 'Flip to the top base view')}" aria-label="${L('지도 뒤집기', 'Flip map')}">⇅</button><button data-ma="full" title="${L('전체 화면', 'Full screen')}" aria-label="${L('전체 화면', 'Full screen')}">⛶</button></div><div class="ma-legend"><span><i style="background:${LANE_COLOR.yellow}"></i>${L('노란색 전선', 'Yellow lane')}</span><span><i style="background:${LANE_COLOR.blue}"></i>${L('파란색 전선', 'Blue lane')}</span><span><i style="background:${LANE_COLOR.green}"></i>${L('초록색 전선', 'Green lane')}</span><span><i style="background:${TEAM_COLOR[0]}"></i>${L('히든 킹', 'Hidden King')}</span><span><i style="background:${TEAM_COLOR[1]}"></i>${L('아치마더', 'Archmother')}</span></div><div class="ma-tip" hidden></div><div class="ma-card" hidden></div></div>`;
    pickups = $$('.ma-m:is(.k-crate,.k-tough,.k-statue)').map(el => ({
      el, key:el.dataset.k, x:parseFloat(el.style.left)/100, y:parseFloat(el.style.top)/100,
      under:el.classList.contains('u')
    }));
    $('#ma-q').value = view.q;
    wire();
    apply();
  }

  // --- what is shown ---
  function apply() {
    gridKey = null;
    const term = view.q.trim();
    const q = ({__proto__:null,'박스':'상자','힐':'치유 간식','회복':'치유 간식','보스':'중앙 보스','타워':'가디언','순간이동':'텔레포터'})[term] || term;
    for (const k of KINDS) {
      const on = view.shown.has(k.id);
      root.classList.toggle('hide-' + k.id, !on);
      const row = $(`[data-row="${k.id}"]`),
        box = row.querySelector('input');
      box.checked = on;
      let hits = (k.pts() || []).length;
      if (q) {
        const nameHit = has(nameOf(k), q) || has(groupOf(k.group), q);
        hits = 0;
        $$(`.ma-m[data-k="${k.id}"]`).forEach(m => {
          const ok = nameHit || has(m.getAttribute('aria-label'), q);
          m.classList.toggle('miss', !ok);
          hits += ok;
        });
        row.hidden = k.line ? !nameHit : !(nameHit || hits);
      } else {
        row.hidden = false;
        $$(`.ma-m.miss[data-k="${k.id}"]`).forEach(m => m.classList.remove('miss'));
      }
      if (!k.line) row.querySelector('small').textContent = hits;
    }
    const matches = presets().find(p => p.keys.length === view.shown.size && p.keys.every(id => view.shown.has(id)));
    const hint = $('.ma-hint');
    const mode = q ? '' : matches?.id;
    hint.hidden = !['camp','crate'].includes(mode);
    if (!hint.hidden && mode !== hint.dataset.mode) {
      hint.dataset.mode = mode;
      const clocks = {weak:text4('소형','Small','小','Мал.'),medium:text4('중형','Medium','中','Сред.'),strong:text4('대형','Large','大','Бол.')};
      hint.textContent = mode === 'camp'
        ? Object.entries(clocks).map(([key,label])=>label+' '+mmss(rule(key).first)).join(' · ')
        : text4('숫자는 위치 수예요. 누르면 확대돼요.','Numbers count spots. Select one to zoom.','点按数字放大附近的位置。','Нажмите на число, чтобы увидеть места рядом.');
    }
    for (const b of $$('[data-preset]')) b.setAttribute('aria-pressed', String(!q && b.dataset.preset === matches?.id));
    for (const group of $$('.ma-group')) {
      const rows = [...group.querySelectorAll('.ma-row')].filter(el => !el.hidden);
      group.hidden = !rows.length;
      const selected = rows.filter(el => el.querySelector('input').checked);
      group.querySelector('summary small').textContent = q ? rows.length : selected.length || '';
      if (q) {
        if (!group.hasAttribute('data-prior')) group.dataset.prior = String(group.open);
        group.open = !group.hidden;
      } else if (group.hasAttribute('data-prior')) {
        group.open = group.dataset.prior === 'true';
        delete group.dataset.prior;
      }
    }
    const empty = $('.ma-empty');
    empty.hidden = !q || !!$('.ma-group:not([hidden])');
    empty.textContent = empty.hidden ? '' : text4('다른 이름으로 검색해 보세요.', 'Try another name.', '请换个名称搜索。', 'Попробуйте другое название.');
    // Searching shows the kinds that match even if they were hidden.
    root.classList.toggle('searching', !!q);
    root.dataset.floor = view.floor;
    $$('button[data-floor]').forEach(b => b.setAttribute('aria-pressed', b.dataset.floor === view.floor));
    place();
  }
  // Zoom and pan: the stage is a square that fits the view at zoom 1; markers keep their size.
  function size() {
    const v = $('.ma-view');
    return { w: v.clientWidth, h: v.clientHeight, s: Math.min(v.clientWidth, v.clientHeight) };
  }
  function clamp() {
    const { w, h, s } = size(),
      m = s * view.z,
      edge = 0.25 * Math.min(w, h);
    view.x = Math.min(Math.max(view.x, edge - m), w - edge);
    view.y = Math.min(Math.max(view.y, edge - m), h - edge);
  }
  function fit() {
    const { w, h, s } = size();
    view.z = 1;
    view.x = (w - s) / 2;
    view.y = (h - s) / 2;
  }
  // Fixed map cells keep counts stable while panning. Only rebuild on filter or scale changes.
  let pickups = [], gridKey = null, lastSize = null;
  function groupPickups(stage, size) {
    const cells = view.mode === '3d' || view.z >= 5 ? 0 : Math.max(6,Math.floor(size * view.z / 56));
    if (cells === gridKey) return;
    gridKey = cells;
    for (const c of $$('.ma-cluster')) c.remove();
    const buckets = new Map();
    for (const p of pickups) {
      p.el.classList.remove('ma-grouped');
      if (!cells || (view.q.trim() ? p.el.classList.contains('miss') : !view.shown.has(p.key))) continue;
      if (view.floor !== 'all' && p.under !== (view.floor === 'under')) continue;
      const k = Math.floor(p.x*cells) + ':' + Math.floor(p.y*cells);
      if (!buckets.has(k)) buckets.set(k,[]);
      buckets.get(k).push(p);
    }
    const fragment = document.createDocumentFragment();
    for (const items of buckets.values()) {
      if (items.length < 2) continue;
      let x=0,y=0;
      for (const p of items) {
        x += p.x; y += p.y;
        p.el.classList.add('ma-grouped');
      }
      const button = document.createElement('button');
      button.type='button';
      button.className='ma-cluster';
      button.style.left=x*100/items.length+'%';
      button.style.top=y*100/items.length+'%';
      button.textContent=items.length;
      const label=text4('상자·조각상 위치 확대','Zoom into crate and statue spots','放大箱子和雕像位置','Приблизить ящики и статуи')+' · '+items.length;
      button.title=label;
      button.setAttribute('aria-label',label);
      fragment.append(button);
    }
    stage.append(fragment);
  }
  function expandCluster(el) {
    const {w,h,s}=size();
    const coord=key=>{
      const v=parseFloat(el.style[key])/100;
      return view.flip ? 1-v : v;
    };
    view.z=Math.min(10,view.z*2.5);
    view.x=w/2-s*view.z*coord('left');
    view.y=h/2-s*view.z*coord('top');
    card(null);
    tip(null);
    clamp();
    place();
    $('.ma-view').focus({preventScroll:true});
  }
  function place() {
    const st = $('.ma-stage'),
      viewport = size(), { s } = viewport;
    if (!s) return;
    lastSize = viewport;
    groupPickups(st,s);
    st.style.width = st.style.height = s + 'px';
    st.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.z})${view.flip ? ' rotate(180deg)' : ''}`;
    st.style.setProperty('--inv', 1 / view.z);
    st.style.setProperty('--rot', view.flip ? '180deg' : '0deg');
    root.classList.toggle('flipped', view.flip);
    root.classList.toggle('zoomed', view.z >= 2.2);
  }
  function zoom(f, cx, cy) {
    const { w, h } = size(),
      z = Math.min(Math.max(view.z * f, 1), 10);
    cx ??= w / 2;
    cy ??= h / 2;
    view.x = cx - ((cx - view.x) * z) / view.z;
    view.y = cy - ((cy - view.y) * z) / view.z;
    view.z = z;
    clamp();
    place();
  }

  // --- the card for a picked marker ---
  function card(el) {
    const c = $('.ma-card');
    $$('.ma-m.on').forEach(m => m.classList.remove('on'));
    $$('.ma-lines .on').forEach(m => m.classList.remove('on'));
    if (!el) {
      view.pick = null;
      c.hidden = true;
      return;
    }
    const k = kind(el.dataset.k),
      p = k.pts()[+el.dataset.i];
    view.pick = [k.id, +el.dataset.i];
    el.classList.add('on');
    $(`.ma-lines [data-k="${k.id}"][data-i="${el.dataset.i}"]`)?.classList.add('on');
    const b = k.building?.(p),
      sub = [groupOf(k.group), p.u ? L('지하', 'Underground') : L('지상', 'Street'), k.sub?.(p)].filter(Boolean).join(' · ');
    c.innerHTML = `<button class="ma-x" data-ma="close" aria-label="${L('닫기', 'Close')}">×</button><div class="ma-card-head"><span class="ma-ico" style="--c:${colorOf(k, p)}">${k.mark}</span><div><b>${esc(titleOf(k, p))}</b><small>${esc(sub)}</small></div></div>${
      b ? `<img class="ma-photo" src="${esc(b.image)}" alt="">${english() ? buildingEn(b) : `<p><b>${esc(b.name)}</b> · 영혼 슬롯머신 ${b.vaults.length}개${b.bells ? ` · 종 ${b.bells}개` : ''}. ${esc(b.note)}</p>`}` : ''
    }<ul>${k.lines(p).map(l => `<li>${esc(l)}</li>`).join('')}</ul>`;
    c.hidden = false;
  }
  function tip(el, e) {
    const t = $('.ma-tip');
    if (!el) return (t.hidden = true);
    t.textContent = el.getAttribute('aria-label');
    t.hidden = false;
    const r = $('.ma-view').getBoundingClientRect();
    t.style.left = Math.min(e.clientX - r.left + 14, r.width - t.offsetWidth - 6) + 'px';
    t.style.top = Math.max(e.clientY - r.top - 34, 6) + 'px';
  }

  // --- input ---
  function wire() {
    const v = $('.ma-view'),
      pts = new Map();
    let drag = null,
      moved = 0;
    v.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        const r = v.getBoundingClientRect();
        zoom(Math.exp(-e.deltaY * 0.0016), e.clientX - r.left, e.clientY - r.top);
      },
      { passive: false }
    );
    v.addEventListener('pointerdown', e => {
      if (e.target.closest('.ma-tools, .ma-card, .ma-legend')) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      v.setPointerCapture(e.pointerId);
      drag = { x: view.x, y: view.y, sx: e.clientX, sy: e.clientY, d: null, z: view.z };
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        drag.d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      }
      moved = 0;
    });
    v.addEventListener('pointermove', e => {
      if (!drag) return tip(e.target.closest('.ma-m'), e);
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2 && drag.d) {
        // Pinch: zoom around the two fingers' middle.
        const [a, b] = [...pts.values()],
          r = v.getBoundingClientRect();
        zoom((drag.z * Math.hypot(a[0] - b[0], a[1] - b[1])) / drag.d / view.z, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
        moved = 99;
        return;
      }
      moved = Math.max(moved, Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy));
      if (moved < 4) return;
      tip(null);
      view.x = drag.x + e.clientX - drag.sx;
      view.y = drag.y + e.clientY - drag.sy;
      clamp();
      place();
      v.classList.add('grab');
    });
    const up = e => {
      pts.delete(e.pointerId);
      // One finger lifted from a pinch: keep panning from where the other finger is now.
      if (pts.size) {
        const [[x, y]] = pts.values();
        drag = { x: view.x, y: view.y, sx: x, sy: y, d: null, z: view.z };
        return;
      }
      v.classList.remove('grab');
      if (drag && moved < 4) {
        const hit = document.elementFromPoint(e.clientX, e.clientY);
        const m = hit?.closest('.ma-m'), cluster = hit?.closest('.ma-cluster');
        if (cluster && e.type === 'pointerup') expandCluster(cluster);
        else if (m) card(m);
        else if (!e.target.closest('.ma-card')) card(null);
      }
      drag = null;
    };
    v.addEventListener('pointerup', up);
    v.addEventListener('pointercancel', up);
    v.addEventListener('pointerleave', () => !drag && tip(null));
    v.addEventListener('dblclick', e => {
      const r = v.getBoundingClientRect();
      zoom(2, e.clientX - r.left, e.clientY - r.top);
    });
    v.addEventListener('keydown', e => {
      const step = 60,
        keys = { '+': () => zoom(1.4), '=': () => zoom(1.4), '-': () => zoom(1 / 1.4), ArrowLeft: () => (view.x += step), ArrowRight: () => (view.x -= step), ArrowUp: () => (view.y += step), ArrowDown: () => (view.y -= step), Escape: () => card(null) };
      if (!keys[e.key]) return;
      e.preventDefault();
      keys[e.key]();
      clamp();
      place();
    });
    root.addEventListener('click', e => {
      if (e.target.closest('.fr-web-tabs button:first-child,button[data-route-tab="info"]')) {
        fit();
        place();
      }
      // Keyboard and assistive activation don't emit a pointerup.
      const cluster = e.target.closest('.ma-cluster');
      if (cluster && e.detail === 0) return expandCluster(cluster);
      const marker = e.target.closest('.ma-m');
      if (marker && e.detail === 0) return card(marker);
      const preset = e.target.closest('button[data-preset]');
      if (preset) {
        view.shown = new Set(presets().find(p => p.id === preset.dataset.preset).keys);
        view.q = $('#ma-q').value = '';
        view.floor = 'all';
        card(null);
        save();
        apply();
        $('.ma-list').scrollTop = 0;
        return;
      }
      // button[data-floor]: the root itself carries data-floor for the CSS, and every click is inside it.
      const b = e.target.closest('[data-ma], button[data-floor]');
      if (!b) return;
      const a = b.dataset.ma;
      if (a === 'all' || a === 'none') {
        view.q = $('#ma-q').value = '';
        card(null);
      }
      if (b.dataset.floor) {
        view.floor = b.dataset.floor;
        card(null);
      }
      else if (a === 'all') KINDS.forEach(k => view.shown.add(k.id));
      else if (a === 'none') view.shown.clear();
      else if (a === 'in') return zoom(1.5);
      else if (a === 'out') return zoom(1 / 1.5);
      else if (a === 'fit') fit();
      else if (a === 'flip') view.flip = !view.flip;
      else if (a === 'close') return card(null);
      else if (a === 'full') return document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.().catch(() => {});
      save();
      apply();
    });
    root.addEventListener('change', e => {
      const id = e.target.dataset.kind;
      if (!id) return;
      if (view.q) view.q = $('#ma-q').value = '';
      if (!e.target.checked && view.pick?.[0] === id) card(null);
      e.target.checked ? view.shown.add(id) : view.shown.delete(id);
      save();
      apply();
    });
    // Only classes change while typing, so the Korean input box is never redrawn mid-syllable.
    root.addEventListener('input', e => {
      if (e.target.id !== 'ma-q') return;
      card(null);
      view.q = e.target.value;
      $('.ma-list').scrollTop = 0;
      apply();
    });
    new ResizeObserver(() => {
      if (!root.isConnected) return;
      const now = size();
      if (!now.s) return;
      if (!root.dataset.fitted) {
        fit();
        root.dataset.fitted = 1;
      } else if (lastSize?.s && view.mode !== '3d') {
        const ratio = now.s / lastSize.s;
        view.x = now.w/2 + (view.x-lastSize.w/2)*ratio;
        view.y = now.h/2 + (view.y-lastSize.h/2)*ratio;
      }
      clamp();
      place();
    }).observe(v);
    document.addEventListener('fullscreenchange', () => root.classList.toggle('full', document.fullscreenElement === root));
  }

  function page() {
    return `<div class="page-heading"><div><h1>${L('전체 지도', 'Full map')}</h1></div></div><div id="ma-slot" class="ma-slot"></div>`;
  }
  function mount() {
    const slot = document.getElementById('ma-slot');
    if (!slot) return;
    // Built once and kept (zoom, shown kinds); built again after a language switch.
    if (!root || root.dataset.lang !== lang()) {
      const fitted = root?.dataset.fitted;
      build();
      if (fitted) root.dataset.fitted = fitted;
    }
    slot.replaceWith(root);
    restore();
    place();
  }
  function focusRoute(points) {
    card(null);
    const target = window.FarmingRouteLink?.frame(points, size(), view.flip);
    if (!target) return;
    Object.assign(view, target);
    root.dataset.fitted = '1';
    place();
  }
  function share() {
    const u = new URL(location.pathname,location.origin);
    const route = window.FarmingRouteLink?.read(location.href,location.origin);
    if (route && root.classList.contains('fr-web-active')) u.searchParams.set(route.type,route.id);
    const { w,h,s } = size();
    u.searchParams.set('layers',KINDS.map(k=>k.id).filter(id=>view.shown.has(id)).join(','));
    u.searchParams.set('floor',view.floor);
    if (view.flip) u.searchParams.set('flip','1');
    if (s) u.searchParams.set('view',[view.z,(w/2-view.x)/(s*view.z),(h/2-view.y)/(s*view.z)].map(v=>+v.toFixed(4)).join(','));
    if (view.pick) u.searchParams.set('pin',view.pick.join(':'));
    return u;
  }
  function restore() {
    if (root.dataset.restored) return;
    root.dataset.restored='1';
    window.FarmingRouteWeb?.mount(root,focusRoute);
    const q = new URLSearchParams(location.search);
    if (q.has('layers')) {
      const ids = q.get('layers').split(',');
      if (ids.every(id => kind(id)) || !q.get('layers')) view.shown = new Set(ids.filter(Boolean));
    }
    if (['all','street','under'].includes(q.get('floor'))) view.floor = q.get('floor');
    view.flip = q.get('flip') === '1';
    const xyz = (q.get('view') || '').split(',').map(Number);
    if (xyz.length === 3 && xyz.every(Number.isFinite) && xyz[0]>=1 && xyz[0]<=10) {
      const {w,h,s} = size();
      if (s) {
        view.z = xyz[0]; view.x = w/2-xyz[1]*s*view.z; view.y = h/2-xyz[2]*s*view.z;
        root.dataset.fitted = '1';
        clamp();
      }
    }
    const pin = /^([a-z0-9-]+):(\d{1,4})$/.exec(q.get('pin') || '');
    if (pin && kind(pin[1])) {
      const marker = $(`.ma-m[data-k="${pin[1]}"][data-i="${pin[2]}"]`);
      if (marker) {
        view.shown.add(pin[1]);
        card(marker);
      }
    }
    // Opening a link must not overwrite the recipient's saved map filters.
    apply();
  }
  return { page, mount, share, kinds: KINDS };
})();
