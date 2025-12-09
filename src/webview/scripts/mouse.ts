/**
 * @fileoverview Mouse event handling for the pie menu.
 *
 * Handles:
 * - Mouse move for hover detection and tooltip updates
 * - Click for slice execution
 * - Context menu (right-click) for slice editing
 * - Mouse leave to clear hover state
 *
 * @module webview/mouse
 */

import { getState } from './state';
import { getSectorAtPosition, updateTooltip, updateCenterText } from './utils';
import { navigateBack, executeItem } from './navigation';
import { startAnimation } from './animation';
import { getDialogManager } from './dialogs/index';

/**
 * Handle mouse move events
 */
function handleMouseMove(e: MouseEvent): void {
    const s = getState();
    const rect = s.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const newHoveredIndex = getSectorAtPosition(x, y);

    if (newHoveredIndex !== s.hoveredIndex) {
        s.hoveredIndex = newHoveredIndex >= 0 ? newHoveredIndex : -1;
        const item = s.hoveredIndex >= 0 ? s.currentItems[s.hoveredIndex] : null;
        updateCenterText(item);
        startAnimation();
    }

    updateTooltip(x, y, s.hoveredIndex >= 0 ? s.currentItems[s.hoveredIndex] : null);
}

/**
 * Handle mouse leave events
 */
function handleMouseLeave(): void {
    const s = getState();
    s.hoveredIndex = -1;
    s.tooltip.classList.remove('visible');
    s.centerText.classList.remove('visible');
    startAnimation();
}

/**
 * Handle click events on canvas
 */
function handleClick(e: MouseEvent): void {
    const s = getState();
    const rect = s.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const clickedIndex = getSectorAtPosition(x, y);
    if (clickedIndex === -2) {
        // Center clicked - go back
        if (s.menuStack.length > 1) {
            navigateBack();
        }
    } else if (clickedIndex >= 0) {
        executeItem(clickedIndex);
    }
}

/**
 * Handle right-click context menu on canvas
 */
function handleContextMenu(e: MouseEvent): void {
    e.preventDefault();

    // Don't show context menu if a blocking dialog is open
    const dialogs = getDialogManager();
    if (dialogs.edit.isActive || dialogs.confirm.isActive || dialogs.iconPicker.isActive) {
        return;
    }

    const s = getState();
    const rect = s.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const clickedIndex = getSectorAtPosition(x, y);
    // Show context menu (clickedIndex can be -1 for empty space, or >= 0 for a slice)
    if (clickedIndex >= -1) {
        dialogs.contextMenu.showAt(e.clientX, e.clientY, clickedIndex);
    }
}

/**
 * Handle click outside to close
 */
function handleContainerClick(e: MouseEvent): void {
    const s = getState();
    if (e.target === s.container) {
        // Don't close pie menu if a blocking dialog is open
        const dialogs = getDialogManager();
        if (dialogs.edit.isActive || dialogs.confirm.isActive || dialogs.iconPicker.isActive) {
            return;
        }

        s.vscode.postMessage({ type: 'close' });
    }
}

/**
 * Handle right-click on container background (outside pie)
 */
function handleContainerContextMenu(e: MouseEvent): void {
    const s = getState();
    if (e.target === s.container) {
        e.preventDefault();

        // Don't show context menu if a blocking dialog is open
        const dialogs = getDialogManager();
        if (dialogs.edit.isActive || dialogs.confirm.isActive || dialogs.iconPicker.isActive) {
            return;
        }

        dialogs.contextMenu.showAt(e.clientX, e.clientY, -1);
    }
}

/**
 * Initialize mouse event listeners
 */
export function initMouseListeners(): void {
    const s = getState();

    s.canvas.addEventListener('mousemove', handleMouseMove);
    s.canvas.addEventListener('mouseleave', handleMouseLeave);
    s.canvas.addEventListener('click', handleClick);
    s.canvas.addEventListener('contextmenu', handleContextMenu);

    s.container.addEventListener('click', handleContainerClick);
    s.container.addEventListener('contextmenu', handleContainerContextMenu);
}

