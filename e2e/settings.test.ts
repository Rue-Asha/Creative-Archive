import { expect, test } from './fixtures.ts';
import type { Locator, Page } from '@playwright/test';
import { calm, open, photo, reset, seed } from './helpers.ts';

const slot = (page: Page, name: string) => page.getByRole('region', { name });
const shot = (s: Locator) => s.getByRole('presentation');
const upload = (s: Locator, file: string) => s.getByLabel(/photo file$/).setInputFiles(photo(file));

test.beforeEach(async ({ page, request }) => {
	await calm(page);
	await reset(request);
});

test('Scenario: Upload a hero photo for Home', async ({ page }) => {
	await open(page, '/settings');
	const home = slot(page, 'Home');
	await expect(shot(home)).toHaveCount(0);

	await upload(home, 'music-hero.jpg');

	await expect(shot(home)).toHaveAttribute('src', /^\/images\/\d+$/);
	const src = await shot(home).getAttribute('src');
	await page.reload();
	await expect(shot(slot(page, 'Home'))).toHaveAttribute('src', src!);
});

test('Scenario: Replace a domain hero photo', async ({ page, request }) => {
	await seed(request, { heroes: ['music'] });
	await open(page, '/settings');
	const music = slot(page, 'Music');
	const old = (await shot(music).getAttribute('src'))!;

	await upload(music, 'cover-violet.jpg');

	await expect(shot(music)).toHaveAttribute('src', /^\/images\/\d+$/);
	await expect(shot(music)).not.toHaveAttribute('src', old);
	expect((await request.get(old)).status()).toBe(404);
});
