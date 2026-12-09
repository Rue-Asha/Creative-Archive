import { isHttpError } from '@sveltejs/kit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { load } from './+layout.server.ts';

const run = () => load({} as Parameters<typeof load>[0]);

function thrown(fn: () => unknown): unknown {
	try {
		fn();
	} catch (e) {
		return e;
	}
}

afterEach(() => {
	vi.unstubAllEnvs();
});

describe('/__mockups/redesign guard', () => {
	it('Scenario: Redesign mockups are hidden without the test flag', () => {
		for (const value of [undefined, '', '0', 'true']) {
			vi.stubEnv('CREATIVE_ARCHIVE_TEST', value);
			expect(isHttpError(thrown(run), 404), String(value)).toBe(true);
		}
		vi.stubEnv('CREATIVE_ARCHIVE_TEST', '1');
		expect(run).not.toThrow();
	});
});
