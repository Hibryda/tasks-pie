/**
 * Edit/Add Item Dialog
 */

import type { PieMenuItem, ExtensionMessage } from '../types';
import { Dialog } from './Dialog';
import { getState, buildMenuPath, hasChildren, buildKeyMap } from '../state';
import { draw, createCategoryLabels } from '../render';
import { getDialogManager } from './index';

type EditMode = 'edit' | 'add';

export class EditDialog extends Dialog {
    private itemIndex = -1;
    private mode: EditMode = 'edit';
    private pendingIcon: string | null = null;

    // Sub-elements
    private titleEl: HTMLElement;
    private nameInput: HTMLInputElement;
    private nameError: HTMLElement;
    private iconInput: HTMLInputElement;
    private iconField: HTMLElement;
    private iconBtn: HTMLElement;
    private commandInput: HTMLInputElement;
    private commandError: HTMLElement;
    private commandField: HTMLElement;
    private taskBtn: HTMLElement;
    private taskSelect: HTMLSelectElement;
    private argsInput: HTMLInputElement;
    private argsError: HTMLElement;
    private argsField: HTMLElement;
    private tooltipInput: HTMLInputElement;
    private categoryInput: HTMLInputElement;
    private containerField: HTMLElement;
    private isContainerCheckbox: HTMLInputElement;
    private cancelBtn: HTMLElement;
    private saveBtn: HTMLButtonElement;

    constructor() {
        super('edit-dialog');
        this.titleEl = document.getElementById('edit-dialog-title')!;
        this.nameInput = document.getElementById('edit-dialog-name') as HTMLInputElement;
        this.nameError = document.getElementById('edit-dialog-name-error')!;
        this.iconInput = document.getElementById('edit-dialog-icon') as HTMLInputElement;
        this.iconField = document.getElementById('edit-dialog-icon-field')!;
        this.iconBtn = document.getElementById('edit-dialog-icon-btn')!;
        this.commandInput = document.getElementById('edit-dialog-command') as HTMLInputElement;
        this.commandError = document.getElementById('edit-dialog-command-error')!;
        this.commandField = document.getElementById('edit-dialog-command-field')!;
        this.taskBtn = document.getElementById('edit-dialog-task-btn')!;
        this.taskSelect = document.getElementById('edit-dialog-task-select') as HTMLSelectElement;
        this.argsInput = document.getElementById('edit-dialog-args') as HTMLInputElement;
        this.argsError = document.getElementById('edit-dialog-args-error')!;
        this.argsField = document.getElementById('edit-dialog-args-field')!;
        this.tooltipInput = document.getElementById('edit-dialog-tooltip') as HTMLInputElement;
        this.categoryInput = document.getElementById('edit-dialog-category') as HTMLInputElement;
        this.containerField = document.getElementById('edit-dialog-container-field')!;
        this.isContainerCheckbox = document.getElementById('edit-dialog-is-container') as HTMLInputElement;
        this.cancelBtn = document.getElementById('edit-dialog-cancel')!;
        this.saveBtn = document.getElementById('edit-dialog-save') as HTMLButtonElement;
    }

    openForEdit(itemIndex: number): void {
        const s = getState();
        if (itemIndex < 0 || itemIndex >= s.currentItems.length) return;

        this.itemIndex = itemIndex;
        this.mode = 'edit';
        this.pendingIcon = null;

        const item = s.currentItems[itemIndex];
        const isContainer = hasChildren(item);

        this.titleEl.textContent = 'Edit Item';
        this.nameInput.value = item.name || '';
        this.iconInput.value = item.icon || '';
        this.commandInput.value = item.command || '';
        this.argsInput.value = item.args ? JSON.stringify(item.args) : '';
        this.tooltipInput.value = item.tooltip || '';
        this.categoryInput.value = item.category || '';

        // Show/hide fields based on container status
        this.commandField.style.display = isContainer ? 'none' : 'block';
        this.argsField.style.display = isContainer ? 'none' : 'block';
        this.containerField.style.display = 'none'; // Can't change container status in edit mode
        this.hideTaskSelect();
        this.clearErrors();

        this.open(); // updateSaveButtonState() is called in onOpen()
    }

