import {env, pipeline} from './transformers.min.js';
env.allowLocalModels = false;
env.useBrowserCache = true;
env.backends.onnx.wasm.numThreads = 1;
env.backends.onnx.wasm.proxy = false;
env.backends.onnx.wasm.wasmPaths = new URL('./', import.meta.url).href;

// Whisper small handles Egyptian Arabic far better than base; base is the fallback if small cannot load.
const MODELS = ['Xenova/whisper-small', 'Xenova/whisper-base'];

self.onmessage = async ({data}) => {
  let asr;
  let lastError = '';
  for (const id of MODELS) {
    try {
      asr = await pipeline('automatic-speech-recognition', id);
      break;
    } catch (error) {
      lastError = id + ': ' + (error?.message || error);
    }
  }
  if (!asr) {
    self.postMessage({text: '', error: 'model-load', detail: lastError.slice(0, 160)});
    return;
  }
  try {
    const parts = [];
    for (const chunk of data.chunks) {
      const result = await asr(chunk, {language: 'arabic', task: 'transcribe', chunk_length_s: 30, max_new_tokens: 256, do_sample: false});
      const text = (result.text || '').trim();
      if (text) parts.push(text);
    }
    self.postMessage({text: parts.join('. ')});
  } catch (error) {
    self.postMessage({text: '', error: 'transcribe', detail: String(error?.message || error).slice(0, 160)});
  } finally { await asr.dispose?.(); }
};
