import { get } from 'svelte/store';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { flush, toasts } from '#lib/shell/toast.ts';
import { navigation, render } from '#lib/testing/component.ts';
import type { Entry } from '#lib/types.ts';
import Page from './+page.svelte';

type Screen = Awaited<ReturnType<typeof render>>;

const entry = (over: Partial<Entry>): Entry => ({
	id: 1,
	type: 'album',
	title: 'Blonde',
	status: 'want',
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
	createdAt: '2026-01-01T00:00:00.000Z',
	updatedAt: '2026-01-01T00:00:00.000Z',
	...over
});

const anime = (current: number, status: Entry['status'] = 'progress') =>
	entry({ id: 3, type: 'anime', title: 'Frieren', status, progress: { episodes: { current, total: 28 } } });

const load = (e: Entry) => ({ data: { world: 'music', entry: e, works: [], collections: [], memberOf: [] } }) as never;

// a stand-in for the page's form actions: every save is applied to `stored`, and the next load carries it
let stored: Entry;
const sent: string[] = [];

function serve(url: string, body: FormData): Response {
	const action = url.split('?/')[1];
	const f = (key: string) => body.get(key) as string;
	sent.push([`?/${action}`, ...[...body.entries()].map(([k, v]) => `${k}=${v}`)].join(' '));
	if (action === 'status') stored = { ...stored, status: f('status') as Entry['status'] };
	if (action === 'rating') stored = { ...stored, rating: f('rating') === '' ? null : Number(f('rating')) };
	if (action === 'progress') {
		const key = f('key') as 'episodes' | 'chapters';
		const p = stored.progress[key]!;
		const next = body.has('delta') ? p.current + Number(f('delta')) : Number(f('value'));
		stored = { ...stored, progress: { ...stored.progress, [key]: { ...p, current: next } }, status: stored.status === 'want' && next > 0 ? 'progress' : stored.status };
	}
	return new Response(JSON.stringify({ type: 'success' }));
}

async function open(e: Entry) {
	stored = e;
	const screen = await render(Page, load(e));
	navigation.invalidateAll.mockImplementation(async () => {
		await screen.rerender(load(stored));
	});
	return screen;
}

const saves = () => sent;
const pill = (screen: Screen, current: string) => screen.getByRole('button', { name: `Status: ${current}`, exact: true });
const field = (screen: Screen) => screen.getByRole('spinbutton', { name: 'Rating', exact: true });
const group = (screen: Screen, label: string) => screen.getByRole('group', { name: label, exact: true });
const more = (screen: Screen, label: string) => screen.getByRole('button', { name: `${label}: one more`, exact: true });
const reads = (locator: { element(): Element }, text: string) =>
	expect.poll(() => locator.element().textContent?.replace(/\s+/g, ' ').trim()).toContain(text);
const messages = () => (flush(), get(toasts).map((t) => t.message));

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
	sessionStorage.clear();
	navigation.invalidateAll.mockReset();
	sent.length = 0;
	fetchMock = vi.fn(async (url: string, init: RequestInit) => serve(url, init.body as FormData));
	vi.stubGlobal('fetch', fetchMock);
});

