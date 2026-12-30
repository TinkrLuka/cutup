// The same spots in the browser game: node tools/twin.mjs <picture of the native game without .png> ...   writes <picture>-browser.png beside it
// The native game writes <picture>.json with the camera when it saves a picture.
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../browser/', import.meta.url));
const { chromium } = await import(root + 'node_modules/playwright-core/index.mjs'), { createServer } = await import(root + 'node_modules/vite/dist/node/index.js');
const server = await createServer({ root, configFile: false, server: { port: 5493, host: '127.0.0.1', hmr: false }, cacheDir: tmpdir() + '/twin.vite', logLevel: 'error' }); await server.listen();
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--mute-audio'] });
for (const name of process.argv.slice(2)) {
  const q = JSON.parse(readFileSync(name + '.json', 'utf8')), p = await b.newPage({ viewport: { width: q.size[0], height: q.size[1] } });
  p.on('pageerror', (e) => console.log('ERROR', String(e).slice(0, 300))); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 300)));
  await p.goto('http://127.0.0.1:5493/twin.html'); await p.waitForFunction(() => window.show, null, { timeout: 30000 });
  await p.evaluate((q) => window.show(q), q); await p.screenshot({ path: name + '-browser.png' }); console.log(name.split('/').pop()); await p.close();
}
await b.close(); await server.close(); process.exit(0);
