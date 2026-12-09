import { expect, test } from './fixtures.ts';
import type { Page } from '@playwright/test';
import { calm, cardOf as card, countSaves, open, progressGroup as group, reset, seed } from './helpers.ts';

test.beforeEach(async ({ page, request }) => {
	await calm(page);
	await reset(request);
});

// the component test stubs the card's fetch and reload; this one saves through the real action and reads the entry page
test('a card step is saved and the entry page agrees', async ({ page, request }) => {
	const {
		entries: [id]
	} = await seed(request, {
		entries: [{ type: 'anime', title: 'Frieren', status: 'progress', progress: { episodes: { current: 5, total: 28 } } }]
	});
	const saved = countSaves(page);
	await open(page, '/animanga/anime');
	await card(page, 'Frieren').getByRole('button', { name: 'Episodes: one more', exact: true }).click();

	await expect(group(card(page, 'Frieren'), 'Episodes', 'Frieren')).toContainText('6 / 28');
	await saved(1);
	await open(page, `/entries/${id}`);
	await expect(group(page, 'Episodes')).toContainText('6 / 28');
});

// every heading on the page, in reading order, as its level
const outline = (page: Page) =>
	page.getByRole('heading').evaluateAll((els) => els.map((el) => Number(el.getAttribute('aria-level') ?? el.tagName.slice(1))));

const noSkips = (levels: number[], label: string) => {
	expect(levels[0], `${label} starts at h1`).toBe(1);
	levels.forEach((level, i) => i && expect(level, `${label} heading ${i}`).toBeLessThanOrEqual(levels[i - 1] + 1));
};

test('card headings sit one level under their section', async ({ page, request }) => {
	await seed(request, {
		entries: [
			{ type: 'album', title: 'Blonde', status: 'done' },
			{ type: 'anime', title: 'Frieren', status: 'progress', progress: { episodes: { current: 3, total: 28 } } }
		]
	});
	await open(page, '/music/albums');
	const list = page.getByRole('region', { name: 'Albums list', exact: true });

	await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
	await expect(list.getByRole('heading', { level: 2, name: 'Albums list', exact: true })).toBeAttached();
	await expect(card(list, 'Blonde').getByRole('heading', { level: 3, name: 'Blonde', exact: true })).toBeVisible();
	noSkips(await outline(page), 'list');

	await open(page, '/');
	const recent = page.getByRole('region', { name: 'Recently added', exact: true });
	const music = recent.getByRole('region', { name: 'Music', exact: true });
	const inProgress = page.getByRole('region', { name: 'In progress', exact: true });
	await expect(recent.getByRole('heading', { level: 2, name: 'Recently added', exact: true })).toBeVisible();
	await expect(music.getByRole('heading', { level: 3, name: 'Music', exact: true })).toBeVisible();
	await expect(card(music, 'Blonde').getByRole('heading', { level: 4, name: 'Blonde', exact: true })).toBeVisible();
	await expect(inProgress.getByRole('heading', { level: 2, name: 'In progress', exact: true })).toBeVisible();
	await expect(card(inProgress, 'Frieren').getByRole('heading', { level: 3, name: 'Frieren', exact: true })).toBeAttached();
	noSkips(await outline(page), 'home');
});
