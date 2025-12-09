/**
 * @fileoverview Configuration loading and merging for Tasks Pie Menu.
 *
 * This module handles the two-layer configuration system:
 * 1. VS Code settings (user/workspace settings.json)
 * 2. Project-specific .vscode/pie-menu.json (takes precedence)
 *
 * Settings are merged with file config overriding VS Code settings.
 * Includes validation, category color generation, sample config creation,
 * and variable substitution for commands and arguments.
 *
 * Variable substitution supports VS Code-style ${var} syntax:
 * - ${file}, ${fileBasename}, ${fileDirname}, ${fileExtname}
 * - ${fileBasenameNoExtension}, ${relativeFile}, ${workspaceFolder}
 * - ${lineNumber}, ${selectedText}
 *
 * @module config
 */

import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { PieMenuConfig, PieMenuSettings, PieMenuItem, CategoryColors, MAX_ITEMS, FileContext } from './types';

/** Name of the config file in .vscode folder */
const CONFIG_FILENAME = 'pie-menu.json';

/**
 * Convert HSL color values to hex string.
 * Uses the standard HSL to RGB conversion algorithm.
 *
 * @param h - Hue (0-360 degrees)
 * @param s - Saturation (0-100 percent, default 65)
 * @param l - Lightness (0-100 percent, default 45)
 * @returns Hex color string like "#ff5500"
 */
function hslToHex(h: number, s: number = 65, l: number = 45): string {
    s /= 100;
    l /= 100;
    const a = s * Math.min(l, 1 - l);
    const f = (n: number) => {
        const k = (n + h / 30) % 12;
        const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * color).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
}

/**
 * Generate distinct colors for categories by evenly spacing them around the color wheel.
 * Categories get auto-assigned colors if not explicitly defined in config.
 *
 * @param categories - Array of category names to generate colors for
 * @returns Object mapping category names to hex color strings
 */
function generateCategoryColors(categories: string[]): CategoryColors {
    const colors: CategoryColors = {};
    const step = 360 / Math.max(categories.length, 1);

    categories.forEach((category, index) => {
        colors[category] = hslToHex(index * step);
    });

    return colors;
}

/**
 * Get the default menu items used when no config file exists.
 * Returns an empty array - user must add items via the pie menu UI.
 * The empty state shows a message prompting user to add their first item.
 *
 * @returns Empty array (no default items)
 */
function getDefaultItems(): PieMenuItem[] {
    return [];
}

/**
 * Load and validate configuration from .vscode/pie-menu.json.
 * Performs recursive validation of nested menu items.
 *
 * Validation rules:
 * - `items` array is required
 * - Each item must have a `name`
 * - Each item must have either `command` or `items` (for sub-menus)
 *
 * @param workspaceFolder - The workspace folder to load config from
 * @returns Parsed config object or null if file doesn't exist/is invalid
 */
async function loadConfigFile(workspaceFolder: vscode.WorkspaceFolder): Promise<PieMenuConfig | null> {
    const configPath = path.join(workspaceFolder.uri.fsPath, '.vscode', CONFIG_FILENAME);

    try {
        if (fs.existsSync(configPath)) {
            const content = fs.readFileSync(configPath, 'utf-8');
            const config = JSON.parse(content) as PieMenuConfig;

            // Validate required fields
            if (!config.items || !Array.isArray(config.items)) {
                vscode.window.showWarningMessage('pie-menu.json: "items" array is required');
                return null;
            }

            /**
             * Recursively validate menu items.
             * @param items - Array of menu items to validate
             * @returns true if all items are valid
             */
            function validateItems(items: PieMenuItem[]): boolean {
                for (const item of items) {
                    if (!item.name) {
                        vscode.window.showWarningMessage('pie-menu.json: Each item must have a "name"');
                        return false;
                    }
                    // Item must have either "command" or "items" (for sub-menu)
                    if (!item.command && (!item.items || item.items.length === 0)) {
                        vscode.window.showWarningMessage(`pie-menu.json: Item "${item.name}" must have either "command" or "items"`);
                        return false;
                    }
                    // Recursively validate nested items
                    if (item.items && item.items.length > 0) {
                        if (!validateItems(item.items)) {
                            return false;
                        }
                    }
                }
                return true;
            }

            if (!validateItems(config.items)) {
                return null;
            }

            return config;
        }
    } catch (error) {
        if (error instanceof SyntaxError) {
            vscode.window.showErrorMessage(`pie-menu.json: Invalid JSON - ${error.message}`);
        } else {
            vscode.window.showErrorMessage(`Error loading pie-menu.json: ${error}`);
        }
    }

    return null;
}

