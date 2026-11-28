const form = document.querySelector('#settings');
const notice = document.querySelector('.status');
const fields = ['titleMin', 'titleMax', 'descMin', 'keywords', 'defaultTab'];

(async () => {
  try {
    const { settings } = await chrome.storage.local.get('settings');
    const s = Lens.settings(settings);
    for (const name of fields) {
      const input = document.getElementById(name);
      input.value = name === 'keywords' ? s.keywords.join(', ') : s[name];
    }
  } catch { notice.textContent = 'تعذّر تحميل الإعدادات.'; }
})();

form.addEventListener('submit', async event => {
  event.preventDefault();
  const titleMin = Number(document.getElementById('titleMin').value);
  const titleMax = Number(document.getElementById('titleMax').value);
  const descMin = Number(document.getElementById('descMin').value);
  if (titleMin > titleMax) {
    notice.textContent = 'أقل طول للعنوان لازم يكون أصغر من الأكبر.';
    return;
  }
  const keywords = document.getElementById('keywords').value
    .split(/[,،]/).map(word => word.trim()).filter(Boolean).slice(0, 30);
  const settings = {
    titleMin, titleMax, descMin, keywords,
    defaultTab: document.getElementById('defaultTab').value
  };
  try {
    await chrome.storage.local.set({ settings });
    notice.textContent = 'تم حفظ الإعدادات. تظهر في YouTube فورًا.';
  } catch { notice.textContent = 'تعذّر حفظ الإعدادات.'; }
});
