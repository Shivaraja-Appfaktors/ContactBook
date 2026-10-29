import { test, expect } from './fixtures/auth';

test('Contact Create page renders form with name, email and phone inputs', async ({ page }) => {
  await page.goto('/contacts/new');
  await expect(page.getByTestId('contact-create-page')).toBeVisible();
  await expect(page.getByTestId('name-input')).toBeVisible();
  await expect(page.getByTestId('email-input')).toBeVisible();
  await expect(page.getByTestId('phone-input')).toBeVisible();
  await expect(page.getByTestId('submit-btn')).toBeVisible();
});

test('Contact Create form shows inline validation error for empty name', async ({ page }) => {
  await page.goto('/contacts/new');
  await page.getByTestId('submit-btn').click();
  await expect(page.getByTestId('name-error')).toBeVisible();
});

test('Contact Detail route renders the SPA shell for a contact ID', async ({ page }) => {
  await page.goto('/contacts/some-contact-id');
  await expect(page.getByTestId('app-shell')).toBeVisible();
});

test('Contact Edit route renders the SPA shell for an edit path', async ({ page }) => {
  await page.goto('/contacts/some-contact-id/edit');
  await expect(page.getByTestId('app-shell')).toBeVisible();
});
