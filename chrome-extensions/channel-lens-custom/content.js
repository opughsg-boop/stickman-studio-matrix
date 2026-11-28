(() => {
  const host = document.createElement('div');
  host.id = 'channel-lens-host';
  host.hidden = true;
  document.body.append(host);
  const root = host.attachShadow({ mode: 'open' });
  const $ = (selector) => root.querySelector(selector);
  root.innerHTML = `
    <link rel="stylesheet">
    <button class="launcher primary" type="button" aria-expanded="false" hidden>◉ Channel Lens Custom</button>
    <aside class="panel" aria-label="تحليل الفيديو" lang="ar" dir="rtl" hidden>
      <header><span class="brand" dir="ltr">◉ Channel Lens Custom</span><button id="close" aria-label="إغلاق">✕</button></header>
      <nav aria-label="أدوات الفيديو">
        <button data-tab="overview" aria-pressed="true">نظرة عامة</button>
        <button data-tab="seo" aria-pressed="false">فحص المحتوى</button>
        <button data-tab="compare" aria-pressed="false">المقارنة</button>
        <button data-tab="notes" aria-pressed="false">ملاحظاتي</button>
      </nav>
      <main></main>
      <p class="status" role="status"></p>
    </aside>`;
  const launcher = $('.launcher');
  const panel = $('.panel');
  const main = $('main');
  const sheet = $('link');
  sheet.href = chrome.runtime.getURL('ui.css');
  sheet.addEventListener('load', () => { launcher.hidden = !id || !panel.hidden; });

  let id = null;
  let current = null;
  let tab = 'overview';
  let settings = Lens.settings();
  chrome.storage.local.get('settings').then(saved => {
    settings = Lens.settings(saved.settings);
    tab = settings.defaultTab;
    root.querySelectorAll('[data-tab]').forEach(item => item.setAttribute('aria-pressed', String(item.dataset.tab === tab)));
    if (!panel.hidden) render().catch(() => status('تعذّر تحميل البيانات.'));
  }).catch(() => {});
  chrome.storage.onChanged.addListener(changes => {
    if (!changes.settings) return;
    settings = Lens.settings(changes.settings.newValue);
    if (!panel.hidden) render().catch(() => status('تعذّر تحميل البيانات.'));
  });
  let timers = [];
  const initialId = Lens.videoId(new URL(location.href));

  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function button(label, action, className) {
    const element = node('button', label, className);
    element.addEventListener('click', async () => {
      element.disabled = true;
      try { await action(); }
      catch { status('تعذّر تنفيذ الإجراء. حاول مرة أخرى.'); }
      finally { element.disabled = false; }
    });
    return element;
  }

  function link(label, url) {
    const element = node('a', label, 'link');
    element.href = url;
    element.target = '_blank';
    element.rel = 'noopener noreferrer';
    return element;
  }

  function status(message) { $('.status').textContent = message; }

  let playerResponse;
  function publicPlayerData() {
    if (playerResponse) return playerResponse;
    for (const script of document.scripts) {
      const match = script.textContent.match(/^\s*(?:var\s+)?ytInitialPlayerResponse\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
      if (!match) continue;
      try {
        playerResponse = JSON.parse(match[1]);
        return playerResponse;
      } catch { return null; }
    }
    return null;
  }

  function pageVideo(videoId) {
    const player = publicPlayerData();
    const details = player?.videoDetails?.videoId === videoId ? player.videoDetails : null;
    const microformat = details ? player.microformat?.playerMicroformatRenderer : null;
    const flexy = document.querySelector('ytd-watch-flexy[video-id]');
    const activeShort = document.querySelector('ytd-reel-video-renderer[is-active][video-id="' + videoId + '"]');
    const matchingWatch = flexy?.getAttribute('video-id') === videoId;
    const metadataId = document.querySelector('meta[itemprop="videoId"]')?.content;
    const canonicalUrl = document.querySelector('link[rel="canonical"]')?.href;
    const canonicalId = canonicalUrl && Lens.videoId(new URL(canonicalUrl));
    const useMeta = metadataId ? metadataId === videoId :
      videoId === initialId && (!canonicalId || canonicalId === videoId);
    const meta = (selector) => useMeta ? document.querySelector(selector)?.content || '' : '';
    const rawViews = details?.viewCount || meta('meta[itemprop="interactionCount"]') ||
      (matchingWatch ? flexy.querySelector('ytd-video-view-count-renderer')?.getAttribute('view-count') : '');
    const visibleTitle = matchingWatch
      ? flexy.querySelector('#title h1')?.textContent
      : activeShort?.querySelector('h2')?.textContent;
    const keywords = meta('meta[name="keywords"]');
    const title = (details?.title || visibleTitle || meta('meta[property="og:title"]') || '').trim();
    return {
      id: videoId, title,
      channel: details?.author || (matchingWatch ? flexy.querySelector('ytd-video-owner-renderer #channel-name a')?.textContent.trim() || '' : ''),
      description: details?.shortDescription || (matchingWatch ? flexy.querySelector('#description-inline-expander #attributed-snippet-text')?.textContent : '') ||
        meta('meta[itemprop="description"]'),
      published: microformat?.publishDate || meta('meta[itemprop="datePublished"]'),
      tags: details?.keywords || keywords.split(',').map((tag) => tag.trim()).filter(Boolean),
      tagsVerified: Boolean(details),
      views: /^\d+$/.test(rawViews || '') ? Number(rawViews) : null,
      likes: null, comments: null, source: 'page'
    };
  }

  function snapshot() {
    return { ...current, captured: new Date().toISOString() };
  }

  function csv(video) {
    const quote = (value) => {
      let safe = String(value ?? '');
      if (/^[\s]*[=+\-@]|^[\t\r\n]/.test(safe)) safe = "'" + safe;
      return '"' + safe.replaceAll('"', '""') + '"';
    };
    const [daily, engagement] = Lens.rates(video);
    const rows = [
      ['Video ID', 'Title', 'Channel', 'Published', 'Views', 'Likes', 'Comments', 'Average daily views', 'Engagement', 'Tags', 'Source', 'Captured'],
      [video.id, video.title, video.channel, video.published, video.views, video.likes, video.comments, daily,
        engagement === '—' ? '' : engagement, video.tags.join(' | '), video.source, video.captured]
    ];
    const url = URL.createObjectURL(new Blob(['\uFEFF' + rows.map(row => row.map(quote).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const anchor = node('a');
    anchor.href = url;
    anchor.download = 'channel-lens-' + video.id + '.csv';
    main.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function overview(video) {
    const [daily, engagement] = Lens.rates(video);
    const thumb = 'https://i.ytimg.com/vi/' + video.id + '/hqdefault.jpg';
    const image = node('img', undefined, 'cover');
    image.src = thumb;
    image.alt = 'الصورة المصغرة للفيديو';
    main.append(image, node('h1', video.title || 'فيديو يوتيوب'));
    const date = Date.parse(video.published);
    const subtitle = [video.channel, Number.isFinite(date) ? new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium' }).format(date) : ''].filter(Boolean);
    if (subtitle.length) main.append(node('p', subtitle.join(' · '), 'muted'));
    const grid = node('div', undefined, 'stats');
    for (const [label, value] of [
      ['المشاهدات', Lens.format(video.views)], ['الإعجابات', Lens.format(video.likes)],
      ['التعليقات', Lens.format(video.comments)], ['متوسط المشاهدات يوميًا', Lens.format(daily)],
      ['نسبة التفاعل', engagement]
    ]) {
      const card = node('div', undefined, 'stat');
      card.append(node('small', label), node('strong', value));
      grid.append(card);
    }
    main.append(grid);
    main.append(node('p', 'المصدر بيانات الصفحة · تظهر شرطة عند غياب الرقم', 'muted'));
    const actions = node('div', undefined, 'actions');
    actions.append(link('فتح الصورة', thumb), button('تصدير CSV', () => csv(snapshot())));
    main.append(actions);
  }

  function seo(video) {
    main.append(node('h2', 'قائمة فحص المحتوى'));
    for (const [label, passed] of Lens.review(video, settings)) {
      const result = passed === null ? 'بيانات غير كافية' : passed ? 'مستوفى' : 'قابل للتحسين';
      const row = node('div', undefined, 'card');
      row.append(node('strong', label), node('div', result, 'muted'));
      main.append(row);
    }
    main.append(node('p', 'الفحص تحريري ويعتمد على بيانات الفيديو الظاهرة.', 'muted'));
    if (video.tags.length) {
      main.append(node('h2', video.source === 'api' || video.tagsVerified ? 'وسوم الفيديو' : 'كلمات الصفحة'));
      const tags = node('div', undefined, 'tags');
      for (const tag of video.tags) tags.append(node('span', tag, 'tag'));
      main.append(tags, button('نسخ الكلمات', async () => {
        await navigator.clipboard.writeText(video.tags.join(', '));
        status('تم النسخ.');
      }));
    }
  }

  async function compare(video) {
    const { reference } = await chrome.storage.local.get('reference');
    if (tab !== 'compare' || panel.hidden || current?.id !== video.id) return;
    main.replaceChildren();
    main.append(button('حفظ الفيديو الحالي كمرجع', async () => {
      if (current?.id !== video.id) return;
      await chrome.storage.local.set({ reference: snapshot() });
      await render();
      status('تم حفظ المرجع على هذا المتصفح.');
    }, 'primary'));
    if (!reference) {
      main.append(node('p', 'احفظ فيديو كمرجع ثم افتح فيديو آخر للمقارنة.', 'card'));
      return;
    }
    const table = node('table');
    const head = table.createTHead().insertRow();
    for (const label of ['المؤشر', 'الحالي', 'المرجع']) {
      const cell = node('th', label);
      cell.scope = 'col';
      head.append(cell);
    }
    const body = table.createTBody();
    const [daily, engagement] = Lens.rates(video);
    const [referenceDaily, referenceEngagement] = Lens.rates(reference);
    for (const [label, a, b] of [
      ['الفيديو', video.title || video.id, reference.title || reference.id],
      ['المشاهدات', Lens.format(video.views), Lens.format(reference.views)],
      ['الإعجابات', Lens.format(video.likes), Lens.format(reference.likes)],
      ['التعليقات', Lens.format(video.comments), Lens.format(reference.comments)],
      ['متوسط يومي', Lens.format(daily), Lens.format(referenceDaily)],
      ['التفاعل', engagement, referenceEngagement]
    ]) {
      const row = body.insertRow();
      const cell = node('th', label);
      cell.scope = 'row';
      row.append(cell, node('td', a), node('td', b));
    }
    main.append(table);
    if (reference.captured) main.append(node('p', 'تاريخ حفظ المرجع ' +
      new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(reference.captured)), 'muted'));
    main.append(link('فتح المرجع', 'https://www.youtube.com/watch?v=' + reference.id));
  }

  async function notes(video) {
    const key = 'note:' + video.id;
    const saved = await chrome.storage.local.get(key);
    if (tab !== 'notes' || panel.hidden || current?.id !== video.id) return;
    main.replaceChildren();
    const label = node('label', 'ملاحظات خاصة بهذا الفيديو');
    const input = node('textarea');
    input.id = 'video-note';
    input.maxLength = 5000;
    input.value = saved[key] || '';
    label.htmlFor = input.id;
    main.append(label, input, button('حفظ الملاحظة', async () => {
      await chrome.storage.local.set({ [key]: input.value });
      status('تم حفظ الملاحظة.');
    }, 'primary'));
  }

  async function render() {
    if (panel.hidden || !current) return;
    main.replaceChildren();
    if (tab === 'overview') overview(current);
    if (tab === 'seo') seo(current);
    if (tab === 'compare') await compare(current);
    if (tab === 'notes') await notes(current);
  }

  function update() {
    if (!id) return;
    current = pageVideo(id);
    if (tab !== 'notes') render().catch(() => status('تعذّر تحميل التحليل.'));
  }

  function navigate() {
    const next = Lens.videoId(new URL(location.href));
    if (id === next) return;
    id = next;
    for (const timer of timers) clearTimeout(timer);
    timers = [];
    host.hidden = !id;
    launcher.hidden = !sheet.sheet || !id || !panel.hidden;
    current = null;
    status('');
    if (!id) return;
    update();
    if (tab === 'notes') render().catch(() => status('تعذّر تحميل الملاحظات.'));
    timers = [350, 1200, 3500].map(delay => setTimeout(update, delay));
  }

  function toggle(open) {
    panel.hidden = !open;
    launcher.hidden = open || !id;
    launcher.setAttribute('aria-expanded', String(open));
    if (open) {
      $('#close').focus();
      render().catch(() => status('تعذّر تحميل البيانات.'));
    } else {
      launcher.focus();
    }
  }
  launcher.addEventListener('click', () => toggle(true));
  $('#close').addEventListener('click', () => toggle(false));
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.stopPropagation(); toggle(false); }
  });
  root.querySelectorAll('[data-tab]').forEach(element => element.addEventListener('click', () => {
    if (tab === element.dataset.tab) return;
    tab = element.dataset.tab;
    root.querySelectorAll('[data-tab]').forEach(item => item.setAttribute('aria-pressed', String(item === element)));
    status('');
    render().catch(() => status('تعذّر تحميل البيانات.'));
  }));
  addEventListener('yt-navigate-finish', navigate);
  addEventListener('popstate', navigate);
  setInterval(navigate, 700);
  navigate();
})();
