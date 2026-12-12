import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from '#lib/testing/component.ts';
import type { SearchResult } from '#lib/server/providers/types.ts';
import SearchPanel from './SearchPanel.svelte';

const COVER = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';

const blonde: SearchResult = {
	provider: 'deezer',
	externalId: 'fake-al-1',
	type: 'album',
	title: 'Blonde',
	creator: 'Frank Ocean',
	year: 2016,
	coverUrl: COVER,
	details: { year: 2016 }
};

let answer: (url: string) => unknown;
let fetched: string[];

beforeEach(() => {
	fetched = [];
	vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
		const url = String(input);
		fetched.push(url);
		return new Response(JSON.stringify(answer(url)), { headers: { 'content-type': 'application/json' } });
	});
});

afterEach(() => vi.restoreAllMocks());

const asked = () => fetched.map((u) => new URL(u, 'http://localhost').searchParams.get('q'));

describe('SearchPanel', () => {
	it('Scenario: Search shows results with cover, title, creator and year (the row)', async () => {
		answer = () => ({ results: [blonde] });
		const screen = await render(SearchPanel, { type: 'album', onpick: vi.fn() });

		await screen.getByRole('searchbox').fill('Blonde');

		const row = screen.getByRole('list', { name: 'Search results' }).getByRole('listitem').first();
		await expect.element(row.getByText('Blonde', { exact: true })).toBeVisible();
		await expect.element(row.getByText('Frank Ocean', { exact: false })).toBeVisible();
		await expect.element(row.getByText('2016', { exact: false })).toBeVisible();
		await expect.element(row.getByRole('presentation')).toHaveAttribute('src', COVER);
	});

	it('Scenario: Typing is debounced', async () => {
		answer = () => ({ results: [blonde] });
		const screen = await render(SearchPanel, { type: 'album', onpick: vi.fn() });

		await userEvent.type(screen.getByRole('searchbox'), 'Blonde');

		await expect.element(screen.getByRole('list', { name: 'Search results' }).getByRole('listitem')).toHaveLength(1);
		expect(asked()).toEqual(['Blonde']);
	});

	it('Scenario: Existing entry shows Already in your archive (the row)', async () => {
		answer = () => ({ results: [{ ...blonde, existingId: 7 }] });
		const screen = await render(SearchPanel, { type: 'album', onpick: vi.fn() });

		await screen.getByRole('searchbox').fill('Blonde');

		const results = screen.getByRole('list', { name: 'Search results' });
		await expect.element(results.getByRole('link', { name: /Already in your archive/ })).toHaveAttribute('href', '/entries/7');
		expect(results.getByRole('button').elements()).toHaveLength(0);
	});

	it('hands a picked result to the page', async () => {
		answer = () => ({ results: [blonde] });
		const onpick = vi.fn();
		const screen = await render(SearchPanel, { type: 'album', onpick });

		await screen.getByRole('searchbox').fill('Blonde');
		await screen.getByRole('list', { name: 'Search results' }).getByRole('button', { name: /Blonde/ }).click();

		expect(onpick).toHaveBeenCalledExactlyOnceWith(blonde);
	});

	it.each([
		['Scenario: Provider error offers Add manually with the query (the panel)', { error: 'failed' }, 'Search is unavailable right now', 'error'],
		['Scenario: Provider timeout offers Add manually with the query (the panel)', { error: 'timeout' }, 'Search is unavailable right now', 'timeout'],
		['Scenario: No results offers Add manually with the query (the panel)', { results: [] }, 'No results', 'zzzz']
	])('%s', async (_name, body, message, query) => {
		answer = () => body;
		const screen = await render(SearchPanel, { type: 'book', onpick: vi.fn() });

		await screen.getByRole('searchbox').fill(query);

		await expect.element(screen.getByText(message)).toBeVisible();
		await expect.element(screen.getByRole('link', { name: 'Add manually' })).toHaveAttribute('href', `?manual=1&title=${query}`);
	});

	it('Add manually without a query opens the empty manual form', async () => {
		const screen = await render(SearchPanel, { type: 'book', onpick: vi.fn() });

		await expect.element(screen.getByRole('link', { name: 'Add manually' })).toHaveAttribute('href', '?manual=1');
		expect(fetched).toEqual([]);
	});

	it('Enter searches at once and a failing request shows the unavailable message', async () => {
		answer = () => {
			throw new Error('offline');
		};
		const screen = await render(SearchPanel, { type: 'book', onpick: vi.fn() });

		await screen.getByRole('searchbox').fill('Kitchen');
		await userEvent.keyboard('{Enter}');

		await expect.element(screen.getByText('Search is unavailable right now')).toBeVisible();
		expect(asked()).toEqual(['Kitchen']);
	});

	it('clearing the field drops the results and sends nothing more', async () => {
		answer = () => ({ results: [blonde] });
		const screen = await render(SearchPanel, { type: 'album', onpick: vi.fn() });
		await screen.getByRole('searchbox').fill('Blonde');
		await expect.element(screen.getByRole('list', { name: 'Search results' })).toBeVisible();

		await screen.getByRole('searchbox').fill('');

		await expect.element(screen.getByRole('list', { name: 'Search results' })).not.toBeInTheDocument();
		expect(fetched).toHaveLength(1);
	});
});
