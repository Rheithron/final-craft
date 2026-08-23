import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { build } from 'esbuild';

const output = path.join(tmpdir(), 'final-craft-fonts-test.mjs');
await build({
	entryPoints: ['src/layout/fonts.ts'],
	bundle: true,
	format: 'esm',
	platform: 'node',
	outfile: output,
});
const { isScreenplayFontAvailable } = await import(pathToFileURL(output).href);

test('accepts a font already available through the browser font set', async () => {
	let loadCalled = false;
	const available = await isScreenplayFontAvailable('courier-prime', {
		check: (declaration) => declaration === '12px "Courier Prime"',
		load: async () => {
			loadCalled = true;
		},
	});
	assert.equal(available, true);
	assert.equal(loadCalled, false);
});

test('loads a registered font before reporting it unavailable', async () => {
	let loaded = false;
	const available = await isScreenplayFontAvailable('courier-prime', {
		check: () => loaded,
		load: async () => {
			loaded = true;
		},
	});
	assert.equal(available, true);
});

test('reports a font unavailable when browser loading fails', async () => {
	const available = await isScreenplayFontAvailable('courier-final-draft', {
		check: () => false,
		load: async () => {
			throw new Error('missing');
		},
	});
	assert.equal(available, false);
});
