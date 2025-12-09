/**
 * @fileoverview Configuration file manager for pie menu items.
 *
 * This module handles all CRUD operations on .vscode/pie-menu.json:
 * - Reading and writing the config file
 * - Navigating nested menu hierarchies using path arrays
 * - Adding, updating, and removing menu items
 * - Icon updates from the icon picker
 *
 * Uses a singleton pattern to ensure consistent state across the extension.
 * Includes a skipNextRefresh mechanism to prevent double-refreshes when
 * we trigger file changes ourselves.
 *
 * @module ConfigManager
 */

import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { PieMenuConfig, PieMenuItem } from './types';

/**
 * Manager class for pie-menu.json file operations.
 *
 * Handles CRUD operations on menu items, supporting nested hierarchies
 * through path-based navigation. All write operations trigger a skip flag
 * to prevent the file watcher from causing redundant refreshes.
 *
 * @example
 * const manager = getConfigManager();
 * manager.updateIcon([0, 2], ''); // Update icon of 3rd item in 1st sub-menu
 */
export class ConfigManager {
    /** Flag to skip the next file watcher refresh (set after internal writes) */
    private skipNextRefresh = false;

    /** Optional callback for config change notifications */
    private onChangeCallback?: () => void;

    /**
     * Register a callback for config change events.
     * Currently unused but available for future use.
     *
     * @param callback - Function to call when config changes
     */
    setOnChange(callback: () => void): void {
        this.onChangeCallback = callback;
    }

    /**
     * Check if the next refresh should be skipped.
     * Returns true once after a write operation, then resets.
     * Called by the file watcher to avoid double-refresh.
     *
     * @returns true if refresh should be skipped
     */
    shouldSkipRefresh(): boolean {
        if (this.skipNextRefresh) {
            this.skipNextRefresh = false;
            return true;
        }
        return false;
    }

