import { expect, test } from '@playwright/test';

test('wrong password shows an inline error and stays on the login page', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Company').fill('acme');
  await page.getByLabel('Email').fill('agent2@acme.test');
  await page.getByLabel('Password').fill('definitely-not-the-password');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByTestId('form-error')).toContainText('The tenant slug, email, or password is incorrect.');
  await expect(page).toHaveURL(/\/login/);
  const cookies = await page.context().cookies();
  expect(cookies.find((cookie) => cookie.name === 'df_access')).toBeUndefined();
});
