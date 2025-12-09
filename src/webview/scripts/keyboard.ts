/**
 * @fileoverview Keyboard event handling for the pie menu.
 *
 * Handles:
 * - Number keys (1-0) for quick slice selection
 * - Arrow keys for navigating between slices
 * - Enter to execute, Escape to close/go back
 * - Backspace for back navigation
 * - Preview modifier key for preview mode
 * - Dialog-specific keyboard handling
 * - Add item shortcut (modifier+A)
 *
 * @module webview/keyboard
 */

import { getState } from './state';
import { isPreviewModifierPressed, updateCenterText } from './utils';
import { navigateBack, executeItem, previewItem } from './navigation';
import { startAnimation } from './animation';
import { getDialogManager } from './dialogs/index';

/**
 * Handle keydown events
 */
function handleKeyDown(e: KeyboardEvent): void {
    const s = getState();
    const dialogs = getDialogManager();

    // Handle context menu keyboard events first
    if (dialogs.contextMenu.isActive) {
        if (e.key === 'Escape') {
            dialogs.contextMenu.close();
            e.preventDefault();
            return;
        }
        return;
    }

    // Handle edit dialog keyboard events
    if (dialogs.edit.isActive) {
        if (e.key === 'Escape') {
            dialogs.edit.close();
            e.preventDefault();
            return;
        }
        if (e.key === 'Enter' && !e.shiftKey) {
            if ((e.target as HTMLElement).tagName !== 'TEXTAREA') {
                dialogs.edit.save();
                e.preventDefault();
                return;
            }
        }
        return;
    }

    // Handle confirmation dialog keyboard events
    if (dialogs.confirm.isActive) {
        switch (e.key) {
            case 'Escape':
            case 'Backspace':
            case 'n':
            case 'N':
                dialogs.confirm.close();
                e.preventDefault();
                return;
            case 'Enter':
            case 'y':
            case 'Y':
                dialogs.confirm.confirm();
                e.preventDefault();
                return;
        }
        return;
    }

    // Handle icon picker keyboard events
    if (dialogs.iconPicker.isActive) {
        switch (e.key) {
            case 'Escape':
            case 'Backspace':
                dialogs.iconPicker.close();
                e.preventDefault();
                return;
            case 'Enter':
                dialogs.iconPicker.confirm();
                e.preventDefault();
                return;
            case 'ArrowUp':
                dialogs.iconPicker.navigate('up');
                e.preventDefault();
                return;
            case 'ArrowDown':
                dialogs.iconPicker.navigate('down');
                e.preventDefault();
                return;
            case 'ArrowLeft':
                dialogs.iconPicker.navigate('left');
                e.preventDefault();
                return;
            case 'ArrowRight':
                dialogs.iconPicker.navigate('right');
                e.preventDefault();
                return;
        }
        return;
    }

    // Handle template dialog keyboard events
    if (dialogs.template.isActive) {
        if (e.key === 'Escape') {
            dialogs.template.close();
            e.preventDefault();
            return;
        }
        // Arrow keys and Enter are handled by the dialog itself
        return;
    }

    if (e.key === 'Escape') {
        // If an item is selected, deselect it first
        if (s.selectedIndex >= 0) {
            s.selectedIndex = -1;
            updateCenterText(null);
            startAnimation();
            e.preventDefault();
            return;
        }
        // Go back to parent menu or close
        if (s.menuStack.length > 1) {
            navigateBack();
            e.preventDefault();
        } else {
            s.vscode.postMessage({ type: 'close' });
        }
        return;
    }

    // Enter to execute selected item
    if (e.key === 'Enter' && s.selectedIndex >= 0) {
        executeItem(s.selectedIndex);
        e.preventDefault();
        return;
    }

    // Arrow key navigation
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        if (s.currentItems.length === 0) return;

        const itemCount = s.currentItems.length;
        let newIndex: number;

        if (s.selectedIndex < 0) {
            // Nothing selected - select first item
            newIndex = 0;
        } else if (e.key === 'ArrowLeft') {
            // Previous item (wrap around)
            newIndex = (s.selectedIndex - 1 + itemCount) % itemCount;
        } else if (e.key === 'ArrowRight') {
            // Next item (wrap around)
            newIndex = (s.selectedIndex + 1) % itemCount;
        } else {
            // Up/Down - select opposite slice
            const oppositeOffset = Math.floor(itemCount / 2);
            newIndex = (s.selectedIndex + oppositeOffset) % itemCount;
        }

        s.selectedIndex = newIndex;
        const item = s.currentItems[newIndex];
        updateCenterText(item);
        startAnimation();
        e.preventDefault();
        return;
    }

    // Backspace to go back
    if (e.key === 'Backspace' && s.menuStack.length > 1) {
        navigateBack();
        e.preventDefault();
        return;
    }

    // Press 'i' while previewing to open icon picker
    if ((e.key === 'i' || e.key === 'I') && s.previewIndex >= 0) {
        dialogs.iconPicker.openFor(s.previewIndex);
        e.preventDefault();
        return;
    }

    // Press 'm' while previewing to open remove dialog (m = minus/remove)
    if ((e.key === 'm' || e.key === 'M') && s.previewIndex >= 0) {
        dialogs.confirm.openFor(s.previewIndex);
        e.preventDefault();
        return;
    }

    // Press 'n' while previewing to open edit dialog (n = name/edit)
    if ((e.key === 'n' || e.key === 'N') && s.previewIndex >= 0) {
        dialogs.edit.openForEdit(s.previewIndex);
        e.preventDefault();
        return;
    }

    // Press 'a' with modifier to add new item
    if ((e.key === 'a' || e.key === 'A') && isPreviewModifierPressed(e)) {
        dialogs.edit.openForAdd();
        e.preventDefault();
        return;
    }

    // Press 'z' with modifier to open template selection
    if ((e.key === 'z' || e.key === 'Z') && isPreviewModifierPressed(e)) {
        s.vscode.postMessage({ type: 'requestTemplates' });
        e.preventDefault();
        return;
    }

    // Check for mapped key (use e.code for numpad detection)
    const code = e.code.toLowerCase();
    let index = s.keyMap.get(code);

    // Also check custom keys by e.key
    if (index === undefined) {
        const key = e.key.toLowerCase();
        index = s.keyMap.get(key);
    }

    if (index !== undefined && index < s.currentItems.length) {
        if (isPreviewModifierPressed(e)) {
            // Preview mode - just highlight
            previewItem(index);
            e.preventDefault();
        } else {
            // Execute mode
            executeItem(index);
            e.preventDefault();
        }
    }
}

/**
 * Handle keyup events - clear preview when modifier released
 */
function handleKeyUp(e: KeyboardEvent): void {
    const s = getState();

    if (s.previewIndex >= 0) {
        const modifierReleased = (
            (s.settings.previewModifier === 'alt' && e.key === 'Alt') ||
            (s.settings.previewModifier === 'ctrl' && (e.key === 'Control' || e.key === 'Ctrl')) ||
            (s.settings.previewModifier === 'shift' && e.key === 'Shift') ||
            (s.settings.previewModifier === 'meta' && e.key === 'Meta')
        );
        if (modifierReleased) {
            s.previewIndex = -1;
            updateCenterText(null);
            startAnimation();
        }
    }
}

/**
 * Initialize keyboard event listeners
 */
export function initKeyboardListeners(): void {
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
}
