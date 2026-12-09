import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, test } from 'vitest';

type Listed = { title: string; file: string; project: string };

let listed: Listed[] = [];
let nightlyOnly: Listed[] = [];
let nightlyExcluded: Listed[] = [];
let smokeOnly: Listed[] = [];

// each list spawns playwright, which is slow on a cold runner
const SPAWN_TIMEOUT = 120_000;

function list(...args: string[]): Listed[] {
	const out = execFileSync('node_modules/.bin/playwright', ['test', '--list', '--reporter=json', ...args], {
		encoding: 'utf8',
		maxBuffer: 64 * 1024 * 1024
	});
	const found: Listed[] = [];
	const walk = (suite: { suites?: unknown[]; specs?: { title: string; file: string; tests: { projectName: string }[] }[] }) => {
		for (const spec of suite.specs ?? [])
			for (const t of spec.tests) found.push({ title: spec.title, file: spec.file, project: t.projectName });
		for (const s of suite.suites ?? []) walk(s as typeof suite);
	};
	walk(JSON.parse(out));
	return found;
}

beforeAll(() => {
	listed = list();
	nightlyOnly = list('--grep', '@nightly');
	nightlyExcluded = list('--grep-invert', '@nightly');
	smokeOnly = list('--grep', '@smoke');
}, SPAWN_TIMEOUT);

const projectsOf = (title: string) => listed.filter((t) => t.title === title).map((t) => t.project).sort();
const titles = (tag: RegExp) => [...new Set(listed.filter((t) => tag.test(t.title)).map((t) => t.title))];

