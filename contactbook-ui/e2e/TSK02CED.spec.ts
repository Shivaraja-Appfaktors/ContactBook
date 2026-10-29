import { test, expect } from './fixtures/auth';

test('Contact List page renders with search input and group sidebar', async ({ page }) => {
  await page.goto('/contacts');
  await expect(page.getByTestId('contacts-page')).toBeVisible();
  await expect(page.getByTestId('contacts-search')).toBeVisible();
  await expect(page.getByTestId('contacts-group-sidebar')).toBeVisible();
});

test('Contact List search input is visible and accepts input', async ({ page }) => {
  await page.goto('/contacts');
  const searchInput = page.getByTestId('contacts-search');
  await expect(searchInput).toBeVisible();
  await searchInput.fill('alice');
  await expect(searchInput).toHaveValue('alice');
});

test('Contact List sort dropdown is visible', async ({ page }) => {
  await page.goto('/contacts');
  await expect(page.getByTestId('contacts-sort')).toBeVisible();
});

test('Contact List group sidebar shows filter options', async ({ page }) => {
  await page.goto('/contacts');
  await expect(page.getByTestId('contacts-group-sidebar')).toBeVisible();
  await expect(page.getByTestId('group-filter-all')).toBeVisible();
});
