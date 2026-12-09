import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, expect, test, vi } from 'vitest';

async function loadConfig(ci: boolean) {
	vi.resetModules();
	vi.stubEnv('CI', ci ? '1' : undefined);
	return (await import('../playwright.config.ts')).default;
}

afterEach(() => {
	vi.unstubAllEnvs();
});

test('Scenario: CI retries a failing e2e test once', async () => {
	const config = await loadConfig(true);

	expect(config.retries).toBe(1);
	expect(config.use?.trace).toBe('retain-on-failure');
});

test('Scenario: Local e2e runs do not retry', async () => {
	const config = await loadConfig(false);

	expect(config.retries).toBe(0);
});

test('Scenario: A test that passes on retry is flaky, not red', async () => {
	const { retries } = await loadConfig(true);
	const dir = mkdtempSync(join(tmpdir(), 'flaky-'));
	try {
		symlinkSync(resolve('node_modules'), join(dir, 'node_modules'));
		writeFileSync(join(dir, 'playwright.config.ts'), `export default { testDir: '.', retries: ${retries} };\n`);
		writeFileSync(
			join(dir, 'flaky.test.ts'),
			`import { expect, test } from '@playwright/test';\n` +
				`test('fails first', async ({}, testInfo) => { expect(testInfo.retry).toBeGreaterThan(0); });\n`
		);

		const run = spawnSync(resolve('node_modules/.bin/playwright'), ['test', '--reporter=json'], {
			cwd: dir,
			env: { ...process.env, CI: '1' },
			encoding: 'utf8'
		});

		expect(run.status, run.stderr).toBe(0);
		const report = JSON.parse(run.stdout);
		expect(report.suites[0].specs[0].tests[0].status).toBe('flaky');
		expect(report.stats.flaky).toBe(1);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
}, 60_000);

test('Scenario: Throw-away tests are gone', () => {
	for (const f of [
		'e2e/redesign-shots.test.ts',
		'e2e/test-routes.test.ts',
		'e2e/smoke.test.ts',
		'scripts/version.test.ts',
		'src/routes/__mockups/redesign/wire/list/parts/wire-screens.test.ts'
	])
		expect(existsSync(f), f).toBe(false);

	for (const f of [
		'src/routes/__mockups',
		'src/routes/__mockups/mockups-guard.test.ts',
		'src/routes/__mockups/redesign/redesign-guard.test.ts',
		'src/routes/__mockups/redesign/credits.test.ts'
	])
		expect(existsSync(f), f).toBe(true);
});

const e2eFiles = (suffix: string) => readdirSync('e2e').filter((f) => f.endsWith(suffix)).map((f) => join('e2e', f));
const e2eSources = () => [...e2eFiles('.ts')].map((f) => [f, readFileSync(f, 'utf8')] as const);

test('Scenario: CI runs three workers, local runs two', async () => {
	expect((await loadConfig(true)).workers).toBe(3);
	expect((await loadConfig(false)).workers).toBe(2);
});

test('Scenario: Every e2e file uses the worker fixture', async () => {
	const config = await loadConfig(false);

	expect(config.webServer).toBeUndefined();
	for (const [file, source] of e2eSources().filter(([f]) => f.endsWith('.test.ts')))
		expect(source, file).toMatch(/import \{[^}]*\btest\b[^}]*\} from '\.\/fixtures(\.ts)?'/);
	for (const [file, source] of e2eSources().filter(([f]) => f !== join('e2e', 'fixtures.ts')))
		expect(source, file).not.toMatch(/import \{[^}]*\btest\b[^}]*\} from '@playwright\/test'/);
});

test('Scenario: No fixed waits in e2e', () => {
	for (const [file, source] of e2eSources()) {
		expect(source, file).not.toMatch(/waitForTimeout/);
		expect(source, file).not.toMatch(/networkidle/);
	}
});

test('Scenario: No wall-clock timing in e2e', () => {
	for (const [file, source] of e2eSources()) {
		expect(source, file).not.toMatch(/Date\.now/);
		expect(source, file).not.toMatch(/performance\.now/);
	}
});
