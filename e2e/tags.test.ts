import { expect, test } from './fixtures.ts';
import type { Page } from '@playwright/test';
import { calm, open, reset, seed } from './helpers.ts';

test.beforeEach(async ({ page, request }) => {
	await calm(page);
	await reset(request);
});

const save = (page: Page) => page.getByRole('button', { name: 'Save' });
const input = (page: Page) => page.getByLabel('Add a tag');
const chips = (page: Page) => page.getByRole('list', { name: 'Selected tags' });
const suggestions = (page: Page) => page.getByRole('group', { name: 'Tag suggestions' });

async function twoEntries(request: Parameters<typeof seed>[0]) {
	const { entries } = await seed(request, {
		entries: [
			{ type: 'album', title: 'Blonde', tags: ['Ästhetik'] },
			{ type: 'book', title: 'Kitchen Confidential' }
		]
	});
	return entries;
}

test('Scenario: Add a tag with autocomplete', async ({ page, request }) => {
	const [, book] = await twoEntries(request);
	await open(page, `/entries/${book}/edit`);
	await input(page).fill('äst');

	await expect(suggestions(page).getByRole('button', { name: 'Ästhetik' })).toBeVisible();
	await suggestions(page).getByRole('button', { name: 'Ästhetik' }).click();
	await expect(chips(page).getByText('Ästhetik')).toBeVisible();
	await save(page).click();

	await expect(page).toHaveURL(`/entries/${book}`);
	await open(page, `/entries/${book}/edit`);
	await expect(chips(page).getByText('Ästhetik')).toBeVisible();
});
