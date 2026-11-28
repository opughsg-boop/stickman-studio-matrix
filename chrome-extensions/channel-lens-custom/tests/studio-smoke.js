// Smoke test: loads the unpacked extension in Chromium on a fake Studio page and checks for script errors.
// Usage: node tests/studio-smoke.js /absolute/path/to/extension
const { chromium } = require('playwright');
(async () => {
  const ctx = await chromium.launchPersistentContext(__dirname + '/profile', {
    headless: true, executablePath: '/opt/pw-browsers/chromium',
    args: ['--disable-extensions-except=' + process.argv[2], '--load-extension=' + process.argv[2], '--no-sandbox'], viewport: { width: 1000, height: 640 }
  });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route('https://studio.youtube.com/**', route => route.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!doctype html><html lang="ar" dir="rtl"><body style="background:#222;color:#fff;margin:0">
    <dialog open id="d" style="width:620px;height:520px;background:#1d1d1d;color:#fff;border:1px solid #555"><h3>Details</h3><div id="title-textarea" style="margin-bottom:12px"><div id="textbox" contenteditable="true" style="min-height:24px;border:1px solid #888;width:500px">WhatsApp Video</div></div>
    <div id="description-textarea"><div id="textbox" contenteditable="true" style="min-height:120px;border:1px solid #888;width:500px"></div></div></dialog></body></html>` }));
  await page.goto('https://studio.youtube.com/video/x/edit');
  await page.waitForTimeout(2000);
  await page.locator('#channel-lens-studio').locator('.bar').click();
  await page.waitForTimeout(800);
  const h = await page.evaluate(() => document.querySelector('#title-textarea #textbox').getBoundingClientRect().height);
  console.log('title field height', h, 'errors', errors.length ? errors : 'none');
  await page.screenshot({ path: __dirname + '/shot.png' });
  await ctx.close();
})();
