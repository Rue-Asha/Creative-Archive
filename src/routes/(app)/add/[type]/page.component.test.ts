import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TYPES } from '#lib/entries/config.ts';
import { fakeProviders } from '#lib/server/providers/fake.ts';
import { STORAGE_KEY } from '#lib/shell/toast.ts';
import { navigation, render } from '#lib/testing/component.ts';
import type { MediaType } from '#lib/types.ts';
import Page from './+page.svelte';

beforeEach(() => {
	sessionStorage.clear();
	// the canned answers the e2e server gives, minus the cover images that would not load here
	vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
		const url = new URL(String(input), 'http://localhost');
		const type = /^\/add\/(\w+)\/search$/.exec(url.pathname)![1] as MediaType;
		const found = await fakeProviders[TYPES[type].provider!].search(type, url.searchParams.get('q')!, new AbortController().signal);
		return new Response(JSON.stringify({ results: found.map((r) => ({ ...r, coverUrl: null })) }));
	});
});

afterEach(() => vi.restoreAllMocks());

async function pick(type: MediaType, query: string, name: string | RegExp) {
	const data = { world: TYPES[type].domain, type, manual: false, title: '', initialStatus: undefined, artists: [], tags: [] };
	const screen = await render(Page, { data, form: null } as never);
	await screen.getByRole('searchbox').fill(query);
	await screen.getByRole('list', { name: 'Search results' }).getByRole('button', { name }).click();
	return screen;
}

const exact = { exact: true };

describe('add page, picking a search result', () => {
	it('Scenario: Picking a result prefills the form', async () => {
		const screen = await pick('album', 'Blonde', /Blonde/);

		await expect.element(screen.getByLabelText('Title', exact)).toHaveValue('Blonde');
		await expect.element(screen.getByLabelText('Artist', exact)).toHaveValue('Frank Ocean');
		await expect.element(screen.getByLabelText('Year')).toHaveValue('2016');
		await expect.element(screen.getByLabelText('Type')).toHaveValue('album');
		await expect.element(screen.getByLabelText('Tracks')).toHaveValue('17');
		await expect.element(screen.getByLabelText('Add artist')).toBeChecked();
		for (const label of ['Title', 'Artist', 'Year', 'Type', 'Tracks']) await expect.element(screen.getByLabelText(label, exact)).toBeEnabled();
		expect(screen.getByRole('searchbox').elements()).toHaveLength(0);
	});

	it('Scenario: Anime search prefills episodes (the form)', async () => {
		const screen = await pick('anime', 'Frieren', /Frieren/);

		await expect.element(screen.getByLabelText('Episodes total')).toHaveValue('28');
		await expect.element(screen.getByLabelText('Alternative title')).toHaveValue('Sousou no Frieren');
		await expect.element(screen.getByLabelText('Year')).toHaveValue('2023');
	});

	it('Scenario: Ongoing manga autofill leaves totals empty (the form)', async () => {
		const screen = await pick('manga', 'Vagabond', /Vagabond/);

		await expect.element(screen.getByLabelText('Chapters total')).toHaveValue('');
		await expect.element(screen.getByLabelText('Volumes total')).toHaveValue('');
	});

	it('Scenario: Original-script author stays editable (the pick)', async () => {
		const screen = await pick('book', 'Norwegian', /村上春樹/);

		const authors = screen.getByLabelText('Authors');
		await expect.element(authors).toHaveValue('村上春樹');
		await authors.fill('Haruki Murakami');
		await expect.element(authors).toHaveValue('Haruki Murakami');
	});

	it('posts the provider ids, the cover and the artist image with the form, and Add artist decides whether the artist comes along', async () => {
		// the cover urls stay in the results this time; no image src is set, so nothing is requested from the dev server
		const setAttribute = Element.prototype.setAttribute;
		vi.spyOn(Element.prototype, 'setAttribute').mockImplementation(function (this: Element, name: string, value: string) {
			if (!(this instanceof HTMLImageElement && name === 'src')) setAttribute.call(this, name, value);
		});
		vi.mocked(fetch).mockImplementation(async (input) => {
			const url = new URL(String(input), 'http://localhost');
			const found = await fakeProviders.deezer.search('album', url.searchParams.get('q')!, new AbortController().signal);
			return new Response(JSON.stringify({ results: found }));
		});
		const screen = await pick('album', 'Blonde', /Blonde/);
		const hidden = (name: string) => screen.container.querySelector<HTMLInputElement>(`input[type="hidden"][name="${name}"]`)?.value;

		expect([hidden('provider'), hidden('externalId'), hidden('artistExternalId'), hidden('addArtist')]).toEqual(['deezer', 'fake-al-1', 'fake-ar-1', '1']);
		expect(hidden('coverUrl')).toBe('/__test/image/blonde.png');
		expect(hidden('artistImageUrl')).toBe('/__test/image/frank-ocean.png');

		await screen.getByLabelText('Add artist').click();

		await expect.element(screen.getByLabelText('Add artist')).not.toBeChecked();
		expect(hidden('addArtist')).toBe('0');
	});

	it('Scenario: Cover download failure saves without cover (the notice)', async () => {
		await pick('book', 'Norwegian', /Vintage/);
		const leave = navigation.beforeNavigate.mock.calls[0][0] as (n: unknown) => void;

		leave({ to: { url: new URL('http://localhost/entries/3?coverFailed=1') } });

		expect(JSON.parse(sessionStorage.getItem(STORAGE_KEY)!)).toEqual(['Cover could not be downloaded']);
	});

	it('shows no cover notice when the save landed without the flag', async () => {
		await pick('book', 'Norwegian', /Vintage/);
		const leave = navigation.beforeNavigate.mock.calls[0][0] as (n: unknown) => void;

		leave({ to: { url: new URL('http://localhost/entries/3') } });

		expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
	});
});

describe('add page, a search without a result', () => {
	it.each([
		['Scenario: Provider error offers Add manually with the query (the page)', 'book', 'error', 'failed', 'Search is unavailable right now'],
		['Scenario: Provider timeout offers Add manually with the query (the page)', 'anime', 'timeout', 'timeout', 'Search is unavailable right now'],
		['Scenario: No results offers Add manually with the query (the page)', 'album', 'zzzz', null, 'No results']
	] as const)('%s', async (_name, type, query, code, message) => {
		const data = { world: TYPES[type].domain, type, manual: false, title: '', initialStatus: undefined, artists: [], tags: [] };
		vi.mocked(fetch).mockImplementation(async () => new Response(JSON.stringify(code === null ? { results: [] } : { error: code })));
		const screen = await render(Page, { data, form: null } as never);

		await screen.getByRole('searchbox').fill(query);
		await expect.element(screen.getByRole('status')).toHaveTextContent(message);
		await expect.element(screen.getByRole('link', { name: 'Add manually' })).toHaveAttribute('href', `?manual=1&title=${query}`);
		expect(screen.getByLabelText('Title', exact).elements()).toHaveLength(0);
	});

	it('the manual form opens with the query as its title and no search', async () => {
		const data = { world: 'books' as const, type: 'book' as const, manual: true, title: 'error', initialStatus: undefined, artists: [], tags: [] };

		const screen = await render(Page, { data, form: null } as never);

		await expect.element(screen.getByLabelText('Title', exact)).toHaveValue('error');
		expect(screen.getByRole('searchbox').elements()).toHaveLength(0);
	});
});
