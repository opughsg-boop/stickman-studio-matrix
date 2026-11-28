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
  // Transcribes the speech chunks sent by Studio. Returns Arabic text or ''.
  async function speech(chunks) {
    if (!Array.isArray(chunks) || !chunks.length) return '';
    try {
      const audible = chunks.map(decode).filter(item => item.rms >= 0.004);
      if (!audible.length) return '';
      const text = await new Promise((resolve, reject) => {
        const worker = new Worker(chrome.runtime.getURL('neural/infer.js'), {type: 'module'});
        const timer = setTimeout(() => { worker.terminate(); reject(new Error('timeout')); }, 300000);
        worker.onmessage = event => { clearTimeout(timer); worker.terminate(); resolve(event.data.text || ''); };
        worker.onerror = () => { clearTimeout(timer); worker.terminate(); reject(new Error('worker')); };
        worker.postMessage({chunks: audible.map(item => item.pcm)});
      });
      const arabicWords = text.match(ARABIC_WORDS) || [];
      // Whisper sometimes hallucinates on music or silence; keep only real Arabic speech.
      if (arabicWords.length < 6) return '';
      return text;
    } catch { return ''; }
  }
  return {speech};
})();
