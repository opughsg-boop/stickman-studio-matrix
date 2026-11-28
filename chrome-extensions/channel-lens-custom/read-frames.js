// Reads Arabic on-screen text (titles, labels, captions) from a few frames. Returns an array of lines.
globalThis.readFrameText = async function(frames) {
  const root = chrome.runtime.getURL('ocr/');
  let worker;
  try {
    worker = await Tesseract.createWorker(['ara'], 1, {
      workerBlobURL:false, workerPath:root+'worker.min.js', corePath:root+'core.wasm.js',
      langPath:root, cacheMethod:'none'
    });
    await worker.setParameters({tessedit_pageseg_mode:'11'});
    const lines = [];
    for (const frame of frames) {
      const {data} = await worker.recognize(frame);
      if (data.confidence < 68) continue;
      for (const line of data.text.trim().split(/\n+/)) {
        const clean = line.trim();
        const arabic = (clean.match(/\p{Script=Arabic}/gu)||[]).length;
        if (arabic >= 6 && clean.length <= 160 && !lines.includes(clean)) lines.push(clean);
      }
      if (lines.length >= 4) break;
    }
    return lines;
  } finally {
    await worker?.terminate();
  }
};
