import { describe, expect, it } from 'vitest';
import { render } from '#lib/testing/component.ts';
import Page from './+page.svelte';

const base = { world: 'animanga' as const, id: 4, type: 'manga' as const, heading: 'Vagabond', artists: [], tags: [] };

describe('edit page', () => {
	it('Scenario: Edit changes are saved (the page opens on the stored values and cancels to the entry)', async () => {
		const data = { ...base, values: { type: 'manga' as const, title: 'Vagabond', progress: { chapters: { current: 3, total: 10 } } } };
		const screen = await render(Page, { data, form: null } as never);

		await expect.element(screen.getByLabelText('Title', { exact: true })).toHaveValue('Vagabond');
		await expect.element(screen.getByLabelText('Chapters total')).toHaveValue('10');
		await expect.element(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/entries/4');
	});

	it('shows the messages of a refused save on the form', async () => {
		const data = { ...base, values: { type: 'manga' as const, title: '' } };
		const screen = await render(Page, { data, form: { errors: { title: 'Title is required' } } } as never);

		await expect.element(screen.getByText('Title is required')).toBeVisible();
	});
});
