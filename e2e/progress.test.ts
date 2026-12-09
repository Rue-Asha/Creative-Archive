import { expect, test } from './fixtures.ts';
import { calm, countSaves, open, reset, seed } from './helpers.ts';

test.beforeEach(async ({ page, request }) => {
	await calm(page);
	await reset(request);
});

// the component tests stub the page's fetch and reload; this one runs the real form actions and a real reload
test('entry page controls save through the form actions and survive a reload', async ({ page, request }) => {
	const {
		entries: [id]
	} = await seed(request, {
		entries: [{ type: 'anime', title: 'Frieren', status: 'want', progress: { episodes: { current: 0, total: 28 } } }]
	});
	const saved = countSaves(page);
	await open(page, `/entries/${id}`);
	await page.getByRole('button', { name: 'Episodes: one more', exact: true }).click();
	await page.getByRole('spinbutton', { name: 'Rating', exact: true }).fill('8.75');
	await page.getByRole('spinbutton', { name: 'Rating', exact: true }).press('Enter');
	await page.getByRole('button', { name: /^Status:/ }).click();
	await page.getByRole('menuitemradio', { name: 'Watched' }).click();
	await saved(3);
	await page.reload();

	await expect(page.getByRole('button', { name: 'Status: Watched', exact: true })).toBeVisible();
	await expect(page.getByRole('group', { name: 'Episodes', exact: true })).toContainText('1 / 28');
	await expect(page.getByRole('spinbutton', { name: 'Rating', exact: true })).toHaveValue('8.75');
});

test('a progress post with an empty value is refused and changes nothing', async ({ page, request }) => {
	const {
		entries: [id]
	} = await seed(request, {
		entries: [{ type: 'anime', title: 'Frieren', status: 'progress', progress: { episodes: { current: 27, total: 28 } } }]
	});
	await open(page, `/entries/${id}`);
	const res = await page.evaluate(async () => {
		const body = new FormData();
		body.set('key', 'episodes');
		body.set('value', '');
		const r = await fetch('?/progress', { method: 'POST', body, headers: { accept: 'application/json', 'x-sveltekit-action': 'true' } });
		return r.text();
	});

	expect(res).toContain('failure');
	await page.reload();
	await expect(page.getByRole('group', { name: 'Episodes', exact: true })).toContainText('27 / 28');
});