/**
 * Shape of the sliceKeys object in VS Code settings.
 * Each slice (1-10) can have a custom key binding.
 */
interface SliceKeysConfig {
    slice1?: string;
    slice2?: string;
    slice3?: string;
    slice4?: string;
    slice5?: string;
    slice6?: string;
    slice7?: string;
    slice8?: string;
    slice9?: string;
    slice10?: string;
}

/**
 * Read all pie menu settings from VS Code configuration.
 * These settings can be overridden by pie-menu.json.
 *
 * @returns Object containing all VS Code settings for the extension
 */
function getVSCodeSettings() {
    const config = vscode.workspace.getConfiguration('tasksPieMenu');

    // Get slice keys and convert to array
    const sliceKeysObj = config.get<SliceKeysConfig>('sliceKeys', {});
    const sliceKeys: string[] = [
        sliceKeysObj.slice1 ?? '1',
        sliceKeysObj.slice2 ?? '2',
        sliceKeysObj.slice3 ?? '3',
        sliceKeysObj.slice4 ?? '4',
        sliceKeysObj.slice5 ?? '5',
        sliceKeysObj.slice6 ?? '6',
        sliceKeysObj.slice7 ?? '7',
        sliceKeysObj.slice8 ?? '8',
        sliceKeysObj.slice9 ?? '9',
        sliceKeysObj.slice10 ?? '0',
    ];

    return {
        // Background opacity
        backgroundOpacity: config.get<number>('backgroundOpacity', 1),

        // Basic settings
        size: config.get<number>('size'),
        radiusRatio: config.get<number>('radiusRatio'),
        fontFamily: config.get<string>('fontFamily', 'FiraCode Nerd Font'),
        fontSize: config.get<number | null>('fontSize'),
        separatorWidth: config.get<number>('separatorWidth'),
        sliceExtension: config.get<number>('sliceExtension'),
        previewModifier: config.get<'alt' | 'ctrl' | 'shift' | 'meta'>('previewModifier'),
        pointingNoon: config.get<boolean>('pointingNoon'),

        // Colors
        colors: {
            background: config.get<string>('colors.background', '#2d2d2d'),
            hover: config.get<string>('colors.hover', '#007acc'),
            text: config.get<string>('colors.text', '#cccccc'),
            border: config.get<string>('colors.border', '#3c3c3c'),
            categoryBlend: config.get<number>('colors.categoryBlend'),
        },

        // Transitions
        transitions: {
            hover: config.get<number>('transitions.hover'),
            sliceExtension: config.get<number>('transitions.sliceExtension'),
        },

        // Shadows
        shadows: {
            pie: config.get<boolean>('shadows.pie'),
            icon: config.get<string>('shadows.icon'),
        },

        // Category labels
        categoryLabels: {
            show: config.get<boolean>('categoryLabels.show'),
            fontFamily: config.get<string>('categoryLabels.fontFamily'),
            fontSize: config.get<number>('categoryLabels.fontSize'),
        },

        // Key labels
        keyLabels: {
            show: config.get<boolean>('keyLabels.show'),
            fontSize: config.get<number>('keyLabels.fontSize'),
        },

        // Slice keys
        sliceKeys,
    };
}

/**
 * Sort items by category for visual grouping in the pie menu.
 * Categorized items are grouped together, uncategorized items go at the end.
 * Items within the same category maintain their original order.
 *
 * @param items - Array of menu items to sort
 * @returns New array with items sorted by category
 */
