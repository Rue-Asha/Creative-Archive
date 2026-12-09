import { expect, test } from './fixtures.ts';
import { calm, open, reset, seed } from './helpers.ts';

test.beforeEach(async ({ page, request }) => {
	await calm(page);
	await reset(request);
});

const WORLDS = ['music', 'animanga', 'books', 'fashion'] as const;

test('Scenario: World screens carry their world and the night stage', async ({ page, request }) => {
	const {
		entries: [book, piece]
	} = await seed(request, { entries: [{ type: 'book', title: 'Dune' }, { type: 'piece', title: 'Wool coat', status: 'owned' }] });
	const screens: [string, string][] = [
		...WORLDS.map((w) => [`/${w}`, w] as [string, string]),
		['/music/albums', 'music'],
		['/fashion/wardrobe', 'fashion'],
		[`/entries/${book}`, 'books'],
		[`/entries/${book}/edit`, 'books'],
		[`/entries/${piece}`, 'fashion'],
		['/add/anime', 'animanga']
	];
	for (const [path, name] of screens) {
		await open(page, path);
		await expect(page.locator('.app'), path).toHaveAttribute('data-world', name);
		await expect(page.locator('.app'), path).toHaveAttribute('data-stage', 'night');
	}
});

test('Scenario: The status bar takes the screen\'s colour', async ({ page, request }) => {
	const {
		entries: [book]
	} = await seed(request, { entries: [{ type: 'book', title: 'Dune' }] });
	const theme = page.locator('head meta[name="theme-color"]');
	const screens: [string, string][] = [
		['/', '#E7E2DC'],
		['/collections', '#E7E2DC'],
		['/settings', '#E7E2DC'],
		['/music', '#2A191C'],
		['/animanga', '#11142B'],
		['/books', '#16252A'],
		['/fashion', '#29211D'],
		[`/entries/${book}`, '#16252A']
	];
	for (const [path, color] of screens) {
		await open(page, path);
		await expect(theme, path).toHaveCount(1);
		await expect(theme, path).toHaveAttribute('content', color);
	}
	await open(page, '/');
	const nav = page.viewportSize()!.width < 1024 ? page.locator('.dock') : page.locator('.app-bar');
	await nav.getByRole('link', { name: 'Books', exact: true }).click();
	await page.waitForURL('**/books');
	await expect(theme).toHaveCount(1);
	await expect(theme).toHaveAttribute('content', '#16252A');
});
