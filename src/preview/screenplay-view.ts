import { App, ItemView, WorkspaceLeaf } from 'obsidian';
import { ScreenplayPage } from '../layout/paginator';
import { screenplayFontFamily } from '../layout/fonts';
import { ResolvedRenderProfile } from '../layout/profiles';
import { InlineRun } from '../fountain/inline-style';

export const SCREENPLAY_VIEW_TYPE = 'final-craft-screenplay-preview';

export interface ScreenplayPreviewDocument {
	title: string;
	metadata: ScreenplayPdfMetadata;
	titlePage: ScreenplayTitlePage;
	pages: ScreenplayPage[];
	profile: ResolvedRenderProfile;
}

export interface ScreenplayPdfMetadata {
	title: string;
	author?: string;
	subject?: string;
	keywords: string[];
	creator?: string;
	language?: string;
	contactEmail?: string;
}

export interface ScreenplayTitlePage {
	title: string;
	subtitle?: string;
	episodeTitle?: string;
	writingCredit?: string;
	authors: string[];
	contactName?: string;
	contactEmail?: string;
}

export class ScreenplayPreviewView extends ItemView {
	private document?: ScreenplayPreviewDocument;

	constructor(leaf: WorkspaceLeaf) {
		super(leaf);
	}

	getViewType() {
		return SCREENPLAY_VIEW_TYPE;
	}

	getDisplayText() {
		return this.document?.title ?? 'Final Craft preview';
	}

	getIcon() {
		return 'clapperboard';
	}

	setDocument(document: ScreenplayPreviewDocument) {
		this.document = document;
		this.render();
	}

	protected async onOpen() {
		this.render();
	}

	private render() {
		this.contentEl.empty();
		const document = this.document;
		if (!document) {
			this.contentEl
				.createDiv({ cls: 'final-craft-preview-empty' })
				.setText('Compile a screenplay to open its preview.');
			return;
		}

		const preview = this.contentEl.createDiv({ cls: 'final-craft-preview' });
		const summary = preview.createDiv({ cls: 'final-craft-preview-summary' });
		summary.createEl('h2', { text: document.title });
		summary.createDiv({
			text:
				document.pages.length +
				(document.pages.length === 1 ? ' screenplay page' : ' screenplay pages') +
				` · ${document.profile.paper.toUpperCase()} · ${document.profile.density} · ${document.profile.font}`,
		});

		const titlePage = preview.createDiv({
			cls: ['final-craft-page', 'final-craft-title-page'],
		});
		titlePage.setCssProps({
			'--final-craft-page-width': document.profile.pageWidthInches + 'in',
			'--final-craft-page-height': document.profile.pageHeightInches + 'in',
			'--final-craft-font-family': screenplayFontFamily(document.profile.font),
		});
		titlePage.setAttribute('aria-label', 'Screenplay title page');
		const titleBlock = titlePage.createDiv({ cls: 'final-craft-title-block' });
		titleBlock.createDiv({
			cls: 'final-craft-cover-title',
			text: document.titlePage.title.toUpperCase(),
		});
		for (const value of [
			document.titlePage.subtitle,
			document.titlePage.episodeTitle,
			document.titlePage.writingCredit,
			...document.titlePage.authors,
		]) {
			if (value) titleBlock.createDiv({ text: value });
		}
		const contact = titlePage.createDiv({ cls: 'final-craft-cover-contact' });
		if (document.titlePage.contactName) {
			contact.createDiv({ text: document.titlePage.contactName });
		}
		if (document.titlePage.contactEmail) {
			contact.createDiv({ text: document.titlePage.contactEmail });
		}

		for (const page of document.pages) {
			const pageElement = preview.createDiv({ cls: 'final-craft-page' });
			pageElement.setCssProps({
				'--final-craft-page-width': document.profile.pageWidthInches + 'in',
				'--final-craft-page-height': document.profile.pageHeightInches + 'in',
				'--final-craft-line-pitch': document.profile.linePitchPoints + 'pt',
				'--final-craft-font-family': screenplayFontFamily(document.profile.font),
			});
			pageElement.setAttribute('aria-label', 'Screenplay page ' + page.number);

			if (page.number > 1) {
				pageElement
					.createDiv({ cls: 'final-craft-folio' })
					.setText(page.number + '.');
			}

			for (const block of page.blocks) {
				for (let index = 0; index < block.lines.length; index++) {
					const role = block.roles[index];
					const line = block.lines[index];
					if (!role || line === undefined) continue;
					const lineElement = pageElement.createDiv({
						cls: ['final-craft-line', 'final-craft-' + role],
					});
					renderStyledText(lineElement, line, block.inlineRuns[index] ?? []);
					lineElement.setCssProps({
						'--final-craft-line-index': String(block.startLine - 1 + index),
					});
				}
			}
		}
	}
}

function renderStyledText(container: HTMLElement, text: string, runs: InlineRun[]) {
	const characters = Array.from(text);
	let offset = 0;
	for (const run of runs) {
		if (run.start > offset) {
			container.appendText(characters.slice(offset, run.start).join(''));
		}
		container.createSpan({
			cls: run.styles.map((style) => 'final-craft-inline-' + style),
			text: characters.slice(run.start, run.start + run.length).join(''),
		});
		offset = run.start + run.length;
	}
	if (offset < characters.length) container.appendText(characters.slice(offset).join(''));
}

export async function openScreenplayPreview(
	app: App,
	document: ScreenplayPreviewDocument,
) {
	let leaf = app.workspace.getLeavesOfType(SCREENPLAY_VIEW_TYPE)[0];
	if (!leaf) {
		leaf = app.workspace.getLeaf('tab');
		await leaf.setViewState({ type: SCREENPLAY_VIEW_TYPE, active: true });
	}
	await app.workspace.revealLeaf(leaf);

	if (leaf.view instanceof ScreenplayPreviewView) {
		leaf.view.setDocument(document);
	}
}
