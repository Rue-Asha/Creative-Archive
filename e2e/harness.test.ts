import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { dataBeforeBoot, expect, test } from './fixtures.ts';
import { open, reset, seed } from './helpers.ts';

test('Scenario: App is hydrated before tests interact', async ({ page }) => {
	await open(page, '/');

	expect(await page.locator('html[data-hydrated]').count()).toBe(1);
});

test('Scenario: Each worker gets its own server and database', async ({ request, server, baseURL }, info) => {
	await reset(request);
	await seed(request, { entries: [{ type: 'album', title: 'Worker Check' }] });

	expect(server.port).toBe(Number(process.env.PORT ?? 4173) + info.workerIndex);
	expect(server.db).toBe(resolve(`.e2e/${server.port}.db`));
	expect(baseURL).toBe(`http://localhost:${server.port}`);
	expect(readFileSync(server.db).length).toBeGreaterThan(0);
	expect(existsSync('data') ? readdirSync('data').sort() : [], 'nothing written under data/').toEqual(dataBeforeBoot);
	const res = await request.get('/__test/counts');
	expect((await res.json()).entries).toBe(1);
});
