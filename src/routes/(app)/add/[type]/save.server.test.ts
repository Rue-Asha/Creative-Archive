import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDb, closeDb } from '#lib/server/db.ts';
import { getEntry, listArtists } from '#lib/server/entries.ts';
import { getImage } from '#lib/server/images.ts';
import { insertEntryRow, useTestDb } from '#lib/server/testing.ts';
import { actions, load } from './+page.server.ts';

beforeEach(() => {
	useTestDb();
	vi.stubEnv('CREATIVE_ARCHIVE_TEST', '1');
});

afterEach(() => {
	vi.unstubAllEnvs();
	closeDb();
	delete process.env.DATABASE_PATH;
});

const count = (table: string): number => Number(getDb().prepare(`SELECT count(*) AS n FROM ${table}`).get()?.n);

function post(type: string, fields: Record<string, string>) {
	const form = new FormData();
	for (const [k, v] of Object.entries(fields)) form.append(k, v);
	const request = new Request(`http://localhost/add/${type}?/save`, { method: 'POST', body: form });
	return (actions.save as (e: never) => Promise<unknown>)({ params: { type }, request } as never);
}

interface Answer {
	returned: { status: number; data: { errors: Record<string, string> } };
	redirect: { status: number; location: string } | undefined;
}

// a redirect is thrown; the save answered with a failure is returned
async function answer(type: string, fields: Record<string, string>) {
	try {
		return { returned: (await post(type, fields)) as { status: number; data: { errors: Record<string, string> } } } as Answer;
	} catch (e) {
		return { redirect: e as { status: number; location: string } } as Answer;
	}
}

async function saved(type: string, fields: Record<string, string>) {
	const { redirect } = await answer(type, fields);
	expect(redirect?.status).toBe(303);
	const id = Number(/^\/entries\/(\d+)/.exec(redirect!.location)?.[1]);
	return { id, location: redirect!.location, entry: getEntry(id)! };
}

const loadOf = (type: string, query = 'manual=1') =>
	load({ params: { type }, url: new URL(`http://localhost/add/${type}?${query}`) } as never) as unknown as {
		world: string;
		type: string;
		manual: boolean;
		title: string;
	};

describe('add load', () => {
	it('an unknown type answers 404', () => {
		expect(() => loadOf('nothing')).toThrow(expect.objectContaining({ status: 404 }));
	});

	it('add pages name their domain as the world', () => {
		for (const [type, world] of [['album', 'music'], ['manga', 'animanga'], ['book', 'books'], ['piece', 'fashion']])
			expect(loadOf(type)).toMatchObject({ type, world });
	});

	it('hands the typed query to the manual form as the title', () => {
		expect(loadOf('book', 'manual=1&title=Kitchen')).toMatchObject({ manual: true, title: 'Kitchen' });
	});
});

describe('add save action, manual entries', () => {
	it('Scenario: Create an album manually from the form (the saved entry)', async () => {
		const { location, entry } = await saved('album', { title: 'Ctrl', 'details.year': '2017', 'details.recordType': 'ep', 'details.trackCount': '7' });

		expect(location).toMatch(/^\/entries\/\d+$/);
		expect(count('entries')).toBe(1);
		expect(entry).toMatchObject({ type: 'album', title: 'Ctrl', details: { year: 2017, recordType: 'ep', trackCount: 7 } });
	});

	it('Scenario: Status prefill reaches the piece form (the saved status)', async () => {
		const { entry } = await saved('piece', { title: 'Coat', status: 'owned' });

		expect(entry.status).toBe('owned');
	});

	it('Scenario: Empty title is not saved (the action refuses)', async () => {
		const { returned, redirect } = await answer('book', { title: '' });

		expect(redirect).toBeUndefined();
		expect(returned).toMatchObject({ status: 400, data: { errors: { title: 'Title is required' } } });
		expect(count('entries')).toBe(0);
	});

	it('names a missing name on a brand', async () => {
		const { returned } = await answer('brand', { title: '' });

		expect(returned.data.errors).toEqual({ title: 'Name is required' });
	});

	it('refuses a link that is not http or https next to its field and stores nothing', async () => {
		const { returned } = await answer('piece', { title: 'Coat', 'details.url': 'javascript:alert(1)' });

		expect(returned).toMatchObject({ status: 400, data: { errors: { 'details.url': 'Enter a valid http or https URL' } } });
		expect(count('entries')).toBe(0);
	});

	it('refuses a type it does not know', async () => {
		await expect(post('nothing', { title: 'x' })).rejects.toMatchObject({ status: 404 });
	});

	it('keeps the tags of the form, a comma-joined input arrives as separate tag fields', async () => {
		const form = new FormData();
		form.append('title', 'Kitchen Confidential');
		for (const t of ['memoir', 'food', 'essay']) form.append('tag', t);
		await expect(
			(actions.save as (e: never) => Promise<unknown>)({
				params: { type: 'book' },
				request: new Request('http://localhost/add/book?/save', { method: 'POST', body: form })
			} as never)
		).rejects.toMatchObject({ status: 303 });

		expect(getEntry(1)!.tags.map((t) => t.name).sort()).toEqual(['essay', 'food', 'memoir']);
	});
});

