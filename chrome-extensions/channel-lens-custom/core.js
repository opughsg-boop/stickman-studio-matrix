globalThis.Lens = {
  defaults: {
    titleMin: 20,
    titleMax: 70,
    descMin: 100,
    keywords: [],
    defaultTab: 'overview'
  },
  settings(saved) {
    const s = { ...this.defaults, ...(saved || {}) };
    s.keywords = Array.isArray(s.keywords) ? s.keywords : [];
    return s;
  },
  videoId(url) {
    const path = url.pathname.split('/');
    const id = url.pathname === '/watch' ? url.searchParams.get('v')
      : ['shorts', 'live'].includes(path[1]) ? path[2] : null;
    return /^[\w-]{11}$/.test(id || '') ? id : null;
  },
  format(value) {
    return Number.isFinite(value) ? new Intl.NumberFormat('ar-EG').format(value) : '—';
  },
  review(video, saved) {
    const s = this.settings(saved);
    const title = video.title.trim();
    const description = (video.description || '').trim();
    const lower = title.toLowerCase();
    const rows = [
      ['عنوان واضح الطول (' + s.titleMin + '–' + s.titleMax + ' حرفًا)', title ? title.length >= s.titleMin && title.length <= s.titleMax : null],
      ['وصف يحتوي على ' + s.descMin + ' حرف على الأقل', description ? description.length >= s.descMin : null],
      ['تقسيم الفيديو إلى فصول', description ? /^\s*(?:00?:)?00:00\b/m.test(description) && (description.match(/^\s*(?:\d{1,2}:)?\d{1,2}:\d{2}\b/gm) || []).length >= 3 : null],
      ['وجود وسوم عامة', video.tags?.length ? true : (video.source === 'api' || video.tagsVerified) ? false : null]
    ];
    if (s.keywords.length) {
      rows.push(['العنوان يحتوي كلمة من كلماتي المفتاحية', title ? s.keywords.some(word => lower.includes(word.toLowerCase())) : null]);
    }
    return rows;
  },
  rates(video) {
    const measuredAt = video.captured ? Date.parse(video.captured) : Date.now();
    const age = (measuredAt - Date.parse(video.published)) / 86400000;
    return [
      Number.isFinite(video.views) && age > 0 ? Math.round(video.views / Math.max(1, age)) : null,
      video.views > 0 && Number.isFinite(video.likes) && Number.isFinite(video.comments)
        ? ((video.likes + video.comments) / video.views * 100).toFixed(2) + '%' : '—'
    ];
  }
};