function sortItemsByCategory(items: PieMenuItem[]): PieMenuItem[] {
    const categorized: PieMenuItem[] = [];
    const uncategorized: PieMenuItem[] = [];

    // Group by category while preserving order
    const categoryOrder: string[] = [];
    const categoryGroups: Map<string, PieMenuItem[]> = new Map();

    for (const item of items) {
        if (item.category) {
            if (!categoryGroups.has(item.category)) {
                categoryOrder.push(item.category);
                categoryGroups.set(item.category, []);
            }
            categoryGroups.get(item.category)!.push(item);
        } else {
            uncategorized.push(item);
        }
    }

    // Build sorted array: categorized items first (grouped), then uncategorized
    for (const category of categoryOrder) {
        categorized.push(...categoryGroups.get(category)!);
    }

    return [...categorized, ...uncategorized];
}

/**
 * Extract unique category names from menu items.
 * Used for auto-generating category colors.
 *
 * @param items - Array of menu items to scan
 * @returns Array of unique category names
 */
function extractCategories(items: PieMenuItem[]): string[] {
    const categories = new Set<string>();
    for (const item of items) {
        if (item.category) {
            categories.add(item.category);
        }
    }
    return Array.from(categories);
}

/**
 * Clamp a numeric value between min and max bounds.
 *
 * @param value - The value to clamp
 * @param min - Minimum allowed value
 * @param max - Maximum allowed value
 * @returns Clamped value
 */
function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}

/**
 * Capture file context from the active editor.
 * Provides variables for command substitution (${file}, ${fileBasename}, etc.).
 *
 * @returns FileContext with all available file information
 */
export function captureFileContext(): FileContext {
    const editor = vscode.window.activeTextEditor;
    const workspaceFolders = vscode.workspace.workspaceFolders;
    const workspaceFolder = workspaceFolders?.[0]?.uri.fsPath ?? null;

    if (!editor) {
        return {
            file: null,
            fileBasename: null,
            fileBasenameNoExtension: null,
            fileDirname: null,
            fileExtname: null,
            relativeFile: null,
            workspaceFolder,
            lineNumber: null,
            selectedText: null,
        };
    }

    const document = editor.document;
    const filePath = document.uri.fsPath;
    const basename = path.basename(filePath);
    const extname = path.extname(filePath);
    const basenameNoExt = basename.slice(0, basename.length - extname.length);
    const dirname = path.dirname(filePath);

    // Calculate relative path from workspace
    let relativeFile: string | null = null;
    if (workspaceFolder && filePath.startsWith(workspaceFolder)) {
        relativeFile = path.relative(workspaceFolder, filePath);
    }

    // Get cursor position and selected text
    const selection = editor.selection;
    const lineNumber = selection.active.line + 1; // 1-based
    const selectedText = document.getText(selection) || null;

    return {
        file: filePath,
        fileBasename: basename,
        fileBasenameNoExtension: basenameNoExt,
        fileDirname: dirname,
        fileExtname: extname,
        relativeFile,
        workspaceFolder,
        lineNumber,
        selectedText,
    };
}

/**
 * Substitute ${variable} placeholders in a string using file context.
 * Uses VS Code's standard variable syntax for consistency.
 *
 * Supported variables:
 * - ${file} - Full absolute path to the file
 * - ${fileBasename} - Filename with extension
 * - ${fileBasenameNoExtension} - Filename without extension
 * - ${fileDirname} - Directory containing the file
 * - ${fileExtname} - File extension including dot
 * - ${relativeFile} - File path relative to workspace
 * - ${workspaceFolder} - Workspace folder path
 * - ${lineNumber} - Current cursor line number (1-based)
 * - ${selectedText} - Currently selected text
 *
 * Variables with null values are replaced with empty string.
 *
 * @param text - String containing ${variable} placeholders
 * @param context - FileContext with variable values
 * @returns String with all variables substituted
 */
