globalThis.LensAutomatic = (() => {
  const ARABIC_WORDS = /\p{Script=Arabic}[\p{Script=Arabic}\p{M}]{1,}/gu;
  function decode(base64) {
    const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0));
    const samples = new Int16Array(bytes.buffer, 0, Math.floor(bytes.byteLength / 2));
    const pcm = new Float32Array(samples.length);
    let energy = 0;
    for (let i = 0; i < samples.length; i++) { pcm[i] = samples[i] / 32768; energy += pcm[i] * pcm[i]; }
    return {pcm, rms: Math.sqrt(energy / Math.max(1, pcm.length))};
  }
  // Transcribes Studio's speech chunks. Always returns {text, reason}; reason explains an empty result.
  async function speech(chunks) {
    if (!Array.isArray(chunks) || !chunks.length) return {text: '', reason: 'no-audio'};
    try {
      const audible = chunks.map(decode).filter(item => item.rms >= 0.004);
      if (!audible.length) return {text: '', reason: 'silent'};
      const result = await new Promise((resolve, reject) => {
        const worker = new Worker(chrome.runtime.getURL('neural/infer.js'), {type: 'module'});
        const timer = setTimeout(() => { worker.terminate(); reject(new Error('timeout')); }, 420000);
        worker.onmessage = event => { clearTimeout(timer); worker.terminate(); resolve(event.data); };
        worker.onerror = event => { clearTimeout(timer); worker.terminate(); reject(new Error('worker: ' + (event.message || 'error'))); };
        worker.postMessage({chunks: audible.map(item => item.pcm)});
      });
      if (result.error) return {text: '', reason: result.error, detail: result.detail || ''};
      const arabicWords = result.text.match(ARABIC_WORDS) || [];
      if (!arabicWords.length) return {text: '', reason: 'no-arabic'};
      if (arabicWords.length < 6) return {text: '', reason: 'short'};
      return {text: result.text, reason: 'ok'};
    } catch (error) {
      return {text: '', reason: 'worker', detail: String(error?.message || error).slice(0, 160)};
    }
  }
  return {speech};
})();