    openForAdd(): void {
        this.itemIndex = -1;
        this.mode = 'add';
        this.pendingIcon = null;

        this.titleEl.textContent = 'Add Item';
        this.nameInput.value = '';
        this.iconInput.value = '';
        this.commandInput.value = '';
        this.argsInput.value = '';
        this.tooltipInput.value = '';
        this.categoryInput.value = '';
        this.isContainerCheckbox.checked = false;

        this.commandField.style.display = 'block';
        this.argsField.style.display = 'block';
        this.containerField.style.display = 'block';
        this.hideTaskSelect();
        this.clearErrors();

        this.open(); // updateSaveButtonState() is called in onOpen()
    }

    protected onOpen(): void {
        // Set icon input font family to match icon display
        const s = getState();
        this.iconInput.style.fontFamily = `"${s.settings.fontFamily}", "Symbols Nerd Font", sans-serif`;

        // Update save button state after dialog is visible.
        // This must be called here (not in openForEdit/openForAdd) because the button
        // state calculation depends on field visibility (e.g., commandField.style.display),
        // which may not be reliably readable before the dialog is rendered.
        this.updateSaveButtonState();

        setTimeout(() => this.nameInput.focus(), 50);
    }

    /** Enable or disable the dialog (for when child dialogs are open) */
    setDisabled(disabled: boolean): void {
        if (disabled) {
            this.element.classList.add('disabled');
        } else {
            this.element.classList.remove('disabled');
        }
    }

    protected onClose(): void {
        this.itemIndex = -1;
        this.pendingIcon = null;
        this.hideTaskSelect();
    }

    /** Called when icon is selected from icon picker */
    setIcon(icon: string): void {
        this.iconInput.value = icon;
        this.pendingIcon = icon;
    }

    /** Request tasks from extension */
    private requestTasks(): void {
        const s = getState();
        s.vscode.postMessage({ type: 'requestTasks' });
    }

    /** Handle tasks response from extension */
    handleTasksResponse(localTasks: string[], globalTasks: string[]): void {
        // Clear existing options except the first placeholder
        while (this.taskSelect.options.length > 1) {
            this.taskSelect.remove(1);
        }

        const hasLocal = localTasks && localTasks.length > 0;
        const hasGlobal = globalTasks && globalTasks.length > 0;

        if (!hasLocal && !hasGlobal) {
            // Update placeholder to show no tasks
            this.taskSelect.options[0].textContent = '-- No tasks found --';
        } else {
            this.taskSelect.options[0].textContent = '-- Select a task --';

            // Add local tasks group
            if (hasLocal) {
                const localGroup = document.createElement('optgroup');
                localGroup.label = 'Local (Workspace)';
                for (const task of localTasks) {
                    const option = document.createElement('option');
                    option.value = `task:${task}`;
                    option.textContent = task;
                    localGroup.appendChild(option);
                }
                this.taskSelect.appendChild(localGroup);
            }

            // Add global tasks group
            if (hasGlobal) {
                const globalGroup = document.createElement('optgroup');
                globalGroup.label = 'Global (Extensions)';
                for (const task of globalTasks) {
                    const option = document.createElement('option');
                    option.value = `task:${task}`;
                    option.textContent = task;
                    globalGroup.appendChild(option);
                }
                this.taskSelect.appendChild(globalGroup);
            }
        }

        // Show the select
        this.taskSelect.style.display = 'block';
        this.taskSelect.focus();
    }

    private hideTaskSelect(): void {
        this.taskSelect.style.display = 'none';
        this.taskSelect.value = '';
    }

