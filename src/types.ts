/** Maximum number of items to display in the pie menu */
export const MAX_ITEMS = 10;

/**
 * A single menu item in the pie menu configuration
 */
export interface PieMenuItem {
    /** Display name for the menu item */
    name: string;
    /** VS Code command to execute, or a task name prefixed with "task:" (omit if using items for sub-menu) */
    command?: string;
    /** Unicode icon character (e.g., from Nerd Fonts) */
    icon?: string;
    /** Tooltip shown on hover */
    tooltip?: string;
    /** Optional arguments to pass to the command */
    args?: unknown[];
    /** Optional category for grouping and coloring */
    category?: string;
    /** Custom keyboard shortcut (1-8, or custom key) */
    key?: string;
    /** Child items for nested sub-menu (mutually exclusive with command) */
    items?: PieMenuItem[];
}

/**
 * Category color mapping
 */
export interface CategoryColors {
    [categoryName: string]: string;
}

/**
 * Colors configuration section
 */
export interface ColorsConfig {
    /** Background color for menu sectors (used for uncategorized items) */
    background?: string;
    /** Hover color for menu sectors */
    hover?: string;
    /** Text/icon color */
    text?: string;
    /** Border color between sectors */
    border?: string;
    /** Custom colors for categories */
    categories?: CategoryColors;
    /** How much category colors blend with background (0=full overlay, 1=no blend, default 0.6) */
    categoryBlend?: number;
}

/**
 * Transitions configuration section
 */
export interface TransitionsConfig {
    /** Transition duration for hover effects in milliseconds (0-500, default 150) */
    hover?: number;
    /** Transition duration for slice extension animation in ms (0-500, default: 150) */
    sliceExtension?: number;
}

/**
 * Icon shadow configuration
 */
export interface IconShadowConfig {
    /** Shadow type: "outer" (drop shadow) or "inner" (inset) */
    type: 'outer' | 'inner';
    /** Shadow extent/blur multiplier (default 1.0) */
    extent?: number;
    /** Shadow color (default: theme-dependent black with alpha) */
    color?: string;
}

/**
 * Shadows configuration section
 */
export interface ShadowsConfig {
    /** Enable shadow on the pie menu (default: true) */
    pie?: boolean;
    /** Icon shadow: false/unset for none, string shorthand ("outer"/"inner"), or detailed config */
    icon?: 'outer' | 'inner' | boolean | IconShadowConfig;
}

/**
 * Category labels configuration section
 */
export interface CategoryLabelsConfig {
    /** Whether to show category labels beside the pie */
    show?: boolean;
    /** Font family for category labels */
    fontFamily?: string;
    /** Font size in rem (relative to root which is 1vmin) */
    fontSize?: number;
}

/**
 * Key labels configuration section
 */
export interface KeyLabelsConfig {
    /** Whether to show key labels on pie slices (default: false) */
    show?: boolean;
    /** Font size in rem (relative to root which is 1vmin, default: 1.5) */
    fontSize?: number;
}

/**
 * Configuration file structure for .vscode/pie-menu.json
 */
export interface PieMenuConfig {
    /** Size as fraction of shorter viewport dimension (0.3-0.9, default 0.5) */
    size?: number;
    /** Ratio of outer to inner radius (1.5 to 4, default 2) */
    radiusRatio?: number;
    /** Font family for icons (Nerd Fonts recommended) */
    fontFamily?: string;
    /** Font size in rem (relative to root which is 1vmin). If not set, auto-calculated */
    fontSize?: number;
    /** Width of separator lines between sectors in rem (0-1, default 0.2) */
    separatorWidth?: number;
    /** Extension radius fraction for hovered/selected slices (0-0.2, default: 0) */
    sliceExtension?: number;
    /** Modifier key for preview mode (alt, ctrl, shift, meta; default: alt) */
    previewModifier?: 'alt' | 'ctrl' | 'shift' | 'meta';
    /** If true, the first slice is centered at noon (top); if false, starts from noon (default: false) */
    pointingNoon?: boolean;
    /** Colors configuration */
    colors?: ColorsConfig;
    /** Transitions configuration */
    transitions?: TransitionsConfig;
    /** Shadows configuration */
    shadows?: ShadowsConfig;
    /** Category labels configuration */
    categoryLabels?: CategoryLabelsConfig;
    /** Key labels configuration (show bound keys on slices) */
    keyLabels?: KeyLabelsConfig;
    /** The menu items */
    items: PieMenuItem[];
}

/**
 * File context information from the active editor.
 * Variables use VS Code's standard ${var} syntax for command substitution.
 */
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

/**
 * Runtime settings combining VS Code settings and config file
 * All size values are in relative units (rem where root = 1vmin)
 */
export interface PieMenuSettings {
    /** Background opacity (0.5-1.0) */
    backgroundOpacity: number;
    /** Size as fraction of shorter viewport dimension (0.3-0.9) */
    size: number;
    /** Ratio of outer to inner radius */
    radiusRatio: number;
    /** Font family for icons */
    fontFamily: string;
    /** Font size in rem (null means auto-calculate) */
    fontSize: number | null;
    /** Separator width in rem */
    separatorWidth: number;
    /** Slice extension fraction on hover */
    sliceExtension: number;
    /** Preview modifier key */
    previewModifier: 'alt' | 'ctrl' | 'shift' | 'meta';
    /** If true, the first slice is centered at noon (top) */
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

    /** Transitions (in ms) */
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
            color: string | null;  // null means use theme default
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

    /** Menu items */
    items: PieMenuItem[];

    /** File context from active editor (for variable substitution) */
    fileContext: FileContext;
}
