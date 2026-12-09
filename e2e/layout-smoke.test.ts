import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures.ts';
import { calm, open, pastViewport, reset, seed } from './helpers.ts';

const spaced = 'An Exceptionally Long Title That Keeps Going Well Past Any Phone Width And Then Some More';
const unbroken = 'Supercalifragilisticexpialidocious-Pneumonoultramicroscopicsilicovolcanoconiosis-Floccinaucinihilipilification';

// the worst-case seed: long and unbreakable titles, tags and notes, images, a rating, progress and a collection
async function corePages(request: Parameters<typeof reset>[0]): Promise<[string, string][]> {
	await reset(request);
	const {
		entries: [album]
	} = await seed(request, {
		entries: [
			{
				type: 'album',
				title: spaced,
				status: 'done',
				rating: 8,
				image: true,
				details: { year: 2004 },
				tags: ['a rather long tag name', 'night', 'slow'],
				note: unbroken
			},
			{ type: 'album', title: unbroken, status: 'want', image: true },
			{ type: 'anime', title: 'Frieren', status: 'progress', progress: { episodes: { current: 3, total: 28 } }, image: true }
		],
		heroes: ['home', 'music'],
		collections: [{ name: spaced, entries: [0, 1] }]
	});
	return [
		['Home', '/'],
		['Domain list', '/music/albums'],
		['Entry', `/entries/${album}`],
		['Add form', '/add/album?manual=1']
	];
}

test('Scenario: Core pages do not scroll sideways @both', async ({ page, request }) => {
	await calm(page);
	for (const [name, path] of await corePages(request)) {
		await open(page, path);

		const { scroll, client } = await page.evaluate(() => ({
			scroll: document.documentElement.scrollWidth,
			client: document.documentElement.clientWidth
		}));
		expect(scroll, name).toBeLessThanOrEqual(client);
		expect(await pastViewport(page), `${name}: wider than the viewport`).toEqual([]);
	}
});

test('Scenario: Core pages have no serious accessibility violations', async ({ page, request }) => {
	// an axe scan per core page, more than one test's budget once three CI workers share the runner
	test.slow();
	await calm(page);
	for (const [name, path] of await corePages(request)) {
		await open(page, path);

		const builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']);
		const { violations, passes } = await builder.analyze();
		expect(passes.length, `${name}: axe ran`).toBeGreaterThan(0);
		const serious = violations
			.filter((v) => v.impact === 'serious' || v.impact === 'critical')
			.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
		expect(serious, name).toEqual([]);
	}
});
