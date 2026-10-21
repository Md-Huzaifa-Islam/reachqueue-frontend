import { expect, test } from '@playwright/test';

import { login } from './helpers';

test('seeded demo: every page renders real data', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await login(page);
  await expect(page.getByRole('link', { name: 'SaaS Founders — RevOps Q3' })).toBeVisible();
  await expect(
    page.getByRole('row', { name: /Agency Partner Program/ }).getByText('Active'),
  ).toBeVisible();

  await page.goto('/unibox');
  await expect(
    page.getByRole('list', { name: 'Replies' }).getByRole('button').first(),
  ).toBeVisible();
  await page.goto('/analytics');
  await expect(page.getByTestId('accuracy').getByText(/agreed \/ \d+ reviewed/)).toBeVisible();
  await page.goto('/mailboxes');
  await expect(page.getByText('alex@growth.example.com')).toBeVisible();
  await page.goto('/ops');
  await expect(page.getByRole('cell', { name: 'send', exact: true })).toBeVisible();
  await page.goto('/contacts');
  await expect(page.getByText(/1–25 of 2,\d{3}/)).toBeVisible();
  await page.goto('/settings');
  await expect(page.getByText('What happens after a reply is labelled')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a draft with an unfillable variable is blocked from launch, with the reason highlighted', async ({
  page,
}) => {
  await login(page);
  await page.getByRole('link', { name: 'E-commerce Ops — Holiday Peak' }).click();
  const issues = page.getByTestId('launch-issues');
  await expect(issues.getByText(/\{\{city\}\} is empty for \d+ contact/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Launch' })).toBeDisabled();
  await issues.getByRole('button').first().click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'No value for {{city}}' }).first(),
  ).toBeVisible();
});
