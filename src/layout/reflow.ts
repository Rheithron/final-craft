import { ScreenplayElement } from '../fountain/semantic-model';
import { InlineRun, wrapStyledText } from '../fountain/inline-style';
import { ResolvedRenderProfile } from './profiles';

export type ScreenplayLineRole =
	| 'action'
	| 'scene-heading'
	| 'shot'
	| 'act-start'
	| 'act-end'
	| 'transition'
	| 'character'
	| 'dialogue'
	| 'parenthetical';

export interface ReflowedElement {
	element: ScreenplayElement;
	lines: string[];
	inlineRuns: InlineRun[][];
	roles: ScreenplayLineRole[];
	lineCount: number;
}

export function reflowElement(
	element: ScreenplayElement,
	profile: ResolvedRenderProfile,
): ReflowedElement {
	const lines: string[] = [];
	const inlineRuns: InlineRun[][] = [];
	const roles: ScreenplayLineRole[] = [];

	switch (element.type) {
		case 'action':
		case 'scene-heading':
		case 'shot':
		case 'transition': {
			const wrapped = wrapStyledText(element.text, profile.actionWidth);
			lines.push(...wrapped.map((line) => line.text));
			inlineRuns.push(...wrapped.map((line) => line.runs));
			roles.push(...wrapped.map(() => element.type));
			break;
		}
		case 'act': {
			const wrapped = wrapStyledText(element.text, profile.actionWidth);
			lines.push(...wrapped.map((line) => line.text));
			inlineRuns.push(...wrapped.map((line) => line.runs));
			roles.push(...wrapped.map(() => `act-${element.boundary}` as const));
			break;
		}
		case 'dialogue-block': {
			const extensions = element.extensions
				.map((extension) => ' (' + extension + ')')
				.join('');
			lines.push(element.character + extensions);
			inlineRuns.push([]);
			roles.push('character');
			for (const part of element.content) {
				const width =
					part.type === 'parenthetical'
						? profile.parentheticalWidth
						: profile.dialogueWidth;
				const wrapped = wrapStyledText(part.text, width);
				lines.push(...wrapped.map((line) => line.text));
				inlineRuns.push(...wrapped.map((line) => line.runs));
				roles.push(...wrapped.map(() => part.type));
			}
			break;
		}
		case 'page-break':
			break;
	}

	return { element, lines, inlineRuns, roles, lineCount: lines.length };
}

export function wrapText(text: string, width: number) {
	return wrapStyledText(text, width).map((line) => line.text);
}
