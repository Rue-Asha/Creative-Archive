import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getDb, closeDb } from '#lib/server/db.ts';
import { getEntry } from '#lib/server/entries.ts';
import { insertEntryRow, useTestDb } from '#lib/server/testing.ts';
import { actions } from './+page.server.ts';

beforeEach(useTestDb);

afterEach(() => {
	closeDb();
	delete process.env.DATABASE_PATH;
});

const count = (table: string): number => Number(getDb().prepare(`SELECT count(*) AS n FROM ${table}`).get()?.n);

async function remove(id: number) {
	const request = new Request(`http://localhost/entries/${id}?/delete`, { method: 'POST', body: new FormData() });
	try {
		await (actions.delete as (e: never) => unknown)({ params: { id: String(id) }, request } as never);
	} catch (e) {
		return e as { status: number; location: string };
	}
	throw new Error('the delete did not redirect');
}

describe('delete action', () => {
	it('Scenario: Delete asks first and returns to the list (the action)', async () => {
		const id = insertEntryRow({ type: 'album', title: 'Blonde', image: true, tags: ['summer'] });
		expect(count('images')).toBe(1);

		const redirect = await remove(id);

		expect(redirect).toMatchObject({ status: 303, location: '/music/albums' });
		expect(getEntry(id)).toBeNull();
		expect(count('entries')).toBe(0);
		expect(count('images')).toBe(0);
		expect(count('entry_tags')).toBe(0);
	});

	it('each type returns to its own list', async () => {
		const ids = [
			insertEntryRow({ type: 'anime', title: 'Frieren' }),
			insertEntryRow({ type: 'brand', title: 'Vinted', kind: 'shop' }),
			insertEntryRow({ type: 'look', title: 'Autumn layers' }),
			insertEntryRow({ type: 'book', title: 'Norwegian Wood' })
		];

		const locations = [];
		for (const id of ids) locations.push((await remove(id)).location);

		expect(locations).toEqual(['/animanga/anime', '/fashion/brands-shops', '/fashion/looks', '/books/books']);
	});

	it('Scenario: Deleting an artist keeps the name text (the delete action)', async () => {
		const artist = insertEntryRow({ type: 'artist', title: 'Frank Ocean' });
		const album = insertEntryRow({ type: 'album', title: 'Blonde', artist });

		const redirect = await remove(artist);

		expect(redirect.location).toBe('/music/artists');
		expect(getEntry(album)).toMatchObject({ artistName: 'Frank Ocean', artistId: null });
	});

	it('answers 404 for an entry that is gone, so a second delete changes nothing', async () => {
		const id = insertEntryRow({ type: 'album', title: 'Blonde' });
		await remove(id);

		expect(await remove(id)).toMatchObject({ status: 404 });
		expect(count('entries')).toBe(0);
	});
});
