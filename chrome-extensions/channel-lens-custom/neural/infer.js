import {env, pipeline, RawImage} from './transformers.min.js';
env.allowLocalModels = false;
env.useBrowserCache = true;
env.backends.onnx.wasm.numThreads = 1;
env.backends.onnx.wasm.proxy = false;
env.backends.onnx.wasm.wasmPaths = new URL('./', import.meta.url).href;

self.onmessage = async ({data}) => {
  let model;
  try {
    if (data.pcm) {
      model = await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny');
      const result = await model(data.pcm, {task:'transcribe', max_new_tokens:100, do_sample:false});
      self.postMessage({text:result.text.trim()});
    } else {
      model = await pipeline('image-to-text', 'Xenova/vit-gpt2-image-captioning');
      const image = await RawImage.fromBlob(data.image);
      const result = await model(image, {max_new_tokens:32, do_sample:false});
      self.postMessage({text:result[0]?.generated_text?.trim()});
    }
  } catch { self.postMessage({text:''}); }
  finally { if (model) await model.dispose(); }
};