describe('entry page status', () => {
	it('Scenario: Set status from the detail page', async () => {
		const screen = await open(entry({}));
		await pill(screen, 'Want to listen').click();
		await screen.getByRole('menuitemradio', { name: 'Listened' }).click();

		await expect.element(pill(screen, 'Listened')).toBeVisible();
		await expect.poll(() => saves()).toEqual(['?/status status=done']);
		await expect.poll(() => navigation.invalidateAll.mock.calls.length).toBe(1);
		await expect.element(pill(screen, 'Listened')).toBeVisible();
	});

	it('Scenario: Set a piece status from the detail page', async () => {
		const screen = await open(entry({ type: 'piece', title: 'Wool Coat', status: 'wishlist' }));
		await pill(screen, 'Wishlist').click();
		await screen.getByRole('menuitemradio', { name: 'Owned' }).click();

		await expect.element(pill(screen, 'Owned')).toBeVisible();
		await expect.poll(() => saves()).toEqual(['?/status status=owned']);
		await expect.poll(() => navigation.invalidateAll.mock.calls.length).toBe(1);
		await expect.element(pill(screen, 'Owned')).toBeVisible();
	});

	it('Scenario: Status labels follow the domain', async () => {
		const cases: [Partial<Entry>, string[]][] = [
			[{ type: 'album' }, ['No status', 'Want to listen', 'Listening', 'Listened', 'Dropped']],
			[{ type: 'anime', progress: { episodes: { current: 0, total: 28 } } }, ['No status', 'Plan to watch', 'Watching', 'Watched', 'Dropped']],
			[{ type: 'manga', progress: { chapters: { current: 0, total: null }, volumes: { current: 0, total: null } } }, ['No status', 'Want to read', 'Reading', 'Read', 'Dropped']],
			[{ type: 'book' }, ['No status', 'Want to read', 'Reading', 'Read', 'Dropped']]
		];
		for (const [over, labels] of cases) {
			const screen = await render(Page, load(entry({ ...over, status: 'none' })));
			await pill(screen, 'No status').click();

			const items = screen.getByRole('menu', { name: 'Status' }).getByRole('menuitemradio');
			await expect.poll(() => items.elements().map((el) => el.textContent?.trim())).toEqual(labels);
			await screen.unmount();
		}
	});

	it('Scenario: Failed save on the detail page shows a toast and reverts', async () => {
		fetchMock.mockImplementationOnce(async () => {
			throw new TypeError('Failed to fetch');
		});
		const screen = await open(entry({}));
		await pill(screen, 'Want to listen').click();
		await screen.getByRole('menuitemradio', { name: 'Listened' }).click();
		await field(screen).click();
		for (let i = 0; i < 8; i++) await userEvent.keyboard('{ArrowUp}');

		await expect.poll(messages).toContain("Couldn't save — try again");
		await expect.element(pill(screen, 'Want to listen')).toBeVisible();
		await expect.poll(() => fetchMock.mock.calls.length).toBe(9);
		await expect.poll(() => saves().filter((s) => s.startsWith('?/rating')).length).toBe(8);
		await expect.element(field(screen)).toHaveAttribute('aria-valuenow', '2');
	});

	it('a failed save does not block the saves after it', async () => {
		fetchMock.mockImplementationOnce(async () => {
			throw new TypeError('Failed to fetch');
		});
		const screen = await open(entry({}));
		await pill(screen, 'Want to listen').click();
		await screen.getByRole('menuitemradio', { name: 'Listened' }).click();
		await field(screen).fill('4.5');
		await userEvent.keyboard('{Enter}');

		await expect.poll(() => fetchMock.mock.calls.length).toBe(2);
		expect(saves()).toEqual(['?/rating rating=4.5']);
		await expect.element(field(screen)).toHaveValue('4.5');
		await expect.element(pill(screen, 'Want to listen')).toBeVisible();
	});
});

