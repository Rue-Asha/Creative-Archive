import { describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from '#lib/testing/component.ts';
import Page from './+page.svelte';

const data = {
	collections: [{ id: 1, name: 'Winter', description: '', count: 0, collage: [], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }]
};

describe('collections page, the new-collection form', () => {
	it('Scenario: The new-collection form takes focus and gives it back', async () => {
		// the page puts focus back through `main [data-new]`, the layout's main
		const main = document.body.appendChild(document.createElement('main'));
		const screen = await render(Page, { data, form: null } as never, { baseElement: main });
		const button = screen.getByRole('button', { name: 'New collection' });

		await button.click();

		await expect.element(screen.getByLabelText('Name')).toHaveFocus();
		await expect.element(button).not.toBeInTheDocument();

		await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

		await expect.element(screen.getByRole('button', { name: 'New collection' })).toHaveFocus();
		await expect.element(screen.getByLabelText('Name')).not.toBeInTheDocument();
	});
});
