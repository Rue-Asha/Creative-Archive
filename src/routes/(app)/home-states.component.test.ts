import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '../../lib/testing/component.ts';
import type { Collection, Entry, ShelfData } from '../../lib/types.ts';
import Page from './+page.svelte';
import type { PageProps } from './$types';

// an image src is never set: the browser would ask the dev server for /images/<id>, which opens the real database
// (data/) through the app's hooks, and the e2e harness test expects that directory not to change
beforeEach(() => {
	const setAttribute = Element.prototype.setAttribute;
	vi.spyOn(Element.prototype, 'setAttribute').mockImplementation(function (this: Element, name: string, value: string) {
		if (!(this instanceof HTMLImageElement && name === 'src')) setAttribute.call(this, name, value);
	});
});

afterEach(() => vi.restoreAllMocks());

const entry = (over: Partial<Entry>): Entry => ({
	id: 1,
	type: 'album',
	title: 'Blonde',
	status: null,
	rating: null,
	progress: {},
	kind: null,
	artistId: null,
	artistName: null,
	provider: null,
	externalId: null,
	imageId: null,
	details: {},
	tags: [],
	note: '',
	createdAt: '2026-01-01T10:00:00.000Z',
	updatedAt: '2026-01-01T10:00:00.000Z',
	...over
});

const collection = (over: Partial<Collection>): Collection => ({
	id: 1,
	name: 'Late Night',
	description: '',
	count: 0,
	collage: [],
	createdAt: '2026-01-01T10:00:00.000Z',
	updatedAt: '2026-01-01T10:00:00.000Z',
	...over
});

const recent = (domain: string, entries: Entry[]): ShelfData => ({ key: `recent-${domain}`, title: 'Recently added', count: entries.length, entries, href: `/${domain}` });
const progress = (entries: Entry[]): ShelfData => ({ key: 'progress', title: 'In progress', count: entries.length, entries, href: null });

const home = (shelves: ShelfData[], collections: Collection[], heroes: Record<string, number> = {}) =>
	render(Page, { data: { world: 'home', hero: null, heroes, coverflow: [], shelves, collections } } as unknown as PageProps);

describe('home states', () => {
	it('Scenario: Home shows the sections in order', async () => {
		const frieren = entry({ id: 1, type: 'anime', title: 'Frieren', status: 'progress', imageId: null });
		const blonde = entry({ id: 2, title: 'Blonde', imageId: null });
		const honey = entry({ id: 3, title: 'Honey', imageId: null });
		const piranesi = entry({ id: 4, type: 'book', title: 'Piranesi', imageId: null });
		const screen = await home(
			[progress([frieren]), recent('music', [honey, blonde]), recent('animanga', [frieren]), recent('books', [piranesi])],
			[collection({ id: 5, name: 'Late Night', count: 2, collage: [2, 4] })],
			{}
		);

		const tiles = screen.getByRole('region', { name: 'Domains', exact: true }).getByRole('link');
		expect(tiles.elements()).toHaveLength(4);
		const expected = [
			['Music', '/music', '2 entries'],
			['Animanga', '/animanga', '1 entry'],
			['Books', '/books', '1 entry'],
			['Fashion', '/fashion', 'No entries yet']
		];
		for (const [i, [name, href, count]] of expected.entries()) {
			await expect.element(tiles.nth(i)).toHaveAttribute('href', href);
			const text = tiles.nth(i).element().textContent!;
			expect(text).toContain(name);
			expect(text).toContain(count);
		}
		const region = (name: string) => screen.getByRole('region', { name, exact: true }).element();
		const sections = [region('Domains'), region('In progress'), region('Recently added'), region('Collections')];
		for (const [i, section] of sections.slice(1).entries())
			expect(sections[i].compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING, `section ${i + 1} follows section ${i}`).toBeTruthy();
		const collections = screen.getByRole('region', { name: 'Collections', exact: true });
		await expect.element(collections.getByRole('link', { name: 'All collections' })).toHaveAttribute('href', '/collections');
		await expect.element(collections.getByRole('link', { name: /Late Night/ })).toHaveAttribute('href', '/collections/5');
	});

	it('Scenario: Nothing in progress leaves the section out', async () => {
		const screen = await home(
			[recent('music', [entry({ title: 'Blonde', status: 'done' })]), recent('books', [entry({ id: 2, type: 'book', title: 'Piranesi', status: 'want' })])],
			[]
		);

		await expect.element(screen.getByRole('region', { name: 'In progress', exact: true })).not.toBeInTheDocument();
		await expect.element(screen.getByRole('region', { name: 'Domains', exact: true })).toBeVisible();
		await expect.element(screen.getByRole('region', { name: 'Recently added', exact: true })).toBeVisible();
		await expect.element(screen.getByRole('region', { name: 'Music', exact: true })).toBeVisible();
	});

	it('Scenario: Collections section shows collages', async () => {
		// the load lists collections newest first; the first one with images leads
		const screen = await home(
			[recent('music', [entry({ imageId: null })])],
			[
				collection({ id: 3, name: 'Empty one', count: 0 }),
				collection({ id: 2, name: 'Late Night', count: 3, collage: [1, 2, 3] }),
				collection({ id: 1, name: 'Summer', count: 1, collage: [3] })
			]
		);

		const links = screen.getByRole('region', { name: 'Collections', exact: true }).getByRole('list').getByRole('link');
		expect(links.elements()).toHaveLength(3);
		const first = links.nth(0).element();
		expect(first.textContent).toContain('Late Night');
		expect(first.textContent).toContain('3 entries');
		expect(first.getAttribute('href')).toBe('/collections/2');
		expect(first.querySelector('[role="img"][aria-label="Late Night collage"]')!.querySelectorAll('img')).toHaveLength(3);
		const second = links.nth(1).element();
		expect(second.textContent).toContain('Empty one');
		expect(second.textContent).toContain('0 entries');
		expect(second.querySelector('[role="img"][aria-label="Empty one collage"]')).not.toBeNull();
		expect(second.querySelectorAll('img')).toHaveLength(0);
		const third = links.nth(2).element();
		expect(third.textContent).toContain('Summer');
		expect(third.textContent).toContain('1 entry');
	});

	it('Scenario: No collections shows a New collection prompt', async () => {
		const screen = await home([recent('music', [entry({ imageId: null })])], []);

		const region = screen.getByRole('region', { name: 'Collections', exact: true });
		await expect.element(region.getByRole('link', { name: 'New collection' })).toHaveAttribute('href', '/collections');
		expect(region.getByRole('img').elements()).toHaveLength(0);
	});

	it('Scenario: Settings is reached from the Home header', async () => {
		const screen = await home([recent('music', [entry({})])], []);

		await expect.element(screen.getByRole('link', { name: 'Settings', exact: true })).toHaveAttribute('href', '/settings');
		expect(screen.getByRole('link', { name: 'Settings', exact: true }).elements()).toHaveLength(1);
	});
});
