/**
 * @fileoverview Type definitions for the pie menu webview.
 *
 * Contains interfaces for:
 * - VS Code API communication
 * - Message types between webview and extension
 * - Menu item structure (subset of extension types)
 * - Settings passed from extension
 * - Various helper types (colors, icons, theme)
 *
 * These types are used exclusively within the webview bundle and are
 * kept separate from the main extension types to avoid bundling issues.
 *
 * @module webview/types
 */

/** VS Code API interface provided by the webview runtime */
export interface VsCodeApi {
    postMessage(message: WebviewMessage): void;
    getState(): unknown;
    setState(state: unknown): void;
}

/** Messages sent from webview to extension */
export type WebviewMessage =
    | { type: 'execute'; command: string; args: unknown[] }
    | { type: 'close' }
    | { type: 'updateIcon'; icon: string; itemPath: number[] }
    | { type: 'removeItem'; itemPath: number[] }
    | { type: 'updateItem'; itemPath: number[]; updates: Partial<PieMenuItem> }
    | { type: 'addItem'; parentPath: number[]; item: PieMenuItem }
    | { type: 'requestTasks' }
    | { type: 'requestTemplates' }
    | { type: 'applyTemplate'; templateId: string };

/** Template info sent from extension to webview */
export interface TemplateInfo {
    id: string;
    name: string;
    description: string;
}

/** Messages sent from extension to webview */
export type ExtensionMessage =
    | { type: 'tasksResponse'; localTasks: string[]; globalTasks: string[] }
    | { type: 'templatesResponse'; templates: TemplateInfo[] };

/** Menu item structure (subset of the extension type) */
export interface PieMenuItem {
    name: string;
    command?: string;
    icon?: string;
    tooltip?: string;
    args?: unknown[];
    category?: string;
    key?: string;
    items?: PieMenuItem[];
}

/** Category color mapping */
export interface CategoryColors {
    [categoryName: string]: string;
}

/** File context information from the active editor */
export interface FileContext {
    /** Full absolute path to the file (${file}) */
    file: string | null;
    /** Filename with extension (${fileBasename}) */
    fileBasename: string | null;
    /** Filename without extension (${fileBasenameNoExtension}) */
    fileBasenameNoExtension: string | null;
    /** Directory containing the file (${fileDirname}) */
    fileDirname: string | null;
    /** File extension including dot (${fileExtname}) */
    fileExtname: string | null;
    /** File path relative to workspace (${relativeFile}) */
    relativeFile: string | null;
    /** Workspace folder path (${workspaceFolder}) */
    workspaceFolder: string | null;
    /** Current cursor line number, 1-based (${lineNumber}) */
    lineNumber: number | null;
    /** Currently selected text (${selectedText}) */
    selectedText: string | null;
}

/** Settings passed from extension to webview */
export interface PieMenuSettings {
    /** Background opacity (0.5-1.0) */
    backgroundOpacity: number;
    /** Size as fraction of shorter viewport dimension (0.3-0.9) */
    size: number;
    /** Ratio of outer to inner radius */
    radiusRatio: number;
    /** Font family for icons */
    fontFamily: string;
    /** Font size in rem (null = auto) */
    fontSize: number | null;
    /** Separator width in rem */
    separatorWidth: number;
    /** Slice extension fraction */
    sliceExtension: number;
    /** Preview modifier key */
    previewModifier: 'alt' | 'ctrl' | 'shift' | 'meta';
    /** If true, first slice is centered at noon (top) */
    pointingNoon: boolean;

    /** Colors */
    colors: {
        background: string;
        hover: string;
        text: string;
        border: string;
        categories: CategoryColors;
        categoryBlend: number;
    };

    /** Transitions (ms) */
    transitions: {
        hover: number;
        sliceExtension: number;
    };

    /** Shadows */
    shadows: {
        pie: boolean;
        icon: {
            type: 'outer' | 'inner' | false;
            extent: number;
            color: string | null;
        };
    };

    /** Category labels */
    categoryLabels: {
        show: boolean;
        fontFamily: string;
        fontSize: number;
    };

    /** Key labels (show bound keys on slices) */
    keyLabels: {
        show: boolean;
        fontSize: number;
    };

    /** Custom key bindings for slices (index 0-9 -> slice 1-10) */
    sliceKeys: string[];

    items: PieMenuItem[];

    /** File context from active editor (for variable substitution) */
    fileContext: FileContext;
}

/** Theme colors derived from VS Code CSS variables */
export interface ThemeColors {
    baseColor: string;
    borderColor: string;
    textColor: string;
}

/** Icon entry for icon picker */
export interface IconEntry {
    char: string;
    code: number;
}

/** Category span for label positioning */
export interface CategorySpan {
    category: string;
    startIndex: number;
    endIndex: number;
}

/** RGB color components */
export interface RGB {
    r: number;
    g: number;
    b: number;
}
