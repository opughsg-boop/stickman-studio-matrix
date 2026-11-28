import {env, pipeline} from './transformers.min.js';
env.allowLocalModels = false;
env.useBrowserCache = true;
env.backends.onnx.wasm.numThreads = 1;
env.backends.onnx.wasm.proxy = false;
env.backends.onnx.wasm.wasmPaths = new URL('./', import.meta.url).href;

// Multilingual Whisper (base) with Arabic forced, so Egyptian speech is transcribed in Arabic script.
self.onmessage = async ({data}) => {
  let asr;
  try {
    asr = await pipeline('automatic-speech-recognition', 'Xenova/whisper-base');
    const parts = [];
    for (const chunk of data.chunks) {
      const result = await asr(chunk, {language:'arabic', task:'transcribe', max_new_tokens:256, do_sample:false});
      const text = (result.text || '').trim();
      if (text) parts.push(text);
    }
    self.postMessage({text: parts.join('. ')});
  } catch (error) {
    self.postMessage({text: '', error: String(error?.message || error)});
  } finally { if (asr) await asr.dispose?.(); }
};
