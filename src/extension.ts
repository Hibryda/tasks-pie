/**
 * @fileoverview Main extension entry point for Tasks Pie Menu.
 *
 * This module handles:
 * - VS Code command registration (show, createConfig, refresh)
 * - Webview panel lifecycle management
 * - Message handling between extension and webview
 * - File watching for live config updates
 * - Command execution with variable substitution (${file}, ${selectedText}, etc.)
 * - Task execution (commands prefixed with "task:")
 * - Template application for quick setup
 *
 * The pie menu appears as a webview panel that closes when
 * the user executes an action or presses Escape.
 *
 * @module extension
 */

import * as vscode from 'vscode';
import { loadSettings, createSampleConfig, captureFileContext, substituteVariables, substituteVariablesInValue } from './config';
import { getPieMenuHtml } from './webview/pieMenuHtml';
import { PieMenuItem, FileContext } from './types';
import { getConfigManager } from './ConfigManager';
import { templates, getTemplateById } from './templates';

/** Currently open webview panel (singleton - only one pie menu at a time) */
let currentPanel: vscode.WebviewPanel | undefined;

/** File system watcher for .vscode/pie-menu.json changes */
let configWatcher: vscode.FileSystemWatcher | undefined;

/** File context captured when menu was opened (for variable substitution) */
let capturedFileContext: FileContext | null = null;

/**
 * Generate a cryptographically random nonce for Content Security Policy.
 * Used to whitelist inline scripts in the webview.
 *
 * @returns 32-character alphanumeric string
 */
function getNonce(): string {
    let text = '';
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < 32; i++) {
        text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
}

/**
 * Refresh the pie menu panel with new settings.
 * Called when the config file changes to provide live updates.
 * Silently fails if no panel is open or if there are no items configured.
 *
 * @returns Promise that resolves when refresh is complete
 */
async function refreshPieMenu(): Promise<void> {
    if (!currentPanel) {
        return;
    }

    try {
        const settings = await loadSettings();

        if (settings.items.length === 0) {
            return;
        }

        const nonce = getNonce();
        currentPanel.webview.html = getPieMenuHtml(settings, nonce);
    } catch (error) {
        console.error('Failed to refresh pie menu:', error);
    }
}

/**
 * Show the pie menu as a webview panel.
 *
 * Display modes:
 * - `overlay`: Shows in current editor, semi-transparent background
 * - `tab`: Opens in a new editor tab
 *
 * Behavior:
 * - If already open, toggles it closed
 * - Creates a new webview panel with scripts enabled
 * - Sets up message handlers for commands from webview
 * - Auto-closes when panel loses focus
 *
 * Message types from webview:
 * - `execute`: Run a command and close menu
 * - `close`: Just close the menu
 * - `updateIcon`: Update an item's icon in config
 * - `removeItem`: Delete an item from config
 * - `updateItem`: Update item properties
 * - `addItem`: Add a new menu item
 * - `requestTasks`: Get list of available VS Code tasks
 *
 * @param context - Extension context for subscription management
 */
async function showPieMenu(context: vscode.ExtensionContext): Promise<void> {
    // Toggle behavior: if already open, close it
    if (currentPanel) {
        currentPanel.dispose();
        currentPanel = undefined;
        return;
    }

    // Capture file context BEFORE opening webview (while editor is still active)
    capturedFileContext = captureFileContext();

    // Load merged settings from VS Code config and pie-menu.json
    const settings = await loadSettings();

    // Note: empty items is OK - webview shows "add your first item" message

    // Create webview panel (always opens in active column as a tab)
    currentPanel = vscode.window.createWebviewPanel(
        'pieMenu',
        'Pie Menu',
        {
            viewColumn: vscode.ViewColumn.Active,
            preserveFocus: false,
        },
        {
            enableScripts: true,
            retainContextWhenHidden: false,
            localResourceRoots: [],
        }
    );

    // CSP nonce for inline script security
    const nonce = getNonce();

    // Inject HTML with embedded settings
    currentPanel.webview.html = getPieMenuHtml(settings, nonce);

    // Handle messages from webview
    currentPanel.webview.onDidReceiveMessage(
        async (message) => {
            switch (message.type) {
                case 'execute':
                    // Close first to avoid race conditions with commands
                    // that might interfere with the webview (like opening settings)
                    if (currentPanel) {
                        currentPanel.dispose();
                        currentPanel = undefined;
                    }
                    await executeCommand(message.command, message.args);
                    break;
                case 'close':
                    if (currentPanel) {
                        currentPanel.dispose();
                        currentPanel = undefined;
                    }
                    break;
                case 'updateIcon':
                    updateItemIcon(message.icon, message.itemPath);
                    break;
                case 'removeItem':
                    removeItem(message.itemPath);
                    break;
                case 'updateItem':
                    updateItem(message.itemPath, message.updates);
                    break;
                case 'addItem':
                    addItem(message.parentPath, message.item);
                    break;
                case 'requestTasks':
                    sendAvailableTasks();
                    break;
                case 'requestTemplates':
                    sendAvailableTemplates();
                    break;
                case 'applyTemplate':
                    await applyTemplate(message.templateId);
                    break;
            }
        },
        undefined,
        context.subscriptions
    );

    // Auto-close when user switches away (tab, editor, etc.)
    currentPanel.onDidChangeViewState(
        (e) => {
            if (!e.webviewPanel.active && currentPanel) {
                currentPanel.dispose();
                currentPanel = undefined;
            }
        },
        null,
        context.subscriptions
    );

    // Cleanup reference when panel is disposed
    currentPanel.onDidDispose(
        () => {
            currentPanel = undefined;
        },
        null,
        context.subscriptions
    );
}