export function substituteVariables(text: string, context: FileContext): string {
    const variableMap: Record<string, string | number | null> = {
        file: context.file,
        fileBasename: context.fileBasename,
        fileBasenameNoExtension: context.fileBasenameNoExtension,
        fileDirname: context.fileDirname,
        fileExtname: context.fileExtname,
        relativeFile: context.relativeFile,
        workspaceFolder: context.workspaceFolder,
        lineNumber: context.lineNumber,
        selectedText: context.selectedText,
    };

    return text.replace(/\$\{(\w+)\}/g, (match, varName) => {
        if (varName in variableMap) {
            const value = variableMap[varName];
            return value !== null ? String(value) : '';
        }
        // Unknown variable - leave as-is
        return match;
    });
}

/**
 * Substitute variables in a value recursively.
 * Handles strings, arrays, and nested objects.
 *
 * @param value - Value to process (string, array, object, or primitive)
 * @param context - FileContext with variable values
 * @returns Value with all string variables substituted
 */
export function substituteVariablesInValue(value: unknown, context: FileContext): unknown {
    if (typeof value === 'string') {
        return substituteVariables(value, context);
    }
    if (Array.isArray(value)) {
        return value.map(item => substituteVariablesInValue(item, context));
    }
    if (value !== null && typeof value === 'object') {
        const result: Record<string, unknown> = {};
        for (const [key, val] of Object.entries(value)) {
            result[key] = substituteVariablesInValue(val, context);
        }
        return result;
    }
    // Primitives (number, boolean, null, undefined) - return as-is
    return value;
}

/**
 * Parse icon shadow configuration from various input formats.
 * Supports:
 * - Boolean: true -> 'outer', false -> disabled
 * - String: 'outer', 'inner', or anything else -> disabled
 * - Object: { type, extent?, color? }
 *
 * @param value - Raw shadow config value from settings
 * @returns Normalized shadow config object
 */
function parseIconShadow(value: unknown): { type: 'outer' | 'inner' | false; extent: number; color: string | null } {
    // Default: no shadow
    const defaultResult = { type: false as const, extent: 1.0, color: null };

    if (!value || value === false) {
        return defaultResult;
    }

    // String shorthand: "outer" or "inner"
    if (value === 'outer' || value === true) {
        return { type: 'outer', extent: 1.0, color: null };
    }
    if (value === 'inner') {
        return { type: 'inner', extent: 1.0, color: null };
    }

    // Object form with detailed config
    if (typeof value === 'object' && value !== null) {
        const config = value as { type?: string; extent?: number; color?: string };
        const type = config.type === 'outer' || config.type === 'inner' ? config.type : false;
        if (!type) {
            return defaultResult;
        }
        return {
            type,
            extent: typeof config.extent === 'number' ? Math.max(0, config.extent) : 1.0,
            color: typeof config.color === 'string' ? config.color : null,
        };
    }

    return defaultResult;
}

/**
 * Load and merge settings from VS Code config and pie-menu.json.
 * This is the main entry point for loading configuration.
 *
 * Precedence (highest to lowest):
 * 1. .vscode/pie-menu.json (project-specific)
 * 2. VS Code settings (user/workspace)
 * 3. Built-in defaults
 *
 * Also handles:
 * - Category color auto-generation
 * - Item sorting by category
 * - Validation and clamping of numeric values
 *
 * @returns Complete PieMenuSettings object ready for use
 */
