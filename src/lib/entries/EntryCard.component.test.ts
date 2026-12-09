import { get } from 'svelte/store';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { navigation, render } from '#lib/testing/component.ts';
import { flush, toasts } from '#lib/shell/toast.ts';
import type { Entry } from '#lib/types.ts';
import EntryCard from './EntryCard.svelte';

type Screen = Awaited<ReturnType<typeof render>>;

const entry = (over: Partial<Entry>): Entry => ({
	id: 1,
	type: 'anime',
	title: 'Frieren',
	status: 'progress',
	rating: null,
	progress: { episodes: { current: 5, total: 28 } },
	kind: null,
	artistId: null,
	artistName: null,
	provider: null,
	externalId: null,
	imageId: null,
	details: {},
	tags: [],
	note: '',
	createdAt: '2026-01-01T00:00:00.000Z',
	updatedAt: '2026-01-01T00:00:00.000Z',
	...over
});

const manga = entry({
	id: 2,
	type: 'manga',
	title: 'Vagabond',
	progress: { chapters: { current: 40, total: null }, volumes: { current: 4, total: null } }
});

const saved = () => new Response(JSON.stringify({ type: 'success' }));
const bodies = (fetchMock: ReturnType<typeof vi.fn>) =>
	fetchMock.mock.calls.map(([url, init]) => [String(url), [...(init.body as FormData).entries()].map(([k, v]) => `${k}=${v}`).join(' ')]);
const group = (screen: Screen, label: string, title: string) => screen.getByRole('group', { name: `${label}, ${title}`, exact: true });
const buttonIn = (screen: Screen, name: string) => screen.getByRole('button', { name, exact: true });

const reads = (locator: { element(): Element }, text: string) =>
	expect.poll(() => locator.element().textContent?.replace(/\s+/g, ' ').trim()).toContain(text);

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
	sessionStorage.clear();
	navigation.invalidateAll.mockReset();
	fetchMock = vi.fn(async () => saved());
	vi.stubGlobal('fetch', fetchMock);
});

describe('EntryCard progress', () => {
	it('Scenario: Progress on the card', async () => {
		const screen = await render(EntryCard, { entry: entry({}) });
		navigation.invalidateAll.mockImplementation(async () => {
			await screen.rerender({ entry: entry({ progress: { episodes: { current: 6, total: 28 } } }) });
		});
		await reads(group(screen, 'Episodes', 'Frieren'), '5 / 28');
		await buttonIn(screen, 'Episodes: one more').click();

		await reads(group(screen, 'Episodes', 'Frieren'), '6 / 28');
		await expect.poll(() => bodies(fetchMock)).toEqual([['/entries/1?/progress', 'key=episodes delta=1']]);
		await expect.poll(() => navigation.invalidateAll.mock.calls.length).toBe(1);
	});

	it('a manga card steps chapters and an unknown total reads "n / ?"', async () => {
		const screen = await render(EntryCard, { entry: manga });
		navigation.invalidateAll.mockImplementation(async () => {
			await screen.rerender({ entry: { ...manga, progress: { ...manga.progress, chapters: { current: 41, total: null } } } });
		});
		await reads(group(screen, 'Chapters', 'Vagabond'), '/ ?');
		await expect.element(screen.getByRole('group', { name: /^Volumes/ })).not.toBeInTheDocument();
		await buttonIn(screen, 'Chapters: one more').click();

		await reads(group(screen, 'Chapters', 'Vagabond'), '41 / ?');
		await expect.poll(() => bodies(fetchMock)).toEqual([['/entries/2?/progress', 'key=chapters delta=1']]);
	});

	it('a card control sits only on in-progress anime and manga', async () => {
		const done = await render(EntryCard, { entry: entry({ title: 'Done One', status: 'done', progress: { episodes: { current: 12, total: 12 } } }) });
		await expect.element(done.getByRole('article')).toBeVisible();
		await expect.element(done.getByRole('group')).not.toBeInTheDocument();
		await done.unmount();

		const album = await render(EntryCard, { entry: entry({ type: 'album', title: 'Listening', progress: {} }) });
		await expect.element(album.getByRole('article')).toBeVisible();
		await expect.element(album.getByRole('group')).not.toBeInTheDocument();
	});

	it('Scenario: Failed save on the card shows a toast and reverts', async () => {
		fetchMock.mockImplementationOnce(async () => new Response('{}', { status: 500 }));
		const screen = await render(EntryCard, { entry: entry({}) });
		navigation.invalidateAll.mockImplementation(async () => {
			await screen.rerender({ entry: entry({ progress: { episodes: { current: 6, total: 28 } } }) });
		});
		await buttonIn(screen, 'Episodes: one more').click();

		await expect.poll(() => (flush(), get(toasts).map((t) => t.message))).toContain("Couldn't save — try again");
		await reads(group(screen, 'Episodes', 'Frieren'), '5 / 28');
		await buttonIn(screen, 'Episodes: one more').click();

		await reads(group(screen, 'Episodes', 'Frieren'), '6 / 28');
		await expect.poll(() => fetchMock.mock.calls.length).toBe(2);
		await expect.poll(() => navigation.invalidateAll.mock.calls.length).toBe(1);
	});

	it('Scenario: Activating the value on a card stays on the list', async () => {
		const screen = await render(EntryCard, { entry: entry({}) });
		navigation.invalidateAll.mockImplementation(async () => {
			await screen.rerender({ entry: entry({ progress: { episodes: { current: 6, total: 28 } } }) });
		});
		await buttonIn(screen, 'Episodes 5 of 28').click();
		await screen.getByRole('textbox', { name: 'Episodes', exact: true }).fill('6');
		await userEvent.keyboard('{Enter}');

		await reads(group(screen, 'Episodes', 'Frieren'), '6');
		await expect.poll(() => bodies(fetchMock)).toEqual([['/entries/1?/progress', 'key=episodes value=6']]);
		expect(navigation.goto).not.toHaveBeenCalled();
	});
});
