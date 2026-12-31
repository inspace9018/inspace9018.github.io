'use strict';
// Static HTML stays usable without JavaScript. This only switches the example image.
(() => {
  const preview = document.querySelector('.site-preview');
  if (!preview) return;
  const image = preview.querySelector('.dl-shot img');
  const link = preview.querySelector('.dl-shot');
  const caption = preview.querySelector('figcaption');
  const examples = { play: { src: image.getAttribute('src'), alt: image.alt } };
  for (const scene of ['tab', 'select']) {
    const example = document.querySelector(`.dl-gallery img[src*="overlay-${scene}."]`);
    if (example) examples[scene] = { src: example.getAttribute('src'), alt: example.alt };
  }
  let request = 0;
  preview.addEventListener('click', async event => {
    const button = event.target.closest('[data-preview]');
    if (!button) return;
    if (button.getAttribute('aria-pressed') === 'true') {
      ++request;
      preview.removeAttribute('aria-busy');
      return;
    }
    const example = examples[button.dataset.preview];
    if (!example) return;
    const current = ++request;
    preview.setAttribute('aria-busy', 'true');
    try {
      const loaded = new Image();
      loaded.src = example.src;
      await loaded.decode();
      if (current !== request) return;
      image.src = example.src;
      image.alt = example.alt;
      image.removeAttribute('data-t-alt');
      link.href = example.src;
      caption.textContent = example.alt + ' · ' + preview.dataset.previewNote;
      for (const item of preview.querySelectorAll('[data-preview]'))
        item.setAttribute('aria-pressed', String(item === button));
    } catch {
      // Keep the last loaded image and selected button when a request fails.
    } finally {
      if (current === request) preview.removeAttribute('aria-busy');
    }
  });
})();

// First-party aggregate acquisition measurement. No visitor or device identifier.
(() => {
  const endpoint = 'https://lookout-metrics.inspace9018.workers.dev/v1/event';
  if (location.hostname !== 'obeloworks.com' || navigator.globalPrivacyControl ||
      navigator.doNotTrack === '1' || !crypto.randomUUID) return;
  const channels = new Map([
    ['google','google'],['bing','bing'],['reddit','reddit'],['dcinside','dcinside'],
    ['steam','steam'],['deadlock_forum','deadlock_forum'],['ggatlas','ggatlas'],
    ['youtube','youtube'],['discord','discord'],['github','github'],['naver','naver'],['daum','daum'],
    ['instagram','instagram'],['facebook','facebook'],['x','x'],['twitter','x'],['tiktok','tiktok'],['thefreshbake','thefreshbake'],['social','social']
  ]);
  const classify = host => {
    const h = host.toLowerCase();
    const is = domain => h === domain || h.endsWith('.'+domain);
    if (/^([a-z0-9-]+\.)?google\.[a-z.]+$/.test(h)) return 'google';
    if (is('bing.com')) return 'bing';
    if (is('naver.com') || is('naver.me')) return 'naver';
    if (is('daum.net')) return 'daum';
    if (is('reddit.com') || is('redd.it')) return 'reddit';
    if (is('dcinside.com')) return 'dcinside';
    if (is('steamcommunity.com') || is('steampowered.com')) return 'steam';
    if (is('playdeadlock.com')) return 'deadlock_forum';
    if (is('ggatlas.app')) return 'ggatlas';
    if (is('youtube.com') || is('youtu.be')) return 'youtube';
    if (is('discord.com') || is('discord.gg')) return 'discord';
    if (is('github.com')) return 'github';
    if (is('x.com') || is('twitter.com') || is('t.co')) return 'x';
    if (is('facebook.com') || is('fb.com')) return 'facebook';
    if (is('instagram.com')) return 'instagram';
    if (is('tiktok.com')) return 'tiktok';
    if (is('thefreshbake.com')) return 'thefreshbake';
    return 'other';
  };
  const params = new URLSearchParams(location.search);
  const tagged = channels.get((params.get('utm_source') || '').toLowerCase());
  let referrer = '';
  try { referrer = document.referrer ? new URL(document.referrer).hostname : ''; } catch {}
  const incoming = tagged || (referrer && referrer !== location.hostname ? classify(referrer) : null);
  let source = incoming || 'direct';
  let isEntry = true;
  try {
    if (localStorage.getItem('lookout-metrics-opt-out') === '1') return;
    const previous = sessionStorage.getItem('lookout-entry-channel');
    if (previous && [...channels.values(),'direct','other'].includes(previous) && (!incoming || incoming === previous)) {
      source = previous; isEntry = false;
    }
    sessionStorage.setItem('lookout-entry-channel',source);
  } catch {}
  const parts = location.pathname.split('/').filter(Boolean);
  if (['en','zh','ru'].includes(parts[0])) parts.shift();
  const page = !parts.length || parts[0] === 'index.html' ? 'home'
    : ['guide','help'].includes(parts[0]) ? parts[0] : parts[0] === 'patch-notes' ? 'patch' : 'other';
  const send = kind => {
    try {
      fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',
        headers:{'Content-Type':'text/plain;charset=UTF-8'},keepalive:true,
        body:JSON.stringify({id:crypto.randomUUID(),kind,channel:source,page,version:''})}).catch(()=>{});
    } catch {}
  };
  if (isEntry) send('visit');
  const download = event => {
    if (event.type === 'auxclick' && event.button !== 1) return;
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    let url;
    try { url = new URL(link.href); } catch { return; }
    if (url.hostname === 'github.com' && /^\/inspace9018\/lookout-releases\/releases\/(?:latest\/download|download\/v\d+\.\d+\.\d+)\/Lookout-Setup(?:-\d+\.\d+\.\d+)?\.exe$/i.test(url.pathname)) send('download_click');
  };
  document.addEventListener('click',download,true);
  document.addEventListener('auxclick',download,true);
})();
