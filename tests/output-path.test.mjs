import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { build } from 'esbuild';

const output = path.join(tmpdir(), 'final-craft-output-path-test.mjs');
await build({
	entryPoints: ['src/pdf/output-path.ts'],
	bundle: true,
	format: 'esm',
	platform: 'node',
	outfile: output,
});
const {
	incrementedPdfFilename,
	joinVaultPdfPath,
	titlePdfFilename,
	validatedPdfFilename,
	validatedVaultFolder,
} = await import(pathToFileURL(output).href);

test('builds safe title-based and configured PDF filenames', () => {
	assert.equal(titlePdfFilename('The Prisoner: of Messina?'), 'The Prisoner of Messina.pdf');
	assert.equal(titlePdfFilename(' ... '), 'Screenplay.pdf');
	assert.equal(validatedPdfFilename('07-PE-TPOM'), '07-PE-TPOM.pdf');
	assert.equal(validatedPdfFilename('Pilot.PDF'), 'Pilot.PDF');
});

test('accepts only vault-relative output folders', () => {
	assert.equal(validatedVaultFolder('1000_Export_PDF/Render/'), '1000_Export_PDF/Render');
	assert.equal(validatedVaultFolder(''), '');
	assert.throws(() => validatedVaultFolder('G:/Exports'), /vault-relative/);
	assert.throws(() => validatedVaultFolder('../Exports'), /parent-directory/);
	assert.throws(() => validatedVaultFolder('Exports\\Pilot'), /vault-relative/);
});

test('rejects path separators in filenames and increments before the extension', () => {
	assert.throws(() => validatedPdfFilename('Exports/Pilot.pdf'), /not allowed/);
	assert.equal(incrementedPdfFilename('Pilot.pdf', 2), 'Pilot 2.pdf');
	assert.equal(joinVaultPdfPath('Exports/Pilot', 'Pilot.pdf'), 'Exports/Pilot/Pilot.pdf');
});
