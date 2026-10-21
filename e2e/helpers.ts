import { expect, type Page } from '@playwright/test';

export const ADMIN = { email: 'admin@reachqueue.dev', password: 'Demo1234!' };

export async function login(page: Page, user = ADMIN) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/campaigns/);
}
