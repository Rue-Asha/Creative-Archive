import { describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from '../../../../lib/testing/component.ts';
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

const open = (e: Entry, works: Entry[] = []) =>
	render(Page, { data: { world: 'music', entry: e, works, collections: [], memberOf: [] } } as unknown as PageProps);

const primaryDelete = () => [...document.querySelectorAll('.btn.primary')].find((b) => b.textContent?.includes('Delete')) ?? null;

describe('entry detail states', () => {
	it('Scenario: Delete is never the primary action', async () => {
		const screen = await open(entry({}));
		const menu = screen.getByRole('menu', { name: 'Entry menu' });
		const remove = menu.getByRole('menuitem', { name: 'Delete' });
		await expect.element(remove).not.toBeInTheDocument();
		expect(primaryDelete()).toBeNull();

		await screen.getByRole('button', { name: 'Entry menu' }).click();
		await expect.element(remove).toBeVisible();
		expect(remove.element().classList.contains('primary')).toBe(false);
		await expect.element(remove).not.toHaveFocus();
		await remove.click();
		await expect.element(screen.getByRole('alertdialog', { name: 'Delete this album?' })).toBeVisible();
		expect(primaryDelete()).toBeNull();
		await screen.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();
		await expect.element(screen.getByRole('alertdialog')).not.toBeInTheDocument();
	});

	it('Scenario: Entry without cover shows the placeholder', async () => {
		const screen = await open(entry({ type: 'book', title: 'Norwegian Wood' }));
		const plate = screen.getByRole('img', { name: 'Norwegian Wood', exact: true });
		await expect.element(plate).toBeVisible();
		await expect.element(plate).toHaveTextContent('NW');
		expect(document.querySelectorAll('img')).toHaveLength(0);
	});

	it('Scenario: Artist with no works says so', async () => {
		const screen = await open(entry({ type: 'artist', title: 'Frank Ocean' }));
		const works = screen.getByRole('region', { name: 'Works' });
		await expect.element(works.getByRole('heading', { name: 'Works' })).toBeVisible();
		expect(works.element().textContent).toContain('No works yet');
		expect(works.element().querySelectorAll('a')).toHaveLength(0);
	});

	it('Scenario: Delete is a danger item in the entry menu', async () => {
		const screen = await open(entry({ id: 7 }));
		const trigger = screen.getByRole('button', { name: 'Entry menu' });
		await trigger.click();

		const menu = screen.getByRole('menu', { name: 'Entry menu' });
		const items = menu.getByRole('menuitem');
		await expect.element(items.first()).toHaveTextContent('Edit');
		await expect.element(items.last()).toHaveTextContent('Delete');
		expect(items.elements()).toHaveLength(2);
		await expect.element(items.first()).toHaveAttribute('href', '/entries/7/edit');
		expect(menu.getByRole('separator').elements()).toHaveLength(1);
		// the menu's own order: Edit, the separator, Delete
		expect([...(menu.element() as HTMLElement).children].map((el) => el.getAttribute('role'))).toEqual(['menuitem', 'separator', 'menuitem']);
		const icon = items.last().element().querySelector('svg')!;
		expect(icon.checkVisibility({ visibilityProperty: true })).toBe(true);
		expect(items.last().element().classList.contains('danger')).toBe(true);

		const popover = menu.element() as HTMLElement;
		await userEvent.keyboard('{Escape}');
		await expect.poll(() => popover.matches(':popover-open')).toBe(false);
		await expect.element(trigger).toHaveFocus();
	});
});
