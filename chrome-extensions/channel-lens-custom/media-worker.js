let creating;
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.type !== 'lens:prepare' || !sender.url?.startsWith('https://studio.youtube.com/')) return;
  (async () => {
    const url = chrome.runtime.getURL('media.html');
    const open = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'], documentUrls: [url] });
    if (!open.length) {
      creating ??= chrome.offscreen.createDocument({
        url: 'media.html', reasons: ['BLOBS'], justification: 'Analyze local video frame and audio blobs using Chrome’s on-device model.'
      }).finally(() => { creating = null; });
      await creating;
    }
  })().then(() => reply(true), () => reply(false));
  return true;
});
