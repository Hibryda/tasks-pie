/**
 * Icon Picker Dialog
 */

import type { IconEntry } from '../types';
import { Dialog } from './Dialog';
import { getState, buildMenuPath } from '../state';
import { generateIconCharacters } from '../utils';
import { draw } from '../render';
import type { EditDialog } from './EditDialog';

interface IconCell {
    element: HTMLElement;
    icon: IconEntry;
}

type IconPickerMode = 'pie-item' | 'edit-dialog';

export class IconPickerDialog extends Dialog {
    private itemIndex = -1;
    private selectedIndex = 0;
    private cells: IconCell[] = [];
    private columns = 8;
    private mode: IconPickerMode = 'pie-item';
    private editDialogRef: EditDialog | null = null;

    // Sub-elements
    private grid: HTMLElement;
    private itemName: HTMLElement;
    private selectedChar: HTMLElement;
    private selectedCode: HTMLElement;

    constructor() {
        super('icon-picker');
        this.grid = document.getElementById('icon-picker-grid')!;
        this.itemName = document.getElementById('icon-picker-item-name')!;
        this.selectedChar = document.getElementById('icon-picker-selected-char')!;
        this.selectedCode = document.getElementById('icon-picker-selected-code')!;
    }

    openFor(itemIndex: number): void {
        const s = getState();
        if (itemIndex < 0 || itemIndex >= s.currentItems.length) return;

        this.itemIndex = itemIndex;
        this.selectedIndex = 0;
        this.mode = 'pie-item';
        this.editDialogRef = null;

        const item = s.currentItems[itemIndex];
        this.itemName.textContent = item.name;
        this.itemName.style.fontFamily = `"${s.settings.fontFamily}", sans-serif`;

        this.generateGrid();
        this.selectCell(0);
        this.open();

        // Calculate columns after visible
        setTimeout(() => {
            const gridWidth = this.grid.clientWidth - 16;
            this.columns = Math.floor(gridWidth / 52) || 8;
        }, 0);
    }

    /** Open for edit dialog icon selection */
    openForEditDialog(editDialog: EditDialog): void {
        const s = getState();

        this.itemIndex = -1;
        this.selectedIndex = 0;
        this.mode = 'edit-dialog';
        this.editDialogRef = editDialog;

        this.itemName.textContent = 'Edit Dialog';
        this.itemName.style.fontFamily = `"${s.settings.fontFamily}", sans-serif`;

        this.generateGrid();
        this.selectCell(0);
        this.open();

        // Calculate columns after visible
        setTimeout(() => {
            const gridWidth = this.grid.clientWidth - 16;
            this.columns = Math.floor(gridWidth / 52) || 8;
        }, 0);
    }

    private generateGrid(): void {
        const s = getState();
        this.grid.innerHTML = '';
        this.cells = [];

        const icons = generateIconCharacters();

        icons.forEach((icon, index) => {
            const cell = document.createElement('div');
            cell.className = 'icon-cell';
            cell.dataset.index = String(index);

            const charSpan = document.createElement('span');
            charSpan.className = 'icon-cell-char';
            charSpan.textContent = icon.char;
            charSpan.style.fontFamily = `"${s.settings.fontFamily}", "Symbols Nerd Font", sans-serif`;

            const codeSpan = document.createElement('span');
            codeSpan.className = 'icon-cell-code';
            codeSpan.textContent = icon.code.toString(16).toUpperCase();

            cell.appendChild(charSpan);
            cell.appendChild(codeSpan);

            cell.addEventListener('click', () => {
                this.selectCell(index);
                this.confirm();
            });

            this.grid.appendChild(cell);
            this.cells.push({ element: cell, icon });
        });
    }

    selectCell(index: number): void {
        if (index < 0 || index >= this.cells.length) return;

        // Deselect previous
        if (this.selectedIndex >= 0 && this.selectedIndex < this.cells.length) {
            this.cells[this.selectedIndex].element.classList.remove('selected');
        }

        this.selectedIndex = index;
        const cell = this.cells[index];
        cell.element.classList.add('selected');
        cell.element.scrollIntoView({ block: 'nearest', behavior: 'smooth' });

        // Update footer
        const s = getState();
        this.selectedChar.textContent = cell.icon.char;
        this.selectedChar.style.fontFamily = `"${s.settings.fontFamily}", "Symbols Nerd Font", sans-serif`;
        this.selectedCode.textContent = 'U+' + cell.icon.code.toString(16).toUpperCase();
    }

    navigate(direction: 'up' | 'down' | 'left' | 'right'): void {
        let newIndex = this.selectedIndex;

        switch (direction) {
            case 'up':
                newIndex = Math.max(0, this.selectedIndex - this.columns);
                break;
            case 'down':
                newIndex = Math.min(this.cells.length - 1, this.selectedIndex + this.columns);
                break;
            case 'left':
                newIndex = Math.max(0, this.selectedIndex - 1);
                break;
            case 'right':
                newIndex = Math.min(this.cells.length - 1, this.selectedIndex + 1);
                break;
        }

        this.selectCell(newIndex);
    }

    confirm(): void {
        if (this.selectedIndex < 0 || this.selectedIndex >= this.cells.length) return;

        const selectedIcon = this.cells[this.selectedIndex].icon;

        // Handle edit-dialog mode
        if (this.mode === 'edit-dialog' && this.editDialogRef) {
            this.editDialogRef.setIcon(selectedIcon.char);
            this.close();
            return;
        }

        // Handle pie-item mode (original behavior)
        const s = getState();
        const menuPath = buildMenuPath(this.itemIndex);

        s.vscode.postMessage({
            type: 'updateIcon',
            icon: selectedIcon.char,
            itemPath: menuPath
        });

        s.currentItems[this.itemIndex].icon = selectedIcon.char;
        draw();
        this.close();
    }

    protected onClose(): void {
        // Re-enable edit dialog if we were opened from it
        if (this.mode === 'edit-dialog' && this.editDialogRef) {
            this.editDialogRef.setDisabled(false);
        }
        this.itemIndex = -1;
        this.mode = 'pie-item';
        this.editDialogRef = null;
    }

    initListeners(): void {
        // Click listeners are added per-cell in generateGrid
    }
}
