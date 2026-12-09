import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { COPY } from '#lib/copy.ts';
import { getDb, closeDb } from '#lib/server/db.ts';
import { getHeroes, setHero } from '#lib/server/heroes.ts';
import { getImage } from '#lib/server/images.ts';
import { insertTestImage, testImage, useTestDb } from '#lib/server/testing.ts';
import { actions, load } from './+page.server.ts';

beforeEach(useTestDb);

afterEach(() => {
	closeDb();
	delete process.env.DATABASE_PATH;
});

const count = (table: string): number => Number(getDb().prepare(`SELECT count(*) AS n FROM ${table}`).get()?.n);

async function act(name: 'upload' | 'remove', world: string, image?: File) {
	const form = new FormData();
	form.set('world', world);
	if (image) form.set('image', image);
	const request = new Request(`http://localhost/settings?/${name}`, { method: 'POST', body: form });
	return (actions[name] as (e: never) => Promise<{ status?: number; data?: Record<string, unknown> } | { world: string }>)({ request } as never);
}

const png = (index = 0) => new File([testImage(index)], 'hero.png', { type: 'image/png' });

describe('settings load and actions', () => {
	it('Scenario: Upload a hero photo for Home (the action and the load)', async () => {
		expect(load({} as never)).toMatchObject({ world: 'home', heroes: {} });

		expect(await act('upload', 'home', png())).toEqual({ world: 'home' });

		const heroes = (load({} as never) as { heroes: Record<string, number> }).heroes;
		expect(Object.keys(heroes)).toEqual(['home']);
		expect(getImage(heroes.home!)?.mime).toBe('image/webp');
	});

	it('Scenario: Replace a domain hero photo (the action)', async () => {
		const old = insertTestImage(1);
		setHero('music', old);

		await act('upload', 'music', png(2));

		const now = getHeroes().music;
		expect(now).not.toBe(old);
		expect(getImage(now!)).not.toBeNull();
		expect(getImage(old)).toBeNull();
	});

	it('Scenario: Remove a hero photo (the action)', async () => {
		const old = insertTestImage(1);
		setHero('fashion', old);

		expect(await act('remove', 'fashion')).toEqual({ world: 'fashion' });

		expect(getHeroes().fashion).toBeUndefined();
		expect(getImage(old)).toBeNull();
		expect(count('images')).toBe(0);
	});

	it('Scenario: Unsupported hero file shows an inline error (a file the server cannot read)', async () => {
		const old = insertTestImage(1);
		setHero('books', old);
		const heic = new File([readFileSync('fixtures/heic/sample.heic')], 'sample.heic', { type: 'image/heic' });

		for (const file of [new File(['not a picture'], 'notes.txt', { type: 'text/plain' }), heic]) {
			const answer = await act('upload', 'books', file);
			expect(answer).toMatchObject({ status: 400, data: { world: 'books', error: COPY.imageType } });
		}
		expect(getHeroes().books).toBe(old);
		expect(count('images')).toBe(1);
	});

	it('Scenario: Oversize hero file shows an inline error (a file the server refuses)', async () => {
		const big = new File([new Uint8Array(17 * 1024 * 1024)], 'huge.jpg', { type: 'image/jpeg' });

		expect(await act('upload', 'animanga', big)).toMatchObject({ status: 400, data: { world: 'animanga', error: COPY.imageSize } });
		expect(count('images')).toBe(0);
		expect(getHeroes()).toEqual({});
	});

	it('refuses a world it does not know and a post without a file', async () => {
		await expect(act('upload', 'nowhere', png())).rejects.toMatchObject({ status: 400 });
		expect(await act('upload', 'home')).toMatchObject({ status: 400, data: { error: COPY.imageType } });
	});
});

describe('settings explanation', () => {
	const section = (() => {
		const contract = readFileSync('docs/functional-contract.md', 'utf8');
		return contract.slice(contract.indexOf('### 4.9 `/settings`'), contract.indexOf('### 4.10'));
	})();

	it('Scenario: Settings explanation matches the contract (the contract and the copy)', () => {
		expect(section).toContain(COPY.heroExplanation);
		expect(section).not.toContain('theme gradient');
		expect(COPY.heroExplanation).toBe(
			'Each world can have one photo, shown behind its title. Without one, the page shows a soft colour field. JPEG, PNG, WebP, GIF or AVIF, up to 16 MB.'
		);
	});
});
