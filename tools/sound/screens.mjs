// The browser game's own screen code (hud.ts, garage.ts, style.css, index.html) over a plain ground in headless Chrome:
// one picture and one list of every word and box, with its place, for each state in STATES. The engine's screens are
// drawn in the same states by game/screens/check/screens.gd and compared by tools/sound/compare.py.
// node tools/sound/screens.mjs <folder> [sharpness, 1 or 2] [width x height]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../browser/', import.meta.url)), to = process.argv[2], sharp = Number(process.argv[3] ?? 2), [width, height] = (process.argv[4] ?? '1470x870').split('x').map(Number); mkdirSync(to, { recursive: true });
const { chromium } = await import(root + 'node_modules/playwright-core/index.mjs'), { createServer } = await import(root + 'node_modules/vite/dist/node/index.js');
const port = 5500 + process.pid % 90, server = await createServer({ root, configFile: false, server: { port, host: '127.0.0.1', hmr: false, watch: null }, cacheDir: to + '/.vite', logLevel: 'error' }); await server.listen();
const STATES = JSON.parse(readFileSync(new URL('../../game/screens/check/states.json', import.meta.url), 'utf8'));
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] }), p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: sharp });
p.on('pageerror', (e) => console.log('ERROR', String(e).slice(0, 300))); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 300)));
const html = readFileSync(root + 'index.html', 'utf8').replace(/<script.*<\/script>/, `<style>*{transition:none!important} html,body{background:#4a515a}</style><script type="module">
import { Hud } from '/src/hud.ts'; import { Garage } from '/src/garage/garage.ts'; import { Bank } from '/src/garage/bank.ts'; import { Earner } from '/src/garage/earn.ts'; import { SPECS } from '/src/sim/params.ts'; import { STOCK } from '/src/garage/stock.ts';
window.play = (s) => {
  localStorage.clear();  document.getElementById('load')?.remove(); const bank = new Bank({ getItem: () => JSON.stringify(s.bank ?? {}), setItem() {} }), hud = new Hud(), earner = new Earner(bank), preset = s.preset ?? 'grip';
  const garage = new Garage({ bank, dress() {}, retune() {}, key() {}, base: () => ({ spec: SPECS[preset], tune: STOCK[preset], preset }), enter() {}, leave() {}, hush() {}, words: () => ({ map: '', sound: s.sound ?? 'On', fix: s.fix ?? 'Free' }) });
  for (const [k, v] of Object.entries(s.live ?? { car: 'RX-7', feel: 'Grip', siren: '', sound: 'On', rain: 'Now and then' })) hud.setLive(k, v);
  hud.performance(s.fps?.[0] ?? 60, s.fps?.[1] ?? 17.2); Object.assign(earner, s.combo ?? {}); if (s.pay) hud.pay(...s.pay);
  const d = s.drive ?? {}; hud.update(d.mph ?? 0, d.gear ?? 1, d.rev ?? 0.1, d.hot ?? false, d.hurt ?? 0, 0, d.bottle ?? 1, d.flowing ?? false); hud.cash(bank.money, earner, 0);
  if (s.nohelp) hud.toggleHelp(); if (s.hold !== undefined) hud.hold(s.hold); if (s.toast) hud.toast(s.toast);
  for (const k of s.keys ?? []) k === 'pause' || k === 'garage' ? garage.show(k) : garage.key(k);
  if (s.hover) return s.hover;
};
</script>`).replace(/<div id="load".*?<\/div>/, s => s);
await p.route('**/screens.html', (r) => r.fulfill({ contentType: 'text/html', body: html }));
for (const [name, s] of Object.entries(STATES)) {
  if (s.load) { await p.goto(`http://127.0.0.1:${port}/screens.html`); await p.evaluate(([t, v]) => { document.getElementById('load-text').textContent = t; document.getElementById('load').style.setProperty('--part', v); }, s.load); }
  else { await p.goto(`http://127.0.0.1:${port}/screens.html`); await p.waitForFunction(() => window.play); await p.evaluate((s) => window.play(s), s); }
  await p.waitForTimeout(80); await p.mouse.move(...(s.mouse ?? [0, height - 1])); await p.waitForTimeout(40);
  await p.screenshot({ path: `${to}/${name}.png` });
  const seen = await p.evaluate(() => {
    const words = [], boxes = [], hidden = (e) => { for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || Number(c.opacity) === 0) return true; } return false; };
    for (const e of document.body.querySelectorAll('*')) {
      if (/SCRIPT|STYLE|CANVAS/.test(e.tagName) || hidden(e)) continue; const c = getComputedStyle(e), r = e.getBoundingClientRect();
      if (c.backgroundColor !== 'rgba(0, 0, 0, 0)' && r.width * r.height > 0) boxes.push([e.id || e.className || e.tagName, r.x, r.y, r.width, r.height, c.backgroundColor]);
      for (const t of e.childNodes) if (t.nodeType === 3 && t.data.trim()) { // one entry a line
        const g = document.createRange(), lines = []; for (let i = 0; i < t.data.length; i++) { g.setStart(t, i); g.setEnd(t, i + 1); const q = g.getClientRects()[0]; if (!q) continue; const l = lines.at(-1); if (l && Math.abs(l.y - q.y) < 2) { l.text += t.data[i]; if (t.data[i] !== ' ') l.to = q.right; } else lines.push({ text: t.data[i], x: q.x, to: q.right, y: q.y, h: q.height }); }
        for (const l of lines) words.push([l.text.trim(), l.x, l.y, l.to - l.x, l.h, c.color, c.fontSize, c.fontWeight, c.fontFamily.slice(0, 8)]);
      }
    }
    return { words, boxes };
  });
  writeFileSync(`${to}/${name}.json`, JSON.stringify(seen)); console.log(name, seen.words.length, 'words,', seen.boxes.length, 'boxes');
}
await b.close(); await server.close(); process.exit(0);
