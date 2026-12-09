import { existsSync, readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { describe, expect, it } from 'vitest';

const html = readFileSync('src/app.html', 'utf8');
const links = [...html.matchAll(/<link\s+rel="([^"]+)"\s+href="([^"]+)"([^>]*)>/g)].map((m) => ({ rel: m[1], href: m[2], rest: m[3] }));
const hrefs = (rel: string) => links.filter((l) => l.rel === rel).map((l) => l.href);
const manifest = JSON.parse(readFileSync('static/manifest.webmanifest', 'utf8')) as {
	name: string;
	short_name: string;
	theme_color: string;
	icons: { src: string }[];
};

// SvelteKit serves static/ at the site root with the content type of the extension
const IMAGE = new Set(['.svg', '.ico', '.png']);

describe('app icon', () => {
	it('Scenario: Icon files are served', () => {
		const paths = [...hrefs('icon'), ...hrefs('apple-touch-icon'), ...manifest.icons.map((i) => i.src)];
		expect(paths.length).toBeGreaterThanOrEqual(6);
		for (const path of paths) {
			expect(existsSync(`static${path}`), path).toBe(true);
			expect(IMAGE.has(extname(path)), path).toBe(true);
		}
		expect(existsSync('static/manifest.webmanifest')).toBe(true);
		expect(hrefs('manifest')).toEqual(['/manifest.webmanifest']);
		expect(manifest).toMatchObject({ name: 'Creative Archive', short_name: 'Creative Archive' });
	});

	it('Scenario: Head carries the icon links', () => {
		expect(links.find((l) => l.rel === 'icon' && l.rest.includes('image/svg+xml'))?.href).toMatch(/\/favicon\.svg$/);
		expect(links.find((l) => l.rel === 'icon' && l.rest.includes('32x32'))?.href).toMatch(/\/favicon\.ico$/);
		expect(hrefs('apple-touch-icon')).toEqual(['/apple-touch-icon.png']);
		expect(hrefs('manifest')).toEqual(['/manifest.webmanifest']);
		expect(manifest.theme_color).toMatch(/^#[0-9a-fA-F]{6}$/);
		// the `theme-color` meta is the layout's, set per screen; night-stage.test.ts asserts its content on eight screens
		expect(readFileSync('src/routes/(app)/+layout.svelte', 'utf8')).toContain('<meta name="theme-color"');
	});
});
