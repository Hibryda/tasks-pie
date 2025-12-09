/**
 * @fileoverview Navigation functions for the pie menu webview.
 *
 * Handles:
 * - Navigating into sub-menus (nested items)
 * - Navigating back to parent menus
 * - Item execution (commands and tasks)
 * - Preview mode (highlight without executing)
 *
 * The menu stack maintains the hierarchy of visited menus,
 * allowing unlimited nesting depth.
 *
 * @module webview/navigation
 */

import type { PieMenuItem } from './types';
import { getState, hasChildren, buildKeyMap, resetAnimationArrays } from './state';
import { updateCenterText } from './utils';
import { draw, createCategoryLabels } from './render';
import { startAnimation } from './animation';

/**
 * Navigate into a sub-menu when user selects an item with children.
 * Pushes current menu onto stack and displays child items.
 *
 * @param item - The menu item containing the sub-menu
 */
export function navigateInto(item: PieMenuItem): void {
    const s = getState();

    if (!hasChildren(item)) return;

    s.menuStack.push(item.items!);
    s.currentItems = item.items!;
    s.keyMap = buildKeyMap(s.currentItems);

    // Reset state
    s.hoveredIndex = -1;
    s.selectedIndex = -1;
    s.previewIndex = -1;
    resetAnimationArrays();

    draw();
    createCategoryLabels();
}

/**
 * Navigate back to parent menu.
 * Pops the menu stack and restores the previous menu level.
 * Does nothing if already at root level.
 */
export function navigateBack(): void {
    const s = getState();

    if (s.menuStack.length <= 1) return;

    s.menuStack.pop();
    s.currentItems = s.menuStack[s.menuStack.length - 1];
    s.keyMap = buildKeyMap(s.currentItems);

    // Reset state
    s.hoveredIndex = -1;
    s.selectedIndex = -1;
    s.previewIndex = -1;
    resetAnimationArrays();

    draw();
    createCategoryLabels();
}

/**
 * Execute an item's command or navigate into its sub-menu.
 * For items with children, navigates into the sub-menu.
 * For items with commands, sends execute message to extension (which closes the panel).
 *
 * @param index - Index of the item in current menu
 */
export function executeItem(index: number): void {
    const s = getState();

    if (index < 0 || index >= s.currentItems.length) return;

    const item = s.currentItems[index];

    // If item has children, navigate into sub-menu
    if (hasChildren(item)) {
        s.selectedIndex = index;
        startAnimation();
        setTimeout(() => {
            navigateInto(item);
        }, 100);
        return;
    }

    // Otherwise execute command
    if (!item.command) return;

    s.selectedIndex = index;
    startAnimation();

    // Send execute message - the extension will close the panel
    s.vscode.postMessage({
        type: 'execute',
        command: item.command,
        args: item.args || []
    });
}

/**
 * Preview item (highlight without executing)
 */
export function previewItem(index: number): void {
    const s = getState();

    if (s.previewIndex !== index) {
        s.previewIndex = index;
        const item = index >= 0 ? s.currentItems[index] : null;
        updateCenterText(item);
        startAnimation();
    }
}
