import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { COPY } from '#lib/copy.ts';
import { render } from '#lib/testing/component.ts';
import HeroSlot from './HeroSlot.svelte';

// a stored photo is an `/images/<id>` url the dev server behind the test would open the database for
beforeEach(() => {
	const setAttribute = Element.prototype.setAttribute;
	vi.spyOn(Element.prototype, 'setAttribute').mockImplementation(function (this: Element, name: string, value: string) {
		if (!(this instanceof HTMLImageElement && name === 'src')) setAttribute.call(this, name, value);
	});
});

afterEach(() => vi.restoreAllMocks());

const slot = (props: { world?: 'books' | 'animanga'; image?: number | null; error?: string } = {}) =>
	render(HeroSlot, { world: 'books', label: 'Books', image: null, ...props });

describe('HeroSlot', () => {
	it('Scenario: Unsupported hero file shows an inline error (the slot)', async () => {
		const sent = vi.spyOn(HTMLFormElement.prototype, 'requestSubmit');
		const screen = await slot({ image: 5 });

		await userEvent.upload(screen.getByLabelText('Books photo file'), new File(['not a picture'], 'notes.txt', { type: 'text/plain' }));

		await expect.element(screen.getByText(COPY.imageType)).toBeVisible();
		await expect.element(screen.getByRole('presentation')).toBeVisible();
		expect(sent).not.toHaveBeenCalled();
	});

	// 17 MiB goes over CDP in userEvent.upload: 1.2 s idle, 3 s on two loaded cores, over 15 s on the shared CI runner (timed out at the 15 s default, so at least 13x idle).
	// The payload is already the smallest that proves the 16 MB limit, so the budget grows instead.
	it('Scenario: Oversize hero file shows an inline error (the slot)', { timeout: 60_000 }, async () => {
		const sent = vi.spyOn(HTMLFormElement.prototype, 'requestSubmit');
		const screen = await slot({ world: 'animanga' });

		await userEvent.upload(
			screen.getByLabelText('Books photo file'),
			new File([new Uint8Array(17 * 1024 * 1024)], 'huge.jpg', { type: 'image/jpeg' })
		);

		await expect.element(screen.getByText('Image is larger than 16 MB')).toBeVisible();
		expect(sent).not.toHaveBeenCalled();
		await expect.element(screen.getByText('No photo yet')).toBeVisible();
	});

	it('a failed upload leaves the slot usable and a later picture clears the error', async () => {
		const sent = vi.spyOn(HTMLFormElement.prototype, 'requestSubmit').mockImplementation(() => {});
		const screen = await slot();
		await userEvent.upload(screen.getByLabelText('Books photo file'), new File(['x'], 'notes.txt', { type: 'text/plain' }));
		await expect.element(screen.getByText(COPY.imageType)).toBeVisible();

		await userEvent.upload(screen.getByLabelText('Books photo file'), new File([new Uint8Array(8)], 'reading.jpg', { type: 'image/jpeg' }));

		expect(screen.getByText(COPY.imageType).elements()).toHaveLength(0);
		expect(sent).toHaveBeenCalledOnce();
	});

	it('shows the error the server answered with and offers Replace and Remove for a set photo', async () => {
		const screen = await slot({ image: 3, error: COPY.imageType });

		await expect.element(screen.getByText(COPY.imageType)).toBeVisible();
		await expect.element(screen.getByRole('button', { name: 'Remove Books photo' })).toBeVisible();
		await expect.element(screen.getByRole('button', { name: 'Replace Books photo' })).toBeVisible();
	});

	it('Scenario: Replace and Remove are equal choices', async () => {
		const screen = await slot({ image: 3 });

		const replace = screen.getByRole('button', { name: 'Replace Books photo' }).element() as HTMLElement;
		const remove = screen.getByRole('button', { name: 'Remove Books photo' }).element() as HTMLElement;
		expect(remove.className).toBe(replace.className);
		expect(replace.classList.contains('primary')).toBe(false);
		expect(!!remove.querySelector('.circle')).toBe(!!replace.querySelector('.circle'));
		expect(document.activeElement).not.toBe(replace);
		expect(document.activeElement).not.toBe(remove);
	});
});