describe('entry page rating', () => {
	it('typing a rating saves it once through the rating action', async () => {
		const screen = await open(entry({}));
		await field(screen).fill('8.75');
		await userEvent.keyboard('{Enter}');

		await expect.poll(() => saves()).toEqual(['?/rating rating=8.75']);
		await expect.poll(() => navigation.invalidateAll.mock.calls.length).toBe(1);
		await expect.element(field(screen)).toHaveValue('8.75');
		await expect.element(field(screen)).toHaveAttribute('aria-valuenow', '8.75');
		await expect.element(field(screen)).toHaveAttribute('aria-valuetext', '8.75 of 10');
	});

	it('steps and arrow keys save one rating each', async () => {
		const screen = await open(entry({ rating: 7 }));
		await screen.getByRole('button', { name: 'Rating: one more' }).click();
		await screen.getByRole('button', { name: 'Rating: one more' }).click();
		await expect.element(field(screen)).toHaveValue('7.5');
		await field(screen).click();
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(field(screen)).toHaveValue('7.25');
		(field(screen).element() as HTMLInputElement).blur();

		await expect.poll(() => saves()).toEqual(['?/rating rating=7.25', '?/rating rating=7.5', '?/rating rating=7.25']);
	});

	it('an invalid rating sends nothing', async () => {
		const screen = await open(entry({ rating: 7 }));
		await field(screen).fill('8.755');
		await userEvent.keyboard('{Enter}');

		await expect.element(screen.getByText('Rating must be between 0 and 10 with up to two decimals')).toBeVisible();
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('Scenario: Zero is a rating', async () => {
		const screen = await open(entry({ rating: 7 }));
		await field(screen).fill('0');
		await userEvent.keyboard('{Enter}');

		await expect.poll(() => saves()).toEqual(['?/rating rating=0']);
		await expect.element(field(screen)).toHaveValue('0');
		await expect.element(field(screen)).toHaveAttribute('aria-valuetext', '0 of 10');
	});

	it('Scenario: Clear the rating', async () => {
		const screen = await open(entry({ rating: 8 }));
		await screen.getByRole('button', { name: 'Clear rating' }).click();

		await expect.poll(() => saves()).toEqual(['?/rating rating=']);
		await expect.element(field(screen)).toHaveValue('');
		await expect.element(field(screen)).toHaveAttribute('aria-valuetext', 'Not rated');
		await expect.element(screen.getByRole('button', { name: 'Clear rating' })).not.toBeInTheDocument();
	});
});

describe('entry page progress', () => {
	it('progress above zero moves want to in progress', async () => {
		const screen = await open(anime(0, 'want'));
		await more(screen, 'Episodes').click();

		await expect.element(pill(screen, 'Watching')).toBeVisible();
		await expect.poll(() => saves()).toEqual(['?/progress key=episodes delta=1']);
		await expect.poll(() => navigation.invalidateAll.mock.calls.length).toBe(1);
		await expect.element(pill(screen, 'Watching')).toBeVisible();
	});

	it('Scenario: Reaching the total offers Mark as watched', async () => {
		const screen = await open(anime(27));
		await expect.element(screen.getByRole('button', { name: 'Mark as watched' })).not.toBeInTheDocument();
		await more(screen, 'Episodes').click();

		await reads(group(screen, 'Episodes'), '28 / 28');
		await screen.getByRole('button', { name: 'Mark as watched' }).click();
		await expect.element(pill(screen, 'Watched')).toBeVisible();
		await expect.element(screen.getByRole('button', { name: 'Mark as watched' })).not.toBeInTheDocument();
		await expect.poll(() => saves()).toEqual(['?/progress key=episodes delta=1', '?/status status=done']);
	});

	it('Scenario: Reaching the chapter total offers Mark as read', async () => {
		const monster = entry({
			id: 4,
			type: 'manga',
			title: 'Monster',
			status: 'progress',
			progress: { chapters: { current: 99, total: 100 }, volumes: { current: 5, total: null } }
		});
		const screen = await open(monster);
		await more(screen, 'Chapters').click();
		await screen.getByRole('button', { name: 'Mark as read' }).click();

		await expect.element(pill(screen, 'Read')).toBeVisible();
	});

	it('an anime already watched at its total offers nothing', async () => {
		const screen = await open(anime(28, 'done'));

		await reads(group(screen, 'Episodes'), '/ 28');
		await expect.element(screen.getByRole('button', { name: 'Mark as watched' })).not.toBeInTheDocument();
	});

	it('books and albums have no progress controls', async () => {
		for (const type of ['book', 'album'] as const) {
			const screen = await render(Page, load(entry({ type, status: 'none' })));
			await expect.element(screen.getByRole('heading', { level: 1 })).toBeVisible();
			await expect.element(screen.getByRole('group')).not.toBeInTheDocument();
			await screen.unmount();
		}
	});
});
