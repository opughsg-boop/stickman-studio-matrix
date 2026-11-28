globalThis.LensWriting = (() => {
  const stop = new Set(('من في الى إلى عن على مع هذا هذه ذلك التي الذي كيف شرح فيديو جديد لكل ' +
    'the a an and or to of in for with this that how video new mp4 mov webm final edit').split(' '));
  const formats = /\.(mp4|mov|webm|mkv|avi|m4v|mpeg|mpg|wmv|3gp)$/i;
  const normalize = text => text.trim().replace(/\s+/g, ' ');
  const limit = (text, max) => {
    if (text.length <= max) return text;
    const slice = text.slice(0, max - 1).replace(/[\uD800-\uDBFF]$/, '');
    const boundary = slice.lastIndexOf(' ');
    return (boundary > max * 0.7 ? slice.slice(0, boundary) : slice).trim() + '…';
  };
  function fromFilename(value) {
    const cleaned = normalize(value.replace(formats, '').replace(/[_]+|(?<=\s)-(?!\S)/g, ' ')
      .replace(/^(?:VID|DSC|IMG|MOV)\s*[- ]?\d[\d -]*$/i, '')
      .replace(/(?:\s|^)(?:final|export|render|draft|v\d+|\d{3,4}p|4k|\d+fps)(?=\s|$)/gi, ' ')
    );
    return /\p{L}/u.test(cleaned) ? cleaned : '';
  }
  function suggest({ title, description, brief, filename }) {
    const cleaned = fromFilename(filename);
    const userTitle = title && (!cleaned || fromFilename(title) !== cleaned) ? normalize(title) : '';
    const firstLine = value => normalize(value.split(/\r?\n/, 1)[0]);
    const topic = limit(fromFilename(userTitle) || cleaned || firstLine(brief) || firstLine(description), 78);
    if (!topic) return null;
    const ar = /\p{Script=Arabic}/u.test(topic);
    const detail = brief.trim() || description.trim();
    const isTutorial = /(?:^|\s)(كيف|طريقة|شرح|تعلم|دليل|كورس|خطوات|تعليم|how to|tutorial|guide|learn|course)(?=\s|$)/i.test(topic + ' ' + detail);
    const isReview = /(?:^|\s)(مراجعة|تقييم|تجربة|review|hands-on)(?=\s|$)/i.test(topic + ' ' + detail);
    const endings = ar
      ? (isTutorial ? ['شرح خطوة بخطوة', 'ابدأ من هنا'] : isReview ? ['التفاصيل التي تهمك', 'نظرة أقرب'] : ['أبرز التفاصيل', 'نظرة أقرب'])
      : (isTutorial ? ['Step-by-step walkthrough', 'Getting started'] : isReview ? ['What to know', 'A closer look'] : ['The highlights', 'A closer look']);
    const titles = [topic, ...endings.map(ending => limit(topic + ' | ' + ending, 100))];
    const seen = new Set();
    const tags = [];
    function addTag(raw) {
      const word = raw.trim().replace(/#/g, '');
      const key = word.toLowerCase().normalize('NFKC');
      if (!word || word.length > 70 || seen.has(key)) return;
      seen.add(key);
      tags.push(word);
    }
    addTag(topic);
    for (const match of detail.matchAll(/#([\p{L}\p{N}_]+)/gu)) addTag(match[1]);
    const tokens = (topic + ' ' + detail).match(/[\p{L}\p{M}\p{N}]+/gu) || [];
    for (const word of tokens) {
      if (tags.length >= 10) break;
      if (word.length > 2 && /\p{L}/u.test(word) && !stop.has(word.toLowerCase())) addTag(word);
    }
    const hashtags = [...new Set(tags.slice(0, 3).map(tag => '#' + tag.replace(/[^\p{L}\p{M}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '')))]
      .filter(tag => tag.length > 1 && tag.length <= 65 && /\p{L}/u.test(tag));
    const intro = ar
      ? (isReview ? 'في الفيديو ده بنلقي نظرة على ' : 'في الفيديو ده بنتكلم عن ') + topic + '.'
      : (isReview ? 'In this video, we take a closer look at ' : 'In this video, we cover ') + topic + '.';
    const sections = [intro, detail, ar ? 'شارك رأيك أو سؤالك في التعليقات.' : 'Share your thoughts or questions in the comments.', hashtags.join(' ')];
    return { titles, description: limit(sections.filter(Boolean).join('\n\n'), 5000), tags, hashtags, topic };
  }
  return { suggest, fromFilename, limit };
})();
