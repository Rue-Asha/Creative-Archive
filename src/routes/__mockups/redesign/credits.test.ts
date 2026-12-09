import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const image = /\.(jpe?g|png|webp|avif)$/i;

function files(path: string): string[] {
	if (!existsSync(path)) return [];
	return readdirSync(path, { withFileTypes: true }).flatMap((e) =>
		e.isDirectory() ? files(join(path, e.name)) : [join(path, e.name)]
	);
}

describe('mockup photos', () => {
	// proof builds before it tests, so build/client is the build this run made
	it('Scenario: Mockup photos stay out of the product', () => {
		// the app icon set comes from Design-System's build-icons at its own size; any other image counts from 10 KB
		const iconSet = /\/(icon-192|icon-512|icon-maskable-512|apple-touch-icon)\.png$/;
		const shipped = [...files(join(root, 'static')), ...files(join(root, 'build/client'))].filter(
			(f) => image.test(f) && !iconSet.test(f) && statSync(f).size >= 10 * 1024
		);
		expect(existsSync(join(root, 'build/client')), 'run the build first').toBe(true);
		expect(shipped).toEqual([]);
		// the tarball's top level is pinned by scripts/package.test.ts ("Package produces a verifiable tarball")
		expect(readFileSync(join(root, 'scripts/package.mjs'), 'utf8')).not.toMatch(/fixtures/);
	});
});
