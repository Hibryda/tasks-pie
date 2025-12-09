/**
 * @fileoverview Focus handling for the pie menu webview.
 *
 * Ensures the pie menu container maintains focus for keyboard input.
 * Re-focuses after clicks outside dialogs to keep key events working.
 * Focus loss to other tabs is handled by the extension via onDidChangeViewState.
 *
 * @module webview/focus
 */

import { getState } from './state';

/**
 * Check if an element is inside a dialog
 */
function isInsideDialog(element: EventTarget | null): boolean {
    if (!element || !(element instanceof HTMLElement)) return false;
    return element.closest('#edit-dialog, #icon-picker, #confirm-dialog, #context-menu') !== null;
}

/**
 * Initialize focus handling
 */
export function initFocusHandling(): void {
    const s = getState();

    // Make the container focusable and focus it immediately
    s.container.setAttribute('tabindex', '0');
    s.container.focus();

    // Re-focus when clicking anywhere in the webview (except dialogs)
    document.addEventListener('click', (e) => {
        if (!isInsideDialog(e.target)) {
            s.container.focus();
        }
    });

    // Re-focus on any interaction (except dialogs)
    document.addEventListener('mousedown', (e) => {
        if (!isInsideDialog(e.target)) {
            s.container.focus();
        }
    });

    // Note: Closing on tab switch is handled by the extension via onDidChangeViewState
}
