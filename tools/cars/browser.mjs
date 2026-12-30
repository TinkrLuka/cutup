// Opens the car page of the browser game in a Chrome without a window. Used by the other tools here.
//   node tools/cars/browser.mjs hold      keeps one ready in the background, so the tools need a second instead of half a minute
import { fileURLToPath } from 'node:url';
export const root = fileURLToPath(new URL('../../browser/', import.meta.url));
const PORT = 5497, TALK = 9497, URL0 = `http://127.0.0.1:${PORT}/export-cars.html`;
const { chromium } = await import(root + 'node_modules/playwright-core/index.mjs');
async function begin() {
  const { createServer } = await import(root + 'node_modules/vite/dist/node/index.js');
  const server = await createServer({ root, configFile: false, server: { port: PORT, host: '127.0.0.1', hmr: false }, cacheDir: (process.env.TMPDIR ?? '/tmp') + '/cutup-cars-vite', logLevel: 'error' }); await server.listen();
  const chrome = await chromium.launch({ channel: 'chrome', headless: true, args: [`--remote-debugging-port=${TALK}`, '--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--mute-audio'] });
  return { server, chrome };
}
const load = async (page, query) => { await page.goto(URL0 + query); await page.waitForFunction(() => window.ready, null, { timeout: 120000 }); const failed = await page.evaluate(() => window.failed); if (failed) throw new Error(failed); };
const listen = (page) => { page.on('pageerror', (e) => console.log('ERROR', String(e).slice(0, 400))); page.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log(m.text().slice(0, 400))); };
/** `fresh`: load the page again, after its code changed */
export async function open(query = '', fresh = false) {
  try {
    const chrome = await chromium.connectOverCDP(`http://127.0.0.1:${TALK}`, { timeout: 1500 }), page = chrome.contexts()[0].pages()[0]; listen(page);
    if (fresh || page.url() !== URL0 + query) await load(page, query);
    return { page, close: async () => { await chrome.close(); } };
  } catch (e) { if (!/ECONNREFUSED|connect|Timeout 1500/.test(String(e))) throw e; }
  const { server, chrome } = await begin(), page = await chrome.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }); listen(page);
  await load(page, query);
  return { page, close: async () => { await chrome.close(); await server.close(); } };
}
if (process.argv[2] === 'hold') {
  const { chrome } = await begin(), c = await chromium.connectOverCDP(`http://127.0.0.1:${TALK}`), page = await c.contexts()[0].newPage(); for (const p of c.contexts()[0].pages()) if (p !== page) await p.close();
  await page.setViewportSize({ width: 1280, height: 720 }); listen(page); await load(page, ''); console.log('ready'); chrome.on('disconnected', () => process.exit(0));
}
