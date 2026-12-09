import { describe, expect, it } from 'vitest';
import { userEvent, type Locator } from 'vitest/browser';
import AddToCollection from '../../collections/AddToCollection.svelte';
import AddMenu from '../../domains/AddMenu.svelte';
import { render } from '../../testing/component.ts';
import StatusPill from '../../ui/StatusPill.svelte';

// a closed menu is hidden from assistive tech, so a role query no longer finds it: hold the element and read the popover's own state
const isOpen = (menu: HTMLElement) => menu.matches(':popover-open');

async function keyboardModel(trigger: Locator, menu: Locator, items: Locator, first: Locator) {
	(trigger.element() as HTMLElement).focus();
	await userEvent.keyboard('{Enter}');
	await expect.element(menu).toBeVisible();
	const popover = menu.element() as HTMLElement;
	await expect.element(first).toHaveFocus();
	const count = items.elements().length;
	await userEvent.keyboard('{End}');
	await expect.element(items.nth(count - 1)).toHaveFocus();
	await userEvent.keyboard('{ArrowDown}');
	await expect.element(items.nth(0)).toHaveFocus();
	await userEvent.keyboard('{ArrowUp}');
	await expect.element(items.nth(count - 1)).toHaveFocus();
	await userEvent.keyboard('{Home}');
	await expect.element(items.nth(0)).toHaveFocus();
	await userEvent.keyboard('{Escape}');
	await expect.poll(() => isOpen(popover)).toBe(false);
	await expect.element(trigger).toHaveFocus();

	await userEvent.keyboard('{Enter}');
	await expect.poll(() => isOpen(popover)).toBe(true);
	await expect.element(first).toHaveFocus();
	await userEvent.keyboard('{Tab}');
	await expect.poll(() => isOpen(popover)).toBe(false);
}

describe('menus', () => {
	it('Scenario: Menus keep the keyboard model', async () => {
		const status = await render(StatusPill, {
			label: 'Status',
			options: [
				{ value: 'none', label: 'No status' },
				{ value: 'want', label: 'Want to listen' },
				{ value: 'progress', label: 'Listening' },
				{ value: 'done', label: 'Listened' }
			],
			value: 'progress',
			onchange: () => {}
		});
		const statusMenu = status.getByRole('menu', { name: 'Status' });
		await keyboardModel(
			status.getByRole('button', { name: /^Status:/ }),
			statusMenu,
			statusMenu.getByRole('menuitemradio'),
			statusMenu.getByRole('menuitemradio', { checked: true })
		);
		await status.unmount();

		const collections = await render(AddToCollection, {
			collections: [
				{ id: 1, name: 'Moodboard' },
				{ id: 2, name: 'Autumn' }
			],
			memberOf: [2]
		});
		const collectionsMenu = collections.getByRole('menu', { name: 'Add to collection' });
		await keyboardModel(
			collections.getByRole('button', { name: 'Add to collection' }),
			collectionsMenu,
			collectionsMenu.getByRole('menuitemcheckbox').or(collectionsMenu.getByRole('menuitem')),
			collectionsMenu.getByRole('menuitemcheckbox', { checked: true })
		);
		await collections.unmount();

		const add = await render(AddMenu, { domain: 'music' });
		const addMenu = add.getByRole('menu', { name: 'Add to Music' });
		await keyboardModel(add.getByRole('button', { name: 'Add', exact: true }), addMenu, addMenu.getByRole('menuitem'), addMenu.getByRole('menuitem').first());
	});

	it('Scenario: A closing menu is hidden from assistive tech and takes no input', async () => {
		const status = await render(StatusPill, {
			label: 'Status',
			options: [
				{ value: 'none', label: 'No status' },
				{ value: 'done', label: 'Listened' }
			],
			value: 'none',
			onchange: () => {}
		});
		const trigger = status.getByRole('button', { name: /^Status:/ });
		const popover = status.container.querySelector<HTMLElement>('[popover][aria-label="Status"]')!;

		await trigger.click();
		await expect.poll(() => isOpen(popover)).toBe(true);
		expect(popover.inert).toBe(false);
		expect(popover.hasAttribute('aria-hidden')).toBe(false);

		await userEvent.keyboard('{Escape}');
		await expect.poll(() => isOpen(popover)).toBe(false);
		expect(popover.inert).toBe(true);
		expect(popover.getAttribute('aria-hidden')).toBe('true');
		await expect.element(trigger).toHaveFocus();
	});
});
