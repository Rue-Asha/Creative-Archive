import { expect, test } from './fixtures.ts';
import type { Page } from '@playwright/test';
import { calm, open, openSection, plus, reset, seed } from './helpers.ts';

// the Home page header inside `main`: at 1280 px the top bar has a second "Settings" link
const head = (page: Page) => page.locator('main .screen-head');

test('Scenario: Home head offers Add on the desktop only @both', async ({ page, request }, info) => {
	await calm(page);
	await reset(request);
	await seed(request, { entries: [{ type: 'album', title: 'Blonde' }] });
	await open(page, '/');

	if (info.project.name === 'phone') {
		await expect(head(page).getByRole('button', { name: 'Add', exact: true })).toBeHidden();
		await expect(plus(page)).toBeVisible();
		return;
	}
	await head(page).getByRole('button', { name: 'Add', exact: true }).click();
	const sheet = page.getByRole('dialog', { name: 'Add to your archive' });
	await expect(sheet).toBeVisible();
	const types = {
		Music: ['Album', 'Artist', 'Song'],
		Animanga: ['Anime', 'Manga'],
		Books: ['Book'],
		Fashion: ['Brand or shop', 'Influencer', 'Magazine', 'Piece', 'Look']
	};
	for (const [group, links] of Object.entries(types)) {
		await expect(sheet.getByRole('group', { name: group })).toBeVisible();
		await expect(sheet.getByRole('group', { name: group }).getByRole('link')).toHaveText(links);
	}
	await sheet.getByRole('link', { name: 'Album', exact: true }).click();
	await expect(page).toHaveURL(/\/add\/album$/);
});

test('Scenario: Collections and Settings are reached from Home on the phone @phone', async ({ page, request }) => {
	await calm(page);
	await reset(request);
	await seed(request, { entries: [{ type: 'album', title: 'Blonde' }], collections: [{ name: 'Late Night', entries: [0] }] });
	await open(page, '/music');
	await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: /^(Collections|Settings)$/ })).toHaveCount(0);

	await openSection(page, 'Collections');
	await expect(page).toHaveURL(/\/collections$/);
	await openSection(page, 'Settings');
	await expect(page).toHaveURL(/\/settings$/);
});
