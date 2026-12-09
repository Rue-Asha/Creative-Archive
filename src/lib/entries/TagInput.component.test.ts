import { describe, expect, it } from 'vitest';
import { render } from '#lib/testing/component.ts';
import EntryForm from './EntryForm.svelte';

const tags = [{ id: 1, name: 'Ästhetik', count: 1 }];

// TagInput binds its state to the form around it, so it is rendered where it lives
function tagInput(selected: string[] = []) {
	return render(EntryForm, { type: 'book', values: { title: 'Kitchen Confidential', tags: selected }, artists: [], tags, action: '?/save' });
}

const chips = (screen: Awaited<ReturnType<typeof tagInput>>) => screen.getByRole('list', { name: 'Selected tags' });

describe('TagInput', () => {
	it('Scenario: Add a tag with autocomplete (the input)', async () => {
		const screen = await tagInput();

		await screen.getByLabelText('Add a tag').fill('äst');
		const suggestion = screen.getByRole('group', { name: 'Tag suggestions' }).getByRole('button', { name: 'Ästhetik' });
		await expect.element(suggestion).toBeVisible();
		await suggestion.click();

		await expect.element(chips(screen).getByText('Ästhetik')).toBeVisible();
		await expect.element(screen.getByLabelText('Add a tag')).toHaveValue('');
	});

	it('Scenario: Typing an existing tag in other case reuses it (the input)', async () => {
		const screen = await tagInput();

		await screen.getByLabelText('Add a tag').fill('ÄSTHETIK');
		await screen.getByLabelText('Add a tag').click();
		await screen.getByLabelText('Add a tag').element().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));

		await expect.element(chips(screen).getByText('Ästhetik', { exact: true })).toBeVisible();
		expect(chips(screen).getByText('ÄSTHETIK', { exact: true }).elements()).toHaveLength(0);
		expect(chips(screen).getByText('new').elements()).toHaveLength(0);
	});

	it('Scenario: Remove a tag (the chip)', async () => {
		const screen = await tagInput(['Ästhetik']);
		await expect.element(chips(screen).getByText('Ästhetik')).toBeVisible();

		await screen.getByRole('button', { name: 'Remove Ästhetik' }).click();

		await expect.element(chips(screen).getByText('Ästhetik')).not.toBeInTheDocument();
	});

	it('a new tag is typed and confirmed with a comma', async () => {
		const screen = await tagInput();

		await screen.getByLabelText('Add a tag').fill('memoir, food,');

		await expect.element(chips(screen).getByText('memoir')).toBeVisible();
		await expect.element(chips(screen).getByText('food')).toBeVisible();
		await expect.element(screen.getByLabelText('Add a tag')).toHaveValue('');
	});

	it('Enter in the tag input adds a tag and does not submit the form', async () => {
		const screen = await tagInput();
		const input = screen.getByLabelText('Add a tag');
		await input.fill('memoir');
		const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });

		input.element().dispatchEvent(enter);

		await expect.element(chips(screen).getByText('memoir')).toBeVisible();
		expect(enter.defaultPrevented).toBe(true);
	});

	it('a tag already on the form is not suggested again and Backspace removes the last one', async () => {
		const screen = await tagInput(['Ästhetik']);
		await screen.getByLabelText('Add a tag').fill('Ästhetik');

		expect(screen.getByRole('group', { name: 'Tag suggestions' }).getByRole('button', { name: 'Ästhetik' }).elements()).toHaveLength(0);
		await screen.getByLabelText('Add a tag').fill('');
		screen.getByLabelText('Add a tag').element().dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));
		await expect.element(chips(screen).getByText('Ästhetik')).not.toBeInTheDocument();
	});
});
