import { describe, expect, it, vi } from 'vitest';
import { navigation, render } from '../../../../../lib/testing/component.ts';
import type { EntryInput, EntryType } from '../../../../../lib/types.ts';
import Page from './+page.svelte';
import type { PageProps } from './$types';

type Row = { type: EntryType; values: Partial<EntryInput>; label: 'Title' | 'Name'; fields: Record<string, string>; select?: Record<string, string> };

// what the edit load hands the form: the stored fields of one entry per type
const ROWS: Row[] = [
	{ type: 'album', values: { title: 'Blonde', details: { year: 2016, recordType: 'ep', trackCount: 17 } }, label: 'Title', fields: { Year: '2016', Tracks: '17' }, select: { Type: 'ep' } },
	{ type: 'artist', values: { title: 'Frank Ocean' }, label: 'Name', fields: {} },
	{ type: 'song', values: { title: 'Nights', details: { albumTitle: 'Blonde', year: 2016 } }, label: 'Title', fields: { Album: 'Blonde', Year: '2016' } },
	{
		type: 'anime',
		values: { title: 'Frieren', details: { altTitle: 'Sousou no Frieren', year: 2023 }, progress: { episodes: { current: 3, total: 28 } } },
		label: 'Title',
		fields: { 'Alternative title': 'Sousou no Frieren', Year: '2023', 'Episodes total': '28' }
	},
	{
		type: 'manga',
		values: { title: 'Vagabond', details: { altTitle: 'Bagabondo', year: 1998 }, progress: { chapters: { current: 3, total: 327 }, volumes: { current: 1, total: 37 } } },
		label: 'Title',
		fields: { 'Alternative title': 'Bagabondo', Year: '1998', 'Chapters total': '327', 'Volumes total': '37' }
	},
	{ type: 'book', values: { title: 'Dune', details: { authors: ['Frank Herbert', 'Brian Herbert'], year: 1965 } }, label: 'Title', fields: { Authors: 'Frank Herbert\nBrian Herbert', Year: '1965' } },
	{
		type: 'brand',
		values: { title: 'Studio Nicholson', kind: 'brand', details: { url: 'https://studionicholson.example/', description: 'Calm London label.' } },
		label: 'Name',
		fields: { URL: 'https://studionicholson.example/', Description: 'Calm London label.' },
		select: { Kind: 'brand' }
	},
	{
		type: 'site',
		values: { title: 'Vestiaire', kind: 'shop', details: { url: 'https://vestiaire.example/', description: 'Second-hand pieces.' } },
		label: 'Name',
		fields: { URL: 'https://vestiaire.example/', Description: 'Second-hand pieces.' },
		select: { Kind: 'shop' }
	},
	{
		type: 'influencer',
		values: { title: 'Kinfolk', details: { handles: { instagram: 'kinfolk', website: 'https://kinfolk.example/' } } },
		label: 'Name',
		fields: { Instagram: 'kinfolk', Website: 'https://kinfolk.example/' }
	},
	{
		type: 'magazine',
		values: { title: 'Apartamento', details: { handles: { instagram: 'apartamentomagazine', youtube: 'apartamento' } } },
		label: 'Name',
		fields: { Instagram: 'apartamentomagazine', YouTube: 'apartamento' }
	},
	{
		type: 'piece',
		values: { title: 'Wool coat', status: 'owned', details: { brand: 'Margaret Howell', url: 'https://mh.example/coat', price: '€ 450' } },
		label: 'Name',
		fields: { Brand: 'Margaret Howell', URL: 'https://mh.example/coat', Price: '€ 450' },
		select: { Status: 'owned' }
	},
	{ type: 'look', values: { title: 'Autumn layers', details: { sourceUrl: 'https://look.example/autumn' } }, label: 'Title', fields: { 'Source URL': 'https://look.example/autumn' } }
];

const open = (type: EntryType, values: Partial<EntryInput>) =>
	render(Page, { data: { world: 'music', id: 1, type, heading: values.title!, values, artists: [], tags: [] }, form: null } as unknown as PageProps);

describe('edit states', () => {
	it('Scenario: Edit opens every type with its values', async () => {
		for (const row of ROWS) {
			const screen = await open(row.type, row.values);
			await expect.element(screen.getByLabelText(row.label, { exact: true }), { message: row.type }).toHaveValue(row.values.title!);
			for (const [label, value] of Object.entries(row.fields)) await expect.element(screen.getByLabelText(label, { exact: true }), { message: `${row.type} ${label}` }).toHaveValue(value);
			for (const [label, value] of Object.entries(row.select ?? {})) await expect.element(screen.getByLabelText(label, { exact: true }), { message: `${row.type} ${label}` }).toHaveValue(value);
			const status = screen.getByLabelText('Status', { exact: true });
			if (row.type === 'piece') await expect.element(status).toBeVisible();
			else await expect.element(status, { message: `${row.type} has no Status` }).not.toBeInTheDocument();
			await expect.element(screen.getByLabelText('Rating'), { message: `${row.type} has no Rating` }).not.toBeInTheDocument();
			await expect.element(screen.getByLabelText(/current/i), { message: `${row.type} has no current progress` }).not.toBeInTheDocument();
			await screen.unmount();
		}
	});

	it('Scenario: Edited form asks before leaving', async () => {
		const screen = await open('album', { title: 'Blonde' });
		await screen.getByLabelText('Title', { exact: true }).fill('Blond');
		const dialog = screen.getByRole('alertdialog', { name: 'Discard changes?' });
		// Kit calls the beforeNavigate callbacks with the navigation about to happen; Home is the Main navigation's link
		const [guard] = navigation.beforeNavigate.mock.calls.at(-1)!;
		const home = () => {
			const cancel = vi.fn();
			guard({ type: 'link', willUnload: false, to: { url: new URL('http://localhost/') }, cancel } as never);
			return cancel;
		};

		expect(home()).toHaveBeenCalledOnce();
		await expect.element(dialog).toBeVisible();
		await dialog.getByRole('button', { name: 'Keep editing' }).click();
		await expect.element(dialog).not.toBeInTheDocument();
		await expect.element(screen.getByLabelText('Title', { exact: true })).toHaveValue('Blond');

		expect(home()).toHaveBeenCalledOnce();
		await dialog.getByRole('button', { name: 'Discard' }).click();
		await expect.poll(() => navigation.goto).toHaveBeenCalledExactlyOnceWith(new URL('http://localhost/'));
	});
});
