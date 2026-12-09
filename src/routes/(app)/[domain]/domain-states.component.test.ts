import { describe, expect, it } from 'vitest';
import { render } from '../../../lib/testing/component.ts';
import type { Entry, ShelfData } from '../../../lib/types.ts';
import Page from './+page.svelte';
import type { PageProps } from './$types';

const entry = (over: Partial<Entry>): Entry => ({
	id: 1,
	type: 'anime',
	title: 'Frieren',
	status: 'progress',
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

const shelf = (key: string, title: string, entries: Entry[], href: string | null): ShelfData => ({ key, title, count: entries.length, entries, href });

const domain = (world: string, shelves: ShelfData[]) => render(Page, { data: { world, hero: null, shelves } } as unknown as PageProps);

describe('domain states', () => {
	it('Scenario: In progress shelf on a media domain', async () => {
		// the load puts the watching anime on the In progress shelf and leaves the done manga to its own list
		const frieren = entry({ id: 1, title: 'Frieren' });
		const vagabond = entry({ id: 2, type: 'manga', title: 'Vagabond', status: 'done' });
		const animanga = await domain('animanga', [
			shelf('progress', 'In progress', [frieren], null),
			shelf('anime', 'Anime', [frieren], '/animanga/anime'),
			shelf('manga', 'Manga', [vagabond], '/animanga/manga')
		]);
		const progress = animanga.getByRole('region', { name: 'In progress', exact: true });
		expect(progress.element().textContent).toContain('Frieren');
		expect(progress.element().textContent).not.toContain('Vagabond');
		await animanga.unmount();

		const fashion = await domain('fashion', [shelf('magazine', 'Magazines', [entry({ id: 3, type: 'magazine', title: 'Vestoj', status: null })], '/fashion/magazines')]);
		await expect.element(fashion.getByRole('region', { name: 'Magazines', exact: true })).toBeVisible();
		await expect.element(fashion.getByRole('region', { name: 'In progress', exact: true })).not.toBeInTheDocument();
	});

	it('Scenario: Empty domain keeps sub-types and Add', async () => {
		const screen = await domain('books', []);

		const subTypes = screen.getByRole('navigation', { name: 'Sub-types' });
		expect(subTypes.getByRole('link').elements().map((a) => a.textContent?.trim())).toEqual(['Books']);
		await expect.element(screen.getByRole('button', { name: 'Add' })).toBeVisible();
		expect(screen.getByRole('region').elements()).toHaveLength(0);
		await expect.element(screen.getByRole('link', { name: 'Add a book' })).toHaveAttribute('href', '/add/book');
		await expect.element(screen.getByRole('list', { name: 'Books key facts' })).not.toBeInTheDocument();
	});
});
