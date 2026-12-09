import { describe, expect, it } from 'vitest';
import { render } from '#lib/testing/component.ts';
import Card from './Card.svelte';
import ImagePlaceholder from './ImagePlaceholder.svelte';

const base = { href: '/entries/1', image: null };

describe('Card', () => {
	it('Scenario: Entry without image shows a tinted placeholder with initials', async () => {
		const screen = await render(Card, { ...base, title: 'Kitchen Confidential' });
		const placeholder = screen.getByRole('img', { name: 'Kitchen Confidential' });

		await expect.element(placeholder).toBeVisible();
		expect(placeholder.element().textContent?.trim()).toBe('KC');
		expect(placeholder.element().getAttribute('data-tone')).toMatch(/^[0-3]$/);
		expect(screen.container.querySelectorAll('img')).toHaveLength(0);
	});

	it('Scenario: Rated entries show their rating on cards', async () => {
		const screen = await render(Card, { ...base, title: 'Rated One', rating: 7.5 });
		const card = screen.getByRole('article');

		await expect.element(card).toBeVisible();
		expect(card.element().textContent).toContain('7.5 / 10');
		await expect.element(card.getByText('7.5 of 10', { exact: true })).toBeInTheDocument();
	});

	it('Scenario: Unrated entries show no rating on cards', async () => {
		const screen = await render(Card, { ...base, title: 'Plain One' });
		const card = screen.getByRole('article');

		await expect.element(card).toBeVisible();
		await expect.element(card.getByText(/\/ 10$/)).not.toBeInTheDocument();
		await expect.element(card.getByText(/ of 10$/)).not.toBeInTheDocument();
	});

	it('a card shows its meta line and a status chip with its shape', async () => {
		const screen = await render(Card, { ...base, title: 'Frieren', meta: '2023', chip: 'Watching', state: 'doing' });
		const card = screen.getByRole('article');

		await expect.element(card).toBeVisible();
		expect(card.element().textContent).toContain('2023');
		expect(card.element().textContent).toContain('Watching');
		expect(card.element().querySelector('.status svg')).not.toBeNull();
	});

	it('card headings take the level their section gives them', async () => {
		const under = await render(Card, { ...base, title: 'Blonde', level: 3 });
		await expect.element(under.getByRole('heading', { level: 3, name: 'Blonde', exact: true })).toBeVisible();
		await under.unmount();

		const nested = await render(Card, { ...base, title: 'Blonde', level: 4 });
		await expect.element(nested.getByRole('heading', { level: 4, name: 'Blonde', exact: true })).toBeVisible();
	});
});

describe('ImagePlaceholder', () => {
	it('the plate shows the entry year when it has one and the initials always', async () => {
		const withYear = await render(ImagePlaceholder, { title: 'Frieren', year: 2023 });
		const plate = withYear.getByRole('img', { name: 'Frieren' });
		await expect.element(plate).toBeVisible();
		expect(plate.element().textContent).toContain('2023');
		await withYear.unmount();

		const without = await render(ImagePlaceholder, { title: 'Kitchen Confidential' });
		const plain = without.getByRole('img', { name: 'Kitchen Confidential' });
		await expect.element(plain).toBeVisible();
		expect(plain.element().textContent?.trim()).toBe('KC');
	});

	it('the plate tone follows the title: the same title keeps it, different titles spread over the tones', async () => {
		const tone = async (title: string) => {
			const screen = await render(ImagePlaceholder, { title });
			const value = screen.getByRole('img', { name: title }).element().getAttribute('data-tone');
			await screen.unmount();
			return value;
		};

		expect(await tone('Kitchen Confidential')).toBe(await tone('Kitchen Confidential'));
		const tones = new Set<string | null>();
		for (const title of ['Blonde', 'Frieren', 'Vagabond', 'Piranesi', 'Honey', 'Kitchen Confidential']) tones.add(await tone(title));
		expect(tones.size).toBeGreaterThan(1);
	});
});