    private openIconPicker(): void {
        // Disable this dialog while icon picker is open
        this.setDisabled(true);
        const dialogManager = getDialogManager();
        dialogManager.iconPicker.openForEditDialog(this);
    }

    /** Clear all validation errors and update button state */
    private clearErrors(): void {
        this.nameInput.classList.remove('invalid');
        this.nameError.classList.remove('visible');
        this.commandInput.classList.remove('invalid');
        this.commandError.classList.remove('visible');
        this.argsInput.classList.remove('invalid');
        this.argsError.classList.remove('visible');
    }

    /** Show validation error for a field */
    private showError(input: HTMLInputElement, errorEl: HTMLElement): void {
        input.classList.add('invalid');
        errorEl.classList.add('visible');
    }

    /** Check if form would be valid (without showing errors) */
    private isFormValid(): boolean {
        const name = this.nameInput.value.trim();
        if (!name) return false;

        const isContainer = this.mode === 'add' && this.isContainerCheckbox.checked;
        const isEditingContainer = this.mode === 'edit' && this.commandField.style.display === 'none';

        if (!isContainer && !isEditingContainer) {
            const command = this.commandInput.value.trim();
            if (!command) return false;
            if (!this.isArgsValid()) return false;
        }

        return true;
    }

    /** Update save button enabled state based on form validity */
    private updateSaveButtonState(): void {
        this.saveBtn.disabled = !this.isFormValid();
    }

    /** Parse args JSON string, returns null if invalid or empty */
    private parseArgs(): unknown[] | null {
        const argsStr = this.argsInput.value.trim();
        if (!argsStr) return null;

        try {
            const parsed = JSON.parse(argsStr);
            if (!Array.isArray(parsed)) {
                return null; // Must be an array
            }
            return parsed;
        } catch {
            return null;
        }
    }

    /** Check if args input is valid (empty or valid JSON array) */
    private isArgsValid(): boolean {
        const argsStr = this.argsInput.value.trim();
        if (!argsStr) return true; // Empty is valid

        try {
            const parsed = JSON.parse(argsStr);
            return Array.isArray(parsed);
        } catch {
            return false;
        }
    }

    /** Validate form and return true if valid */
    private validate(): boolean {
        this.clearErrors();
        let valid = true;

        const name = this.nameInput.value.trim();
        if (!name) {
            this.showError(this.nameInput, this.nameError);
            valid = false;
        }

        // Command is required for non-container items in add mode
        // In edit mode, container items don't show command field
        const isContainer = this.mode === 'add' && this.isContainerCheckbox.checked;
        const isEditingContainer = this.mode === 'edit' && this.commandField.style.display === 'none';

        if (!isContainer && !isEditingContainer) {
            const command = this.commandInput.value.trim();
            if (!command) {
                this.showError(this.commandInput, this.commandError);
                valid = false;
            }

            // Validate args JSON if provided
            if (!this.isArgsValid()) {
                this.showError(this.argsInput, this.argsError);
                valid = false;
            }
        }

        this.saveBtn.disabled = !valid;
        return valid;
    }

    save(): void {
        if (!this.validate()) {
            // Focus first invalid field
            if (this.nameInput.classList.contains('invalid')) {
                this.nameInput.focus();
            } else if (this.commandInput.classList.contains('invalid')) {
                this.commandInput.focus();
            } else if (this.argsInput.classList.contains('invalid')) {
                this.argsInput.focus();
            }
            return;
        }

        const name = this.nameInput.value.trim();
        const icon = this.iconInput.value.trim() || undefined;
        const command = this.commandInput.value.trim();
        const args = this.parseArgs() || undefined;
        const tooltip = this.tooltipInput.value.trim();
        const category = this.categoryInput.value.trim();

        if (this.mode === 'edit') {
            this.saveEdit(name, icon, command, args, tooltip, category);
        } else {
            this.saveAdd(name, icon, command, args, tooltip, category);
        }

        draw();
        createCategoryLabels();
        this.close();
    }

