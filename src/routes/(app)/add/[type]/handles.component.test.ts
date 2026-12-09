import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from '../../../../lib/testing/component.ts';
import Page from './+page.svelte';
import type { PageProps } from './$types';

const GIF = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

// what the preview route answers: a profile or post URL has no page to read, any other site has a title and an image
function preview(body: { title: string | null; description: string | null; image: string | null }) {
	vi.stubGlobal('fetch', vi.fn(async () => Response.json(body)));
}
const profile = () => preview({ title: null, description: null, image: null });
const site = () => preview({ title: 'Maison Example', description: null, image: GIF });

const props = (type: 'influencer' | 'magazine') =>
	({ data: { world: 'fashion', type, manual: false, title: '', initialStatus: undefined, artists: [], tags: [] }, form: null }) as unknown as PageProps;

async function open(type: 'influencer' | 'magazine') {
	const screen = await render(Page, props(type));
	const handle = (label: string) => screen.getByLabelText(label, { exact: true });
	async function paste(url: string) {
		await screen.getByLabelText('Page URL').fill(url);
		(screen.getByLabelText('Page URL').element() as HTMLElement).blur();
	}
	async function expectHandles(filled: Record<string, string>) {
		for (const label of ['Instagram', 'TikTok', 'YouTube', 'Website']) await expect.element(handle(label)).toHaveValue(filled[label] ?? '');
	}
	return { screen, handle, paste, expectHandles };
}

afterEach(() => vi.unstubAllGlobals());

describe('profile links on the add form', () => {
	it('Scenario: Pasting an Instagram profile fills the handle', async () => {
		profile();
		const { screen, paste, expectHandles } = await open('influencer');
		await paste('https://www.instagram.com/someone/');

		await expect.element(screen.getByText('No preview found')).toBeVisible();
		await expectHandles({ Instagram: 'someone' });
	});

	it('Scenario: Pasting another site fills the website field', async () => {
		site();
		const { screen, paste, expectHandles } = await open('influencer');
		await paste('https://brand.example/');

		await expect.element(screen.getByRole('img', { name: 'Page preview' })).toBeVisible();
		await expectHandles({ Website: 'https://brand.example/' });
	});

	it('Scenario: Pasting a profile on a magazine fills the handle', async () => {
		profile();
		const { screen, paste, expectHandles } = await open('magazine');
		await paste('https://www.instagram.com/someone/');

		await expect.element(screen.getByText('No preview found')).toBeVisible();
		await expectHandles({ Instagram: 'someone' });
	});

	it("Scenario: Pasting a magazine's site fills name, image and website", async () => {
		site();
		const { screen, paste, expectHandles } = await open('magazine');
		await paste('https://brand.example/');

		await expect.element(screen.getByRole('img', { name: 'Page preview' })).toBeVisible();
		await expect.element(screen.getByLabelText('Name', { exact: true })).toHaveValue('Maison Example');
		await expectHandles({ Website: 'https://brand.example/' });
	});

	it('Scenario: A typed handle is not overwritten', async () => {
		profile();
		const { screen, handle, paste, expectHandles } = await open('influencer');
		await handle('Instagram').fill('mine');
		await paste('https://www.instagram.com/someone/');

		await expect.element(screen.getByText('No preview found')).toBeVisible();
		await expectHandles({ Instagram: 'mine' });
	});

	it('Scenario: Pasting a post URL fills no handle', async () => {
		profile();
		const { screen, paste, expectHandles } = await open('influencer');
		await paste('https://www.instagram.com/p/Cx1/');

		await expect.element(screen.getByText('No preview found')).toBeVisible();
		await expectHandles({});
	});
});
