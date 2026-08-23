import { App, TFile } from 'obsidian';
import { ScreenplayPreviewDocument } from '../preview/screenplay-view';
import { PdfOutputOptions } from '../project/master-note';
import { renderPrintHtml } from './print-html';
import { addPdfMetadata } from './metadata';
import {
	resolvePdfOutputDestination,
	savePdfToDestination,
} from './output-destination';

interface PrintToPdfOptions {
	printBackground: boolean;
	preferCSSPageSize: boolean;
	pageSize: { width: number; height: number };
	margins: { top: number; bottom: number; left: number; right: number };
}

interface PdfWebviewElement extends HTMLElement {
	printToPDF(options: PrintToPdfOptions): Promise<Uint8Array>;
}

declare global {
	interface HTMLElementTagNameMap {
		webview: PdfWebviewElement;
	}
}

export async function exportScreenplayPdf(
	app: App,
	masterFile: TFile,
	document: ScreenplayPreviewDocument,
	outputOptions: PdfOutputOptions | undefined,
	forceAsk = false,
) {
	const destination = await resolvePdfOutputDestination(
		app,
		masterFile,
		document.title,
		outputOptions,
		forceAsk,
	);
	if (!destination) return null;

	const webview = activeDocument.createElementNS(
		'http://www.w3.org/1999/xhtml',
		'webview',
	) as PdfWebviewElement;
	webview.classList.add('final-craft-pdf-webview');
	activeDocument.body.appendChild(webview);

	try {
		const loaded = waitForLoad(webview);
		const html = renderPrintHtml(document);
		webview.setAttribute(
			'src',
			'data:text/html;charset=utf-8,' + encodeURIComponent(html),
		);
		await loaded;

		if (typeof webview.printToPDF !== 'function') {
			throw new Error(
				'Electron PDF printing is unavailable in this Obsidian build.',
			);
		}

		const data = await webview.printToPDF({
			printBackground: true,
			preferCSSPageSize: true,
			pageSize: {
				width: document.profile.pageWidthInches,
				height: document.profile.pageHeightInches,
			},
			margins: { top: 0, bottom: 0, left: 0, right: 0 },
		});
		const copy = Uint8Array.from(
			await addPdfMetadata(Uint8Array.from(data), document.metadata),
		);
		await savePdfToDestination(app, destination, copy.buffer);
		return destination.path;
	} finally {
		webview.remove();
	}
}

function waitForLoad(webview: PdfWebviewElement) {
	return new Promise<void>((resolve, reject) => {
		const timeout = window.setTimeout(() => {
			reject(new Error('Timed out while preparing the PDF renderer.'));
		}, 15_000);

		webview.addEventListener(
			'did-finish-load',
			() => {
				window.clearTimeout(timeout);
				resolve();
			},
			{ once: true },
		);
		webview.addEventListener(
			'did-fail-load',
			() => {
				window.clearTimeout(timeout);
				reject(
					new Error(
						'Chromium could not load the screenplay for PDF export.',
					),
				);
			},
			{ once: true },
		);
	});
}
