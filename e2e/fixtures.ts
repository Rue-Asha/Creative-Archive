import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test as base, expect } from '@playwright/test';
import { assertPortFree, removeStaleDb, startServer, waitForHealthy, workerDb, workerPort } from '../scripts/e2e-server.ts';

type Server = { port: number; db: string };

// the app's default database directory as it is before any worker server boots (module load precedes the worker fixture)
export const dataBeforeBoot: string[] = existsSync('data') ? readdirSync('data').sort() : [];


// Every worker serves its own built app on PORT + workerIndex (a replacement worker has a new index, so a new port)
// with its own database. E2E_APP_DIR points at an unpacked release tarball; the database stays in the repo's .e2e/.
export const test = base.extend<{}, { server: Server }>({
	server: [
		async ({}, use, workerInfo) => {
			const port = workerPort(Number(process.env.PORT ?? 4173), workerInfo.workerIndex);
			const db = resolve(workerDb('.e2e', port));
			await assertPortFree(port);
			removeStaleDb(db);
			const { proc, output } = startServer(port, db, process.env.E2E_APP_DIR);
			try {
				await waitForHealthy(`http://localhost:${port}/healthz`, {
					timeoutMs: 30_000,
					intervalMs: 100,
					output,
					exited: () => proc.exitCode !== null || proc.signalCode !== null,
					ready: () => output().includes('Listening on')
				});
				await use({ port, db });
			} finally {
				proc.kill();
			}
		},
		{ scope: 'worker', auto: true, timeout: 60_000 }
	],
	baseURL: async ({ server }, use) => {
		await use(`http://localhost:${server.port}`);
	},
	page: async ({ page }, use, testInfo) => {
		const dir = process.env.E2E_COVERAGE;
		if (!dir) return use(page);
		await page.coverage.startJSCoverage({ resetOnNavigation: false });
		await use(page);
		const entries = await page.coverage.stopJSCoverage();
		mkdirSync(dir, { recursive: true });
		writeFileSync(join(dir, `${testInfo.testId}-${testInfo.project.name}.json`), JSON.stringify(entries));
	}
});

export { expect };