export async function loadSettings(): Promise<PieMenuSettings> {
    const vsc = getVSCodeSettings();
    let fileConfig: PieMenuConfig | null = null;

    // Try to load from workspace folder
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (workspaceFolders && workspaceFolders.length > 0) {
        fileConfig = await loadConfigFile(workspaceFolders[0]);
    }

    // Get items and sort by category
    let items = fileConfig?.items ?? getDefaultItems();
    items = sortItemsByCategory(items);

    // Limit to MAX_ITEMS
    if (items.length > MAX_ITEMS) {
        items = items.slice(0, MAX_ITEMS);
    }

    // Extract categories and generate/merge colors
    const categories = extractCategories(items);
    const generatedColors = generateCategoryColors(categories);
    const categoryColors: CategoryColors = {
        ...generatedColors,
        ...(fileConfig?.colors?.categories ?? {}),
    };

    // Determine font family (file config > VS Code settings)
    const fontFamily = fileConfig?.fontFamily ?? vsc.fontFamily;

    // Validate preview modifier (file config > VS Code settings)
    const validModifiers = ['alt', 'ctrl', 'shift', 'meta'] as const;
    let previewModifier: 'alt' | 'ctrl' | 'shift' | 'meta' = vsc.previewModifier ?? 'alt';
    if (fileConfig?.previewModifier && validModifiers.includes(fileConfig.previewModifier)) {
        previewModifier = fileConfig.previewModifier;
    } else if (vsc.previewModifier && validModifiers.includes(vsc.previewModifier)) {
        previewModifier = vsc.previewModifier;
    }

    // Parse icon shadow from either source
    let iconShadow: { type: 'outer' | 'inner' | false; extent: number; color: string | null };
    if (fileConfig?.shadows?.icon !== undefined) {
        iconShadow = parseIconShadow(fileConfig.shadows.icon);
    } else if (vsc.shadows.icon !== undefined) {
        // Convert VS Code string setting to shadow config
        if (vsc.shadows.icon === 'outer') {
            iconShadow = { type: 'outer', extent: 1.0, color: null };
        } else if (vsc.shadows.icon === 'inner') {
            iconShadow = { type: 'inner', extent: 1.0, color: null };
        } else {
            iconShadow = { type: false, extent: 1.0, color: null };
        }
    } else {
        iconShadow = { type: false, extent: 1.0, color: null };
    }

    // Capture file context from active editor
    const fileContext = captureFileContext();

    // Build settings object - file config takes precedence over VS Code settings
    return {
        // Background opacity (0.5 to 1.0)
        backgroundOpacity: clamp(vsc.backgroundOpacity, 0.5, 1),

        // Size as fraction of viewport (0.3 to 0.9)
        size: clamp(fileConfig?.size ?? vsc.size ?? 0.5, 0.3, 0.9),

        // Radius ratio (1.5 to 4)
        radiusRatio: clamp(fileConfig?.radiusRatio ?? vsc.radiusRatio ?? 2, 1.5, 4),

        fontFamily,

        // Font size in rem (null = auto-calculate)
        fontSize: fileConfig?.fontSize ?? vsc.fontSize ?? null,

        // Separator width in rem (0 to 1)
        separatorWidth: clamp(fileConfig?.separatorWidth ?? vsc.separatorWidth ?? 0.2, 0, 1),

        // Slice extension (0 to 0.2)
        sliceExtension: clamp(fileConfig?.sliceExtension ?? vsc.sliceExtension ?? 0, 0, 0.2),

        previewModifier,

        // Pointing noon (center first slice at top)
        pointingNoon: fileConfig?.pointingNoon ?? vsc.pointingNoon ?? false,

        // Colors
        colors: {
            background: fileConfig?.colors?.background ?? vsc.colors.background,
            hover: fileConfig?.colors?.hover ?? vsc.colors.hover,
            text: fileConfig?.colors?.text ?? vsc.colors.text,
            border: fileConfig?.colors?.border ?? vsc.colors.border,
            categories: categoryColors,
            categoryBlend: clamp(fileConfig?.colors?.categoryBlend ?? vsc.colors.categoryBlend ?? 0.6, 0, 1),
        },

        // Transitions (0 to 500 ms)
        transitions: {
            hover: clamp(fileConfig?.transitions?.hover ?? vsc.transitions.hover ?? 150, 0, 500),
            sliceExtension: clamp(fileConfig?.transitions?.sliceExtension ?? vsc.transitions.sliceExtension ?? 150, 0, 500),
        },

        // Shadows
        shadows: {
            pie: fileConfig?.shadows?.pie ?? vsc.shadows.pie ?? true,
            icon: iconShadow,
        },

        // Category labels
        categoryLabels: {
            show: fileConfig?.categoryLabels?.show ?? vsc.categoryLabels.show ?? true,
            fontFamily: fileConfig?.categoryLabels?.fontFamily ?? (vsc.categoryLabels.fontFamily || fontFamily),
            fontSize: fileConfig?.categoryLabels?.fontSize ?? vsc.categoryLabels.fontSize ?? 2.2,
        },

        // Key labels (show bound keys on slices)
        keyLabels: {
            show: fileConfig?.keyLabels?.show ?? vsc.keyLabels.show ?? false,
            fontSize: clamp(fileConfig?.keyLabels?.fontSize ?? vsc.keyLabels.fontSize ?? 1.5, 0.5, 4),
        },

        // Slice keys from VS Code settings (not configurable per-project)
        sliceKeys: vsc.sliceKeys,

        items,

        // File context for variable substitution
        fileContext,
    };
}

