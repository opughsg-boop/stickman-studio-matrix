// Channel Lens Custom for YouTube Studio.
// One floating panel on the page (never injected into YouTube's own fields), so it cannot resize or hide them.
(() => {
  const TAGS = '#tags-container input, #tags-input input, #tags-input[role="textbox"], #tags-container [contenteditable="true"], input[name="tags"]';
  const FIELD = '#textbox, textarea, [contenteditable="true"]';
  const FIELD_HOST = { title: '#title-textarea', description: '#description-textarea' };
  const LABEL = { title: 'العنوان', description: 'الوصف' };

  let fields = null;           // { title, description } currently visible in Studio, or null
  let latestFile = null;       // the video file to analyse
  let media = null;            // { metadata } result
  let busy = false;
  let analysis = null;
  let scheduled = null;
  let url = location.pathname;
  let tab = 'title';
  let folded = true;           // collapsed to one line by default
  let report = '';
  let phase = 'اختر الفيديو من خانة الرفع في Studio، والإضافة هتحلله تلقائيًا.';
  let renderKey = null;
  const cache = new WeakMap();   // video File -> { media, phase } (no repeat work on reopen)

  // ---------- small helpers ----------
  const visible = el => Boolean(el?.getClientRects().length && el.checkVisibility());
  const fieldText = el => (el?.value ?? el?.innerText ?? '').trim();
  const normalize = text => text.replace(/\s+/g, ' ').trim();
  const isVideo = file => file && (file.type.startsWith('video/') || /\.(mp4|mov|webm|mkv|avi|m4v|mpeg|mpg|wmv|3gp)$/i.test(file.name));
  const make = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const withTimeout = (promise, ms) => {
    let timer;
    return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), ms); })])
      .finally(() => clearTimeout(timer));
  };

  // Each Studio field is found inside its own container only.
  function targetFor(kind) {
    const container = document.querySelector(FIELD_HOST[kind]);
    if (!container) return null;
    return [...container.querySelectorAll(FIELD)].findLast(visible) || null;
  }

  // ---------- the floating panel ----------
  const host = make('div');
  host.id = 'channel-lens-studio';
  // Popover puts the panel in the browser's top layer, above Studio's modal upload dialog.
  host.setAttribute('popover', 'manual');
  const hostStyle = make('style');
  hostStyle.textContent = '#channel-lens-studio{position:fixed;inset:auto;margin:0;padding:0;border:0;background:transparent;overflow:visible;width:auto;height:auto;max-width:none;max-height:none;color-scheme:dark}';
  document.documentElement.append(hostStyle);
  const root = host.attachShadow({ mode: 'open' });
  for (const name of ['ui.css', 'studio.css']) {
    const link = make('link');
    link.rel = 'stylesheet';
    link.href = chrome.runtime.getURL(name);
    root.append(link);
  }
  const panel = make('section', '', 'panel');
  panel.setAttribute('dir', 'rtl');
  panel.lang = 'ar';
  const bar = make('button', '', 'bar');
  bar.type = 'button';
  bar.setAttribute('aria-expanded', 'false');
  const barTitle = make('strong', '◉ Channel Lens');
  const barGrade = make('small', '', 'muted');
  const arrow = make('span', '▴', 'arrow');
  bar.append(barTitle, barGrade, arrow);
  const body = make('div', '', 'body');
  const phaseLine = make('p', '', 'phase');
  const actions = make('div', '', 'actions');
  const retry = make('button', 'حلّل الفيديو', 'primary');
  retry.type = 'button';
  const pick = make('button', 'اختر فيديو من جهازي');
  pick.type = 'button';
  const picker = make('input');
  picker.type = 'file';
  picker.accept = 'video/*,.mkv,.avi';
  picker.hidden = true;
  actions.append(retry, pick, picker);
  const tabs = make('nav', '', 'tabs');
  tabs.setAttribute('role', 'tablist');
  const tabButtons = {};
  for (const [key, label] of [['title', 'العنوان'], ['description', 'الوصف'], ['tags', 'الكلمات']]) {
    const b = make('button', label);
    b.type = 'button';
    b.dataset.tab = key;
    tabButtons[key] = b;
    tabs.append(b);
  }
  const content = make('div', '', 'content');
  const reportLine = make('p', '', 'report');
  reportLine.setAttribute('role', 'status');
  body.append(phaseLine, actions, tabs, content, reportLine);
  panel.append(bar, body);
  root.append(panel);
  // Studio's script runs before <body> exists, so mount on <html> (always present).
  document.documentElement.append(host);

  function show(on) {
    try {
      const open = host.matches(':popover-open');
      if (on && !open) host.showPopover();
      if (!on && open) host.hidePopover();
    } catch { /* Popover API unavailable: panel stays in the page. */ }
  }

  function say(text) { report = text; reportLine.textContent = text; }

  function applyFold() {
    panel.classList.toggle('folded', folded);
    bar.setAttribute('aria-expanded', String(!folded));
    arrow.textContent = folded ? '▴' : '▾';
  }
  bar.addEventListener('click', () => { folded = !folded; applyFold(); render(true); });
  for (const b of Object.values(tabButtons)) {
    b.addEventListener('click', () => { tab = b.dataset.tab; render(true); });
  }
  pick.addEventListener('click', () => picker.click());
  picker.addEventListener('change', () => remember(picker.files?.[0], true));
  retry.addEventListener('click', () => void analyze());

  // ---------- clipboard and insertion ----------
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      say('تم النسخ. الصقه في المكان اللي تحتاجه.');
    } catch {
      say('تعذّر الوصول إلى الحافظة.');
    }
  }

  function insert(kind, value) {
    const label = LABEL[kind];
    const field = targetFor(kind);
    if (!field) {
      say('افتح خانة ' + label + ' في Studio ثم اضغط «إدراج» مرة أخرى.');
      return;
    }
    if (kind === 'title' && field.closest('#description-textarea')) {
      say('تعذّر تحديد خانة العنوان بأمان. تم نسخ النص.');
      void copy(value);
      return;
    }
    field.focus();
    if (field.isContentEditable) {
      const selection = document.getSelection();
      const range = document.createRange();
      range.selectNodeContents(field);
      selection.removeAllRanges();
      selection.addRange(range);
      document.execCommand('insertText', false, value);
    } else {
      const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value')?.set;
      setter?.call(field, value);
      field.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, data: value, inputType: 'insertText' }));
    }
    const now = targetFor(kind) || field;
    if (normalize(fieldText(now)) === normalize(value)) say('تم الإدراج في خانة ' + label + '.');
    else void copy(value);
    schedule();
  }

  // ---------- scoring ----------
  const titleScore = title => LensArabic.scoreTitle(title, media?.metadata?.tags || []);
  function fieldGrade(kind) {
    const value = fieldText(fields?.[kind]);
    if (!value || !media) return null;
    const checks = kind === 'title'
      ? [value.length >= 35 && value.length <= 70, !/!!|\?\?/.test(value)]
      : [value.length >= 100 && value.length <= 5000, value.includes('\n')];
    return Math.round(100 * checks.filter(Boolean).length / checks.length);
  }

  // Plain Arabic reason for each stage that can fail.
  function explain(response) {
    const detail = response.detail ? ' (' + response.detail.replace(/\s+/g, ' ').slice(0, 90) + ')' : '';
    switch (response.reason) {
      case 'no-audio': return 'ما قدرناش نقرأ صوت الفيديو من المتصفح. جرّب ملف MP4 من «اختر فيديو من جهازي».';
      case 'silent': return 'الصوت في الفيديو صامت أو خفيف جدًا.';
      case 'model-load': return 'تعذّر تحميل موديل فهم الكلام، تأكد من الإنترنت وحاول تاني' + detail + '.';
      case 'transcribe': return 'حصل خطأ أثناء فهم الكلام' + detail + '.';
      case 'worker': return 'تعذّر تشغيل موديل فهم الكلام' + detail + '.';
      case 'no-arabic': return 'سمعنا صوت لكن مش كلام عربي واضح، فمفيش اقتراحات.';
      case 'short': return 'سمعنا كلام قليل جدًا، فالاقتراحات ممكن تكون ناقصة.';
      default: return 'ما لقيناش كلام عربي واضح في الفيديو.';
    }
  }

  // ---------- analysis ----------
  async function remember(file, manual = false) {
    if (!isVideo(file) || file === latestFile) return;
    latestFile = file;
    analysis?.abort();
    busy = false;
    media = null;
    renderKey = null;
    phase = 'تم اختيار الفيديو. جارٍ التحليل…';
    schedule();
    if (fields) void analyze();
    if (manual) say('تم اختيار الفيديو.');
  }
  // Capture a file picked in Studio's own uploader before YouTube swaps the input.
  document.addEventListener('change', event => {
    const input = event.composedPath().find(node => node.matches?.('input[type="file"]'));
    if (input) void remember(input.files?.[0]);
  }, true);
  document.addEventListener('drop', event => void remember([...event.dataTransfer.files].find(isVideo)), true);

  function clean(result) {
    const clip = (value, max) => typeof value === 'string' ? LensWriting.limit(value.trim(), max) : '';
    const titles = [...new Set((Array.isArray(result?.titles) ? result.titles : []).map(t => clip(t, 100)).filter(Boolean))].slice(0, 3);
    const tags = [...new Set((Array.isArray(result?.tags) ? result.tags : []).map(t => clip(t, 65).replace(/[#،,]/g, '').trim()).filter(Boolean))].slice(0, 12);
    const hashtags = (Array.isArray(result?.hashtags) ? result.hashtags : []).slice(0, 3);
    const description = clip(result?.description, 4700);
    const topic = clip(result?.topic, 130);
    return topic && titles.length && description ? { topic, titles, tags, hashtags, description } : null;
  }

  async function analyze() {
    if (!latestFile || !fields || busy) return;
    if (cache.has(latestFile)) {
      const saved = cache.get(latestFile);
      media = saved.media;
      phase = saved.phase;
      render(true);
      return;
    }
    busy = true;
    analysis?.abort();
    const controller = new AbortController();
    analysis = controller;
    const file = latestFile;
    const { signal } = controller;
    let problem = 'تعذّر الاتصال بمكوّن التحليل. حدّث صفحة Studio بعد إعادة تحميل الإضافة.';
    phase = 'جارٍ سماع الفيديو وقراءة الكلام العربي… أول مرة قد تستغرق دقيقة لتحميل النموذج.';
    render(true);
    await new Promise(resolve => setTimeout(resolve, 60));
    try {
      if (!await chrome.runtime.sendMessage({ type: 'lens:prepare' })) throw Error();
      problem = 'تعذّر استخراج صورة من الفيديو. جرّب «اختر فيديو من جهازي».';
      const samples = await LensCapture.sample(file, signal, false);
      signal.throwIfAborted();
      problem = 'تعذّر قراءة الصوت من الملف. جرّب ملف MP4 أو «اختر فيديو من جهازي».';
      const speech = await LensCapture.speechChunks(file, signal);
      signal.throwIfAborted();
      const hints = [fieldText(fields.title), fieldText(fields.description)].filter(Boolean).join('\n').slice(0, 1800);
      const response = await withTimeout(chrome.runtime.sendMessage({
        type: 'lens:analyze', frames: samples.frames, speech: speech?.chunks || [], hints
      }), 240000);
      signal.throwIfAborted();
      if (response?.state === 'uncertain') {
        media = null;
        phase = explain(response);
        return;
      }
      const metadata = clean(response?.result);
      if (response?.state !== 'ok' || !metadata) throw Error();
      media = { metadata };
      cache.set(file, { media, phase: '' });
      phase = response.source === 'speech'
        ? 'تم فهم الفيديو من كلامه العربي.'
        : 'تم فهم الفيديو من النص الظاهر على الشاشة.';
    } catch {
      if (!signal.aborted) phase = problem;
    } finally {
      if (analysis === controller && !signal.aborted) {
        busy = false;
        const entry = cache.get(file);
        if (entry) entry.phase = phase;
        render(true);
      }
    }
  }

  // ---------- rendering ----------
  function renderTabs() {
    for (const [key, b] of Object.entries(tabButtons)) {
      b.setAttribute('aria-selected', String(key === tab));
      b.classList.toggle('on', key === tab);
    }
  }

  function renderContent() {
    content.replaceChildren();
    const metadata = media?.metadata;
    if (!metadata) return;
    if (tab === 'title') {
      const list = make('ul', '', 'list');
      for (const title of metadata.titles) {
        const li = make('li', '', 'item');
        const text = make('div');
        text.append(make('span', title, 'line'), make('small', 'تقييم SEO ' + titleScore(title) + '/100', 'muted'));
        const row = make('div', '', 'row');
        const use = make('button', 'إدراج', 'primary');
        use.type = 'button';
        use.addEventListener('click', () => insert('title', title));
        const cp = make('button', 'نسخ');
        cp.type = 'button';
        cp.addEventListener('click', () => void copy(title));
        row.append(use, cp);
        li.append(text, row);
        list.append(li);
      }
      content.append(list);
      const grade = fieldGrade('title');
      if (grade !== null) content.append(make('small', 'تقييم خانة العنوان الحالية: ' + grade + '%', 'muted'));
    } else if (tab === 'description') {
      const text = make('p', metadata.description, 'excerpt');
      text.dir = 'auto';
      const row = make('div', '', 'row');
      const use = make('button', 'إدراج الوصف', 'primary');
      use.type = 'button';
      use.addEventListener('click', () => insert('description', metadata.description));
      const cp = make('button', 'نسخ');
      cp.type = 'button';
      cp.addEventListener('click', () => void copy(metadata.description));
      row.append(use, cp);
      content.append(text, row);
    } else {
      const chips = make('div', '', 'chips');
      for (const tag of metadata.tags) chips.append(make('span', tag, 'chip'));
      const row = make('div', '', 'row');
      const cpTags = make('button', 'نسخ الكلمات المفتاحية', 'primary');
      cpTags.type = 'button';
      cpTags.addEventListener('click', () => void copy(metadata.tags.join('، ')));
      const cpHash = make('button', 'نسخ الهاشتاجات');
      cpHash.type = 'button';
      cpHash.addEventListener('click', () => void copy(metadata.hashtags.join(' ')));
      row.append(cpTags, cpHash);
      content.append(chips, row, make('small', 'حجم البحث على يوتيوب: غير متاح (لا يوجد مصدر بيانات).', 'muted'));
    }
  }

  function render(force = false) {
    if (!fields) { show(false); return; }
    show(true);
    applyFold();
    const metadata = media?.metadata;
    barGrade.textContent = metadata ? 'جاهز · ' + metadata.titles.length + ' عناوين' : (busy ? 'جارٍ التحليل…' : '');
    const key = JSON.stringify([phase, busy, Boolean(latestFile), tab, folded, metadata, report]);
    if (!force && key === renderKey) return;
    renderKey = key;
    phaseLine.textContent = latestFile ? phase : 'اختر الفيديو للتحليل: من خانة الرفع في Studio أو من الزرار ده.';
    retry.disabled = !latestFile || busy;
    retry.textContent = busy ? 'جارٍ التحليل…' : 'حلّل الفيديو';
    renderTabs();
    body.hidden = folded;
    if (!folded) renderContent();
    reportLine.textContent = report;
  }

  // ---------- keep in sync with Studio ----------
  function sync() {
    const title = targetFor('title');
    const description = targetFor('description');
    if (!title && !description) {
      if (fields) {
        analysis?.abort();
        busy = false;
        fields = null;
        latestFile = null;
        media = null;
        renderKey = null;
      }
      show(false);
      return;
    }
    if (url !== location.pathname) {
      analysis?.abort();
      busy = false;
      latestFile = null;
      media = null;
      url = location.pathname;
    }
    const next = { title, description };
    const first = !fields;
    fields = next;
    if (!latestFile) {
      const selected = [...document.querySelectorAll('input[type="file"]')]
        .flatMap(input => [...(input.files || [])]).find(isVideo);
      if (selected) latestFile = selected;
    }
    render();
    if (first && latestFile && !busy) void analyze();
  }

  function schedule() {
    if (!document.documentElement || scheduled) return;
    scheduled = setTimeout(() => { scheduled = null; sync(); }, 350);
  }

  // Ignore changes inside our own panel, so the observer never feeds itself.
  new MutationObserver(records => {
    if (records.every(record => host.contains(record.target))) return;
    schedule();
  }).observe(document.documentElement, {
    childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open', 'aria-hidden', 'style']
  });
  document.addEventListener('input', schedule);
  document.addEventListener('yt-navigate-finish', schedule);
  applyFold();
  schedule();
})();
