// usage: node probe.mjs plan.json "t1,t2,..." -> palms of each link vs the press knob / named points
import fs from 'fs'; import { chromium } from 'playwright';
const R = new URL('../pipeline/render.mjs', import.meta.url).href; const { startStatic } = await import(R);
const [pf, ts] = process.argv.slice(2); const plan = JSON.parse(fs.readFileSync(pf, 'utf8'));
const { server, url } = await startStatic(); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 180, height: 320 } }); pg.on('pageerror', e => console.error('[page]', e.message));
await pg.goto(url + 'index.html'); await pg.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
await pg.evaluate(([p]) => window.setup(p, { width: 180, height: 320 }), [plan]);
for (const t of ts.split(',').map(Number)) { await pg.evaluate(t => window.renderAt(t), t);
  const r = await pg.evaluate(() => Object.fromEntries(Object.entries(window.__LINK).map(([k, v]) => [k, Object.fromEntries(['L', 'R', 'knob', 'beak', 'h0'].filter(x => v[x]).map(x => [x, [v[x].x, v[x].y, v[x].z].map(n => +n.toFixed(3))]))])));
  console.log(t, JSON.stringify(r)); }
await b.close(); server.close();
