/**
 * Confirmation Dialog for item removal and template application
 */

import { Dialog } from './Dialog';
import { getState, buildMenuPath, hasChildren, buildKeyMap, resetAnimationArrays } from '../state';
import { draw, createCategoryLabels } from '../render';

type ConfirmMode = 'remove' | 'template';

export class ConfirmDialog extends Dialog {
    private itemIndex = -1;
    private mode: ConfirmMode = 'remove';
    private pendingTemplateId: string | null = null;

    // Sub-elements
    private titleEl: HTMLElement;
    private messageEl: HTMLElement;
    private itemNameEl: HTMLElement;
    private warning: HTMLElement;
    private cancelBtn: HTMLElement;
    private confirmBtn: HTMLElement;

    constructor() {
        super('confirm-dialog');
        this.titleEl = document.getElementById('confirm-dialog-title')!;
        this.messageEl = document.getElementById('confirm-dialog-message')!;
        this.itemNameEl = document.getElementById('confirm-dialog-item-name')!;
        this.warning = document.getElementById('confirm-dialog-warning')!;
        this.cancelBtn = document.getElementById('confirm-dialog-cancel')!;
        this.confirmBtn = document.getElementById('confirm-dialog-confirm')!;
    }

    /** Open for item removal confirmation */
    openFor(itemIndex: number): void {
        const s = getState();
        if (itemIndex < 0 || itemIndex >= s.currentItems.length) return;

        this.mode = 'remove';
        this.itemIndex = itemIndex;
        this.pendingTemplateId = null;

        const item = s.currentItems[itemIndex];

        this.titleEl.textContent = 'Remove Item';
        this.messageEl.innerHTML = 'Are you sure you want to remove "<span id="confirm-dialog-item-name"></span>"?';
        this.itemNameEl = document.getElementById('confirm-dialog-item-name')!;
        this.itemNameEl.textContent = item.name;
        this.confirmBtn.textContent = 'Remove (Enter/y)';

        // Show warning if item has children
        this.warning.style.display = hasChildren(item) ? 'block' : 'none';
        this.warning.textContent = 'This item has nested children that will also be removed.';

        this.open();
    }

    /** Open for template application confirmation */
    openForTemplateConfirm(templateId: string): void {
        this.mode = 'template';
        this.itemIndex = -1;
        this.pendingTemplateId = templateId;

        this.titleEl.textContent = 'Apply Template';
        this.messageEl.innerHTML = 'Applying a template will replace all current items. Continue?';
        this.confirmBtn.textContent = 'Apply (Enter/y)';
        this.warning.style.display = 'block';
        this.warning.textContent = 'All existing pie menu items will be replaced.';

        this.open();
    }

    confirm(): void {
        if (this.mode === 'remove') {
            this.confirmRemove();
        } else if (this.mode === 'template') {
            this.confirmTemplate();
        }
    }

    private confirmRemove(): void {
        const s = getState();
        if (this.itemIndex < 0 || this.itemIndex >= s.currentItems.length) return;

        const menuPath = buildMenuPath(this.itemIndex);

        s.vscode.postMessage({
            type: 'removeItem',
            itemPath: menuPath
        });

        // Update local state
        s.currentItems.splice(this.itemIndex, 1);
        s.hoveredIndex = -1;
        s.selectedIndex = -1;
        s.previewIndex = -1;
        s.keyMap = buildKeyMap(s.currentItems);
        resetAnimationArrays();

        draw();
        createCategoryLabels();
        this.close();
    }

    private confirmTemplate(): void {
        if (!this.pendingTemplateId) return;

        const s = getState();
        s.vscode.postMessage({
            type: 'applyTemplate',
            templateId: this.pendingTemplateId
        });

        this.close();
    }

    protected onClose(): void {
        this.itemIndex = -1;
        this.pendingTemplateId = null;
    }

    initListeners(): void {
        this.cancelBtn.addEventListener('click', () => this.close());
        this.confirmBtn.addEventListener('click', () => this.confirm());
    }
}
