import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from '../../../../lib/testing/component.ts';
import Page from './+page.svelte';
import type { PageProps } from './$types';

afterEach(() => vi.unstubAllGlobals());

const props = (manual: boolean, title = '') =>
	({ data: { world: 'books', type: 'book', manual, title, initialStatus: undefined, artists: [], tags: [] }, form: null }) as unknown as PageProps;

describe('add states', () => {
	it('Scenario: Catalogue down leads to the manual form', async () => {
		// the fake provider answers an error for "error" and the request fails for "timeout"
		vi.stubGlobal(
			'fetch',
			vi.fn(async (url: string) => {
				if (url.includes('q=timeout')) throw new TypeError('network');
				return Response.json({ error: 'unavailable' });
			})
		);
		const search = await render(Page, props(false));

		for (const query of ['error', 'timeout']) {
			await search.getByRole('searchbox').fill(query);
			await expect.element(search.getByText('Search is unavailable right now')).toBeVisible();
			await expect.element(search.getByLabelText('Title', { exact: true })).not.toBeInTheDocument();
			await expect.element(search.getByRole('link', { name: 'Add manually' })).toHaveAttribute('href', `?manual=1&title=${query}`);
		}
		await search.unmount();

		const manual = await render(Page, props(true, 'timeout'));
		await expect.element(manual.getByLabelText('Title', { exact: true })).toHaveValue('timeout');
	});
});
