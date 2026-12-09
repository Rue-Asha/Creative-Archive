import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from '#lib/testing/component.ts';
import Card from '#lib/ui/Card.svelte';
import RatingField from './RatingField.svelte';

const field = (screen: Awaited<ReturnType<typeof render>>) => screen.getByRole('spinbutton', { name: 'Rating', exact: true });
const more = (screen: Awaited<ReturnType<typeof render>>) => screen.getByRole('button', { name: 'Rating: one more' });
const less = (screen: Awaited<ReturnType<typeof render>>) => screen.getByRole('button', { name: 'Rating: one less' });

describe('RatingField', () => {
	it('Scenario: Type a rating with two decimals', async () => {
		const onchange = vi.fn();
		const screen = await render(RatingField, { value: null, onchange });
		await field(screen).fill('8.75');
		await userEvent.keyboard('{Enter}');

		expect(onchange).toHaveBeenCalledExactlyOnceWith(8.75);
		await screen.rerender({ value: 8.75, onchange });
		await expect.element(field(screen)).toHaveValue('8.75');
		await expect.element(field(screen)).toHaveAttribute('aria-valuenow', '8.75');
		await expect.element(field(screen)).toHaveAttribute('aria-valuetext', '8.75 of 10');
	});

	it('Scenario: Steps and arrow keys change the rating', async () => {
		const onchange = vi.fn();
		const screen = await render(RatingField, { value: 7, onchange });
		await more(screen).click();
		expect(onchange).toHaveBeenLastCalledWith(7.25);
		await screen.rerender({ value: 7.5, onchange });
		await field(screen).click();
		await userEvent.keyboard('{ArrowDown}');
		expect(onchange.mock.calls).toEqual([[7.25], [7.25]]);

		await screen.unmount();
		const unrated = vi.fn();
		const second = await render(RatingField, { value: null, onchange: unrated });
		await more(second).click();
		expect(unrated).toHaveBeenCalledExactlyOnceWith(0.25);
	});

	it('Scenario: Step buttons stop at the ends', async () => {
		const top = await render(RatingField, { value: 10, onchange: vi.fn() });
		await expect.element(more(top)).toBeDisabled();
		await expect.element(less(top)).toBeEnabled();
		await top.unmount();

		const bottom = await render(RatingField, { value: 0, onchange: vi.fn() });
		await expect.element(less(bottom)).toBeDisabled();
		await expect.element(more(bottom)).toBeEnabled();
	});

	it('Scenario: Too many decimals are rejected inline', async () => {
		const onchange = vi.fn();
		const screen = await render(RatingField, { value: 7, onchange });
		await field(screen).fill('8.755');
		await userEvent.keyboard('{Enter}');

		await expect.element(screen.getByText('Rating must be between 0 and 10 with up to two decimals')).toBeVisible();
		await expect.element(field(screen)).toHaveAttribute('aria-invalid', 'true');
		expect(onchange).not.toHaveBeenCalled();
		await expect.element(screen.getByRole('button', { name: 'Clear rating' })).toBeVisible();
		await expect.element(field(screen)).toHaveAttribute('aria-valuenow', '7');
	});

	it('Scenario: Zero is a rating', async () => {
		const onchange = vi.fn();
		const screen = await render(RatingField, { value: null, onchange });
		await field(screen).fill('0');
		await userEvent.keyboard('{Enter}');

		expect(onchange).toHaveBeenCalledExactlyOnceWith(0);
		await screen.rerender({ value: 0, onchange });
		await expect.element(field(screen)).toHaveValue('0');
		await expect.element(field(screen)).toHaveAttribute('aria-valuetext', '0 of 10');

		await screen.unmount();
		const card = await render(Card, { href: '/entries/1', title: 'Blonde', image: null, rating: 0 });
		await expect.element(card.getByText('0 / 10')).toBeVisible();
	});

	it('Scenario: Clear the rating', async () => {
		const onchange = vi.fn();
		const screen = await render(RatingField, { value: 8, onchange });
		await screen.getByRole('button', { name: 'Clear rating' }).click();

		expect(onchange).toHaveBeenCalledExactlyOnceWith(null);
		await screen.rerender({ value: null, onchange });
		await expect.element(field(screen)).toHaveValue('');
		await expect.element(field(screen)).toHaveAttribute('aria-valuetext', 'Not rated');
		await expect.element(screen.getByRole('button', { name: 'Clear rating' })).not.toBeInTheDocument();
	});

	it('Escape leaves the typed text and keeps the saved rating', async () => {
		const onchange = vi.fn();
		const screen = await render(RatingField, { value: 7, onchange });
		await field(screen).fill('3');
		await userEvent.keyboard('{Escape}');

		await expect.element(field(screen)).toHaveValue('7');
		(field(screen).element() as HTMLInputElement).blur();
		expect(onchange).not.toHaveBeenCalled();
	});

	it('Scenario: Typed rating draws the confirm line', async () => {
		const onchange = vi.fn();
		const screen = await render(RatingField, { value: 8, onchange });
		const line = () => screen.container.querySelector('[data-confirm-line]')!;
		expect(line().hasAttribute('data-confirmed')).toBe(false);
		await field(screen).fill('8.75');
		await userEvent.keyboard('{Enter}');

		await expect.poll(() => line().hasAttribute('data-confirmed')).toBe(true);
		await screen.rerender({ value: 8.75, onchange });
		await expect.element(field(screen)).toHaveValue('8.75');
		await more(screen).click();
		expect(onchange).toHaveBeenLastCalledWith(9);
		expect(line().hasAttribute('data-confirmed')).toBe(false);
	});
});
