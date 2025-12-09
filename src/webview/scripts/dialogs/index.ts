/**
 * Dialog exports and manager
 */

export { Dialog } from './Dialog';
export { IconPickerDialog } from './IconPickerDialog';
export { ConfirmDialog } from './ConfirmDialog';
export { EditDialog } from './EditDialog';
export { ContextMenu } from './ContextMenu';
export { TemplateDialog } from './TemplateDialog';

import { IconPickerDialog } from './IconPickerDialog';
import { ConfirmDialog } from './ConfirmDialog';
import { EditDialog } from './EditDialog';
import { ContextMenu } from './ContextMenu';
import { TemplateDialog } from './TemplateDialog';

/**
 * Manages all dialogs and provides a single point of access
 */
export class DialogManager {
    readonly iconPicker: IconPickerDialog;
    readonly confirm: ConfirmDialog;
    readonly edit: EditDialog;
    readonly contextMenu: ContextMenu;
    readonly template: TemplateDialog;

    constructor() {
        this.iconPicker = new IconPickerDialog();
        this.confirm = new ConfirmDialog();
        this.edit = new EditDialog();
        this.contextMenu = new ContextMenu();
        this.template = new TemplateDialog();

        // Wire up cross-dialog references
        this.contextMenu.setDialogs(this.iconPicker, this.confirm, this.edit);
    }

    /** Initialize all dialog listeners */
    initAll(): void {
        this.iconPicker.initListeners();
        this.confirm.initListeners();
        this.edit.initListeners();
        this.contextMenu.initListeners();
        this.template.initListeners();
    }

    /** Check if any dialog is currently active */
    get anyActive(): boolean {
        return this.iconPicker.isActive ||
               this.confirm.isActive ||
               this.edit.isActive ||
               this.contextMenu.isActive ||
               this.template.isActive;
    }

    /** Close all dialogs */
    closeAll(): void {
        if (this.iconPicker.isActive) this.iconPicker.close();
        if (this.confirm.isActive) this.confirm.close();
        if (this.edit.isActive) this.edit.close();
        if (this.contextMenu.isActive) this.contextMenu.close();
        if (this.template.isActive) this.template.close();
    }
}

// Singleton instance
let dialogManager: DialogManager | null = null;

export function getDialogManager(): DialogManager {
    if (!dialogManager) {
        dialogManager = new DialogManager();
    }
    return dialogManager;
}

export function initDialogManager(): DialogManager {
    dialogManager = new DialogManager();
    dialogManager.initAll();
    return dialogManager;
}
