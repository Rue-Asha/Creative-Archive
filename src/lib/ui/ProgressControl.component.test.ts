import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from '#lib/testing/component.ts';
import ProgressControl from './ProgressControl.svelte';

type Screen = Awaited<ReturnType<typeof render>>;

const props = (over: Partial<{ label: string; current: number; total: number | null }> = {}) => ({
	label: 'Episodes',
	current: 3,
	total: 28 as number | null,
	onstep: vi.fn(),
	onset: vi.fn(),
	...over
});

const group = (screen: Screen, name = 'Episodes') => screen.getByRole('group', { name, exact: true });
const value = (screen: Screen, name: string) => screen.getByRole('button', { name, exact: true });
const textbox = (screen: Screen) => screen.getByRole('textbox', { name: 'Episodes', exact: true });
const selection = (screen: Screen) => (textbox(screen).element() as HTMLInputElement) && [(textbox(screen).element() as HTMLInputElement).selectionStart, (textbox(screen).element() as HTMLInputElement).selectionEnd];

describe('ProgressControl', () => {
	it('Scenario: Type progress directly', async () => {
		const p = props({ current: 2 });
		const screen = await render(ProgressControl, p);
		await value(screen, 'Episodes 2 of 28').click();
		await textbox(screen).fill('27');
		await userEvent.keyboard('{Enter}');

		expect(p.onset).toHaveBeenCalledExactlyOnceWith(27);
		await screen.rerender({ ...p, current: 27 });
		await expect.element(group(screen)).toHaveTextContent('27 / 28');
		await expect.element(group(screen).getByRole('textbox')).not.toBeInTheDocument();
	});

	it('Scenario: Progress value is not editable text until activated', async () => {
		const screen = await render(ProgressControl, props());

		await expect.element(group(screen).getByRole('textbox')).not.toBeInTheDocument();
		await expect.element(value(screen, 'Episodes 3 of 28')).toBeVisible();
		const root = group(screen).element();
		const cursors = [root, ...root.querySelectorAll('*')].map((node) => getComputedStyle(node).cursor);
		expect(cursors).not.toContain('text');
		expect(document.activeElement?.tagName).not.toBe('INPUT');
	});

	it('Scenario: Clicking the value enters edit mode with the value selected', async () => {
		const screen = await render(ProgressControl, props());
		await value(screen, 'Episodes 3 of 28').click();

		await expect.element(textbox(screen)).toHaveFocus();
		await expect.element(textbox(screen)).toHaveValue('3');
		await expect.element(textbox(screen)).toHaveAttribute('inputmode', 'numeric');
		expect(selection(screen)).toEqual([0, 1]);
	});

	it('Scenario: Keyboard enters edit mode', async () => {
		for (const key of ['{Enter}', ' ']) {
			const screen = await render(ProgressControl, props());
			(value(screen, 'Episodes 3 of 28').element() as HTMLElement).focus();
			await userEvent.keyboard(key);

			await expect.element(textbox(screen)).toHaveFocus();
			expect(selection(screen)).toEqual([0, 1]);
			await screen.unmount();
		}
	});

	it('Scenario: Leaving the input saves the edit', async () => {
		const p = props();
		const screen = await render(ProgressControl, p);
		await value(screen, 'Episodes 3 of 28').click();
		await textbox(screen).fill('12');
		(textbox(screen).element() as HTMLInputElement).blur();

		expect(p.onset).toHaveBeenCalledExactlyOnceWith(12);
		await expect.element(group(screen).getByRole('textbox')).not.toBeInTheDocument();
		await screen.rerender({ ...p, current: 12 });
		await expect.element(group(screen)).toHaveTextContent('12 / 28');
		expect(p.onset).toHaveBeenCalledOnce();
	});

	it('Scenario: Escape cancels editing', async () => {
		const p = props();
		const screen = await render(ProgressControl, p);
		await value(screen, 'Episodes 3 of 28').click();
		await textbox(screen).fill('9');
		await userEvent.keyboard('{Escape}');

		await expect.element(group(screen).getByRole('textbox')).not.toBeInTheDocument();
		await expect.element(group(screen)).toHaveTextContent('3 / 28');
		expect(p.onset).not.toHaveBeenCalled();
		expect(p.onstep).not.toHaveBeenCalled();
	});

	it('Scenario: Invalid input reverts without saving', async () => {
		const p = props({ current: 5 });
		const screen = await render(ProgressControl, p);
		for (const text of ['', 'abc', '-1', '2.5', '40']) {
			await value(screen, 'Episodes 5 of 28').click();
			await textbox(screen).fill(text);
			await userEvent.keyboard('{Enter}');

			await expect.element(group(screen).getByRole('textbox')).not.toBeInTheDocument();
			await expect.element(group(screen)).toHaveTextContent('5 / 28');
		}
		expect(p.onset).not.toHaveBeenCalled();
	});

	it('Scenario: Progress value is named for screen readers', async () => {
		const anime = await render(ProgressControl, props());
		await expect.element(value(anime, 'Episodes 3 of 28')).toBeVisible();
		await anime.unmount();

		const manga = await render(ProgressControl, props({ label: 'Chapters', current: 120, total: null }));
		await expect.element(value(manga, 'Chapters 120 of unknown')).toBeVisible();
	});

	it('Scenario: Numeric keyboard opens only in edit mode', async () => {
		const screen = await render(ProgressControl, props({ current: 5 }));
		expect(screen.container.querySelector('[inputmode]')).toBeNull();
		await value(screen, 'Episodes 5 of 28').click();

		await expect.element(textbox(screen)).toHaveFocus();
		await expect.element(textbox(screen)).toHaveAttribute('inputmode', 'numeric');
	});

	// the card is the container the control's breakpoint asks: a phone shelf card is ~154px inside its padding, a desktop grid card ~186px
	const inCard = async (width: number, over: Parameters<typeof props>[0] = {}) => {
		const screen = await render(ProgressControl, props(over));
		Object.assign(screen.container.style, { containerType: 'inline-size', inlineSize: `${width}px` });
		return screen;
	};

	it('Scenario: Progress control fits a phone shelf card', async () => {
		const screen = await inCard(154, { current: 12 });

		await expect.element(screen.getByText('12 / 28 episodes', { exact: true })).toBeVisible();
		await expect.element(group(screen).getByText('/ 28', { exact: false })).not.toBeVisible();
		await expect.element(value(screen, 'Episodes 12 of 28')).toBeVisible();
		for (const name of ['Episodes: one less', 'Episodes: one more']) {
			const box = screen.getByRole('button', { name, exact: true }).element().getBoundingClientRect();
			expect(box.left, name).toBeGreaterThanOrEqual(screen.container.getBoundingClientRect().left);
			expect(box.right, name).toBeLessThanOrEqual(screen.container.getBoundingClientRect().right + 1);
		}
	});

	it('Scenario: Desktop cards show the total', async () => {
		const screen = await inCard(186, { current: 5 });

		await expect.element(group(screen).getByText('/ 28', { exact: false })).toBeVisible();
		await expect.element(screen.getByText('5 / 28 episodes', { exact: true })).not.toBeVisible();
	});

	it('Scenario: Ongoing manga shows n / ?', async () => {
		const p = props({ label: 'Chapters', current: 120, total: null });
		const screen = await render(ProgressControl, p);

		await expect.element(group(screen, 'Chapters')).toHaveTextContent('120 / ?');
		await expect.element(screen.getByRole('button', { name: 'Chapters: one more', exact: true })).toBeEnabled();
		await screen.getByRole('button', { name: 'Chapters: one more', exact: true }).click();
		expect(p.onstep).toHaveBeenCalledExactlyOnceWith(1);
		await screen.rerender({ ...p, current: 121 });
		await expect.element(group(screen, 'Chapters')).toHaveTextContent('121 / ?');
	});

	it('Scenario: Step episodes with plus and minus', async () => {
		const p = props({ current: 0 });
		const screen = await render(ProgressControl, p);
		for (let i = 0; i < 3; i++) await screen.getByRole('button', { name: 'Episodes: one more', exact: true }).click();
		await screen.rerender({ ...p, current: 3 });
		await screen.getByRole('button', { name: 'Episodes: one less', exact: true }).click();

		expect(p.onstep.mock.calls).toEqual([[1], [1], [1], [-1]]);
		await screen.rerender({ ...p, current: 2 });
		await expect.element(group(screen)).toHaveTextContent('2 / 28');
		await expect.element(group(screen).getByRole('textbox')).not.toBeInTheDocument();
	});

	it('minus is disabled at zero', async () => {
		const screen = await render(ProgressControl, props({ current: 0 }));

		await expect.element(screen.getByRole('button', { name: 'Episodes: one less', exact: true })).toBeDisabled();
	});
});
