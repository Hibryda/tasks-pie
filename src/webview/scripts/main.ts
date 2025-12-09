/**
 * @fileoverview Main entry point for the pie menu webview.
 *
 * Initializes all modules in the correct order:
 * 1. State (with settings injected by extension)
 * 2. Theme colors
 * 3. Dialog manager
 * 4. Keyboard and mouse listeners
 * 5. Focus handling
 * 6. Initial render
 *
 * Also sets up message listener for extension communication
 * (currently handles task list responses for edit dialog).
 *
 * @module webview/main
 */

import type { PieMenuSettings, VsCodeApi, ExtensionMessage } from './types';
import { initializeState } from './state';
import { initializeThemeColors } from './utils';
import { draw, createCategoryLabels } from './render';
import { initKeyboardListeners } from './keyboard';
import { initMouseListeners } from './mouse';
import { initFocusHandling } from './focus';
import { initDialogManager, getDialogManager } from './dialogs/index';

// Declare the acquireVsCodeApi function that's injected by VS Code
declare function acquireVsCodeApi(): VsCodeApi;

// Declare global settings that will be injected
declare const __PIE_MENU_SETTINGS__: PieMenuSettings;

/**
 * Initialize the pie menu webview
 */
function init(): void {
    // Get VS Code API
    const vscode = acquireVsCodeApi();

    // Get settings (injected into the page)
    const settings = __PIE_MENU_SETTINGS__;

    // Initialize state
    initializeState(settings, vscode);

    // Initialize theme colors
    initializeThemeColors();

    // Initialize all dialogs
    initDialogManager();

    // Initialize keyboard and mouse listeners
    initKeyboardListeners();
    initMouseListeners();

    // Initialize focus handling
    initFocusHandling();

    // Initial render
    draw();
    createCategoryLabels();

    // Listen for messages from extension
    window.addEventListener('message', (event) => {
        const message = event.data as ExtensionMessage;
        handleExtensionMessage(message);
    });
}

/**
 * Handle messages from the extension
 */
function handleExtensionMessage(message: ExtensionMessage): void {
    if (!message || !message.type) return;

    switch (message.type) {
        case 'tasksResponse':
            getDialogManager().edit.handleTasksResponse(message.localTasks, message.globalTasks);
            break;
        case 'templatesResponse':
            const dialogs = getDialogManager();
            dialogs.template.setTemplates(message.templates);
            dialogs.template.open();
            break;
    }
}

// Run initialization
init();
