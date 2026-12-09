import { expect, test } from './fixtures.ts';
import type { Page } from '@playwright/test';
import { calm, counts, cover, open, reset } from './helpers.ts';

test.beforeEach(async ({ page, request }) => {
	await calm(page);
	await reset(request);
});

const searchbox = (page: Page) => page.getByRole('searchbox');
const results = (page: Page) => page.getByRole('list', { name: 'Search results' });
const progress = (page: Page, label: string) => page.getByRole('group', { name: label, exact: true });

async function pick(page: Page, path: string, query: string, name: string | RegExp) {
	await open(page, path);
	await searchbox(page).fill(query);
	await results(page).getByRole('button', { name }).click();
}

async function save(page: Page) {
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page).toHaveURL(/\/entries\/\d+(\?coverFailed=1)?$/);
}

test('Scenario: Anime search prefills episodes', async ({ page }) => {
	await pick(page, '/add/anime', 'Frieren', /Frieren/);
	await save(page);

	await expect(page.getByText('Sousou no Frieren')).toBeVisible();
	await expect(page.getByText('2023', { exact: true })).toBeVisible();
	await expect(progress(page, 'Episodes').getByRole('button', { name: 'Episodes 0 of 28' })).toBeVisible();
	await expect(progress(page, 'Episodes')).toContainText('0 / 28');
});

test('Scenario: Cover download failure saves without cover', async ({ page, request }) => {
	await pick(page, '/add/book', 'Norwegian', /Vintage/);
	await save(page);
	await expect(cover(page, 'Norwegian Wood (Vintage)')).not.toHaveAttribute('src');
	expect((await counts(request)).images).toBe(0);

	await pick(page, '/add/book', 'Broken', /Broken/);
	await save(page);

	await expect(page.getByText('Cover could not be downloaded')).toBeVisible();
	await expect(cover(page, 'Broken')).not.toHaveAttribute('src');
	await expect(cover(page, 'Broken')).toBeVisible();
	expect((await counts(request)).entries).toBe(2);
	expect((await counts(request)).images).toBe(0);
});
