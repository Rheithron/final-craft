import { App, normalizePath, TFile, TFolder } from 'obsidian';
import {
	PdfConflictMode,
	PdfOutputOptions,
} from '../project/master-note';
import { promptForPdfDestination } from '../ui/pdf-save-modal';
import {
	incrementedPdfFilename,
	joinVaultPdfPath,
	titlePdfFilename,
	validatedPdfFilename,
	validatedVaultFolder,
} from './output-path';

export interface PdfOutputDestination {
	path: string;
	replaceExisting: boolean;
}

export async function resolvePdfOutputDestination(
	app: App,
	masterFile: TFile,
	title: string,
	options: PdfOutputOptions | undefined,
	forceAsk: boolean,
): Promise<PdfOutputDestination | null> {
	const masterFolder = masterFile.parent?.path ?? '';
	const mode = forceAsk ? 'ask' : options?.mode ?? 'local';
	const conflict = options?.onConflict ?? 'increment';
	let folder = masterFolder;
	let filename = titlePdfFilename(title);

	if (mode === 'configured') {
		if (!options?.folder || !options.filename) {
			throw new Error(
				'Configured PDF output requires both folder and filename.',
			);
		}
		folder = validatedVaultFolder(options.folder);
		filename = validatedPdfFilename(options.filename);
	} else if (mode === 'ask') {
		const prompted = await promptForPdfDestination(app, {
			folder: options?.folder
				? validatedVaultFolder(options.folder)
				: masterFolder,
			filename: options?.filename
				? validatedPdfFilename(options.filename)
				: filename,
		});
		if (!prompted) return null;
		folder = prompted.folder;
		filename = prompted.filename;
	}

	ensureFolderExists(app, folder);
	return resolveConflict(app, folder, filename, conflict);
}

export async function savePdfToDestination(
	app: App,
	destination: PdfOutputDestination,
	data: ArrayBuffer,
) {
	if (destination.replaceExisting) {
		const existing = app.vault.getAbstractFileByPath(destination.path);
		if (!(existing instanceof TFile)) {
			throw new Error(
				`Cannot replace "${destination.path}" because it is no longer an existing file.`,
			);
		}
		await app.vault.modifyBinary(existing, data);
		return;
	}
	await app.vault.createBinary(destination.path, data);
}

function ensureFolderExists(app: App, folder: string) {
	const target = folder ? app.vault.getFolderByPath(folder) : app.vault.getRoot();
	if (!(target instanceof TFolder)) {
		throw new Error(`Vault folder "${folder}" does not exist.`);
	}
}

function resolveConflict(
	app: App,
	folder: string,
	filename: string,
	conflict: PdfConflictMode,
): PdfOutputDestination {
	const path = normalizedOutputPath(folder, filename);
	const existing = app.vault.getAbstractFileByPath(path);
	if (!existing) return { path, replaceExisting: false };
	if (!(existing instanceof TFile)) {
		throw new Error(`PDF output path "${path}" is not a file.`);
	}
	if (conflict === 'replace') return { path, replaceExisting: true };
	if (conflict === 'error') {
		throw new Error(`PDF output file "${path}" already exists.`);
	}

	let suffix = 2;
	while (true) {
		const candidate = normalizedOutputPath(
			folder,
			incrementedPdfFilename(filename, suffix),
		);
		if (!app.vault.getAbstractFileByPath(candidate)) {
			return { path: candidate, replaceExisting: false };
		}
		suffix++;
	}
}

function normalizedOutputPath(folder: string, filename: string) {
	return normalizePath(joinVaultPdfPath(folder, filename));
}
