import { expect, test } from './fixtures.ts';
import type { Page } from '@playwright/test';
import { calm, open } from './helpers.ts';

const dock = (page: Page) => page.locator('.dock');
const PILLS = ['Home', 'Music', 'Animanga', 'Books', 'Fashion'];

test.beforeEach(({ page }) => calm(page));

test('Scenario: Phone bar shows five pills and the round add button @phone', async ({ page }) => {
	await open(page, '/');
	const main = page.getByRole('navigation', { name: 'Main' });

	await expect(main.getByRole('link')).toHaveText(PILLS);
	await expect(main.getByRole('button', { name: 'Add', exact: true })).toBeVisible();
	await expect(main.getByRole('link', { name: /Collections|Settings/ })).toHaveCount(0);
});

test('Scenario: Current section pill is marked on the phone @phone', async ({ page }) => {
	for (const [path, label] of [['/animanga/manga', 'Animanga'], ['/collections', 'Home'], ['/settings', 'Home']]) {
		await open(page, path);

		const current = dock(page).locator('[aria-current="page"]');
		await expect(current, path).toHaveCount(1);
		await expect(current, path).toHaveText(label);
	}
});

test('Scenario: Phone bar hides while a text field has focus @phone', async ({ page }) => {
	await open(page, '/add/book?manual=1');
	await expect(dock(page)).toBeVisible();

	await page.getByLabel('Title').first().focus();
	await expect(dock(page)).toHaveAttribute('data-hidden', '');
	await expect(dock(page)).toBeHidden();
	await expect(dock(page)).toHaveCount(1);
	await page.getByLabel('Title').first().blur();

	await expect(dock(page)).toBeVisible();
	await expect(dock(page)).not.toHaveAttribute('data-hidden');
});
