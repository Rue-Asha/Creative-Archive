import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const read = (f: string) => readFileSync(f, 'utf8');
const scripts = () => JSON.parse(read('package.json')).scripts as Record<string, string>;

test('Scenario: Local proof:full skips nightly tests like the PR gate', () => {
	const s = scripts();
	const chain = s['proof:full'].split('&&').map((p) => p.trim());
	const e2e = chain.find((p) => p.includes('test:e2e'));
	expect(e2e).toMatch(/--grep-invert @nightly\b/);
	expect(s['test:e2e']).not.toMatch(/grep-invert/);
	expect(s['coverage:e2e']).not.toMatch(/grep-invert/);
	expect(read('.github/workflows/gate.yml')).toMatch(/--grep-invert @nightly\b/);
});

test('Scenario: Nightly keeps running every tier', () => {
	const nightly = read('.github/workflows/nightly.yml');
	expect(nightly).toMatch(/playwright|test:e2e/);
	expect(nightly).not.toMatch(/grep-invert/);
});

test('Scenario: The web Harness declares proof-full-skip', () => {
	const harness = read('AGENTS.md').split(/^## /m).find((s) => s.startsWith('Harness'))!;
	const line = harness.match(/^- proof-full-skip: (.+)$/m);
	expect(line).not.toBeNull();
	const globs = line![1].split(',').map((g) => g.trim().replace(/^`|`$/g, ''));
	const match = (path: string, glob: string) =>
		new RegExp(`^${glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')}$`).test(path);
	for (const path of ['src/lib/x.svelte', 'src/routes/+page.ts', 'e2e/a.spec.ts', 'e2e/helpers.ts', 'src/a.ts'])
		for (const g of globs) expect(match(path, g), `${g} matches ${path}`).toBe(false);
	for (const path of ['src/lib/x.test.ts', 'src/lib/x.component.test.ts', 'README.md'])
		expect(globs.some((g) => match(path, g)), path).toBe(true);
});
