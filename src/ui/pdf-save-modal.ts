import {
	App,
	FuzzySuggestModal,
	Modal,
	Setting,
	TextComponent,
	TFolder,
} from 'obsidian';
import {
	validatedPdfFilename,
	validatedVaultFolder,
} from '../pdf/output-path';

export interface PdfSavePromptValues {
	folder: string;
	filename: string;
}

export function promptForPdfDestination(
	app: App,
	initial: PdfSavePromptValues,
) {
	return new Promise<PdfSavePromptValues | null>((resolve) => {
		new PdfSaveModal(app, initial, resolve).open();
	});
}

class PdfSaveModal extends Modal {
	private folder = '';
	private filename = '';
	private folderInput?: TextComponent;
	private errorEl?: HTMLElement;
	private settled = false;

	constructor(
		app: App,
		initial: PdfSavePromptValues,
		private readonly resolve: (value: PdfSavePromptValues | null) => void,
	) {
		super(app);
		this.folder = initial.folder;
		this.filename = initial.filename;
	}

	onOpen() {
		this.setTitle('Save screenplay PDF');

		new Setting(this.contentEl)
			.setName('Folder')
			.setDesc('Choose an existing vault-relative folder.')
			.addText((text) => {
				this.folderInput = text;
				text.setPlaceholder('Vault root')
					.setValue(this.folder)
					.onChange((value) => {
						this.folder = value;
						this.clearError();
					});
			})
			.addButton((button) =>
				button.setButtonText('Browse').onClick(() => {
					new FolderSuggestModal(this.app, (folder) => {
						this.folder = folder;
						this.folderInput?.setValue(folder);
						this.clearError();
					}).open();
				}),
			);

		new Setting(this.contentEl)
			.setName('File name')
			.setDesc('The .pdf extension is added when omitted.')
			.addText((text) =>
				text.setValue(this.filename).onChange((value) => {
					this.filename = value;
					this.clearError();
				}),
			);

		this.errorEl = this.contentEl.createDiv({
			cls: 'final-craft-save-error',
			attr: { role: 'alert' },
		});

		new Setting(this.contentEl)
			.addButton((button) =>
				button.setButtonText('Cancel').onClick(() => this.finish(null)),
			)
			.addButton((button) =>
				button
					.setButtonText('Save')
					.setCta()
					.onClick(() => this.submit()),
			);
	}

	onClose() {
		this.contentEl.empty();
		if (!this.settled) {
			this.settled = true;
			this.resolve(null);
		}
	}

	private submit() {
		try {
			const folder = validatedVaultFolder(this.folder);
			const filename = validatedPdfFilename(this.filename);
			if (folder && !this.app.vault.getFolderByPath(folder)) {
				throw new Error(`Vault folder "${folder}" does not exist.`);
			}
			this.finish({ folder, filename });
		} catch (error) {
			this.showError(error instanceof Error ? error.message : String(error));
		}
	}

	private finish(value: PdfSavePromptValues | null) {
		if (this.settled) return;
		this.settled = true;
		this.resolve(value);
		this.close();
	}

	private showError(message: string) {
		if (this.errorEl) this.errorEl.setText(message);
	}

	private clearError() {
		this.errorEl?.empty();
	}
}

class FolderSuggestModal extends FuzzySuggestModal<TFolder> {
	constructor(
		app: App,
		private readonly selectFolder: (folder: string) => void,
	) {
		super(app);
	}

	getItems() {
		return this.app.vault
			.getAllLoadedFiles()
			.filter((file): file is TFolder => file instanceof TFolder)
			.sort((left, right) => left.path.localeCompare(right.path));
	}

	getItemText(folder: TFolder) {
		return folder === this.app.vault.getRoot() ? 'Vault root' : folder.path;
	}

	onChooseItem(folder: TFolder) {
		this.selectFolder(folder === this.app.vault.getRoot() ? '' : folder.path);
	}
}
