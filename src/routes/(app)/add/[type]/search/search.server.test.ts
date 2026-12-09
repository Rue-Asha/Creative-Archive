import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closeDb } from '#lib/server/db.ts';
import { insertEntryRow, useTestDb } from '#lib/server/testing.ts';
import { GET } from './+server.ts';

beforeEach(() => {
	useTestDb();
	vi.stubEnv('CREATIVE_ARCHIVE_TEST', '1');
});

afterEach(() => {
	vi.unstubAllEnvs();
	closeDb();
	delete process.env.DATABASE_PATH;
});

async function search(type: string, q: string) {
	const res = await GET({ params: { type }, url: new URL(`http://localhost/add/${type}/search?q=${encodeURIComponent(q)}`) } as never);
	return res.json();
}

describe('GET /add/[type]/search', () => {
	it('Scenario: Search shows results with cover, title, creator and year (the answer)', async () => {
		const { results } = await search('album', 'Blonde');

		expect(results).toHaveLength(1);
		expect(results[0]).toMatchObject({ title: 'Blonde', creator: 'Frank Ocean', year: 2016, coverUrl: '/__test/image/blonde.png' });
		expect(results[0]).not.toHaveProperty('existingId');
	});

	it('Scenario: Existing entry shows Already in your archive (the answer names the entry)', async () => {
		const id = insertEntryRow({ type: 'album', title: 'Blonde', provider: 'deezer', externalId: 'fake-al-1' });

		const { results } = await search('album', 'Blonde');

		expect(results).toHaveLength(1);
		expect(results[0].existingId).toBe(id);
	});

	it('Scenario: Provider error offers Add manually with the query (the answer says it failed)', async () => {
		expect(await search('book', 'error')).toEqual({ error: 'failed' });
	});

	it('Scenario: Provider timeout offers Add manually with the query (the answer says it timed out)', async () => {
		expect(await search('anime', 'timeout')).toEqual({ error: 'timeout' });
	});

	it('Scenario: No results offers Add manually with the query (the answer is empty)', async () => {
		expect(await search('album', 'zzzz')).toEqual({ results: [] });
	});

	it('answers an empty list for a blank query and 404 for a type without a provider', async () => {
		expect(await search('album', '  ')).toEqual({ results: [] });
		await expect(search('piece', 'coat')).rejects.toMatchObject({ status: 404 });
		await expect(search('nothing', 'x')).rejects.toMatchObject({ status: 404 });
	});
});
