(() => {
  const selectors = {
    title: '#title-textarea #textbox, #title-textarea[contenteditable], #title-textarea textarea, textarea[name="title"]',
    description: '#description-textarea #textbox, #description-textarea[contenteditable], #description-textarea textarea, textarea[name="description"]',
    tags: '#tags-container input, #tags-input input, #tags-input[role="textbox"], #tags-container [contenteditable="true"], input[name="tags"]'
  };
  let fields;
  let panels = {};
  let latestFile = null;
  let media = null;
  let analysis;
  let busy = false;
  let scheduled;
  let pickedForNext = false;
  let manuallySelected = false;
  let phase = 'اختر ملف الفيديو في Studio ليبدأ التحليل.';
  let result;
  let renderKey;
  let url = location.pathname;

  function isVideo(file) {
    return file && (file.type.startsWith('video/') || /\.(mp4|mov|webm|mkv|avi|m4v|mpeg|mpg|wmv|3gp)$/i.test(file.name));
  }

  function remember(file, manual = false) {
    if (!isVideo(file) || file === latestFile) return;
    latestFile = file;
    manuallySelected = manual;
    pickedForNext = !manual;
    analysis?.abort();
    busy = false;
    media = null;
    renderKey = null;
    schedule();
    if (fields) void analyze();
  }
  // Capture in the main document before YouTube replaces the uploader input.
  document.addEventListener('change', event => {
    const input = event.composedPath().find(node => node.matches?.('input[type="file"]'));
    if (input) remember(input.files?.[0]);
  }, true);
  document.addEventListener('drop', event => remember([...event.dataTransfer.files].find(isVideo)), true);

  function visible(element) { return Boolean(element?.getClientRects().length && element.checkVisibility()); }
  const fieldText = element => (element?.value ?? element?.innerText ?? '').trim();
  const element = (name, text, className) => {
    const item = document.createElement(name);
    if (text) item.textContent = text;
    if (className) item.className = className;
    return item;
  };
  function button(text, action, className) {
    const item = element('button', text, className);
    item.type = 'button';
    item.addEventListener('click', action);
    return item;
  }

  // Resolve each Studio field inside its own container, never by a loose selector.
  function targetFor(kind) {
    const container = document.querySelector(kind === 'title' ? '#title-textarea' : '#description-textarea');
    if (!container) return null;
    return [...container.querySelectorAll('#textbox, textarea, [contenteditable="true"]')].findLast(visible) || null;
  }

  function edit(kind, value, report) {
    const field = targetFor(kind);
    const label = kind === 'title' ? 'العنوان' : 'الوصف';
    if (!field) {
      report.textContent = 'افتح خانة ' + label + ' في Studio ثم اضغط الزر مرة أخرى.';
      return;
    }
    if (kind === 'title' && field.closest('#description-textarea')) {
      report.textContent = 'تعذّر تحديد خانة العنوان. تم نسخ النص، الصقه في خانة العنوان.';
      void copy(value, report);
      return;
    }
    if (!value.trim()) return;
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
    const normalize = input => input.replace(/\s+/g, ' ').trim();
    if (normalize(fieldText(targetFor(kind) || field)) === normalize(value)) {
      report.textContent = 'تم الإدراج في خانة ' + label + ' في Studio.';
    } else void copy(value, report);
    schedule();
  }

  async function copy(value, report) {
    try {
      await navigator.clipboard.writeText(value);
      report.textContent = 'تم النسخ.';
    } catch {
      report.textContent = 'تعذّر الوصول إلى الحافظة.';
    }
  }

  function score(kind, value, topic) {
    if (!value) return null;
    const keyTerms = (topic?.toLowerCase().match(/[\p{L}\p{M}]{4,}/gu) || []).slice(0, 8);
    const relevant = keyTerms.length ? keyTerms.some(word => value.toLowerCase().includes(word)) : null;
    const checks = {
      title: [value.length >= 25 && value.length <= 75, !/!!|\?\?|FREE MONEY/i.test(value), relevant],
      description: [value.length >= 100 && value.length <= 5000, value.includes('\n'), relevant],
      tags: [value.length <= 500, value.split(',').filter(Boolean).length >= 3, relevant]
    }[kind].filter(check => check !== null);
    return Math.round(100 * checks.filter(Boolean).length / checks.length);
  }

  function titleScore(title) {
    const words = title.trim().split(/\s+/);
    const length = Math.max(0, 1 - Math.max(0, 25-title.length, title.length-75)/40);
    const distinct = new Set(words).size / words.length;
    const punctuation = !/[!?؟!]{2,}|(.)\1{4}/u.test(title);
    return Math.round(50*length + 30*distinct + 20*Number(punctuation));
  }

  function mount(kind, anchor) {
    if (panels[kind] && panels[kind].anchor === anchor && panels[kind].host.isConnected) return;
    panels[kind]?.host.remove();
    delete panels[kind];
    if (!anchor) return;
    const host = element('div');
    host.dataset.channelLens = kind;
    const root = host.attachShadow({ mode: 'open' });
    for (const name of ['ui.css', 'studio.css']) {
      const link = element('link');
      link.rel = 'stylesheet';
      link.href = chrome.runtime.getURL(name);
      root.append(link);
    }
    const box = element('section', '', 'box');
    box.dir = 'rtl';
    box.lang = 'ar';
    const header = element('header');
    header.append(element('strong', { title: 'العنوان المقترح', description: 'الوصف المقترح', tags: 'الكلمات المفتاحية والهاشتاجات', toolbar: 'تحليل الفيديو' }[kind]));
    const grade = element('small', '', 'muted');
    header.append(grade);
    const body = element('div');
    const report = element('p', '', 'status');
    report.setAttribute('role', 'status');
    box.append(header, body, report);
    root.append(box);
    anchor.after(host);
    panels[kind] = { anchor, host, body, grade, report };
    renderKey = null;
  }

  function render() {
    const currentTitle = fieldText(fields.title);
    const currentDescription = fieldText(fields.description);
    result = media?.metadata;
    const currentTags = [...fields.tagAnchor?.querySelectorAll('ytcp-chip, tp-yt-paper-chip, #chip-text') || []]
      .filter(item => !item.parentElement.closest('ytcp-chip, tp-yt-paper-chip')).map(fieldText).filter(Boolean).join(', ');
    for (const [kind, current] of Object.entries({ title: currentTitle, description: currentDescription, tags: currentTags })) {
      if (panels[kind]) panels[kind].host.hidden = !['title', 'toolbar'].includes(kind) && !result;
      const grade = panels[kind]?.grade;
      if (!grade) continue;
      const number = score(kind, current, media?.metadata.topic);
      grade.hidden = !result;
      grade.textContent = number === null ? 'تقييم الحقل —' : 'تقييم الحقل ' + number + '%';
      grade.title = 'تقييم تحريري محلي للطول والتنظيم والصلة بالموضوع. لا يقيس الترتيب أو حجم البحث.';
    }
    const key = JSON.stringify([result, phase, busy]);
    if (key === renderKey) return;
    renderKey = key;
    const titles = panels.title;
    if (titles) {
      const list = element('ul');
      for (const title of result?.titles || []) {
        const row = element('li');
        const label = element('div');
        label.append(element('span', title), element('small', 'تقييم SEO ' + LensArabic.scoreTitle(title, result?.tags || []) + '/100', 'muted'));
        const audience = result.audiences?.[result.titles.indexOf(title)];
        if (audience) label.append(element('small', 'الجمهور المستهدف: ' + audience, 'muted'));
        row.append(label, button('استخدم', () => edit('title', title, titles.report)));
        list.append(row);
      }
      const toolbar = panels.toolbar;
      if (toolbar) {
        const state = element('small', phase, 'muted');
        const tools = element('div', '', 'actions');
      const picker = element('input');
      picker.type = 'file';
      picker.accept = 'video/*,.mkv,.avi';
      picker.hidden = true;
      picker.addEventListener('change', () => remember(picker.files?.[0], true));
      const retry = button('حلّل الفيديو', () => void analyze(), 'primary');
      retry.disabled = !latestFile || busy;
        tools.append(retry, button('اختر ملفًا للتحليل', () => picker.click()), picker);
        toolbar.body.replaceChildren(state, tools);
      }
      titles.body.replaceChildren(list);

    }
    const description = panels.description;
    if (description) {
      description.body.replaceChildren();
      if (result) {
        const full = element('p', result.description, 'excerpt');
        full.dir = 'auto';
        const toggle = button('▾', () => {
          const expanded = full.classList.toggle('expanded');
          toggle.textContent = expanded ? '▴' : '▾';
          toggle.setAttribute('aria-expanded', String(expanded));
        });
        toggle.setAttribute('aria-label', 'توسيع أو طي الوصف');
        toggle.setAttribute('aria-expanded', 'false');
        const add = button('＋', () => edit('description', result.description, description.report), 'primary');
        add.setAttribute('aria-label', 'استخدم الوصف');
        const line = element('div', '', 'description-line');
        line.append(full, toggle, add);
        description.body.append(line);
      }
    }
    const tags = panels.tags;
    if (tags) {
      const chips = element('div', '', 'tags');
      for (const tag of result?.tags || []) chips.append(element('span', tag, 'tag'));
      const actions = element('div', '', 'actions');
      if (result?.tags.length) actions.append(button('نسخ الكلمات المفتاحية', () => copy(result.tags.join(', '), tags.report)));
      if (result?.hashtags.length) actions.append(button('نسخ الهاشتاغات', () => copy(result.hashtags.join(' '), tags.report)));
      tags.body.replaceChildren(chips, actions, element('small', 'حجم البحث على يوتيوب — غير متاح', 'muted'));
    }
  }

  function clean(result) {
    const clip = (value, max) => typeof value === 'string' ? LensWriting.limit(value.trim(), max) : '';
    const topic = clip(result?.topic, 130);
    const titles = [...new Set((Array.isArray(result?.titles) ? result.titles : []).map(title => clip(title, 100)).filter(Boolean))].slice(0, 3);
    const tags = [...new Set((Array.isArray(result?.tags) ? result.tags : []).map(tag => clip(tag, 65).replace(/[#،,]/g, '').trim()).filter(Boolean))].slice(0, 12);
    const hashtags = (Array.isArray(result?.hashtags) ? result.hashtags : []).slice(0, 3);
    const description = clip(result?.description, 4700);
    return topic && titles.length && description ? { topic, titles, audiences: [], tags, hashtags, description } : null;
  }

  function withTimeout(promise, ms) {
    let timer;
    return Promise.race([
      promise,
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), ms); })
    ]).finally(() => clearTimeout(timer));
  }

  async function analyze() {
    if (!latestFile || !fields || busy) return;
    busy = true;
    analysis?.abort();
    const controller = new AbortController();
    analysis = controller;
    const file = latestFile;
    const { signal } = controller;
    let problem = 'تعذّر الاتصال بمكوّن التحليل. حدّث صفحة Studio بعد إعادة تحميل الإضافة.';
    try {
      if (!await chrome.runtime.sendMessage({ type: 'lens:prepare' })) throw Error();
      phase = 'جارٍ سماع الفيديو وقراءة الكلام العربي… أول مرة قد تستغرق دقيقة لتحميل النموذج.';
      render();
      problem = 'تعذّر استخراج صورة من الفيديو. اختر الملف الأصلي من خيارات التحليل.';
      const samples = await LensCapture.sample(file, signal, false);
      signal.throwIfAborted();
      problem = 'تعذّر قراءة الصوت من الملف. جرّب ملف MP4 أو اختر الملف من خيارات التحليل.';
      const speech = await LensCapture.speechChunks(file, signal);
      signal.throwIfAborted();
      problem = 'تمت قراءة الفيديو، لكن التحليل لم يكتمل. أعد المحاولة بعد دقيقة.';
      const hints = [fieldText(fields.title), fieldText(fields.description)].filter(Boolean).join('\n').slice(0, 1800);
      const response = await withTimeout(chrome.runtime.sendMessage({
        type: 'lens:analyze', frames: samples.frames, speech: speech?.chunks || [], hints
      }), 240000);
      signal.throwIfAborted();
      if (response?.state === 'uncertain') {
        media = null;
        phase = response.reason === 'short-speech'
          ? 'سمعنا كلام قليل جدًا في الفيديو، فالاقتراحات ممكن تكون ناقصة.'
          : 'ما لقيناش كلام عربي واضح في الفيديو. تأكد إن الصوت شغال وجرّب تاني.';
        return;
      }
      const metadata = clean(response?.result);
      if (response?.state !== 'ok' || !metadata) throw Error();
      media = { metadata };
      phase = response.source === 'speech'
        ? 'تم فهم الفيديو من كلامه العربي' + (response.framesUsed ? ' ومن لقطاته.' : '.')
        : 'تم فهم الفيديو من النص الظاهر على الشاشة.';
    } catch {
      if (!signal.aborted) phase = problem + ' (إذا تكرر الخطأ، حدّث صفحة Studio.)';
    } finally {
      if (analysis === controller && !signal.aborted) {
        busy = false;
        if (fields) render();
      }
    }
  }

  function sync() {
    const title = targetFor('title');
    const description = targetFor('description');
    const scope = (title || description)?.closest('ytcp-uploads-dialog, dialog[open], [role="dialog"], ytcp-video-metadata-editor, ytcp-video-details') || document;
    if (!title || !description) {
      if (fields) {
        analysis?.abort();
        busy = false;
        fields = null;
        latestFile = null;
        pickedForNext = false;
    media = null;
        renderKey = null;
        for (const panel of Object.values(panels)) panel.host.remove();
        panels = {};
      }
      return;
    }
    const tags = [...scope.querySelectorAll(selectors.tags)].findLast(visible);
    const tagAnchor = tags?.closest('#tags-container, ytcp-form-tags, ytcp-free-text-chip-bar, #tags-input') || tags?.parentElement;
    const reset = !fields || url !== location.pathname || fields.scope !== scope;
    if (reset) {
      analysis?.abort();
      busy = false;
      if (!pickedForNext && fields && !manuallySelected) latestFile = null;
      pickedForNext = false;
      manuallySelected = false;
    media = null;
        phase = latestFile ? 'جارٍ إعداد التحليل المحلي…' : 'اختر ملف الفيديو للتحليل.';
      url = location.pathname;
    }
    if (!latestFile) {
      const inputs = [...scope.querySelectorAll('input[type="file"]')];
      const selected = inputs.flatMap(input => [...(input.files || [])]).find(isVideo);
      if (selected) latestFile = selected;
    }
    fields = { title, description, tags, scope, tagAnchor };
    mount('title', title.closest('#title-textarea') || title);
    mount('toolbar', panels.title?.host);
    mount('description', description.closest('#description-textarea') || description);
    mount('tags', tagAnchor);
    render();
    if (reset && latestFile) void analyze();
  }

  function schedule() {
    if (!document.body || scheduled) return;
    scheduled = setTimeout(() => { scheduled = null; sync(); }, 180);
  }
  function start() {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true,
      attributes: true, attributeFilter: ['hidden', 'open', 'aria-hidden', 'style'] });
    schedule();
  }
  document.addEventListener('input', schedule);
  document.addEventListener('yt-navigate-finish', schedule);
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
