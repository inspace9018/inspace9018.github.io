'use strict';
// Website shell for the Lookout dashboard pages that don't need a running game (lib/ is copied from
// the app by lane-electron/tools/build-site-guide.cjs). Each HTML file names its page in
// <body data-page>; this draws it with the app's own page code and handles its buttons, like
// ui/desktop.js does in the app. ?hero=<id> keeps the chosen hero in the address so it can be shared.
(() => {
  const $ = s => document.querySelector(s),
    app = $('#app'),
    page = document.body.dataset.page,
    esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const DOWNLOAD = 'https://github.com/inspace9018/lookout-releases/releases/latest';
  // No game here: the pages see an empty match.
  const data = { live: { opponents: [], allies: [], laneOpponents: [] }, intel: {}, jungle: {}, settings: {}, connection: {}, inputMode: 'web' };
  // In-game buttons (lane picks, objective timers) call the app; on the web they do nothing.
  window.lane = { command: async () => null, onState() {} };
  const heading = (title, sub, action = '') => `<div class="page-heading"><div><h1>${title}</h1><p>${sub}</p></div>${action}</div>`;
  const params = new URLSearchParams(location.search),
    heroParam = +(params.get('hero') || document.body.dataset.heroId) || null;
  const heroAddress = id => {
    const slug = window.SITE_HERO_PATHS?.[id];
    return slug ? (window.SITE_LANG === 'ko' ? '' : '/' + window.SITE_LANG) + '/guide/heroes/' + slug + '/' : null;
  };
  if (params.has('hero') && heroAddress(heroParam)) {
    const canonical = new URL(location.href);
    canonical.pathname = heroAddress(heroParam);
    canonical.searchParams.delete('hero');
    location.replace(canonical.href);
    return;
  }
  const setHero = id => {
    const destination = heroAddress(id);
    if (destination && destination !== location.pathname) { location.href = destination; return true; }
    const u = new URL(location.href);
    u.searchParams.set('hero', id);
    history.replaceState(null, '', u);
  };

  // 영웅: hero list with tiers, and the chosen hero's abilities and item builds.
  const guideView = { focus: 0, skill: 1, build: null, item: null, sheet: false, ib: !!document.body.dataset.heroId };
  let guideId = heroParam || (window.HERO_GUIDE || [])[0]?.id,
    guideQuery = '',
    heroSort = 'tier';
  const heroBuilds = () => window.HERO_ITEM_BUILDS?.heroes?.[guideId]?.builds || [];
  if (heroBuilds().some(b => b.id === params.get('build'))) guideView.build = params.get('build');
  // 조합 분석: kept in this browser only.
  let comp = { us: [], them: [] },
    compSide = 'us';
  try {
    const saved = JSON.parse(localStorage.getItem('lookout-comp') || 'null');
    if (saved && Array.isArray(saved.us) && Array.isArray(saved.them)) comp = saved;
  } catch {}
  const saveComp = () => {
    try {
      localStorage.setItem('lookout-comp', JSON.stringify(comp));
    } catch {}
  };
  // 라인 동선
  const routeMatch = /^([01])-(left|mid|right)-(small|loot|buff)$/.exec(document.body.dataset.route || '');
  const valid = (name, choices) => choices.includes(params.get(name)) ? params.get(name) : null;
  let routePick = {
    team: Number(valid('team', ['0','1']) ?? routeMatch?.[1] ?? 0),
    band: valid('band', ['left','mid','right']) || routeMatch?.[2] || 'mid',
    plan: valid('plan', ['small','loot','buff']) || routeMatch?.[3] || 'small'
  };
  const guideRoot = (window.SITE_LANG === 'ko' ? '' : '/' + window.SITE_LANG) + '/guide/';
  function shareUrl() {
    // Never forward search terms, campaign IDs, arbitrary query fields or local profile data.
    if (page === 'routes') return new URL(guideRoot + 'routes/' + [routePick.team,routePick.band,routePick.plan].join('-') + '/', location.origin);
    if (page === 'map') return MapAtlas.share();
    const u = new URL(heroAddress(guideId) || guideRoot + 'heroes.html', location.origin);
    const chosen = heroBuilds().find(b => b.id === guideView.build) || heroBuilds()[0];
    if (chosen) u.searchParams.set('build', chosen.id);
    return u;
  }
  function shareControl() {
    const lang = ['ko','en','zh','ru'].indexOf(window.SITE_LANG);
    const labels = {
      map:['지도 링크 복사','Copy map link','复制地图链接','Скопировать карту'],
      routes:['동선 링크 복사','Copy route link','复制路线链接','Скопировать маршрут'],
      heroes:['빌드 링크 복사','Copy build link','复制出装链接','Скопировать сборку']
    };
    if (!labels[page] || (page === 'heroes' && (!document.body.dataset.heroId || !heroBuilds().length))) return;
    const box = document.createElement('div');
    box.className = 'lo-share';
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.innerHTML = '<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l2-2"/></svg>';
    const label = labels[page][lang] || labels[page][1];
    copy.append(label);
    const status = document.createElement('span');
    status.setAttribute('role','status');
    const fallback = document.createElement('input');
    fallback.readOnly = true;
    fallback.hidden = true;
    fallback.setAttribute('aria-label',label);
    box.append(copy,status,fallback);
    const heading = app.querySelector('.page-heading');
    if (!heading) return;
    heading.append(box);
    let clear;
    copy.addEventListener('click', async event => {
      event.stopPropagation();
      const url = shareUrl();
      fallback.hidden = true;
      clearTimeout(clear);
      try {
        await navigator.clipboard.writeText(url.href);
        status.textContent = ['복사했어요','Copied','已复制','Скопировано'][lang];
        clear = setTimeout(()=>status.textContent='',2200);
      } catch {
        fallback.value = url.href;
        fallback.hidden = false;
        fallback.focus();
        fallback.select();
        status.textContent = ['선택된 주소를 복사하세요','Copy the selected link','复制选中的链接','Скопируйте выделенную ссылку'][lang];
      }
    });
  }

  function compPage() {
    const list = window.HERO_GUIDE || [];
    const a = Comp.analyze(comp.us, comp.them, list, window.HERO_TYPES || []);
    const slots = side =>
      Array.from({ length: 6 }, (_, i) => {
        const id = comp[side][i],
          g = id && IntelUI.guide(id);
        return g
          ? `<button class="comp-slot filled" data-comp-remove="${side}:${id}" title="${L('빼기', 'Remove')}"><img src="assets/portraits/${id}-small.png" alt=""><span>${esc(I18N.name(g))}</span></button>`
          : `<button class="comp-slot" data-comp-side="${side}">+</button>`;
      }).join('');
    const teamCard = (title, t) =>
      `<section class="card"><div class="card-head"><h2>${title}</h2><span class="label">${t.ids.length ? esc(t.style) : L('영웅을 고르세요', 'Pick heroes')}</span></div>${
        t.ids.length
          ? `<div class="comp-traits">${Object.entries(Comp.TRAITS)
              .map(([k, v]) => `<span class="iu-chip">${L(v.ko, v.en)} ${t.counts[k]}</span>`)
              .join(
                ''
              )}</div><p class="iu-line"><i>${L('장점', 'Strengths')}</i>${t.strengths.map(esc).join(' ') || L('두드러진 장점 없음', 'No standout strengths')}</p><p class="iu-line"><i>${L('약점', 'Weaknesses')}</i>${
              t.weaknesses.map(esc).join(' ') ||
              (t.ids.length < 4 ? L('4명 이상 고르면 약점을 판단합니다', 'Pick 4 or more to judge weaknesses') : L('두드러진 약점 없음', 'No standout weaknesses'))
            }</p>`
          : ''
      }</section>`;
    const taken = new Set([...comp.us, ...comp.them]);
    const strategy = a.strategy.length
      ? `<ul class="iu-tips">${a.strategy.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`
      : `<p class="iu-empty">${L('양 팀을 한 명 이상 고르면 전략을 제안합니다.', 'Pick at least one hero per team for a strategy.')}</p>`;
    const picks = a.suggestions.length
      ? `<section class="card"><div class="card-head"><h2>${L('남은 픽 추천', 'Suggested picks')}</h2><span class="label">${L('우리 팀 빈자리 기준', 'For our open slots')}</span></div>${a.suggestions
          .map(
            x =>
              `<div class="comp-suggest"><img src="assets/portraits/${x.id}-small.png" alt=""><div><b>${esc(I18N.name(IntelUI.guide(x.id)) || x.ko)}</b><small>${esc(x.why.join(' · ') || L('조합 균형', 'Team balance'))}</small></div><button data-comp-pick="${x.id}">${L('추가', 'Add')}</button></div>`
          )
          .join('')}</section>`
      : '';
    return `${heading(L('조합 분석', 'Team comp'), L('우리 팀과 상대 팀 조합의 장단점, 전략, 남은 픽 추천', 'Strengths and weaknesses of both teams, a strategy, and picks for open slots'), `<div class="inline"><button data-comp-clear>${L('비우기', 'Clear')}</button></div>`)}<div class="comp-teams"><div class="comp-row ${compSide === 'us' ? 'active' : ''}"><button class="comp-label" data-comp-side="us">${L('우리 팀', 'Our team')}</button>${slots('us')}</div><div class="comp-row them ${compSide === 'them' ? 'active' : ''}"><button class="comp-label" data-comp-side="them">${L('상대 팀', 'Enemy team')}</button>${slots('them')}</div></div><p class="note">${L(`${compSide === 'us' ? '우리 팀' : '상대 팀'}에 추가 중 · 아래 영웅을 누르세요. 채워진 슬롯을 누르면 뺍니다.`, `Adding to ${compSide === 'us' ? 'our team' : 'the enemy team'} · click a hero below. Click a filled slot to remove it.`)}</p><div class="guide-top heroes">${list
      .map(h => `<button data-comp-add="${h.id}" ${taken.has(h.id) ? 'disabled' : ''}>${esc(I18N.name(h))}</button>`)
      .join(
        ''
      )}</div><div class="grid intel">${teamCard(L('우리 조합', 'Our comp'), a.us)}${teamCard(L('상대 조합', 'Enemy comp'), a.them)}<section class="card"><div class="card-head"><h2>${L('전략 제안', 'Strategy')}</h2><span class="label">${L('상성 기준', 'By matchup')}</span></div>${strategy}</section>${picks}</div><p class="note">${L('영웅 가이드의 성향·장단점으로 계산한 참고용 분석입니다. 승률 통계가 아닙니다.', 'A rough read from the hero guides’ styles, strengths and weaknesses. Not win-rate stats.')}</p>`;
  }

  const draw = {
    index: () => {
      const note = {ko:'정글과 상자는 2026년 11월 29일 패치를 반영했습니다.',en:'Camp and crate timers reflect the November 29, 2026 patch.',zh:'野点和箱子的计时已按 2026 年 11 月 29 日补丁更新。',ru:'Таймеры лагерей и ящиков обновлены по патчу от 29 ноября 2026 года.'};
      return StrategyUI.guidePage(data).replace('<span data-patch-date></span>', '<span>'+note[window.SITE_LANG]+'</span>');
    },
    heroes: () => {
      let html = OpggUI.heroes(guideId, guideQuery, heroSort, guideView);
      if (document.body.dataset.heroId) html = html.replace(/<section class="op-box op-list">[\s\S]*?<\/section>/, '');
      else html = html.replace(/(<tr[^>]*data-guide-id="(\d+)"[^>]*>[\s\S]*?<b>)([\s\S]*?)(<\/b>)/g, (all, before, id, name, after) => before + '<a data-hero-link href="' + heroAddress(id) + '">' + name + '</a>' + after);
      const stats = window.HERO_ITEM_BUILDS;
      if (stats) {
        const period = {ko:'30일 집계', en:'30-day sample',zh:'30 天统计',ru:'Выборка за 30 дней'}[window.SITE_LANG];
        html = html.replace(/최근 30일|(?:in the |the )?last 30 days|最近 ?30 ?天|过去 ?30 ?天|за последние 30 дней/gi, period+' ('+esc(stats.updated)+')');
      }
      const scope = document.body.dataset.heroId && stats ? '<p class="note hero-scope">' + stats.updated + ' · ' + stats.days + ' days · ' + esc(stats.source) + ' · <a href="https://deadlock-api.com/">Deadlock API</a></p>' : '';
      return heading(document.body.dataset.pageTitle, document.body.dataset.pageDescription) + html + scope;
    },
    comp: compPage,
    map: () => MapAtlas.page(),
    routes: () => RouteGuide.page(data, routePick, heading)
  };
  function render() {
    const related = app.querySelector('nav.lo-related');
    app.innerHTML = draw[page]();
    if (related) app.append(related);
    if (page === 'map') MapAtlas.mount();
    shareControl();
    if (page === 'index') app.querySelector('.page-heading h1').textContent = L('데드락 공략', 'Deadlock guide');
    // Buttons that open another app page become links to the matching web page, or to the download.
    for (const b of app.querySelectorAll('button[data-page]')) {
      const a = document.createElement('a'),
        web = { guide: 'heroes.html', comp: 'comp.html', atlas: 'map.html', routes: 'routes.html', strategy: './' }[b.dataset.page];
      a.href = web ? guideRoot + web : DOWNLOAD;
      a.textContent = web ? b.textContent : `Lookout ${b.textContent}`;
      b.replaceWith(a);
    }
    // "경기 기준으로 보기" follows the running game, which the web page doesn't have.
    app.querySelector('[data-route-follow]')?.remove();
  }

  document.addEventListener('click', e => {
    if (e.target.closest('a[data-hero-link]')) return;
    // 공략: the 목차, cross-links and footnote marks scroll within the page (kept in the address).
    // The language switcher rewrites local fragments to /<lang>/guide/#...
    const jump = e.target.closest('.sg-layout a[href*="#"]');
    if (jump && (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) return;
    const sec = jump?.hash && jump.origin === location.origin && jump.pathname === location.pathname
      ? StrategyUI.reveal(jump.hash.slice(1))
      : window.StrategyUI?.pick(e.target);
    if (sec) {
      e.preventDefault();
      if (location.hash !== '#' + sec.id) history.pushState(null, '', '#' + sec.id);
      sec.scrollIntoView({ block: 'start' });
      return;
    }
    const row = e.target.closest('tr[data-guide-id]');
    if (row) {
      guideId = +row.dataset.guideId;
      guideView.build = guideView.item = null;
      if (setHero(guideId)) return;
      render();
      $('.op-detail')?.scrollIntoView({ block: 'start' });
      return;
    }
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.guideId) {
      guideId = +d.guideId;
      guideView.skill = 1;
      guideView.build = guideView.item = null;
      if (setHero(guideId)) return;
    } else if (d.heroBuild) {
      guideView.build = d.heroBuild;
      history.replaceState(null, '', shareUrl());
      guideView.item = null;
    } else if (d.ibItem) guideView.item = d.ibItem;
    else if (d.ibSheet) guideView.sheet = d.ibSheet === 'on';
    else if (d.heroSort) heroSort = d.heroSort;
    else if (d.copy != null) {
      copyText(d.copy).then(ok => {
        b.textContent = ok ? L('복사됨', 'Copied') : L('복사 실패', 'Copy failed');
        setTimeout(() => (b.textContent = L('복사', 'Copy')), 1200);
      });
      return;
    } else if (d.routeTeam !== undefined) routePick = { ...routePick, team: +d.routeTeam };
    else if (d.routeBand) routePick = { ...routePick, team: routePick.team ?? 0, band: d.routeBand };
    else if (d.routePlan) routePick = { ...routePick, plan: d.routePlan };
    else if (d.compSide) compSide = d.compSide;
    else if (d.compAdd || d.compPick) {
      const id = +(d.compAdd || d.compPick),
        side = d.compPick ? 'us' : compSide;
      if (comp[side].length < 6 && !comp.us.includes(id) && !comp.them.includes(id)) comp[side].push(id);
      saveComp();
    } else if (d.compRemove) {
      const [side, id] = d.compRemove.split(':');
      comp[side] = comp[side].filter(x => x !== +id);
      saveComp();
    } else if (b.hasAttribute('data-comp-clear')) {
      comp = { us: [], them: [] };
      saveComp();
    } else if (page === 'heroes' && d.skill !== undefined) guideView.skill = +d.skill;
    else if (!IntelUI.handle(b, data, guideView, render)) return;
    if (page === 'routes') history.replaceState(null, '', shareUrl());
    render();
  });
  document.addEventListener('input', e => {
    if (e.target.id !== 'guide-q') return;
    guideQuery = e.target.value;
    // Only the list is redrawn: a new input box would cut off Korean typing mid-syllable.
    const fresh = document.createElement('div');
    fresh.innerHTML = draw.heroes();
    const table = fresh.querySelector('.op-list table');
    if (table) $('.op-list table')?.replaceWith(table);
  });
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const t = document.createElement('textarea');
      t.value = text;
      document.body.append(t);
      t.select();
      const ok = document.execCommand('copy');
      t.remove();
      return ok;
    }
  }

  // Opening /guide/#sg-jungle scrolls to that section; #yt-<id> is a video in the 유튜브 section.
  render();
  let hash = '';
  try { hash = decodeURIComponent(location.hash.slice(1)); } catch {}
  if (page === 'heroes' && guideView.build && !hash) app.querySelector('.ib-tabs')?.scrollIntoView({block:'center'});
  const followHash = id => (page === 'index' ? StrategyUI.reveal(id) : document.getElementById(id))?.scrollIntoView();
  if (hash) followHash(hash);
  if (page === 'index') window.addEventListener('hashchange', () => followHash(location.hash.slice(1)));
})();
