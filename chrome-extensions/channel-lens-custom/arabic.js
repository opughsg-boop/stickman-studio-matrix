// Arabic (Egyptian-friendly) text engine: keywords, titles, tags, hashtags and description from a transcript.
globalThis.LensArabic = (() => {
  const STOP = new Set(`
    في من على الى إلى عن مع هذا هذه ده دي دا ديه دول ذلك تلك التي اللي الذي الذين ان أن إن
    انا أنا انت انتي انتو احنا انتم هم هو هي كان كانت يكون تكون قد لقد او أو و ثم لو اذا إذا لما لكن
    لان لأن عشان علشان كده كدا بس بقى بقي يعني ايه إيه ازاي إزاي فين امتى ليه مين كل كله كلها كلهم
    حاجه حاجة حاجات دلوقتي دلوقت النهارده النهاردة اليوم ممكن لازم مش مو ما لا لم لن كمان برضه برضو
    جدا خالص اوي أوي بتاع بتاعه بتاعت ياخي يا ياه طب طيب يلا اه ايوه ايوة ازيك شو فيه فيها معاك
    معانا عليه عليها منه منها له لها لك لي بيه بيها عندي عندنا معايا تحت فوق قدام ورا والا ولا
    وبعدين بعد قبل هنا هناك واحد واحده ناس الناس بص خلاص مرة مرات يوم ايام سنة
    the a an and or to of in for with this that is are it be on at as by
  `.split(/\s+/).filter(Boolean));
  const TUTORIAL = /(?:^|\s)(ازاي|إزاي|طريقه|طريقة|خطوات|شرح|اعمل|تعلم|دليل|نصايح|نصائح|اعرف)(?=\s|$)/u;
  const EGYPTIAN = /(?:^|\s)(ده|دي|دا|ازاي|إزاي|عشان|كده|بتاع|دلوقتي|مش|بتاعت)(?=\s|$)/u;

  const hasArabic = text => /\p{Script=Arabic}/u.test(text || '');
  const key = word => word.normalize('NFKD').replace(/\p{M}/gu, '').replace(/ـ/g, '')
    .toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  const clean = text => text.replace(/\s+/g, ' ').trim();
  const limit = (text, max) => {
    if (text.length <= max) return text;
    const cut = text.slice(0, max - 1);
    const space = cut.lastIndexOf(' ');
    return (space > max * 0.6 ? cut.slice(0, space) : cut).trim() + '…';
  };
  const isContent = word => word.length >= 3 && !STOP.has(key(word)) && !/^\d+$/.test(word) && /\p{L}/u.test(word);

  function analyze(text) {
    const sentences = text.split(/[.!?؟،؛\n]+/u).map(clean).filter(Boolean);
    const count = new Map();
    const shown = new Map();
    const phrase = new Map();
    const words = [];
    for (const sentence of sentences) {
      const row = sentence.match(/\p{L}[\p{L}\p{M}]*/gu) || [];
      row.forEach((word, index) => {
        if (!isContent(word)) return;
        const k = key(word);
        count.set(k, (count.get(k) || 0) + 1);
        if (!shown.has(k)) shown.set(k, word.replace(/\p{M}/gu, ''));
        const next = row[index + 1];
        if (next && isContent(next)) {
          const pair = k + ' ' + key(next);
          phrase.set(pair, (phrase.get(pair) || 0) + 1);
          if (!shown.has(pair)) shown.set(pair, word.replace(/\p{M}/gu, '') + ' ' + next.replace(/\p{M}/gu, ''));
        }
        words.push(k);
      });
    }
    const ranked = [
      ...[...phrase].filter(([, n]) => n >= 2).map(([k, n]) => [k, n * 2 + 1]),
      ...[...count].filter(([, n]) => n >= 2).map(([k, n]) => [k, n])
    ].sort((a, b) => b[1] - a[1]);
    const chosen = [];
    for (const [k] of ranked) {
      if (chosen.some(c => c.includes(k) || k.includes(c))) continue;
      chosen.push(k);
      if (chosen.length >= 12) break;
    }
    const keywords = chosen.map(k => shown.get(k)).filter(Boolean);
    return { sentences, keywords, count: words.length, wordCount: words.length, unique: count.size, phrase, shown };
  }

  function scoreTitle(title, keywords = []) {
    const length = title.length;
    const lengthScore = length >= 35 && length <= 70 ? 40 : length >= 25 && length <= 85 ? 22 : 8;
    const head = clean(title).split(' ').slice(0, 4).map(key).join(' ');
    const early = keywords.slice(0, 3).some(k => head.includes(key(k).split(' ')[0]));
    const secondary = keywords.slice(1, 6).some(k => title.includes(k.split(' ')[0]));
    const clickbait = /!{2,}|\?{2,}|؟{2,}|[A-Z]{6,}/.test(title);
    return Math.min(100, (lengthScore) + (early ? 30 : 0) + (secondary ? 15 : 0) + (clickbait ? 0 : 15));
  }

  function build({ transcript = '', onScreen = [] }) {
    const spoken = clean(transcript);
    const screen = onScreen.map(clean).filter(line => hasArabic(line) && line.length >= 4);
    const text = [spoken, ...screen].filter(Boolean).join('. ');
    if (!text || !hasArabic(text)) return null;
    const info = analyze(text);
    if (info.wordCount < 6 || info.keywords.length < 2) return null;
    const tutorial = TUTORIAL.test(text);
    const dialect = EGYPTIAN.test(text);
    const keywords = [...info.keywords];
    const top = keywords[0];
    const second = keywords[1];
    const third = keywords[2];
    const subject = [...info.phrase].sort((a, b) => b[1] - a[1]).map(([k]) => info.shown.get(k)).find(Boolean) || top;
    const short = limit(subject, 40);
    const rest = keywords.filter(k => !subject.includes(k) && !k.includes(short));
    const [alt1, alt2] = rest;
    const titleCandidates = tutorial
      ? [`ازاي ${short}؟ شرح خطوة بخطوة`, `${short}: كل اللي لازم تعرفه`, alt1 ? `${short} للمبتدئين | ${alt1}` : `${short} للمبتدئين`]
      : [`${short}: كل اللي لازم تعرفه`, alt1 ? `${short} | ${alt1}` : `${short} بالتفصيل`, alt2 ? `${short} بالتفصيل | ${alt2}` : `${short} خطوة بخطوة`];
    const titles = [...new Set(titleCandidates.map(t => limit(clean(t).replace(/\s+\?/g, '؟'), 70)))].filter(t => t.length >= 12);
    const scored = titles.map(title => ({ title, score: scoreTitle(title, keywords) })).sort((a, b) => b.score - a.score);
    const tags = [...new Set([subject, ...keywords, ...(dialect && /مصر|مصري/u.test(text) ? ['مصر'] : [])])].slice(0, 12);
    const hashtags = [...new Set(keywords.slice(0, 3).map(k => '#' + k.replace(/\s+/g, '_')))];
    const quote = limit(info.sentences.slice(0, 3).join('. '), 420);
    const description = [
      `في الفيديو ده هنتكلم عن ${subject}.`,
      quote && quote + '.',
      `لو الفيديو عجبك اعمل لايك واشترك في القناة، واكتب رأيك أو سؤالك في التعليقات.`,
      `الكلمات المفتاحية: ${tags.join('، ')}`,
      hashtags.join(' ')
    ].filter(Boolean).join('\n\n');
    return {
      topic: subject,
      titles: scored.map(item => item.title),
      titleScores: scored.map(item => item.score),
      audiences: [],
      tags,
      hashtags,
      description
    };
  }

  return { build, analyze, scoreTitle, hasArabic };
})();