/**
 * Create a sample pie-menu.json file in the current workspace.
 * Opens the file in the editor after creation.
 * Prompts for confirmation if file already exists.
 *
 * The sample config demonstrates:
 * - Category-based grouping and colors
 * - Various icon examples
 * - Task integration
 * - All configurable options
 */
export async function createSampleConfig(): Promise<void> {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
        vscode.window.showErrorMessage('No workspace folder open');
        return;
    }

    const vscodeDir = path.join(workspaceFolders[0].uri.fsPath, '.vscode');
    const configPath = path.join(vscodeDir, CONFIG_FILENAME);

    // Check if already exists
    if (fs.existsSync(configPath)) {
        const action = await vscode.window.showWarningMessage(
            'pie-menu.json already exists. Overwrite?',
            'Yes',
            'No'
        );
        if (action !== 'Yes') {
            return;
        }
    }

    // Ensure .vscode directory exists
    if (!fs.existsSync(vscodeDir)) {
        fs.mkdirSync(vscodeDir, { recursive: true });
    }

    const sampleConfig: PieMenuConfig = {
        size: 0.5,
        radiusRatio: 2,
        fontFamily: 'FiraCode Nerd Font',
        separatorWidth: 0.2,
        sliceExtension: 0.1,

        colors: {
            background: '#2d2d2d',
            hover: '#007acc',
            text: '#cccccc',
            border: '#3c3c3c',
            categoryBlend: 0.7,
            categories: {
                'Build': '#e06c75',
                'Navigation': '#61afef'
            }
        },

        transitions: {
            hover: 150,
            sliceExtension: 150
        },

        shadows: {
            pie: true,
            icon: 'inner'
        },

        categoryLabels: {
            show: true,
            fontFamily: 'Lato',
            fontSize: 2.2
        },

        keyLabels: {
            show: false,
            fontSize: 1.5
        },

        items: [
            {
                name: 'Build',
                command: 'workbench.action.tasks.runTask',
                args: ['build'],
                icon: '\uf085',
                tooltip: 'Run build task',
                category: 'Build'
            },
            {
                name: 'Test',
                command: 'workbench.action.tasks.runTask',
                args: ['test'],
                icon: '\uf0c3',
                tooltip: 'Run tests',
                category: 'Build'
            },
            {
                name: 'Terminal',
                command: 'workbench.action.terminal.toggleTerminal',
                icon: '\uf120',
                tooltip: 'Toggle terminal',
                category: 'Navigation'
            },
            {
                name: 'Git',
                command: 'workbench.view.scm',
                icon: '\uf126',
                tooltip: 'Open source control',
                category: 'Navigation'
            },
            {
                name: 'Debug',
                command: 'workbench.action.debug.start',
                icon: '\uf188',
                tooltip: 'Start debugging'
            },
            {
                name: 'Search',
                command: 'workbench.action.findInFiles',
                icon: '\uf002',
                tooltip: 'Search in files'
            },
            {
                name: 'Format',
                command: 'editor.action.formatDocument',
                icon: '\uf121',
                tooltip: 'Format document'
            },
            {
                name: 'Settings',
                command: 'workbench.action.openSettings',
                icon: '\uf013',
                tooltip: 'Open settings'
            }
        ]
    };

    fs.writeFileSync(configPath, JSON.stringify(sampleConfig, null, 2));

    // Open the file
    const doc = await vscode.workspace.openTextDocument(configPath);
    await vscode.window.showTextDocument(doc);

    vscode.window.showInformationMessage('Created pie-menu.json. Customize it with your tasks and commands!');
}