    /**
     * Get the full path to the config file.
     *
     * @returns Absolute path to .vscode/pie-menu.json or null if no workspace
     */
    getConfigPath(): string | null {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return null;
        }
        return path.join(workspaceFolders[0].uri.fsPath, '.vscode', 'pie-menu.json');
    }

    /**
     * Read and parse the config file.
     *
     * @returns Parsed config object or null if file doesn't exist/is invalid
     */
    readConfig(): PieMenuConfig | null {
        const configPath = this.getConfigPath();
        if (!configPath || !fs.existsSync(configPath)) {
            return null;
        }

        try {
            const content = fs.readFileSync(configPath, 'utf-8');
            return JSON.parse(content) as PieMenuConfig;
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to read config: ${error}`);
            return null;
        }
    }

    /**
     * Write config to file.
     * Sets skipNextRefresh flag to prevent file watcher from triggering refresh.
     * Creates the .vscode directory if it doesn't exist.
     *
     * @param config - The complete config object to write
     * @returns true if write was successful
     */
    private writeConfig(config: PieMenuConfig): boolean {
        const configPath = this.getConfigPath();
        if (!configPath) {
            vscode.window.showErrorMessage('No workspace folder open');
            return false;
        }

        try {
            // Ensure .vscode directory exists
            const vscodeDir = path.dirname(configPath);
            if (!fs.existsSync(vscodeDir)) {
                fs.mkdirSync(vscodeDir, { recursive: true });
            }

            this.skipNextRefresh = true;
            fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
            return true;
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to write config: ${error}`);
            return false;
        }
    }

    /**
     * Create a minimal config if none exists.
     * Used when adding the first item to an empty pie menu.
     *
     * @returns A new empty config object
     */
    private createEmptyConfig(): PieMenuConfig {
        return {
            items: []
        };
    }

    /**
     * Navigate to an item using a path array (array of indices).
     *
     * The path [0, 2] means: config.items[0].items[2]
     * Returns the item, its parent array, and its index for modification.
     *
     * @param config - The config object to navigate
     * @param itemPath - Array of indices forming the path to the item
     * @returns Object with item, parentArray, and index, or null if not found
     */
    private navigateToItem(config: PieMenuConfig, itemPath: number[]): {
        item: PieMenuItem;
        parentArray: PieMenuItem[];
        index: number;
    } | null {
        let currentItems: PieMenuItem[] = config.items;

        for (let i = 0; i < itemPath.length; i++) {
            const index = itemPath[i];
            if (index < 0 || index >= currentItems.length) {
                vscode.window.showErrorMessage('Invalid item path');
                return null;
            }

            if (i === itemPath.length - 1) {
                return {
                    item: currentItems[index],
                    parentArray: currentItems,
                    index: index
                };
            }

            const item = currentItems[index];
            if (!item.items) {
                vscode.window.showErrorMessage('Invalid item path - no nested items');
                return null;
            }
            currentItems = item.items;
        }

        return null;
    }

    /**
     * Navigate to a parent items array for adding new items.
     * Creates empty items arrays as needed along the path.
     *
     * Empty path [] returns config.items (root level).
     * Path [0] returns config.items[0].items.
     *
     * @param config - The config object to navigate
     * @param parentPath - Array of indices to the parent
     * @returns The parent items array, or null if invalid path
     */
    private navigateToParent(config: PieMenuConfig, parentPath: number[]): PieMenuItem[] | null {
        let currentItems: PieMenuItem[] = config.items;

        for (let i = 0; i < parentPath.length; i++) {
            const index = parentPath[i];
            if (index < 0 || index >= currentItems.length) {
                vscode.window.showErrorMessage('Invalid parent path');
                return null;
            }

            const parentItem = currentItems[index];
            if (!parentItem.items) {
                parentItem.items = [];
            }
            currentItems = parentItem.items;
        }

        return currentItems;
    }

    /**
     * Update an item's icon.
     * Called from the icon picker dialog.
     *
     * @param itemPath - Path to the item to update
     * @param icon - New icon character
     * @returns true if update was successful
     */
    updateIcon(itemPath: number[], icon: string): boolean {
        const config = this.readConfig();
        if (!config) {
            vscode.window.showErrorMessage('pie-menu.json not found');
            return false;
        }

        const result = this.navigateToItem(config, itemPath);
        if (!result) return false;

        result.item.icon = icon;

        if (this.writeConfig(config)) {
            vscode.window.showInformationMessage(`Icon updated for "${result.item.name}"`);
            return true;
        }
        return false;
    }

    /**
     * Remove an item from the menu.
     * Called from the context menu "Delete" action.
     *
     * @param itemPath - Path to the item to remove
     * @returns true if removal was successful
     */
    removeItem(itemPath: number[]): boolean {
        const config = this.readConfig();
        if (!config) {
            vscode.window.showErrorMessage('pie-menu.json not found');
            return false;
        }

        const result = this.navigateToItem(config, itemPath);
        if (!result) return false;

        const removedName = result.item.name;
        result.parentArray.splice(result.index, 1);

        if (this.writeConfig(config)) {
            vscode.window.showInformationMessage(`Removed "${removedName}" from pie menu`);
            return true;
        }
        return false;
    }

    /**
     * Update an item's properties.
     * Called from the edit dialog. Handles partial updates and property deletion.
     *
     * Properties set to undefined in updates will be deleted from the item.
     * Properties not present in updates are left unchanged.
     *
     * @param itemPath - Path to the item to update
     * @param updates - Partial item properties to apply
     * @returns true if update was successful
     */
    updateItem(itemPath: number[], updates: Partial<PieMenuItem>): boolean {
        const config = this.readConfig();
        if (!config) {
            vscode.window.showErrorMessage('pie-menu.json not found');
            return false;
        }

        const result = this.navigateToItem(config, itemPath);
        if (!result) return false;

        const item = result.item;

        // Apply updates - handle both setting values and deleting properties
        if (updates.name !== undefined) {
            item.name = updates.name;
        }
        if (updates.command !== undefined) {
            item.command = updates.command;
        } else if ('command' in updates) {
            delete item.command;
        }
        if (updates.tooltip !== undefined) {
            item.tooltip = updates.tooltip;
        } else if ('tooltip' in updates) {
            delete item.tooltip;
        }
        if (updates.category !== undefined) {
            item.category = updates.category;
        } else if ('category' in updates) {
            delete item.category;
        }
        if (updates.icon !== undefined) {
            item.icon = updates.icon;
        }
        if (updates.items !== undefined) {
            item.items = updates.items;
        }

        if (this.writeConfig(config)) {
            vscode.window.showInformationMessage(`Updated "${item.name}"`);
            return true;
        }
        return false;
    }

    /**
     * Add a new item to the menu.
     * Called from context menu "Add new item" action.
     * Creates the config file if it doesn't exist (first item scenario).
     *
     * @param parentPath - Path to parent (empty array for root level)
     * @param item - The new item to add
     * @returns true if addition was successful
     */
    addItem(parentPath: number[], item: PieMenuItem): boolean {
        // Create config if it doesn't exist (adding first item)
        let config = this.readConfig();
        if (!config) {
            config = this.createEmptyConfig();
        }

        const parentArray = this.navigateToParent(config, parentPath);
        if (!parentArray) return false;

        parentArray.push(item);

        if (this.writeConfig(config)) {
            vscode.window.showInformationMessage(`Added "${item.name}" to pie menu`);
            return true;
        }
        return false;
    }
}

/** Singleton instance of ConfigManager */
let configManager: ConfigManager | null = null;

/**
 * Get the singleton ConfigManager instance.
 * Creates it on first call.
 *
 * @returns The ConfigManager singleton
 */
export function getConfigManager(): ConfigManager {
    if (!configManager) {
        configManager = new ConfigManager();
    }
    return configManager;
}
