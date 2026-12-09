import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getDb, closeDb } from '#lib/server/db.ts';
import { createEntry, getEntry } from '#lib/server/entries.ts';
import { listTags } from '#lib/server/tags.ts';
import { insertEntryRow, useTestDb } from '#lib/server/testing.ts';
import { actions, load } from './+page.server.ts';

beforeEach(useTestDb);

afterEach(() => {
	closeDb();
	delete process.env.DATABASE_PATH;
});

const count = (table: string): number => Number(getDb().prepare(`SELECT count(*) AS n FROM ${table}`).get()?.n);

type Loaded = { world: string; id: number; heading: string; values: Record<string, unknown>; tags: { name: string }[] };
const loadOf = (id: number | string) => load({ params: { id: String(id) } } as never) as unknown as Loaded;

async function save(id: number, fields: [string, string][]) {
	const form = new FormData();
	for (const [k, v] of fields) form.append(k, v);
	const request = new Request(`http://localhost/entries/${id}/edit?/save`, { method: 'POST', body: form });
	try {
		return { returned: await (actions.save as (e: never) => Promise<unknown>)({ params: { id: String(id) }, request } as never) };
	} catch (e) {
		return { redirect: e as { status: number; location: string } };
	}
}

describe('edit load', () => {
	it('the edit form opens with every stored field', () => {
		const piece = createEntry({
			type: 'piece',
			title: 'Wool Coat',
			status: 'owned',
			details: { brand: 'Maison', url: 'https://piece.example/coat', price: '240 EUR' },
			note: 'too big'
		});
		const influencer = createEntry({ type: 'influencer', title: 'Someone', details: { handles: { instagram: 'someone', website: 'https://someone.example' } } });
		const book = createEntry({ type: 'book', title: 'Good Omens', details: { authors: ['Terry Pratchett', 'Neil Gaiman'], year: 1990 } });
		const site = createEntry({ type: 'brand', title: 'Zalando', kind: 'shop' });

		expect(loadOf(piece).values).toMatchObject({
			title: 'Wool Coat',
			status: 'owned',
			details: { brand: 'Maison', url: 'https://piece.example/coat', price: '240 EUR' },
			note: 'too big'
		});
		expect(loadOf(influencer).values.details).toEqual({ handles: { instagram: 'someone', website: 'https://someone.example' } });
		expect(loadOf(book).values.details).toEqual({ authors: ['Terry Pratchett', 'Neil Gaiman'], year: 1990 });
		expect(loadOf(site).values.kind).toBe('shop');
	});

	it('an unknown entry answers 404', () => {
		expect(() => loadOf(999999)).toThrow(expect.objectContaining({ status: 404 }));
		expect(() => loadOf('abc')).toThrow(expect.objectContaining({ status: 404 }));
	});

	it('edit pages name their domain as the world', () => {
		const manga = insertEntryRow({ type: 'manga', title: 'Vagabond' });
		const book = insertEntryRow({ type: 'book', title: 'Kitchen' });

		expect([loadOf(manga).world, loadOf(book).world]).toEqual(['animanga', 'books']);
	});

	it('only used tags are suggested', async () => {
		const album = insertEntryRow({ type: 'album', title: 'Blonde', tags: ['Ästhetik'] });
		const book = insertEntryRow({ type: 'book', title: 'Kitchen Confidential' });
		expect(loadOf(book).tags.map((t) => t.name)).toEqual(['Ästhetik']);

		await save(album, [['title', 'Blonde']]);

		expect(loadOf(book).tags).toEqual([]);
	});
});

describe('edit save action', () => {
	it('Scenario: Edit changes are saved (the stored entry)', async () => {
		const id = insertEntryRow({ type: 'manga', title: 'Vagabond', progress: { chapters: { current: 3, total: 10 } } });
		expect(loadOf(id).values.progress).toMatchObject({ chapters: { current: 3, total: 10 } });

		const { redirect } = await save(id, [['title', 'Vagabond (Deluxe)'], ['progress.chapters.total', '327'], ['progress.volumes.total', '']]);

		expect(redirect).toMatchObject({ status: 303, location: `/entries/${id}` });
		expect(getEntry(id)).toMatchObject({ title: 'Vagabond (Deluxe)', progress: { chapters: { current: 3, total: 327 } } });
	});

	it('changing the kind of a brand moves it to the shops side', async () => {
		const id = insertEntryRow({ type: 'brand', title: 'Zalando', kind: 'brand' });

		await save(id, [['title', 'Zalando'], ['kind', 'shop']]);

		expect(getEntry(id)?.kind).toBe('shop');
	});

	it('Scenario: Add a tag with autocomplete (the saved tag)', async () => {
		insertEntryRow({ type: 'album', title: 'Blonde', tags: ['Ästhetik'] });
		const book = insertEntryRow({ type: 'book', title: 'Kitchen Confidential' });

		await save(book, [['title', 'Kitchen Confidential'], ['tag', 'Ästhetik']]);

		expect(getEntry(book)!.tags.map((t) => t.name)).toEqual(['Ästhetik']);
	});

	it('Scenario: Typing an existing tag in other case reuses it (the saved tag)', async () => {
		insertEntryRow({ type: 'album', title: 'Blonde', tags: ['Ästhetik'] });
		const book = insertEntryRow({ type: 'book', title: 'Kitchen Confidential' });

		await save(book, [['title', 'Kitchen Confidential'], ['tag', 'ÄSTHETIK']]);

		expect(getEntry(book)!.tags.map((t) => t.name)).toEqual(['Ästhetik']);
		expect(count('tags')).toBe(1);
	});

	it('Scenario: Remove a tag (the saved entry and the tag list)', async () => {
		const album = insertEntryRow({ type: 'album', title: 'Blonde', tags: ['Ästhetik'] });

		await save(album, [['title', 'Blonde']]);

		expect(getEntry(album)!.tags).toEqual([]);
		expect(count('tags')).toBe(0);
		expect(listTags()).toEqual([]);
	});

	it('answers a failed save with its messages and keeps the entry', async () => {
		const id = insertEntryRow({ type: 'book', title: 'Keep' });

		const { returned } = await save(id, [['title', '']]);

		expect(returned).toMatchObject({ status: 400, data: { errors: { title: 'Title is required' } } });
		expect(getEntry(id)?.title).toBe('Keep');
	});
});
