// Take the entry's screenshots with Playwright: serve game/ locally, open
// each staged scene (?shot=...), wait for it to settle, and capture it.
// Run: node shots.mjs  (from this entry's directory)
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const shots = [
  { name: '1-cover.jpg', shot: 'cover', waitMs: 1200 },
  { name: '2-action.jpg', shot: 'action', waitMs: 1200 },
  { name: '3-goal.jpg', shot: 'goal', waitMs: 900 },
  { name: '4-fulltime.jpg', shot: 'end', waitMs: 900 },
];

const server = spawn('node', ['serve.ts', '--port', '8123'], { cwd: here, stdio: 'pipe' });
await new Promise((resolve) => setTimeout(resolve, 1500));

let failures = 0;
try {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error('page error:', msg.text());
  });
  page.on('pageerror', (err) => console.error('page exception:', err.message));
  for (const { name, shot, waitMs } of shots) {
    await page.goto(`http://127.0.0.1:8123/?shot=${shot}&frozen=1`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(waitMs);
    await page.screenshot({ path: path.join(here, 'screenshots', name), type: 'jpeg', quality: 88 });
    console.log('shot:', name);
  }
  await browser.close();
} catch (err) {
  failures = 1;
  console.error(err);
} finally {
  server.kill();
}
process.exit(failures);
