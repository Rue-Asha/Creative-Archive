import { describe, expect, it, vi } from 'vitest';
import { render } from '#lib/testing/component.ts';
import StatusPill from './StatusPill.svelte';

const options = [
	{ value: 'want', label: 'Plan to watch' },
	{ value: 'progress', label: 'Watching' },
	{ value: 'done', label: 'Watched' }
];

describe('StatusPill', () => {
	it('choosing the current status again changes nothing', async () => {
		const onchange = vi.fn();
		const screen = await render(StatusPill, { label: 'Status', options, value: 'progress', onchange });
		await screen.getByRole('button', { name: 'Status: Watching', exact: true }).click();
		await screen.getByRole('menuitemradio', { name: 'Watching' }).click();

		expect(onchange).not.toHaveBeenCalled();
		await expect.element(screen.getByRole('button', { name: 'Status: Watching', exact: true })).toBeVisible();
	});

	it('Scenario: Status changes at once', async () => {
		const animated: string[] = [];
		const animate = Element.prototype.animate;
		Element.prototype.animate = function (this: Element, ...args: Parameters<typeof animate>) {
			animated.push((this.textContent ?? '').trim());
			return animate.apply(this, args);
		};
		try {
			const onchange = vi.fn();
			const screen = await render(StatusPill, { label: 'Status', options, value: 'want', onchange });
			await screen.getByRole('button', { name: 'Status: Plan to watch', exact: true }).click();
			await expect.element(screen.getByRole('menuitemradio', { name: 'Watching' })).toBeVisible();
			await Promise.all(document.getAnimations().map((a) => a.finished));
			animated.length = 0;
			await screen.getByRole('menuitemradio', { name: 'Watching' }).click();

			expect(onchange).toHaveBeenCalledExactlyOnceWith('progress');
			await screen.rerender({ label: 'Status', options, value: 'progress', onchange });
			const pill = screen.getByRole('button', { name: 'Status: Watching', exact: true });
			await expect.element(pill).toBeVisible();
			expect(animated.filter((text) => text === 'Watching' || text === 'Status: Watching')).toEqual([]);
			expect(pill.element().getAnimations({ subtree: true })).toEqual([]);
		} finally {
			Element.prototype.animate = animate;
		}
	});
});
