const button = document.querySelector('#activate');
const status = document.querySelector('.status');
button.addEventListener('click', async () => {
  button.disabled = true;
  try {
    const state = await LensModel.availability();
    if (state === 'unavailable') {
      status.textContent = 'المصنّف المرفق جاهز للعمل تلقائيًا عند رفع فيديو في Studio.';
      return;
    }
    status.textContent = 'جارٍ تهيئة النموذج. اترك هذه النافذة مفتوحة حتى يكتمل.';
    const model = await LanguageModel.create({
      ...LensModel.config(false),
      monitor(observer) {
        observer.addEventListener('downloadprogress', event => {
          status.textContent = 'جارٍ تنزيل النموذج: ' + Math.round(event.loaded * 100) + '%';
        });
      }
    });
    model.destroy();
    status.textContent = 'النموذج جاهز. ارجع إلى Studio واضغط «حلّل الفيديو».';
  } catch {
    status.textContent = 'تعذّرت تهيئة النموذج. حدّث Chrome وحاول مرة أخرى.';
  } finally { button.disabled = false; }
});
