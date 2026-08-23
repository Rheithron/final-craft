export type InlineStyle = 'bold' | 'italic' | 'underline';

export interface InlineRun {
	start: number;
	length: number;
	styles: InlineStyle[];
}

export interface StyledText {
	text: string;
	runs: InlineRun[];
}

interface StyledCharacter {
	value: string;
	styles: Set<InlineStyle>;
}

const MARKERS: Array<{ marker: string; styles: InlineStyle[] }> = [
	{ marker: '***', styles: ['bold', 'italic'] },
	{ marker: '**', styles: ['bold'] },
	{ marker: '_', styles: ['underline'] },
	{ marker: '*', styles: ['italic'] },
];
const STYLE_ORDER: InlineStyle[] = ['bold', 'italic', 'underline'];

export function parseInlineText(source: string): StyledText {
	return toStyledText(parseCharacters(source));
}

export function wrapStyledText(source: string, width: number): StyledText[] {
	const characters = normalizeWhitespace(parseCharacters(source));
	const words: Array<{
		characters: StyledCharacter[];
		precedingStyles: Set<InlineStyle>;
	}> = [];
	let word: StyledCharacter[] = [];
	let precedingStyles = new Set<InlineStyle>();
	for (const character of characters) {
		if (character.value === ' ') {
			if (word.length > 0) words.push({ characters: word, precedingStyles });
			word = [];
			precedingStyles = new Set(character.styles);
		} else {
			word.push(character);
		}
	}
	if (word.length > 0) words.push({ characters: word, precedingStyles });

	const lines: StyledCharacter[][] = [];
	let line: StyledCharacter[] = [];
	for (const sourceWord of words) {
		for (let offset = 0; offset < sourceWord.characters.length; offset += width) {
			const part = sourceWord.characters.slice(offset, offset + width);
			if (line.length === 0) {
				line = [...part];
			} else if (line.length + 1 + part.length <= width) {
				line.push(
					{
						value: ' ',
						styles: offset === 0 ? new Set(sourceWord.precedingStyles) : new Set(),
					},
					...part,
				);
			} else {
				lines.push(line);
				line = [...part];
			}
		}
	}
	if (line.length > 0) lines.push(line);
	return lines.map(toStyledText);
}

function parseCharacters(source: string) {
	const characters = Array.from(source);
	const styles = characters.map(() => new Set<InlineStyle>());
	const removed = characters.map(() => false);
	const escaped = characters.map(() => false);

	for (let index = 0; index < characters.length - 1; index++) {
		if (characters[index] !== '\\') continue;
		const next = characters[index + 1];
		if (!next || !['\\', '*', '_'].includes(next)) continue;
		removed[index] = true;
		escaped[index + 1] = true;
		index++;
	}

	for (const definition of MARKERS) {
		const marker = Array.from(definition.marker);
		let index = 0;
		while (index <= characters.length - marker.length) {
			if (
				!matchesMarker(characters, removed, escaped, index, marker) ||
				isWhitespace(characters[index + marker.length])
			) {
				index++;
				continue;
			}
			const close = findClosingMarker(
				characters,
				removed,
				escaped,
				index + marker.length,
				marker,
			);
			if (close < 0) {
				index++;
				continue;
			}
			for (let markerIndex = 0; markerIndex < marker.length; markerIndex++) {
				removed[index + markerIndex] = true;
				removed[close + markerIndex] = true;
			}
			for (let contentIndex = index + marker.length; contentIndex < close; contentIndex++) {
				for (const style of definition.styles) styles[contentIndex]?.add(style);
			}
			index = close + marker.length;
		}
	}

	return characters.flatMap((value, index) =>
		removed[index] ? [] : [{ value, styles: styles[index] ?? new Set<InlineStyle>() }],
	);
}

function findClosingMarker(
	characters: string[],
	removed: boolean[],
	escaped: boolean[],
	start: number,
	marker: string[],
) {
	for (let index = start; index <= characters.length - marker.length; index++) {
		if (!matchesMarker(characters, removed, escaped, index, marker)) continue;
		if (!isWhitespace(characters[index - 1])) return index;
	}
	return -1;
}

function matchesMarker(
	characters: string[],
	removed: boolean[],
	escaped: boolean[],
	index: number,
	marker: string[],
) {
	return marker.every(
		(value, offset) =>
			characters[index + offset] === value &&
			!removed[index + offset] &&
			!escaped[index + offset],
	);
}

function normalizeWhitespace(characters: StyledCharacter[]) {
	const normalized: StyledCharacter[] = [];
	let pendingSpace = false;
	let pendingStyles = new Set<InlineStyle>();
	for (const character of characters) {
		if (/\s/u.test(character.value)) {
			pendingSpace = normalized.length > 0;
			for (const style of character.styles) pendingStyles.add(style);
			continue;
		}
		if (pendingSpace) normalized.push({ value: ' ', styles: pendingStyles });
		normalized.push(character);
		pendingSpace = false;
		pendingStyles = new Set();
	}
	return normalized;
}

function toStyledText(characters: StyledCharacter[]): StyledText {
	const text = characters.map((character) => character.value).join('');
	const runs: InlineRun[] = [];
	let start = 0;
	while (start < characters.length) {
		const selected = orderedStyles(characters[start]?.styles ?? new Set());
		let end = start + 1;
		while (
			end < characters.length &&
			sameStyles(selected, orderedStyles(characters[end]?.styles ?? new Set()))
		) {
			end++;
		}
		if (selected.length > 0) runs.push({ start, length: end - start, styles: selected });
		start = end;
	}
	return { text, runs };
}

function orderedStyles(styles: Set<InlineStyle>) {
	return STYLE_ORDER.filter((style) => styles.has(style));
}

function sameStyles(left: InlineStyle[], right: InlineStyle[]) {
	return left.length === right.length && left.every((style, index) => style === right[index]);
}

function isWhitespace(value: string | undefined) {
	return value === undefined || /\s/u.test(value);
}
