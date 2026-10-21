// Captures README screenshots from a running, seeded stack: `node scripts/screenshots.mjs`.
import { fileURLToPath } from 'node:url';

import { chromium } from '@playwright/test';

const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:3050';
const OUT = fileURLToPath(new URL('../docs/screenshots/', import.meta.url));
const theme = process.env.THEME ?? 'light';
const suffix = theme === 'dark' ? '-dark' : '';

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  colorScheme: theme,
  deviceScaleFactor: 1,
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const settle = async () => {
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
};
const shot = async (name) => {
  await settle();
  await page.screenshot({ path: `${OUT}${name}${suffix}.png` });
};

await page.goto(`${BASE}/login`);
await shot('login');
await page.getByLabel('Email').fill('admin@reachqueue.dev');
await page.getByLabel('Password').fill('Demo1234!');
await page.getByRole('button', { name: 'Sign in' }).click();
await page.waitForURL(/campaigns/);
await shot('campaigns');

await page.getByRole('link', { name: 'Agency Partner Program — UK' }).click();
await page.getByRole('tab', { name: 'Sequence' }).waitFor();
await shot('campaign-sequence');
await page.getByRole('tab', { name: 'Analytics' }).click();
await shot('campaign-analytics');
await page.getByRole('tab', { name: 'Contacts' }).click();
await shot('campaign-contacts');

await page.goto(`${BASE}/campaigns`);
await page.getByRole('link', { name: 'E-commerce Ops — Holiday Peak' }).click();
await page.getByTestId('launch-issues').waitFor();
await page.getByTestId('launch-issues').getByRole('button').first().click();
await shot('campaign-preview-blocked');

await page.goto(`${BASE}/unibox?label=MEETING_REQUEST`);
await page.getByRole('list', { name: 'Replies' }).getByRole('button').first().click();
await shot('unibox');

await page.goto(`${BASE}/mock-inbox`);
await page.getByRole('list', { name: 'Emails' }).getByRole('button').first().click();
await shot('mock-inbox');

for (const p of ['analytics', 'ops', 'mailboxes', 'contacts', 'settings']) {
  await page.goto(`${BASE}/${p}`);
  await shot(p);
}
await browser.close();
if (errors.length) {
  console.error(errors);
  process.exit(1);
}
console.log(`screenshots written to docs/screenshots (${theme})`);
