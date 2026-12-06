// stills at given times (the composited frame renderAt returns). usage: node shot.mjs plan.json "t1,t2" outprefix [w h]
import fs from 'fs'; import { chromium } from 'playwright';
const { startStatic } = await import(new URL('../pipeline/render.mjs', import.meta.url).href);
const [pf, ts, outp, W = 360, H = 640] = process.argv.slice(2); const plan = JSON.parse(fs.readFileSync(pf, 'utf8'));
const { server, url } = await startStatic(); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: +W, height: +H } }); pg.on('pageerror', e => console.error('[page]', e.message));
await pg.goto(url + 'index.html'); await pg.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
await pg.evaluate(([p, w, h]) => window.setup(p, { width: w, height: h }), [plan, +W, +H]);
let i = 0; for (const t of ts.split(',').map(Number)) { fs.writeFileSync(`${outp}_${String(i++).padStart(2, '0')}.jpg`, Buffer.from(await pg.evaluate(t => window.renderAt(t), t), 'base64')); }
await b.close(); server.close();