    private saveEdit(name: string, icon: string | undefined, command: string, args: unknown[] | undefined, tooltip: string, category: string): void {
        const s = getState();
        if (this.itemIndex < 0 || this.itemIndex >= s.currentItems.length) return;

        const item = s.currentItems[this.itemIndex];
        const isContainer = hasChildren(item);
        const menuPath = buildMenuPath(this.itemIndex);

        s.vscode.postMessage({
            type: 'updateItem',
            itemPath: menuPath,
            updates: {
                name,
                icon,
                command: isContainer ? undefined : (command || undefined),
                args: isContainer ? undefined : args,
                tooltip: tooltip || undefined,
                category: category || undefined
            }
        });

        // Update local state
        item.name = name;
        item.icon = icon;
        if (!isContainer) {
            item.command = command || undefined;
            item.args = args;
        }
        item.tooltip = tooltip || undefined;
        item.category = category || undefined;
    }

    private saveAdd(name: string, icon: string | undefined, command: string, args: unknown[] | undefined, tooltip: string, category: string): void {
        const s = getState();
        const isContainer = this.isContainerCheckbox.checked;

        const menuPath = buildMenuPath(-1);

        const newItem: PieMenuItem = {
            name,
            icon,
            command: isContainer ? undefined : command,
            args: isContainer ? undefined : args,
            tooltip: tooltip || undefined,
            category: category || undefined,
            items: isContainer ? [] : undefined
        };

        s.vscode.postMessage({
            type: 'addItem',
            parentPath: menuPath,
            item: newItem
        });

        // Update local state
        s.currentItems.push(newItem);
        s.keyMap = buildKeyMap(s.currentItems);
        s.highlightAmounts.push(0);
        s.extensionAmounts.push(0);
    }

    initListeners(): void {
        this.cancelBtn.addEventListener('click', () => this.close());
        this.saveBtn.addEventListener('click', () => this.save());

        // Real-time validation on input
        this.nameInput.addEventListener('input', () => {
            if (this.nameInput.value.trim()) {
                this.nameInput.classList.remove('invalid');
                this.nameError.classList.remove('visible');
            }
            this.updateSaveButtonState();
        });

        this.commandInput.addEventListener('input', () => {
            if (this.commandInput.value.trim()) {
                this.commandInput.classList.remove('invalid');
                this.commandError.classList.remove('visible');
            }
            this.updateSaveButtonState();
        });

        this.isContainerCheckbox.addEventListener('change', () => {
            const isContainer = this.isContainerCheckbox.checked;
            this.commandField.style.display = isContainer ? 'none' : 'block';
            this.argsField.style.display = isContainer ? 'none' : 'block';
            // Clear command/args errors when switching to container
            if (isContainer) {
                this.commandInput.classList.remove('invalid');
                this.commandError.classList.remove('visible');
                this.argsInput.classList.remove('invalid');
                this.argsError.classList.remove('visible');
            }
            this.updateSaveButtonState();
        });

        // Args input validation
        this.argsInput.addEventListener('input', () => {
            if (this.isArgsValid()) {
                this.argsInput.classList.remove('invalid');
                this.argsError.classList.remove('visible');
            }
            this.updateSaveButtonState();
        });

        // Icon picker button
        this.iconBtn.addEventListener('click', () => this.openIconPicker());

        // Task picker button
        this.taskBtn.addEventListener('click', () => {
            if (this.taskSelect.style.display === 'none') {
                this.requestTasks();
            } else {
                this.hideTaskSelect();
            }
        });

        // Task select change - when user picks a task, populate command field
        // and update validation state since programmatic value changes don't trigger 'input' events
        this.taskSelect.addEventListener('change', () => {
            const value = this.taskSelect.value;
            if (value) {
                this.commandInput.value = value;
                this.commandInput.classList.remove('invalid');
                this.commandError.classList.remove('visible');
                this.hideTaskSelect();
                this.updateSaveButtonState();
            }
        });
    }
}
