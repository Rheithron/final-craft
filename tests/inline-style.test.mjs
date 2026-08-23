import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { build } from 'esbuild';

const output = path.join(tmpdir(), 'final-craft-inline-style-test.mjs');
await build({
	entryPoints: ['src/fountain/inline-style.ts'],
	bundle: true,
	format: 'esm',
	platform: 'node',
	outfile: output,
});
const { parseInlineText, wrapStyledText } = await import(pathToFileURL(output).href);

test('parses Fountain italic, bold, underline, and combined emphasis', () => {
	const styled = parseInlineText(
		'Plain *italic* **bold** _underlined_ ***both***.',
	);
	assert.equal(styled.text, 'Plain italic bold underlined both.');
	assert.deepEqual(styled.runs, [
		{ start: 6, length: 6, styles: ['italic'] },
		{ start: 13, length: 4, styles: ['bold'] },
		{ start: 18, length: 10, styles: ['underline'] },
		{ start: 29, length: 4, styles: ['bold', 'italic'] },
	]);
});

test('preserves escaped and unmatched markup as literal text', () => {
	const styled = parseInlineText(String.raw`\*literal\* and *unmatched`);
	assert.equal(styled.text, '*literal* and *unmatched');
	assert.deepEqual(styled.runs, []);
});

test('uses Unicode code-point offsets for styled runs', () => {
	const styled = parseInlineText('🎬 *café*');
	assert.equal(styled.text, '🎬 café');
	assert.deepEqual(styled.runs, [
		{ start: 2, length: 4, styles: ['italic'] },
	]);
});

test('wraps using visible characters and carries styles across lines', () => {
	const lines = wrapStyledText('*one two three four*', 9);
	assert.deepEqual(lines.map((line) => line.text), ['one two', 'three', 'four']);
	assert.deepEqual(
		lines.map((line) => line.runs),
		[
			[{ start: 0, length: 7, styles: ['italic'] }],
			[{ start: 0, length: 5, styles: ['italic'] }],
			[{ start: 0, length: 4, styles: ['italic'] }],
		],
	);
});