describe('add save action, autofill picks', () => {
	const blonde = {
		title: 'Blonde',
		artistName: 'Frank Ocean',
		provider: 'deezer',
		externalId: 'fake-al-1',
		coverUrl: '/__test/image/blonde.png',
		'details.year': '2016',
		'details.recordType': 'album',
		'details.trackCount': '17'
	};

	it('Scenario: Saved cover is stored locally (the stored image)', async () => {
		const { entry } = await saved('album', blonde);

		expect(entry.imageId).not.toBeNull();
		expect(getImage(entry.imageId!)?.mime).toBe('image/webp');
	});

	it('Scenario: Anime search prefills episodes (the saved total)', async () => {
		const { entry } = await saved('anime', {
			title: "Frieren: Beyond Journey's End",
			provider: 'anilist',
			externalId: 'fake-an-1',
			'details.altTitle': 'Sousou no Frieren',
			'details.year': '2023',
			'progress.episodes.total': '28'
		});

		expect(entry.progress.episodes).toEqual({ current: 0, total: 28 });
		expect(entry.details).toMatchObject({ altTitle: 'Sousou no Frieren', year: 2023 });
	});

	it('Scenario: Ongoing manga autofill leaves totals empty (the saved totals)', async () => {
		const { entry } = await saved('manga', {
			title: 'Vagabond',
			provider: 'anilist',
			externalId: 'fake-ma-1',
			'progress.chapters.total': '',
			'progress.volumes.total': ''
		});

		expect(entry.progress.chapters).toEqual({ current: 0, total: null });
		expect(entry.progress.volumes).toEqual({ current: 0, total: null });
	});

	it('Scenario: Original-script author stays editable (the saved author)', async () => {
		const { entry } = await saved('book', {
			title: 'Norwegian Wood',
			provider: 'openlibrary',
			externalId: 'fake-bk-1',
			'details.authors': 'Haruki Murakami'
		});

		expect(entry.details.authors).toEqual(['Haruki Murakami']);
	});

	it('Scenario: Cover download failure saves without cover (a cover that cannot be had)', async () => {
		const { location, entry } = await saved('book', {
			title: 'Broken',
			provider: 'openlibrary',
			externalId: 'fake-bk-3',
			coverUrl: '/__test/missing/broken.png'
		});

		expect(location).toBe(`/entries/${entry.id}?coverFailed=1`);
		expect(entry.imageId).toBeNull();
		expect(count('entries')).toBe(1);
		expect(count('images')).toBe(0);
	});

	it('Scenario: Cover download failure saves without cover (a result with no cover)', async () => {
		const { location, entry } = await saved('book', {
			title: 'Norwegian Wood (Vintage)',
			provider: 'openlibrary',
			externalId: 'fake-bk-2'
		});

		expect(location).toBe(`/entries/${entry.id}`);
		expect(entry.imageId).toBeNull();
		expect(count('images')).toBe(0);
	});

	it('Scenario: Autofill creates the artist with status none and photo (the saved artist)', async () => {
		const { entry } = await saved('album', { ...blonde, artistExternalId: 'fake-ar-1', addArtist: '1', artistImageUrl: '/__test/image/frank-ocean.png' });

		expect(count('entries')).toBe(2);
		const artist = getEntry(entry.artistId!)!;
		expect(artist).toMatchObject({ type: 'artist', title: 'Frank Ocean', status: 'none' });
		expect(artist.imageId).not.toBeNull();
		expect(getImage(artist.imageId!)?.mime).toBe('image/webp');
	});

	it('Scenario: Autofill links an existing artist (the saved link)', async () => {
		const artist = insertEntryRow({ type: 'artist', title: 'Frank Ocean', provider: 'deezer', externalId: 'fake-ar-1' });

		const { entry } = await saved('song', {
			title: 'Nikes',
			artistName: 'Frank Ocean',
			provider: 'deezer',
			externalId: 'fake-tr-1',
			artistExternalId: 'fake-ar-1',
			addArtist: '1',
			artistImageUrl: '/__test/image/frank-ocean.png'
		});

		expect(entry.artistId).toBe(artist);
		expect(count('entries')).toBe(2);
		expect(count('images')).toBe(0);
		expect(listArtists()).toEqual([{ id: artist, title: 'Frank Ocean' }]);
	});

	it('Scenario: Unticking Add artist stores the name only (the saved entry)', async () => {
		const { entry } = await saved('album', { ...blonde, artistExternalId: 'fake-ar-1', addArtist: '0' });

		expect(entry).toMatchObject({ artistName: 'Frank Ocean', artistId: null });
		expect(count('entries')).toBe(1);
	});
});