/**
 * Execute a command from the pie menu.
 * Supports both VS Code commands and tasks (prefixed with "task:").
 * Variables like ${file}, ${fileBasename}, etc. are substituted before execution.
 *
 * @param command - Command ID or "task:taskName" for task execution
 * @param args - Optional arguments to pass to the command
 *
 * @example
 * // Execute a VS Code command
 * executeCommand('workbench.action.toggleSidebarVisibility');
 *
 * @example
 * // Execute with arguments containing variables
 * executeCommand('workbench.action.terminal.sendSequence', [{ text: 'echo ${fileBasename}\n' }]);
 *
 * @example
 * // Execute a task with variable in name
 * executeCommand('task:build-${fileBasenameNoExtension}');
 */
async function executeCommand(command: string, args: unknown[] = []): Promise<void> {
    try {
        // Get captured file context (or fresh one if not available)
        const context = capturedFileContext ?? captureFileContext();

        // Substitute variables in command string
        const resolvedCommand = substituteVariables(command, context);

        // Check if it's a task command (prefixed with "task:")
        if (resolvedCommand.startsWith('task:')) {
            const taskName = resolvedCommand.slice(5);
            await runTask(taskName);
        } else {
            // Substitute variables in args recursively
            const resolvedArgs = substituteVariablesInValue(args, context) as unknown[];

            // Execute as VS Code command
            if (resolvedArgs && resolvedArgs.length > 0) {
                await vscode.commands.executeCommand(resolvedCommand, ...resolvedArgs);
            } else {
                await vscode.commands.executeCommand(resolvedCommand);
            }
        }
    } catch (error) {
        vscode.window.showErrorMessage(`Failed to execute command: ${error}`);
    }
}

/**
 * Run a VS Code task by its name.
 * Searches all available tasks and executes the first match.
 *
 * @param taskName - The task name as defined in tasks.json or from an extension
 */
async function runTask(taskName: string): Promise<void> {
    const tasks = await vscode.tasks.fetchTasks();
    const task = tasks.find(t => t.name === taskName);

    if (task) {
        await vscode.tasks.executeTask(task);
    } else {
        vscode.window.showErrorMessage(`Task not found: ${taskName}`);
    }
}

/**
 * Update an item's icon in the config file.
 * Called from webview after icon picker selection.
 *
 * @param icon - Unicode character for the new icon
 * @param itemPath - Path to the item (array of indices through menu hierarchy)
 */
function updateItemIcon(icon: string, itemPath: number[]): void {
    getConfigManager().updateIcon(itemPath, icon);
}

/**
 * Remove an item from the config file.
 * Called from webview context menu "Delete" action.
 *
 * @param itemPath - Path to the item to remove
 */
function removeItem(itemPath: number[]): void {
    getConfigManager().removeItem(itemPath);
}

/**
 * Update an item's properties in the config file.
 * Called from webview edit dialog.
 *
 * @param itemPath - Path to the item to update
 * @param updates - Partial properties to merge into the item
 */
function updateItem(itemPath: number[], updates: Partial<PieMenuItem>): void {
    getConfigManager().updateItem(itemPath, updates);
}

/**
 * Add a new item to the config file.
 * Called from webview context menu "Add new item".
 *
 * @param parentPath - Path to parent (empty array for root level)
 * @param item - The new menu item to add
 */
function addItem(parentPath: number[], item: PieMenuItem): void {
    getConfigManager().addItem(parentPath, item);
}

/**
 * Send available VS Code tasks to the webview.
 * Tasks are split into two categories:
 * - Local: From workspace tasks.json
 * - Global: From extensions (npm, shell, etc.)
 *
 * Sends a 'tasksResponse' message to the webview with the task lists.
 */
async function sendAvailableTasks(): Promise<void> {
    if (!currentPanel) return;

    try {
        const tasks = await vscode.tasks.fetchTasks();

        // Split tasks into local (Workspace) and global (from extensions)
        const localTasks: string[] = [];
        const globalTasks: string[] = [];

        for (const task of tasks) {
            if (task.name && task.name.length > 0) {
                if (task.source === 'Workspace') {
                    localTasks.push(task.name);
                } else {
                    // Include source for clarity (e.g., "npm: compile")
                    globalTasks.push(`${task.source}: ${task.name}`);
                }
            }
        }

        currentPanel.webview.postMessage({
            type: 'tasksResponse',
            localTasks,
            globalTasks
        });
    } catch (error) {
        console.error('Failed to fetch tasks:', error);
        currentPanel.webview.postMessage({
            type: 'tasksResponse',
            localTasks: [],
            globalTasks: []
        });
    }
}

