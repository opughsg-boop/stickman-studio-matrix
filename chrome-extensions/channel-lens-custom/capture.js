globalThis.LensCapture = (() => {
  function once(target, type, signal, timeout = 12000) {
    return new Promise((resolve, reject) => {
      const abort = () => finish(() => reject(signal.reason));
      const error = () => finish(() => reject(new Error('Media could not be read')));
      const success = event => finish(() => resolve(event));
      const timer = setTimeout(error, timeout);
      function finish(callback) {
        clearTimeout(timer);
        target.removeEventListener(type, success);
        target.removeEventListener('error', error);
        signal.removeEventListener('abort', abort);
        callback();
      }
      target.addEventListener(type, success, { once: true });
      target.addEventListener('error', error, { once: true });
      signal.addEventListener('abort', abort, { once: true });
      if (signal.aborted) abort();
    });
  }

  function dataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function audioExcerpt(video, signal) {
    if (!video.captureStream || !globalThis.MediaRecorder) return null;
    let stream;
    let recorder;
    let timer;
    try {
      const mimeType = 'audio/webm;codecs=opus';
      if (!MediaRecorder.isTypeSupported(mimeType)) return null;
      video.playbackRate = 1;
      await video.play();
      const tracks = video.captureStream().getAudioTracks();
      if (!tracks.length) return null;
      stream = new MediaStream(tracks);
      recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 48000 });
      const parts = [];
      recorder.ondataavailable = event => { if (event.data.size) parts.push(event.data); };
      const stopped = once(recorder, 'stop', signal, 12000);
      recorder.start();
      timer = setTimeout(() => { if (recorder.state === 'recording') recorder.stop(); }, 8000);
      await stopped;
      return parts.length ? dataUrl(new Blob(parts, { type: mimeType })) : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
      if (recorder?.state === 'recording') recorder.stop();
      stream?.getTracks().forEach(track => track.stop());
      video.pause();
    }
  }

  async function sample(file, signal, includeAudio) {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.preload = 'auto';
    try {
      const loaded = once(video, 'loadeddata', signal);
      video.src = url;
      await loaded;
      if (!Number.isFinite(video.duration) || !video.videoWidth || video.duration <= 0) throw new Error('Unsupported video');
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 432 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      const context = canvas.getContext('2d');
      const count = Math.max(1, Math.min(6, Math.ceil(video.duration / 2)));
      const frames = [];
      for (let index = 0; index < count; index++) {
        const seeked = once(video, 'seeked', signal);
        video.currentTime = video.duration * (index + 0.5) / count;
        await seeked;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        frames.push(canvas.toDataURL('image/jpeg', 0.78));
      }
      let audio = null;
      if (includeAudio && !signal.aborted) {
        try {
          const seeked = once(video, 'seeked', signal);
          video.currentTime = Math.min(video.duration * 0.08, 10);
          await seeked;
          audio = await audioExcerpt(video, signal);
        } catch {
          signal.throwIfAborted();
        }
      }
      return { frames, audio, duration:video.duration, width:video.videoWidth, height:video.videoHeight };
    } finally {
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
    }
  }
  return { sample };
})();
