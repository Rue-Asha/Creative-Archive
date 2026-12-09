import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forms, render } from '#lib/testing/component.ts';
import { STORAGE_KEY } from '#lib/shell/toast.ts';
import DeleteEntry from './DeleteEntry.svelte';

beforeEach(() => sessionStorage.clear());

const props = { title: 'Blonde', typeLabel: 'Album' };
const submitOf = () => forms.enhance.mock.calls[0][1] as NonNullable<Parameters<typeof forms.enhance>[1]>;

async function opened() {
	const screen = await render(DeleteEntry, props);
	await screen.getByRole('button', { name: 'Delete' }).click();
	await expect.element(screen.getByRole('alertdialog')).toBeVisible();
	return screen;
}
const input = (cancel = vi.fn()) => ({ cancel }) as never;

describe('DeleteEntry', () => {
	it('Scenario: Delete asks first and returns to the list (the dialog)', async () => {
		const screen = await render(DeleteEntry, props);
		expect(screen.getByRole('alertdialog').elements()).toHaveLength(0);

		await screen.getByRole('button', { name: 'Delete' }).click();

		const dialog = screen.getByRole('alertdialog');
		await expect.element(dialog).toBeVisible();
		await expect.element(dialog.getByText('Blonde', { exact: true })).toBeVisible();
		await expect.element(dialog.getByRole('button', { name: 'Cancel' })).toHaveFocus();
		expect(forms.enhance).toHaveBeenCalledOnce();
	});

	it('Scenario: Cancelled delete keeps the entry (the dialog closes, nothing is sent)', async () => {
		// the confirm button is a native submit button of the form, so a delete would show as a submit event
		const submitted = vi.fn((event: Event) => event.preventDefault());
		document.addEventListener('submit', submitted, true);
		const screen = await render(DeleteEntry, props);
		await screen.getByRole('button', { name: 'Delete' }).click();

		await screen.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();

		await expect.element(screen.getByRole('alertdialog')).not.toBeInTheDocument();
		await expect.element(screen.getByRole('button', { name: 'Delete' })).toBeVisible();
		document.removeEventListener('submit', submitted, true);
		expect(submitted).not.toHaveBeenCalled();
		expect(forms.applyAction).not.toHaveBeenCalled();
	});

	it('confirming submits the form', async () => {
		const submitted = vi.fn((event: Event) => event.preventDefault());
		document.addEventListener('submit', submitted, true);
		const screen = await opened();

		await screen.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();

		document.removeEventListener('submit', submitted, true);
		expect(submitted).toHaveBeenCalledOnce();
	});

	it('Scenario: Toast confirms delete (a redirect raises it)', async () => {
		await opened();
		const after = (await submitOf()(input())) as (o: unknown) => Promise<void>;
		const result = { type: 'redirect', status: 303, location: '/music/albums' };

		await after({ result });

		expect(JSON.parse(sessionStorage.getItem(STORAGE_KEY)!)).toEqual(['Deleted']);
		expect(forms.applyAction).toHaveBeenCalledExactlyOnceWith(result);
	});

	it('a double click on the confirm button sends once', async () => {
		await opened();
		const first = vi.fn();
		const second = vi.fn();

		submitOf()(input(first));
		submitOf()(input(second));

		expect(first).not.toHaveBeenCalled();
		expect(second).toHaveBeenCalledOnce();
	});

	it('a failed delete raises no toast', async () => {
		await opened();
		const after = (await submitOf()(input())) as (o: unknown) => Promise<void>;

		await after({ result: { type: 'error', status: 500, error: new Error('x') } });

		expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
	});
});
