'use strict';
(function (root) {
  const origin = 'https://obeloworks.com';
  const mapPath = /^\/(?:(?:en|zh|ru)\/)?guide\/map\.html$/;
  const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  function read(value, currentOrigin = origin) {
    if (typeof value !== 'string' || value.length > 2048) return null;
    try {
      const url = new URL(value.trim());
      if ((url.origin !== origin && url.origin !== currentOrigin) || url.username || url.password || !mapPath.test(url.pathname)) return null;
      const routes = url.searchParams.getAll('route'), refs = url.searchParams.getAll('reference');
      if (routes.length + refs.length !== 1) return null;
      const id = routes[0] || refs[0];
      return id?.length <= 100 && idPattern.test(id) ? { id, type: routes.length ? 'route' : 'reference' } : null;
    } catch { return null; }
  }
  function url({ id, type }, pathname = '/guide/map.html', base = origin) {
    const target = new URL(mapPath.test(pathname) ? pathname : '/guide/map.html', base);
    target.searchParams.set(type, id);
    return target.href;
  }
  const point = ([x, y]) => [(x / 10752 + 1) * 500, (1 - y / 10752) * 500];
  function frame(points, {w,h,s}, flip) {
    if (!s || !points.length) return null;
    const xy = points.map(point), xs = xy.map(p => p[0]), ys = xy.map(p => p[1]);
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
    const z = Math.max(1, Math.min(6, w * 750 / s / (right - left + 36), h * 750 / s / (bottom - top + 36)));
    const scale = (flip ? -1 : 1) * s * z / 2000;
    return { z, x:w / 2 - (left + right) * scale, y:h / 2 - (top + bottom) * scale };
  }
  const api = { read, url, point, frame };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FarmingRouteLink = api;
})(globalThis);
