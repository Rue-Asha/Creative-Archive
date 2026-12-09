import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '#lib/testing/component.ts';
import Page from './+page.svelte';

// a stored photo is an `/images/<id>` url the dev server behind the test would open the database for
beforeEach(() => {
	const setAttribute = Element.prototype.setAttribute;
	vi.spyOn(Element.prototype, 'setAttribute').mockImplementation(function (this: Element, name: string, value: string) {
		if (!(this instanceof HTMLImageElement && name === 'src')) setAttribute.call(this, name, value);
	});
});

afterEach(() => vi.restoreAllMocks());

const WORLDS = ['Home', 'Music', 'Animanga', 'Books', 'Fashion'];
const data = (heroes: Record<string, number> = {}) => ({ world: 'home' as const, heroes });

describe('settings page', () => {
	it('Scenario: Slots come in world order (the page)', async () => {
		const screen = await render(Page, { data: data(), form: null } as never);

		const names = screen.getByRole('heading', { level: 2 }).elements().map((h) => h.textContent);
		expect(names).toEqual(WORLDS);
		for (const name of WORLDS) {
			const slot = screen.getByRole('region', { name });
			await expect.element(slot.getByText('No photo yet')).toBeVisible();
			await expect.element(slot.getByRole('button', { name: `Upload ${name} photo` })).toBeVisible();
		}
	});

	it('Scenario: Settings explanation matches the contract (the page)', async () => {
		const screen = await render(Page, { data: data(), form: null } as never);

		await expect
			.element(
				screen.getByText(
					'Each world can have one photo, shown behind its title. Without one, the page shows a soft colour field. JPEG, PNG, WebP, GIF or AVIF, up to 16 MB.',
					{ exact: true }
				)
			)
			.toBeVisible();
		expect(screen.getByText('theme gradient').elements()).toHaveLength(0);
	});

	it('Scenario: Remove a hero photo (the page offers it only where a photo is set)', async () => {
		const screen = await render(Page, { data: data({ fashion: 4 }), form: null } as never);

		await expect.element(screen.getByRole('region', { name: 'Fashion' }).getByRole('button', { name: 'Remove Fashion photo' })).toBeVisible();
		expect(screen.getByRole('region', { name: 'Music' }).getByRole('button', { name: 'Remove Music photo' }).elements()).toHaveLength(0);
		await expect.element(screen.getByText('1 of 5 set')).toBeVisible();
	});
});
