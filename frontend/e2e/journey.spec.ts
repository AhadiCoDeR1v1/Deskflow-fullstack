import { expect, test } from '@playwright/test';

const PASSWORD = process.env.E2E_PASSWORD ?? 'DemoPass123!';

test('customer logs in, creates a ticket and sees it in the list', async ({ page }) => {
  const title = `E2E printer jam ${Date.now()}`;

  await page.goto('/login');
  await page.getByLabel('Company').fill('acme');
  await page.getByLabel('Email').fill('customer1@acme.test');
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByTestId('session-role')).toHaveText('customer');

  await page.getByRole('navigation', { name: 'Application' }).getByRole('link', { name: 'My tickets' }).click();
  await expect(page).toHaveURL(/\/tickets$/);
  await page.getByRole('button', { name: 'New ticket' }).click();
  const form = page.getByRole('form', { name: 'New ticket' });
  await form.getByLabel('Title').fill(title);
  await form.getByLabel('Description').fill('The office printer shows a paper jam after every page.');
  await form.getByLabel('Priority').selectOption('high');
  await form.getByRole('button', { name: 'Create ticket' }).click();

  await expect(page.getByText(/Ticket #\d+ created/)).toBeVisible();
  await expect(page.getByTestId('ticket-table').getByRole('link', { name: title })).toBeVisible();
});
