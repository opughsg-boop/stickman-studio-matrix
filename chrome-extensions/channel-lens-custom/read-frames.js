globalThis.readFrameText = async function(frames) {
  const root = chrome.runtime.getURL('ocr/');
  let worker;
  try {
    worker = await Tesseract.createWorker(['ara','eng'], 1, {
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
        if ((clean.match(/\p{L}/gu)||[]).length >= 6 && clean.length <= 160 && !lines.includes(clean)) lines.push(clean);
      }
      if (lines.length >= 3) break;
    }
    if (!lines.length) return null;
    return LensWriting.suggest({ title:lines[0], description:lines.slice(1,4).join('\n'), brief:'',filename:'' });
  } finally {
    await worker?.terminate();
  }
};
