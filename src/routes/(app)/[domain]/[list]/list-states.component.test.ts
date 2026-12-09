import { describe, expect, it } from 'vitest';
import { appPage, navigation, render } from '../../../../lib/testing/component.ts';
import type { Entry } from '../../../../lib/types.ts';
import Page from './+page.svelte';
import type { PageProps } from './$types';

const entry = (over: Partial<Entry>): Entry => ({
	id: 1,
	type: 'album',
	title: 'Blonde',
	status: null,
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
	createdAt: '2026-01-01T10:00:00.000Z',
	updatedAt: '2026-01-01T10:00:00.000Z',
	...over
});

const list = (slug: string, data: { world: string; type: string; label: string; total: number; entries: Entry[] }) => {
	appPage.url = new URL(`http://localhost/${data.world}/${slug}`);
	appPage.params = { domain: data.world, list: slug };
	return render(Page, { data: { tags: [], fixedStatus: false, state: {}, ...data } } as unknown as PageProps);
};

const titles = (root: ParentNode = document) => [...root.querySelectorAll('[data-card-title]')].map((el) => el.textContent?.trim());

describe('list states', () => {
	it('Scenario: Add shows only when the list has entries', async () => {
		const magazines = [entry({ id: 1, type: 'magazine', title: 'Vestoj' })];
		const one = await list('magazines', { world: 'fashion', type: 'magazine', label: 'Magazines', total: 1, entries: magazines });
		await expect.element(one.getByRole('link', { name: 'Add', exact: true })).toHaveAttribute('href', '/add/magazine');
		expect(one.getByRole('link', { name: 'Add', exact: true }).elements()).toHaveLength(1);
		await expect.element(one.getByRole('heading', { name: /No .* yet/ })).not.toBeInTheDocument();
		await one.unmount();

		const shops = [entry({ id: 2, type: 'site', kind: 'shop', title: 'Corner Shop' })];
		const brands = await list('brands-shops', { world: 'fashion', type: 'brand', label: 'Brands & shops', total: 1, entries: shops });
		await expect.element(brands.getByRole('link', { name: 'Add', exact: true })).toHaveAttribute('href', '/add/brand');
		expect(brands.getByRole('link', { name: 'Add', exact: true }).elements()).toHaveLength(1);
		await expect.element(brands.getByRole('heading', { name: /No .* yet/ })).not.toBeInTheDocument();
	});

	it('Scenario: Existing magazines appear in their list', async () => {
		// the load hands the list over newest first, so the page keeps that order
		const entries = [
			entry({ id: 2, type: 'magazine', title: 'Fantastic Man', createdAt: '2026-01-02T10:00:00.000Z' }),
			entry({ id: 1, type: 'magazine', title: 'Vestoj', createdAt: '2026-01-01T10:00:00.000Z' })
		];
		const screen = await list('magazines', { world: 'fashion', type: 'magazine', label: 'Magazines', total: 2, entries });

		await expect.element(screen.getByRole('heading', { level: 1 })).toBeVisible();
		expect(screen.getByRole('heading', { level: 1 }).element().textContent).toContain('Magazines');
		expect(titles()).toEqual(['Fantastic Man', 'Vestoj']);
		await expect.element(screen.getByRole('link', { name: 'Add', exact: true })).toHaveAttribute('href', '/add/magazine');
	});

	it('Scenario: Minimum rating offers whole steps', async () => {
		const albums = [
			entry({ id: 1, title: 'Almost', rating: 7.99 }),
			entry({ id: 2, title: 'Eight', rating: 8 }),
			entry({ id: 3, title: 'Nine and a half', rating: 9.5 })
		];
		const props = { world: 'music', type: 'album', label: 'Albums', total: 3 } as const;
		const screen = await list('albums', { ...props, entries: albums });
		const rating = screen.getByRole('combobox', { name: 'Minimum rating', exact: true });

		expect([...(rating.element() as HTMLSelectElement).options].map((o) => o.text)).toEqual(['Any rating', '9 and up', '8 and up', '7 and up', '6 and up', '5 and up']);
		await rating.selectOptions('8');
		expect(navigation.goto).toHaveBeenCalledExactlyOnceWith('?rating=8', { reset: false });

		// the load answers the new URL with the entries rated 8 and up
		await screen.rerender({ data: { ...props, tags: [], fixedStatus: false, state: { minRating: 8 }, entries: [albums[2], albums[1]] } } as unknown as PageProps);
		await expect.element(rating).toHaveValue('8');
		expect(titles()).toEqual(['Nine and a half', 'Eight']);
	});
});
