import { expect, test } from './fixtures.ts';
import type { Page } from '@playwright/test';
import { calm, counts, open, openEntryMenu, reset, seed } from './helpers.ts';

const dialog = (page: Page) => page.getByRole('alertdialog');
const toast = (page: Page) => page.getByRole('status').filter({ hasText: 'Deleted' });

test.beforeEach(async ({ page, request }) => {
	await calm(page);
	await reset(request);
});

test('Scenario: Delete asks first and returns to the list', async ({ page, request }) => {
	const {
		entries: [id]
	} = await seed(request, { entries: [{ type: 'album', title: 'Blonde', image: true, tags: ['summer'] }] });
	await open(page, `/entries/${id}`);
	await openEntryMenu(page);
	await page.getByRole('menuitem', { name: 'Delete' }).click();

	await expect(dialog(page)).toBeVisible();
	await expect(dialog(page)).toContainText('Blonde');
	expect((await request.get(`/entries/${id}`)).status()).toBe(200);
	await dialog(page).getByRole('button', { name: 'Delete' }).click();

	await expect(page).toHaveURL(/\/music\/albums$/);
	await expect(toast(page)).toBeVisible();
	expect((await request.get(`/entries/${id}`)).status()).toBe(404);
	const after = await counts(request);
	expect(after.entries).toBe(0);
	expect(after.images).toBe(0);
	expect(after.entry_tags).toBe(0);
});

test('Escape cancels and hands focus back to the entry menu', async ({ page, request }) => {
	const {
		entries: [id]
	} = await seed(request, { entries: [{ type: 'album', title: 'Blonde' }] });
	await open(page, `/entries/${id}`);
	await openEntryMenu(page);
	await page.getByRole('menuitem', { name: 'Delete' }).click();
	await expect(dialog(page).getByRole('button', { name: 'Cancel' })).toBeFocused();
	await page.keyboard.press('Escape');

	await expect(dialog(page)).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Entry menu' })).toBeFocused();
});
