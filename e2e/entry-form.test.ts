import { expect, test } from './fixtures.ts';
import type { Page } from '@playwright/test';
import { calm, counts, open, reset } from './helpers.ts';

test.beforeEach(async ({ page, request }) => {
	await calm(page);
	await reset(request);
});

const title = (page: Page) => page.getByLabel('Title', { exact: true });
const save = (page: Page) => page.getByRole('button', { name: 'Save' });

test('Scenario: Create an album manually from the form', async ({ page, request }) => {
	await open(page, '/add/album?manual=1');
	await title(page).fill('Ctrl');
	await page.getByLabel('Year').fill('2017');
	await page.getByLabel('Type').selectOption('ep');
	await page.getByLabel('Tracks').fill('7');
	await save(page).click();

	await expect(page).toHaveURL(/\/entries\/\d+$/);
	expect((await counts(request)).entries).toBe(1);
	await open(page, `${new URL(page.url()).pathname}/edit`);
	await expect(title(page)).toHaveValue('Ctrl');
	await expect(page.getByLabel('Year')).toHaveValue('2017');
	await expect(page.getByLabel('Type')).toHaveValue('ep');
	await expect(page.getByLabel('Tracks')).toHaveValue('7');
});