// Static rules read test sources: each takes a file's text and returns the titles of the tests that break it.
function testsIn(source: string): { title: string; body: string }[] {
	const starts = [...source.matchAll(/^[ \t]*test(?:\.\w+)?\(\s*(['"`])((?:\\.|(?!\1).)*)\1/gm)];
	return starts.map((m, i) => ({ title: m[2], body: source.slice(m.index, starts[i + 1]?.index ?? source.length) }));
}

const phoneDependent = /\bposture\(|\bisMobile\b|\bhasTouch\b|project\.name|projectName/;

function untaggedPhoneDependent(source: string): string[] {
	return testsIn(source)
		.filter((t) => phoneDependent.test(t.body) && !/@phone\b|@both\b/.test(t.title))
		.map((t) => t.title);
}

function smokeAndNightly(source: string): string[] {
	return testsIn(source)
		.filter((t) => /@smoke\b/.test(t.title) && /@nightly\b/.test(t.title))
		.map((t) => t.title);
}

// a test that sets viewport sizes inside a loop over four or more sizes: a literal list (`[[w, h], …]` or `[w, …]`) or
// a named list declared in the file (`const widths = [w, …]`)
function sizeMatrixWithoutNightly(source: string): string[] {
	const count = (list: string) => (list.startsWith('[[') ? list.match(/\[\s*\d/g)!.length : (list.match(/\b\d{3,4}\b/g) ?? []).length);
	return testsIn(source)
		.filter((t) => !/@nightly\b/.test(t.title) && /setViewportSize/.test(t.body))
		.filter((t) => {
			const literal = t.body.match(/for \(const [^\n]*? of (\[[^\n]*\])(?: as const)?\) \{/)?.[1];
			if (literal) return count(literal) >= 4;
			const name = t.body.match(/for \(const [^\n]*? of (\w+)\) \{/)?.[1];
			const declared = name && source.match(new RegExp(`const ${name}\\s*(?::[^=\\n]+)?=\\s*(\\[[^\\n]*\\])`))?.[1];
			return !!declared && count(declared) >= 4;
		})
		.map((t) => t.title);
}

function phoneAndBoth(source: string): string[] {
	return testsIn(source)
		.filter((t) => /@phone\b/.test(t.title) && /@both\b/.test(t.title))
		.map((t) => t.title);
}

const e2eSources = () =>
	readdirSync('e2e')
		.filter((f) => f.endsWith('.test.ts'))
		.map((f) => ({ file: `e2e/${f}`, source: readFileSync(`e2e/${f}`, 'utf8') }));

describe('project routing', () => {
	test('Scenario: Untagged tests run on desktop only', () => {
		const untagged = listed.filter((t) => !/@phone\b|@both\b/.test(t.title));

		expect(untagged.length).toBeGreaterThan(0);
		for (const t of untagged) expect(projectsOf(t.title), t.title).not.toContain('phone');
		for (const t of untagged) expect(t.project, t.title).toBe('desktop');
	});

	test('Scenario: Phone tests run on the phone only', () => {
		const tagged = listed.filter((t) => /@phone\b/.test(t.title));

		expect(tagged.length).toBeGreaterThan(0);
		for (const t of tagged) expect(t.project, t.title).toBe('phone');
	});

	test('Scenario: Tests tagged both run in both projects', () => {
		const both = titles(/@both\b/);

		expect(both.length).toBeGreaterThan(0);
		for (const title of both) expect(projectsOf(title), title).toEqual(['desktop', 'phone']);
	});
});

describe('tag guards', () => {
	test('Scenario: A phone-dependent test without a tag fails the guard', () => {
		const bad = `test('Scenario: Menu', async ({ page }) => {\n\tif (posture(page) === 'phone') await tap();\n});\n`;
		const good = bad.replace('Menu', 'Menu @both');
		const byProject = `test('Scenario: Skip', async ({ page }, info) => {\n\tconst t = info.project.name === 'phone';\n});\n`;

		expect(untaggedPhoneDependent(bad)).toEqual(['Scenario: Menu']);
		expect(untaggedPhoneDependent(byProject)).toEqual(['Scenario: Skip']);
		expect(untaggedPhoneDependent(good)).toEqual([]);
		for (const { file, source } of e2eSources()) expect(untaggedPhoneDependent(source), file).toEqual([]);
	});

	test('Scenario: A test tagged phone and both fails the guard', () => {
		const bad = `test('Scenario: Both @phone @both', async () => {});\ntest('Scenario: Fine @both', async () => {});\n`;

		expect(phoneAndBoth(bad)).toEqual(['Scenario: Both @phone @both']);
		for (const { file, source } of e2eSources()) expect(phoneAndBoth(source), file).toEqual([]);
	});
});

describe('tiers', () => {
	test('Scenario: A test tagged smoke and nightly fails the guard', () => {
		const bad = `test('Scenario: Both @smoke @nightly', async () => {});\ntest('Scenario: Fine @nightly', async () => {});\n`;

		expect(smokeAndNightly(bad)).toEqual(['Scenario: Both @smoke @nightly']);
		for (const { file, source } of e2eSources()) expect(smokeAndNightly(source), file).toEqual([]);
	});

	test('Scenario: Long matrix tests are tagged nightly', () => {
		const bad = `test('Scenario: Widths', async ({ page }) => {\n\tfor (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1280, 800]]) {\n\t\tawait page.setViewportSize({ width, height });\n\t}\n});\n`;
		const good = bad.replace('Widths', 'Widths @nightly');
		const two = bad.replace(', [768, 1024], [1280, 800]', '');
		const named = `const widths = [320, 390, 768, 1280];\ntest('Scenario: Named', async ({ page }) => {\n\tfor (const width of widths) {\n\t\tawait page.setViewportSize({ width, height: 800 });\n\t}\n});\n`;

		expect(sizeMatrixWithoutNightly(bad)).toEqual(['Scenario: Widths']);
		expect(sizeMatrixWithoutNightly(good)).toEqual([]);
		expect(sizeMatrixWithoutNightly(two)).toEqual([]);
		expect(sizeMatrixWithoutNightly(named)).toEqual(['Scenario: Named']);
		expect(sizeMatrixWithoutNightly(named.replace('Named', 'Named @nightly'))).toEqual([]);
		for (const { file, source } of e2eSources()) expect(sizeMatrixWithoutNightly(source), file).toEqual([]);
		const nightly = new Set(nightlyOnly.map((t) => t.title));
		expect(nightly.has('Scenario: No horizontal page scroll from 320 to 1920 @nightly')).toBe(true);
		expect(nightly.has('Scenario: One Main navigation at every width @nightly')).toBe(true);
		const withoutNightly = new Set(nightlyExcluded.map((t) => t.title));
		expect(withoutNightly.has('Scenario: Core pages do not scroll sideways @both')).toBe(true);
		expect([...withoutNightly].filter((title) => /@nightly\b/.test(title))).toEqual([]);
	});

	test('Scenario: Critical journeys are tagged smoke', () => {
		const smoke = new Set(smokeOnly.map((t) => `${t.file} ${t.title}`));
		const journey = testsIn(readFileSync('e2e/journey.test.ts', 'utf8')).map((t) => t.title);

		expect(journey.length).toBeGreaterThan(0);
		for (const title of journey) expect([...smoke].some((s) => s === `journey.test.ts ${title}`), title).toBe(true);
		expect([...smoke].some((s) => s.startsWith('entry-image.test.ts Scenario: Upload an image in the form'))).toBe(true);
	});
});
