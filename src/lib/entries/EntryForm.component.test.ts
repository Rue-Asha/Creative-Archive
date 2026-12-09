import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forms, render } from '#lib/testing/component.ts';
import { COPY } from '#lib/copy.ts';
import { STORAGE_KEY } from '#lib/shell/toast.ts';
import type { EntryInput, EntryType } from '#lib/types.ts';
import EntryForm from './EntryForm.svelte';

beforeEach(() => sessionStorage.clear());

function form(type: EntryType, values: Partial<EntryInput> = {}, extra: Record<string, unknown> = {}) {
	return render(EntryForm, { type, values, artists: [], tags: [], action: '?/save', ...extra });
}

const exact = { exact: true };

describe('EntryForm fields', () => {
	it('Scenario: Form shows the fields of its type', async () => {
		let screen = await form('anime');
		for (const label of ['Alternative title', 'Year', 'Episodes total']) await expect.element(screen.getByLabelText(label)).toBeVisible();
		await expect.element(screen.getByLabelText('Title', exact)).toBeVisible();
		screen.unmount();

		screen = await form('piece');
		await expect.element(screen.getByLabelText('Name', exact)).toBeVisible();
		for (const label of ['Brand', 'URL', 'Price', 'Status']) await expect.element(screen.getByLabelText(label, exact)).toBeVisible();
		screen.unmount();

		screen = await form('influencer');
		await expect.element(screen.getByLabelText('Name', exact)).toBeVisible();
		for (const label of ['Instagram', 'TikTok', 'YouTube', 'Website']) await expect.element(screen.getByLabelText(label)).toBeVisible();
	});

	it('Scenario: Status prefill reaches the piece form (the field)', async () => {
		const screen = await form('piece', { status: 'owned' });

		await expect.element(screen.getByLabelText('Status', exact)).toHaveValue('owned');
	});

	it('the edit form shows the stored fields of its type', async () => {
		let screen = await form(
			'piece',
			{ title: 'Wool Coat', status: 'owned', details: { brand: 'Maison', url: 'https://piece.example/coat', price: '240 EUR' }, note: 'too big' },
			{ mode: 'edit' }
		);
		await expect.element(screen.getByLabelText('Name', exact)).toHaveValue('Wool Coat');
		await expect.element(screen.getByLabelText('Brand')).toHaveValue('Maison');
		await expect.element(screen.getByLabelText('URL')).toHaveValue('https://piece.example/coat');
		await expect.element(screen.getByLabelText('Price')).toHaveValue('240 EUR');
		await expect.element(screen.getByLabelText('Status')).toHaveValue('owned');
		await expect.element(screen.getByLabelText('Note')).toHaveValue('too big');
		screen.unmount();

		screen = await form('influencer', { title: 'Someone', details: { handles: { instagram: 'someone', website: 'https://someone.example' } } }, { mode: 'edit' });
		await expect.element(screen.getByLabelText('Instagram')).toHaveValue('someone');
		await expect.element(screen.getByLabelText('TikTok')).toHaveValue('');
		await expect.element(screen.getByLabelText('Website')).toHaveValue('https://someone.example');
		screen.unmount();

		screen = await form('book', { title: 'Good Omens', details: { authors: ['Terry Pratchett', 'Neil Gaiman'], year: 1990 } }, { mode: 'edit' });
		await expect.element(screen.getByLabelText('Authors')).toHaveValue('Terry Pratchett\nNeil Gaiman');
		await expect.element(screen.getByLabelText('Year')).toHaveValue('1990');
		screen.unmount();

		screen = await form('brand', { title: 'Zalando', kind: 'shop' }, { mode: 'edit' });
		await expect.element(screen.getByLabelText('Kind')).toHaveValue('shop');
	});

	it('Scenario: Edit changes are saved (the form opens on the stored totals)', async () => {
		const screen = await form('manga', { title: 'Vagabond', progress: { chapters: { current: 3, total: 10 } } }, { mode: 'edit' });

		await expect.element(screen.getByLabelText('Chapters total')).toHaveValue('10');
		await screen.getByLabelText('Title', exact).fill('Vagabond (Deluxe)');
		await screen.getByLabelText('Chapters total').fill('327');
		await expect.element(screen.getByLabelText('Title', exact)).toHaveValue('Vagabond (Deluxe)');
		await expect.element(screen.getByLabelText('Chapters total')).toHaveValue('327');
	});

	it('Scenario: Original-script author stays editable (the field)', async () => {
		const screen = await form('book', { title: 'Norwegian Wood', details: { authors: ['村上春樹'] } }, { prefilled: true });

		const authors = screen.getByLabelText('Authors');
		await expect.element(authors).toHaveValue('村上春樹');
		await authors.fill('Haruki Murakami');
		await expect.element(authors).toHaveValue('Haruki Murakami');
	});
});

describe('EntryForm messages', () => {
	it('Scenario: Empty title is not saved (the message)', async () => {
		const screen = await form('book', {}, { errors: { title: COPY.titleRequired } });

		await expect.element(screen.getByText('Title is required')).toBeVisible();
		await expect.element(screen.getByLabelText('Title', exact)).toHaveAttribute('aria-invalid', 'true');
	});

	it('names a missing name on a brand', async () => {
		const screen = await form('brand', {}, { errors: { title: COPY.nameRequired } });

		await expect.element(screen.getByText('Name is required')).toBeVisible();
	});

	it('typing in a field clears its message', async () => {
		const screen = await form('book', {}, { errors: { title: COPY.titleRequired } });
		await expect.element(screen.getByText('Title is required')).toBeVisible();

		await screen.getByLabelText('Title', exact).fill('N');

		expect(screen.getByText('Title is required').elements()).toHaveLength(0);
	});

	it('a bad link is refused next to its field', async () => {
		const screen = await form('piece', { title: 'Coat' }, { errors: { 'details.url': COPY.invalidUrl } });

		await expect.element(screen.getByText('Enter a valid http or https URL')).toBeVisible();
		await expect.element(screen.getByLabelText('URL')).toHaveAttribute('aria-invalid', 'true');
	});
});

describe('EntryForm submit', () => {
	async function submitOf(type: EntryType = 'book') {
		await form(type, { title: 'Once' });
		return forms.enhance.mock.calls[0][1] as NonNullable<Parameters<typeof forms.enhance>[1]>;
	}
	const input = (cancel = vi.fn()) => ({ cancel }) as never;

	it('Scenario: Double submit creates one entry (the form sends once)', async () => {
		const submit = await submitOf();
		const first = vi.fn();
		const second = vi.fn();

		submit(input(first));
		submit(input(second));

		expect(first).not.toHaveBeenCalled();
		expect(second).toHaveBeenCalledOnce();
	});

	it('Scenario: Toast confirms save (a redirect raises it)', async () => {
		const submit = await submitOf();
		const after = (await submit(input())) as (o: unknown) => Promise<void>;

		await after({ result: { type: 'redirect', status: 303, location: '/entries/1' }, update: async () => {} });

		expect(JSON.parse(sessionStorage.getItem(STORAGE_KEY)!)).toEqual(['Saved']);
	});

	it('a failed save shows no toast and lets the form send again', async () => {
		const submit = await submitOf();
		const after = (await submit(input())) as (o: unknown) => Promise<void>;
		await after({ result: { type: 'failure', status: 400, data: { errors: { title: 'x' } } }, update: async () => {} });

		expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
		const again = vi.fn();
		submit(input(again));
		expect(again).not.toHaveBeenCalled();
	});
});
