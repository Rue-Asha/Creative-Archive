import { expect, test } from './fixtures.ts';
import type { Page } from '@playwright/test';
import { calm, open, reset } from './helpers.ts';

test.beforeEach(async ({ page, request }) => {
	await calm(page);
	await reset(request);
});

const tabs = (page: Page) => page.getByRole('navigation', { name: 'Sub-types' });
const captions = (page: Page) => tabs(page).getByText(/^(My things|Discover)$/);

test('Scenario: Fashion tabs come in two labelled groups', async ({ page }) => {
	await open(page, '/fashion');

	const mine = tabs(page).getByRole('group', { name: 'My things' });
	const discover = tabs(page).getByRole('group', { name: 'Discover' });
	await expect(mine.getByRole('link')).toHaveText(['Wardrobe', 'Pieces', 'Looks']);
	await expect(discover.getByRole('link')).toHaveText(['Brands & shops', 'Influencers', 'Magazines']);
	await expect(captions(page)).toHaveText(['My things', 'Discover']);
	await expect(captions(page).first()).toBeVisible();
	await expect(captions(page).last()).toBeVisible();
	await expect(tabs(page).getByRole('link').getByText(/^(My things|Discover)$/)).toHaveCount(0);
	await expect(tabs(page).getByRole('separator')).toHaveCount(0);
	await expect(tabs(page).locator('ul.kicker')).toHaveCount(2);
});

test('Scenario: Other domains keep a flat tab bar', async ({ page }) => {
	for (const domain of ['music', 'animanga', 'books']) {
		await open(page, `/${domain}`);

		await expect(tabs(page).getByRole('group').or(tabs(page).getByRole('separator')).or(captions(page)), domain).toHaveCount(0);
		await expect(tabs(page).locator('ul.kicker'), domain).toHaveCount(1);
	}
});
