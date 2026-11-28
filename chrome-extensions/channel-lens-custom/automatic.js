globalThis.LensAutomatic = (() => {
  function blob(url) {
    const [type, data] = url.split(',');
    return new Blob([Uint8Array.from(atob(data), byte => byte.charCodeAt(0))],
      {type:type.slice(5).split(';')[0]});
  }
  async function infer(data) {
    const worker = new Worker(chrome.runtime.getURL('neural/infer.js'), {type:'module'});
    let timer;
    try {
      return await new Promise(resolve => {
        timer = setTimeout(()=>resolve(''), 180000);
        worker.onmessage = event => resolve(event.data.text || '');
        worker.onerror = () => resolve('');
        worker.postMessage(data);
      });
    } finally {clearTimeout(timer);worker.terminate();}
  }
  async function speech(audio) {
    if (!audio) return '';
    try {
      const ctx = new OfflineAudioContext(1,1,16000);
      const decoded = await ctx.decodeAudioData(await blob(audio).arrayBuffer());
      const pcm = decoded.getChannelData(0);
      let energy = 0;
      for (const value of pcm) energy += value*value;
      if (Math.sqrt(energy/pcm.length)<0.004) return '';
      const text = await infer({pcm});
      if ((text.match(/\p{L}+/gu)||[]).length < 4 || /^\s*[[(]/.test(text)) return '';
      return text;
    } catch {return '';}
  }
  async function caption(frame) {
    try {return await infer({image:blob(frame)});} catch {return '';}
  }
  function fromText(text, source) {
    const phrases = text.split(/[.!?؟،؛。\n]+/u).map(s=>s.trim()).filter(Boolean);
    const topic = phrases.find(s=>s.split(/\s+/).length>=3) || text;
    const result = LensWriting.suggest({title:topic,description:text,brief:'',filename:''});
    return result && {state:'ok',result,source,audio:source==='speech',arabic:/\p{Script=Arabic}/u.test(text)};
  }
  function groundedSpeech(transcript, visibleText) {
    const normalize = word => word.toLowerCase().normalize('NFKD')
      .replace(/\p{M}/gu,'').replace(/[أإآ]/g,'ا').replace(/^ال/u,'');
    const filler = new Set('انت انتم احنا هذا هذه هنا هناك عندنا عندكم يعني وينا اليوم الفيديو فيديو اللي على الى that this with have from today video'.split(' ').map(normalize));
    function tokens(text) {
      return (text.match(/\p{L}[\p{L}\p{M}]*/gu)||[]).map(normalize)
        .filter(word => word.length >= 3 && !filler.has(word));
    }
    if (!transcript || !visibleText) return null;
    const visible = new Set(tokens(visibleText));
    const segments = transcript.split(/[.!?؟،؛。\n]+/u).map(s=>s.trim()).filter(Boolean);
    let best;
    for (const sentence of segments) {
      const words = new Set(tokens(sentence));
      const matches = [...words].filter(word => visible.has(word));
      if (words.size < 5 || matches.length < 2 || sentence.length > 100) continue;
      if (!best || matches.length > best.matches.length) best = {sentence,matches};
    }
    if (!best) return null;
    const tags = best.matches.slice(0,8);
    const result = {topic:best.sentence,titles:[best.sentence],description:best.sentence,
      tags, hashtags:tags.slice(0,3).map(word=>'#'+word)};
    return {state:'ok',result,source:'corroborated',audio:true};
  }
  return {speech,caption,fromText,groundedSpeech};
})();
