/**
 * Context Menu (right-click menu)
 */

import { Dialog } from './Dialog';
import { getState } from '../state';
import type { IconPickerDialog } from './IconPickerDialog';
import type { ConfirmDialog } from './ConfirmDialog';
import type { EditDialog } from './EditDialog';

export class ContextMenu extends Dialog {
    private itemIndex = -1;

    // Sub-elements
    private iconItem: HTMLElement;
    private editItem: HTMLElement;
    private removeItem: HTMLElement;
    private removeSeparator: HTMLElement;
    private addItem: HTMLElement;
    private addSeparator: HTMLElement;
    private templateItem: HTMLElement;
    private templateSeparator: HTMLElement;

    // References to other dialogs
    private iconPicker!: IconPickerDialog;
    private confirmDialog!: ConfirmDialog;
    private editDialog!: EditDialog;

    constructor() {
        super('context-menu');
        this.iconItem = document.getElementById('context-menu-icon')!;
        this.editItem = document.getElementById('context-menu-edit')!;
        this.removeItem = document.getElementById('context-menu-remove')!;
        this.removeSeparator = document.getElementById('context-menu-remove-separator')!;
        this.addItem = document.getElementById('context-menu-add')!;
        this.addSeparator = document.getElementById('context-menu-add-separator')!;
        this.templateItem = document.getElementById('context-menu-template')!;
        this.templateSeparator = document.getElementById('context-menu-template-separator')!;
    }

    /** Set references to other dialogs (called after all dialogs are created) */
    setDialogs(iconPicker: IconPickerDialog, confirmDialog: ConfirmDialog, editDialog: EditDialog): void {
        this.iconPicker = iconPicker;
        this.confirmDialog = confirmDialog;
        this.editDialog = editDialog;
    }

    showAt(x: number, y: number, itemIndex: number): void {
        this.itemIndex = itemIndex;

        // Show/hide item-specific options
        const hasItem = itemIndex >= 0;
        this.iconItem.style.display = hasItem ? 'flex' : 'none';
        this.editItem.style.display = hasItem ? 'flex' : 'none';
        this.removeSeparator.style.display = hasItem ? 'block' : 'none';
        this.removeItem.style.display = hasItem ? 'flex' : 'none';
        this.addSeparator.style.display = hasItem ? 'block' : 'none';

        // Position the menu
        this.element.style.left = x + 'px';
        this.element.style.top = y + 'px';

        this.open();

        // Adjust if menu goes off screen
        const rect = this.element.getBoundingClientRect();
        if (rect.right > window.innerWidth) {
            this.element.style.left = (x - rect.width) + 'px';
        }
        if (rect.bottom > window.innerHeight) {
            this.element.style.top = (y - rect.height) + 'px';
        }
    }

    protected onClose(): void {
        this.itemIndex = -1;
    }

    initListeners(): void {
        this.iconItem.addEventListener('click', () => {
            if (this.itemIndex >= 0) {
                this.iconPicker.openFor(this.itemIndex);
            }
            this.close();
        });

        this.editItem.addEventListener('click', () => {
            if (this.itemIndex >= 0) {
                this.editDialog.openForEdit(this.itemIndex);
            }
            this.close();
        });

        this.removeItem.addEventListener('click', () => {
            if (this.itemIndex >= 0) {
                this.confirmDialog.openFor(this.itemIndex);
            }
            this.close();
        });

        this.addItem.addEventListener('click', () => {
            this.editDialog.openForAdd();
            this.close();
        });

        this.templateItem.addEventListener('click', () => {
            const s = getState();
            s.vscode.postMessage({ type: 'requestTemplates' });
            this.close();
        });

        // Close on click outside
        document.addEventListener('click', (e) => {
            if (this.isActive && !this.element.contains(e.target as Node)) {
                this.close();
            }
        });
    }
}
