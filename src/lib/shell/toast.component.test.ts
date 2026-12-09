import { afterEach, describe, expect, it } from 'vitest';
import { COPY, withCount } from '../copy.ts';
import { render } from '../testing/component.ts';
import Toast from './Toast.svelte';
import { dismiss, toast, toasts } from './toast.ts';
import { get } from 'svelte/store';

afterEach(() => {
	for (const item of get(toasts)) dismiss(item.id);
	sessionStorage.clear();
});

const inToast = () => !!document.activeElement?.closest('[role="status"], [role="alert"]');

describe('toasts', () => {
	it('Scenario: Toasts are announced without taking focus', async () => {
		// the entry form raises "Saved" just before its redirect, so the message is waiting when the entry page mounts
		toast(COPY.saved);
		const screen = await render(Toast);
		const region = screen.getByRole('status');
		expect(region.element().getAttribute('aria-live')).toBe('polite');
		await expect.element(region.getByText('Saved')).toBeVisible();

		const field = document.createElement('input');
		document.body.append(field);
		field.focus();
		toast(withCount(COPY.statusSet.replace('{status}', 'Listened'), 2));
		toast(COPY.deleted);

		await expect.element(region.getByText('Status set to Listened for 2 entries')).toBeInTheDocument();
		await expect.element(region.getByText('Deleted')).toBeInTheDocument();
		expect(document.activeElement).toBe(field);
		expect(inToast()).toBe(false);
		field.remove();
	});
});
