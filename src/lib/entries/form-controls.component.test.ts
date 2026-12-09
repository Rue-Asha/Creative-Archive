import { describe, expect, it } from 'vitest';
import { render } from '../testing/component.ts';
import { TYPES } from './config.ts';
import EntryForm from './EntryForm.svelte';
import FilterBar from './FilterBar.svelte';

// the select primitive: a native select inside .field > .control that draws one chevron (an svg beside it)
const primitive = (select: HTMLElement) => {
	const chevron = select.closest('.field')?.querySelector(':scope > .control > svg');
	return {
		native: select.tagName === 'SELECT',
		appearance: getComputedStyle(select).appearance,
		chevron: chevron?.querySelector('path')?.getAttribute('d') ?? null,
		size: chevron ? `${chevron.getAttribute('width')}x${chevron.getAttribute('height')}` : null
	};
};

describe('form controls', () => {
	it('Scenario: Form selects match the filter select', async () => {
		const bar = await render(FilterBar, { config: TYPES.album, state: {}, tags: [], onchange: () => {} });
		const sort = bar.getByRole('combobox', { name: 'Sort' });
		await expect.element(sort).toBeVisible();
		const filter = primitive(sort.element() as HTMLElement);
		await bar.unmount();

		const form = await render(EntryForm, { type: 'piece', values: {}, artists: [], tags: [], action: '?/save' });
		const status = form.getByLabelText('Status', { exact: true });
		await expect.element(status).toBeVisible();
		const field = primitive(status.element() as HTMLElement);

		expect(filter).toEqual({ native: true, appearance: 'none', chevron: expect.any(String), size: '16x16' });
		expect(field).toEqual(filter);
	});
});
