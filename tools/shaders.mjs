// Prints the finished shaders of the browser game's roads into a folder: node tools/shaders.mjs <folder>
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../browser/', import.meta.url)), to = resolve(process.argv[2]); mkdirSync(to, { recursive: true });
const { chromium } = await import(root + 'node_modules/playwright-core/index.mjs'), { createServer } = await import(root + 'node_modules/vite/dist/node/index.js');
const server = await createServer({ root, configFile: false, server: { port: 5491, host: '127.0.0.1', hmr: false }, cacheDir: to + '/.vite', logLevel: 'error' }); await server.listen();
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--mute-audio'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERROR', String(e).slice(0, 300))); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 300)));
await p.goto('http://127.0.0.1:5491/export.html'); await p.waitForFunction(() => window.found, null, { timeout: 90000 });
const found = await p.evaluate(() => window.found);
for (const [n, s] of Object.entries(found)) { writeFileSync(`${to}/${n}.json`, JSON.stringify(s, null, 1)); if (s.fragmentShader) { writeFileSync(`${to}/${n}.vert`, s.vertexShader); writeFileSync(`${to}/${n}.frag`, s.fragmentShader); } console.log(n, s.error ?? `${s.fragmentShader?.length} ${s.attributes} order ${s.order} side ${s.side} blend ${s.blending}`); }
writeFileSync(`${to}/far.json`, JSON.stringify(await p.evaluate(() => window.far)));
writeFileSync(`${to}/sheet.json`, JSON.stringify(await p.evaluate(() => window.sheet)));
for (const [n, url] of Object.entries(await p.evaluate(() => window.photos))) writeFileSync(`${to}/${n}.png`, Buffer.from(url.split(',')[1], 'base64'));
await b.close(); await server.close(); process.exit(0);
