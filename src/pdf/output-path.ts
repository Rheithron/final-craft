const INVALID_FILENAME_CHARACTERS = /[<>:"/\\|?*]/;
const INVALID_FOLDER_CHARACTERS = /[<>:"\\|?*]/;

export function titlePdfFilename(title: string) {
	const basename = Array.from(title)
		.filter((character) => (character.codePointAt(0) ?? 0) >= 32)
		.join('')
		.replace(/[<>:"/|?*]/g, '')
		.replaceAll(String.fromCharCode(92), '')
		.replace(/[. ]+$/g, '')
		.trim();
	return (basename || 'Screenplay') + '.pdf';
}

export function validatedPdfFilename(value: string) {
	const filename = value.trim();
	if (!filename) throw new Error('PDF filename must not be empty.');
	if (
		hasControlCharacters(filename) ||
		INVALID_FILENAME_CHARACTERS.test(filename)
	) {
		throw new Error(
			'PDF filename contains characters that are not allowed in filenames.',
		);
	}
	if (filename === '.' || filename === '..' || /[. ]$/.test(filename)) {
		throw new Error('PDF filename must not end with a period or space.');
	}
	return filename.toLowerCase().endsWith('.pdf') ? filename : filename + '.pdf';
}

export function validatedVaultFolder(value: string) {
	const folder = value.trim().replace(/\/+$/g, '');
	if (!folder) return '';
	if (
		folder.startsWith('/') ||
		/^[a-z]:/i.test(folder) ||
		hasControlCharacters(folder) ||
		INVALID_FOLDER_CHARACTERS.test(folder)
	) {
		throw new Error(
			'PDF folder must be a vault-relative path using forward slashes.',
		);
	}
	const segments = folder.split('/');
	if (segments.some((segment) => !segment || segment === '.' || segment === '..')) {
		throw new Error(
			'PDF folder must not contain empty, current-directory, or parent-directory segments.',
		);
	}
	return folder;
}

export function joinVaultPdfPath(folder: string, filename: string) {
	return folder ? folder + '/' + filename : filename;
}

export function incrementedPdfFilename(filename: string, suffix: number) {
	if (suffix <= 1) return filename;
	const basename = filename.toLowerCase().endsWith('.pdf')
		? filename.slice(0, -4)
		: filename;
	return basename + ' ' + suffix + '.pdf';
}

function hasControlCharacters(value: string) {
	return Array.from(value).some(
		(character) => (character.codePointAt(0) ?? 0) < 32,
	);
}
