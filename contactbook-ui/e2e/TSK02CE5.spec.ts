import { test, expect } from './fixtures/auth';

// Note: auth fixture navigates to /login first; this app has no login screen at MVP
// (auth is out of scope for this task). These specs target the app shell once auth
// is wired end-to-end in a later requirement task.

test('app shell renders with search bar and group sidebar', async ({ page }) => {
  await page.goto('/contacts');
  await expect(page.getByTestId('search-input')).toBeVisible();
  await expect(page.getByTestId('group-sidebar')).toBeVisible();
  await expect(page.getByTestId('contacts-page')).toBeVisible();
});

test('SPA routing serves the app shell for deep contact routes', async ({ page }) => {
  await page.goto('/contacts/123');
  await expect(page.getByTestId('app-shell')).toBeVisible();
  await expect(page.getByTestId('contact-detail-page')).toBeVisible();
});

test('groups route renders the groups page placeholder', async ({ page }) => {
  await page.goto('/groups');
  await expect(page.getByTestId('group-sidebar')).toBeVisible();
  await expect(page.getByTestId('groups-page')).toBeVisible();
});
