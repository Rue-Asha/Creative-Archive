import { expect, test } from './fixtures.ts';
import type { Page } from '@playwright/test';
import { calm, open, openEntryMenu, openSection, reset, seed } from './helpers.ts';

test.beforeEach(async ({ page, request }) => {
	await calm(page);
	await reset(request);
});

const insideDialog = (page: Page) => page.evaluate(() => !!document.activeElement?.closest('dialog, [role="dialog"], [role="alertdialog"]'));

// Tab twice (more than the dialog has controls would wrap), then Shift+Tab: focus must stay inside the open dialog.
async function trapsFocus(page: Page) {
	expect(await insideDialog(page)).toBe(true);
	for (const key of ['Tab', 'Tab', 'Tab', 'Shift+Tab']) {
		await page.keyboard.press(key);
		expect(await insideDialog(page), key).toBe(true);
	}
}

test('Scenario: Every dialog traps focus and returns it', async ({ page, request }) => {
	const {
		entries: [album],
		collections: [collection]
	} = await seed(request, {
		entries: [{ type: 'album', title: 'Blonde' }],
		collections: [{ name: 'Moodboard', entries: [0] }]
	});

	await open(page, `/entries/${album}`);
	await openEntryMenu(page);
	const del = page.getByRole('menuitem', { name: 'Delete', exact: true });
	await del.focus();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('alertdialog', { name: /Delete this/ })).toBeVisible();
	await trapsFocus(page);
	await page.keyboard.press('Escape');
	await expect(page.getByRole('alertdialog')).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Entry menu' })).toBeFocused();

	const add = page.getByRole('button', { name: 'Add to collection' });
	await add.focus();
	await page.keyboard.press('Enter');
	await page.getByRole('menuitem', { name: 'New collection' }).click();
	await expect(page.getByRole('dialog', { name: 'New collection' }).getByLabel('Name')).toBeFocused();
	await trapsFocus(page);
	await page.keyboard.press('Escape');
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(add).toBeFocused();

	await open(page, `/collections/${collection}`);
	const delCollection = page.getByRole('button', { name: 'Delete collection' });
	await delCollection.focus();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('alertdialog', { name: 'Delete this collection?' })).toBeVisible();
	await trapsFocus(page);
	await page.keyboard.press('Escape');
	await expect(page.getByRole('alertdialog')).toHaveCount(0);
	await expect(delCollection).toBeFocused();

	await open(page, '/add/book?manual=1');
	await page.getByLabel('Title', { exact: true }).fill('Half written');
	await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
	await openSection(page, 'Music');
	const alert = page.getByRole('alertdialog', { name: 'Discard changes?' });
	await expect(alert).toBeVisible();
	await trapsFocus(page);
	await page.keyboard.press('Escape');
	await expect(alert).toHaveCount(0);
	await expect(page).toHaveURL(/\/add\/book/);
	await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Half written');
});
