// Still test of every ground preset -> runs/grounds_test/<preset>.jpg + sheet.jpg (node tools/grounds_test.mjs [preset...])
import fs from 'fs'; import { execFileSync } from 'child_process'; import { chromium } from 'playwright';
import { startStatic } from '../pipeline/render.mjs';
const OUT = 'runs/grounds_test', names = process.argv.slice(2).length ? process.argv.slice(2) : ['city', 'village_road', 'courtyard', 'concrete_lot', 'farm'];
fs.mkdirSync(OUT, { recursive: true });
const { server, url } = await startStatic(), browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const g of names) {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } }); page.on('pageerror', e => console.error('[page]', e.message));
  await page.goto(url + 'index.html'); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  const env = g === 'farm' ? { island: { w: 26, d: 22, depth: 3.2 }, flatTop: true, soil: 'brown_mud_leaves_01', soilRepeat: 9, horizon: 'nile', cover: 'low', water: '#7f9a8f', waves: 0, foam: false } : { ground: g, island: { w: 26, d: 22, depth: 3.2 } };
  const plan = { version: 2, duration: 2, captions: [], fades: [], fov: 40, env: { ...env, birds: 0, motes: 0 }, style: { camEase: .6, handheld: 0 },
    beats: [{ start: 0, end: 2, kind: 'info', text: '', add: [], remove: [], modes: {}, effects: [], camera: { dist: 34, elev: .24, az: .35, spin: 0, target: [0, 1, 0] } }] };
  await page.evaluate(([p, o]) => window.setup(p, o), [plan, { width: 360, height: 640 }]);
  fs.writeFileSync(`${OUT}/${g}.jpg`, Buffer.from(await page.evaluate(() => window.renderAt(1)), 'base64')); await page.close(); console.log('ok', g);
}
await browser.close(); server.close();
const all = ['city', 'village_road', 'courtyard', 'concrete_lot', 'farm'].map(n => `${OUT}/${n}.jpg`).filter(f => fs.existsSync(f));
if (all.length === 1) fs.copyFileSync(all[0], `${OUT}/sheet.jpg`); else execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...all.flatMap(f => ['-i', f]), '-filter_complex', `hstack=inputs=${all.length}`, `${OUT}/sheet.jpg`]);
