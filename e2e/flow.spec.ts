import { expect, test } from '@playwright/test';

import { login } from './helpers';

test.describe.configure({ mode: 'serial' });

/**
 * Spec §10: create campaign → enroll list → launch → reply in the mock inbox → the reply
 * appears classified in the Unibox and the sequence stops. Uses its own mailbox (no throttle)
 * and its own imported list, so the seeded live campaign is untouched.
 */
test('campaign to classified reply, end to end', async ({ page }) => {
  test.setTimeout(180_000);
  const run = Date.now().toString(36);
  const mailbox = `e2e-${run}@outbound.example.com`;
  const ana = `ana.${run}@e2e-acme.test`;
  const ben = `ben.${run}@e2e-globex.test`;
  await login(page);

  // A mock mailbox with no pacing and an always-open window.
  await page.goto('/mailboxes');
  await page.getByRole('button', { name: 'Add mailbox' }).click();
  await page.getByLabel('Email address').fill(mailbox);
  await page.getByLabel('From name').fill('Erin Tester');
  await page.getByLabel('Min gap (s)').fill('0');
  await page.getByLabel('Max gap (s)').fill('0');
  for (const d of ['Sat', 'Sun'])
    await page
      .getByRole('group', { name: 'Mailbox sending days' })
      .getByRole('button', { name: d })
      .click();
  await page.getByLabel('Window start').fill('00:00');
  await page.getByLabel('Window end').fill('00:00');
  await page.getByRole('button', { name: 'Add mailbox' }).last().click();
  await expect(page.getByRole('cell', { name: new RegExp(mailbox) }).first()).toBeVisible();

  // Import a two-person list through the CSV wizard.
  await page.goto('/contacts');
  await page.getByRole('tab', { name: 'Import CSV' }).click();
  const csv = `Email,First Name,Company,City\n${ana},Ana,Acme,Lisbon\n${ben},Ben,Globex,Porto\nbroken-row,Bad,Row,\n`;
  await page
    .getByLabel('CSV file')
    .setInputFiles({ name: `e2e-${run}.csv`, mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await expect(page.getByText('3 rows, 4 columns.')).toBeVisible();
  await page.getByLabel('New list name').fill(`E2E ${run}`);
  await page.getByRole('button', { name: 'Import 3 rows' }).click();
  const result = page.getByTestId('import-result');
  await expect(result.getByText('Import complete')).toBeVisible({ timeout: 30_000 });
  await expect(result.getByText('Invalid email syntax')).toBeVisible();

  // Create the campaign and write step 1.
  await page.goto('/campaigns');
  await page.getByRole('button', { name: 'New campaign' }).click();
  await page.getByLabel('Name').fill(`E2E campaign ${run}`);
  await page.getByRole('checkbox', { name: mailbox }).check();
  await page.getByRole('button', { name: 'Create campaign' }).click();
  await expect(page.getByRole('heading', { name: `E2E campaign ${run}` })).toBeVisible();
  await page.getByLabel('Subject').fill('Quick question, {{firstName|there}}');
  await page.getByLabel('Variant A body', { exact: true }).click();
  await page.keyboard.type('Hi {{firstName|there}}, worth a chat about {{company|your team}}?');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Saved' })).toBeVisible();
  // Step 2 (same thread) after a wait, so a reply has a sequence to stop.
  await page.getByRole('button', { name: 'Add wait' }).click();
  await page.getByRole('button', { name: 'Add email' }).click();
  await expect(page.getByTestId('step-2')).toBeVisible();
  await page.getByTestId('step-2').getByLabel('Variant A body', { exact: true }).click();
  await page.keyboard.type('Bumping this, {{firstName|there}}.');
  await page.getByTestId('step-2').getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByTestId('step-2').getByRole('button', { name: 'Saved' })).toBeVisible();

  // Settings: send any day, any time (the demo may run at night or on a weekend).
  await page.getByRole('tab', { name: 'Settings' }).click();
  for (const d of ['Sat', 'Sun'])
    await page
      .getByRole('group', { name: 'Sending days' })
      .getByRole('button', { name: d })
      .click();
  await page.getByLabel('From', { exact: true }).fill('00:00');
  await page.getByLabel('To', { exact: true }).fill('00:00');
  await page.getByRole('button', { name: 'Save settings' }).click();
  await expect(page.getByText('Settings saved')).toBeVisible();

  // Enroll the list and launch.
  await page.getByRole('tab', { name: 'Contacts' }).click();
  await page.getByLabel('Enroll a contact list').selectOption({ label: `E2E ${run} (2)` });
  await page.getByRole('button', { name: 'Enroll' }).click();
  await expect(page.getByText('Enrolled 2 contacts')).toBeVisible();
  await page.getByRole('button', { name: 'Launch' }).click();
  await expect(page.getByText('Active', { exact: true }).first()).toBeVisible();

  // Don't wait a minute for the scheduler: run a tick from /ops (admin).
  await page.goto('/ops');
  await page.getByRole('button', { name: 'Run scheduler now' }).click();
  await expect(page.getByText('Scheduler tick ran')).toBeVisible();

  // The recipient's view: the email arrived; reply to it.
  await page.goto('/mock-inbox');
  await expect(async () => {
    await page.getByLabel('Search emails').fill(ana);
    await expect(page.getByRole('list', { name: 'Emails' }).getByText(ana)).toBeVisible({
      timeout: 3000,
    });
  }).toPass({ timeout: 60_000 });
  await page.getByRole('list', { name: 'Emails' }).getByText(ana).click();
  await expect(page.getByRole('heading', { name: 'Quick question, Ana' })).toBeVisible();
  await page.getByRole('button', { name: 'Sounds interesting, can we talk Tuesday?' }).click();
  await page.getByRole('button', { name: 'Reply as recipient' }).click();
  await expect(page.getByText('Sent. Within a few seconds')).toBeVisible();

  // Unibox: classified as a meeting request, and the sequence stopped.
  await page.goto('/unibox');
  await expect(async () => {
    await page.getByLabel('Search replies').fill(ana);
    await expect(
      page.getByRole('list', { name: 'Replies' }).getByText('Meeting request'),
    ).toBeVisible({ timeout: 3000 });
  }).toPass({ timeout: 60_000 });
  await page.getByRole('list', { name: 'Replies' }).getByRole('button').first().click();
  await expect(page.getByText('Sounds interesting, can we talk Tuesday?').first()).toBeVisible();
  await expect(page.getByText(/AI: Meeting request/)).toBeVisible();
  await expect(page.getByText('Replied', { exact: true })).toBeVisible();

  // The campaign shows Ana as replied (stopped) and Ben still active.
  await page.getByRole('link', { name: `E2E campaign ${run}` }).click();
  await page.getByRole('tab', { name: 'Contacts' }).click();
  const anaRow = page.getByRole('row', { name: new RegExp(ana) });
  await expect(anaRow.getByText('Replied').first()).toBeVisible();
  await expect(page.getByRole('row', { name: new RegExp(ben) }).getByText('Active')).toBeVisible();
});
