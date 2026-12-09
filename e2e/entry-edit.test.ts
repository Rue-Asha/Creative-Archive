import { expect, test } from './fixtures.ts';
import type { Page } from '@playwright/test';
import { calm, open, reset, seed } from './helpers.ts';

test.beforeEach(async ({ page, request }) => {
	await calm(page);
	await reset(request);
});

const title = (page: Page) => page.getByLabel('Title', { exact: true });
const save = (page: Page) => page.getByRole('button', { name: 'Save' });
const saved = (page: Page) => page.getByRole('status').filter({ hasText: 'Saved' });

test('Scenario: Toast confirms save', async ({ page, request }) => {
	const { entries } = await seed(request, { entries: [{ type: 'album', title: 'Blonde' }] });
	await open(page, `/entries/${entries[0]}/edit`);
	await page.getByLabel('Note').fill('on repeat');
	await save(page).click();

	await expect(page).toHaveURL(`/entries/${entries[0]}`);
	await expect(saved(page)).toBeVisible();
	await expect(saved(page)).toHaveCount(0, { timeout: 4000 });
});

test('Scenario: Reduced motion toast appears without sliding', async ({ page, request }) => {
	const { entries } = await seed(request, { entries: [{ type: 'album', title: 'Blonde' }] });
	await open(page, `/entries/${entries[0]}/edit`);
	await page.getByLabel('Note').fill('on repeat');
	await save(page).click();

	await expect(saved(page)).toBeVisible();
	expect(await saved(page).evaluate((el) => el.getAnimations().length)).toBe(0);
});
