import { Font } from '../project/master-note';

export function screenplayFontFamily(font: Font) {
	switch (font) {
		case 'courier-final-draft':
			return '"Courier Final Draft", "Courier Prime", "Courier New", monospace';
		case 'courier-new':
			return '"Courier New", "Courier Prime", monospace';
		case 'courier-prime':
			return '"Courier Prime", "Courier New", monospace';
	}
}

export function screenplayPrimaryFont(font: Font) {
	switch (font) {
		case 'courier-final-draft':
			return 'Courier Final Draft';
		case 'courier-new':
			return 'Courier New';
		case 'courier-prime':
			return 'Courier Prime';
	}
}

export interface FontAvailabilityProbe {
	check(font: string, text?: string): boolean;
	load(font: string, text?: string): Promise<unknown>;
}

export async function isScreenplayFontAvailable(
	font: Font,
	fontSet: FontAvailabilityProbe = document.fonts,
) {
	const name = screenplayPrimaryFont(font);
	const declaration = `12px "${name}"`;
	const sample = 'Final Craft screenplay font probe';
	if (fontSet.check(declaration, sample)) return true;
	try {
		await fontSet.load(declaration, sample);
		return fontSet.check(declaration, sample);
	} catch {
		return false;
	}
}