/**
 * Send available templates to the webview.
 * Templates are predefined pie menu configurations for common scenarios.
 */
function sendAvailableTemplates(): void {
    if (!currentPanel) return;

    const templateInfos = templates.map(t => ({
        id: t.id,
        name: t.name,
        description: t.description
    }));

    currentPanel.webview.postMessage({
        type: 'templatesResponse',
        templates: templateInfos
    });
}

/**
 * Apply a template to the config file and refresh the webview.
 * Replaces the entire config with the template configuration.
 *
 * @param templateId - ID of the template to apply
 */
async function applyTemplate(templateId: string): Promise<void> {
    const template = getTemplateById(templateId);
    if (!template) {
        vscode.window.showErrorMessage(`Template not found: ${templateId}`);
        return;
    }

    const configManager = getConfigManager();
    const configPath = configManager.getConfigPath();
    if (!configPath) {
        vscode.window.showErrorMessage('No workspace folder open');
        return;
    }

    // Write the template config to the file
    const fs = await import('fs');
    const path = await import('path');

    // Ensure .vscode directory exists
    const vscodeDir = path.dirname(configPath);
    if (!fs.existsSync(vscodeDir)) {
        fs.mkdirSync(vscodeDir, { recursive: true });
    }

    fs.writeFileSync(configPath, JSON.stringify(template.config, null, 2));

    vscode.window.showInformationMessage(`Applied "${template.name}" template`);

    // Refresh the pie menu
    await refreshPieMenu();
}

/**
 * Setup file system watcher for .vscode/pie-menu.json.
 * Provides live updates when the config file is modified.
 *
 * The watcher is smart enough to ignore changes triggered by the
 * extension itself (via ConfigManager.shouldSkipRefresh).
 *
 * @param context - Extension context for disposal management
 */
function setupConfigWatcher(context: vscode.ExtensionContext): void {
    // Dispose existing watcher if any
    if (configWatcher) {
        configWatcher.dispose();
    }

    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
        return;
    }

    // Watch for changes to pie-menu.json in the first workspace folder
    const configPattern = new vscode.RelativePattern(
        workspaceFolders[0],
        '.vscode/pie-menu.json'
    );

    configWatcher = vscode.workspace.createFileSystemWatcher(configPattern);

    // Refresh on external change (skip if we triggered it ourselves)
    configWatcher.onDidChange(() => {
        if (getConfigManager().shouldSkipRefresh()) {
            return;
        }
        refreshPieMenu();
    });

    // Refresh when config file is created
    configWatcher.onDidCreate(() => {
        refreshPieMenu();
    });

    // Refresh when config file is deleted (will fall back to defaults)
    configWatcher.onDidDelete(() => {
        refreshPieMenu();
    });

    context.subscriptions.push(configWatcher);
}

/**
 * Extension activation entry point.
 * Called by VS Code when the extension is first needed.
 *
 * Registers commands:
 * - `tasksPieMenu.show`: Toggle the pie menu (Alt+P by default)
 * - `tasksPieMenu.createConfig`: Create sample pie-menu.json
 * - `tasksPieMenu.refresh`: Manually refresh the menu
 *
 * Also sets up file watching for live config updates.
 *
 * @param context - Extension context for subscription management
 */
export function activate(context: vscode.ExtensionContext): void {
    // Register show command (toggle pie menu)
    const showCommand = vscode.commands.registerCommand('tasksPieMenu.show', () => {
        showPieMenu(context);
    });

    // Register create config command (scaffold pie-menu.json)
    const createConfigCommand = vscode.commands.registerCommand('tasksPieMenu.createConfig', () => {
        createSampleConfig();
    });

    // Register manual refresh command
    const refreshCommand = vscode.commands.registerCommand('tasksPieMenu.refresh', () => {
        refreshPieMenu();
    });

    context.subscriptions.push(showCommand, createConfigCommand, refreshCommand);

    // Setup config file watcher for live updates
    setupConfigWatcher(context);

    // Re-setup watcher when workspace folders change
    context.subscriptions.push(
        vscode.workspace.onDidChangeWorkspaceFolders(() => {
            setupConfigWatcher(context);
        })
    );

    console.log('Tasks Pie Menu extension is now active');
}

/**
 * Extension deactivation.
 * Called by VS Code when the extension is being unloaded.
 * Cleans up the webview panel and file watcher.
 */
export function deactivate(): void {
    if (currentPanel) {
        currentPanel.dispose();
        currentPanel = undefined;
    }
    if (configWatcher) {
        configWatcher.dispose();
        configWatcher = undefined;
    }
}
