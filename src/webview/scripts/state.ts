/**
 * @fileoverview Global state management for the pie menu webview.
 *
 * Contains:
 * - Central state container (singleton pattern)
 * - State initialization with all computed values
 * - Key mapping utilities for keyboard navigation
 * - Menu path tracking for nested menus
 * - Animation array management
 *
 * All webview modules share this state via getState().
 * State is initialized once in main.ts during startup.
 *
 * @module webview/state
 */

import type { PieMenuSettings, PieMenuItem, ThemeColors, VsCodeApi } from './types';

/**
 * Global state container holding all webview state.
 * Initialized via initializeState() and accessed via getState().
 */
export interface PieMenuState {
    // VS Code API
    vscode: VsCodeApi;

    // Settings from extension
    settings: PieMenuSettings;

    // Derived settings
    isDarkTheme: boolean;
    isLightTheme: boolean;
    themeColors: ThemeColors;

    // Unit conversion (1 rem = remSize pixels)
    remSize: number;

    // Canvas/rendering state (all in pixels)
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    size: number;
    centerX: number;
    centerY: number;
    outerRadius: number;
    innerRadius: number;
    fontSize: number;
    separatorWidth: number;

    // DOM elements
    tooltip: HTMLElement;
    centerText: HTMLElement;
    container: HTMLElement;
    pieMenu: HTMLElement;
    categoryLabelsContainer: HTMLElement;

    // Interaction state
    hoveredIndex: number;
    selectedIndex: number;
    previewIndex: number;

    // Animation state
    highlightAmounts: number[];
    extensionAmounts: number[];
    animationFrameId: number | null;
    lastAnimationTime: number;

    // Menu navigation
    menuStack: PieMenuItem[][];
    currentItems: PieMenuItem[];
    keyMap: Map<string, number>;

    // Constants
    startOffset: number;
    iconRanges: Array<{ start: number; end: number }>;
}

/** Singleton state instance */
let state: PieMenuState;

/**
 * Initialize the global state with settings and computed values.
 * Sets up canvas dimensions, calculates sizes, detects theme, etc.
 * Must be called once before any other state access.
 *
 * @param settings - Settings from extension
 * @param vscode - VS Code API for messaging
 * @returns The initialized state object
 */
export function initializeState(settings: PieMenuSettings, vscode: VsCodeApi): PieMenuState {
    // Theme detection
    const isDarkTheme = document.body.classList.contains('vscode-dark') ||
                        document.body.classList.contains('vscode-high-contrast');
    const isLightTheme = document.body.classList.contains('vscode-light') ||
                         document.body.classList.contains('vscode-high-contrast-light');

    // Get DOM elements
    const canvas = document.getElementById('canvas') as HTMLCanvasElement;
    const ctx = canvas.getContext('2d')!;
    const tooltip = document.getElementById('tooltip')!;
    const centerText = document.getElementById('center-text')!;
    const container = document.getElementById('container')!;
    const pieMenu = document.getElementById('pie-menu')!;
    const categoryLabelsContainer = document.getElementById('category-labels')!;

    // Calculate base unit: 1 rem = 1 vmin (1% of shorter viewport dimension)
    const vmin = Math.min(window.innerWidth, window.innerHeight) / 100;
    const remSize = vmin;

    // Set root font size for CSS rem units
    document.documentElement.style.fontSize = remSize + 'px';

    // Calculate pixel values from relative settings
    // Outer radius is half of the pie diameter, which is (size fraction * shorter dimension)
    const pieDiameter = settings.size * Math.min(window.innerWidth, window.innerHeight);
    const outerRadius = pieDiameter / 2;
    const innerRadius = outerRadius / settings.radiusRatio;
    const separatorWidth = settings.separatorWidth * remSize;

    // Calculate canvas size with padding for labels and shadows
    const labelSpace = settings.categoryLabels.show ? 6 * remSize : 2 * remSize;
    const maxExtendedRadius = outerRadius * (1 + settings.sliceExtension);
    const shadowSpace = settings.shadows.pie ? 3 * remSize : 0;
    const size = (maxExtendedRadius + labelSpace + shadowSpace) * 2;
    const dpr = window.devicePixelRatio || 1;

    // Set up canvas
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = size + 'px';
    canvas.style.height = size + 'px';
    ctx.scale(dpr, dpr);

    const centerX = size / 2;
    const centerY = size / 2;

    // Calculate font size (in pixels)
    const sectionHeight = outerRadius - innerRadius;
    const iconRadius = (innerRadius + outerRadius) / 2;
    const initialAnglePerItem = (Math.PI * 2) / settings.items.length;
    const arcLength = iconRadius * initialAnglePerItem;
    const calculatedFontSize = Math.floor(Math.min(sectionHeight, arcLength) * 0.5);
    // If fontSize is set in rem, convert to pixels; otherwise auto-calculate
    const fontSize = settings.fontSize !== null
        ? settings.fontSize * remSize
        : calculatedFontSize;

    // Nerd Font Unicode ranges
    const iconRanges = [
        { start: 0xe5fa, end: 0xe6b5 },  // Seti-UI + Custom
        { start: 0xe700, end: 0xe7c5 },  // Devicons
        { start: 0xf000, end: 0xf2e0 },  // Font Awesome
        { start: 0xe200, end: 0xe2a9 },  // Font Awesome Extension
        { start: 0xf0001, end: 0xf1af0 }, // Material Design Icons
        { start: 0xe300, end: 0xe3e3 },  // Weather
        { start: 0xf400, end: 0xf532 },  // Octicons
        { start: 0xe0a0, end: 0xe0d4 },  // Powerline
        { start: 0xe0b0, end: 0xe0d4 },  // Powerline Extra
        { start: 0x23fb, end: 0x23fe },  // IEC Power Symbols
        { start: 0xf300, end: 0xf375 },  // Font Logos
        { start: 0xe000, end: 0xe00a },  // Pomicons
        { start: 0xea60, end: 0xec1e },  // Codicons
    ];

    state = {
        vscode,
        settings,
        isDarkTheme,
        isLightTheme,
        themeColors: { baseColor: '', borderColor: '', textColor: '' }, // Will be set by utils

        remSize,

        canvas,
        ctx,
        size,
        centerX,
        centerY,
        outerRadius,
        innerRadius,
        fontSize,
        separatorWidth,

        tooltip,
        centerText,
        container,
        pieMenu,
        categoryLabelsContainer,

        // Interaction state
        hoveredIndex: -1,
        selectedIndex: -1,
        previewIndex: -1,

        // Animation state
        highlightAmounts: new Array(settings.items.length).fill(0),
        extensionAmounts: new Array(settings.items.length).fill(0),
        animationFrameId: null,
        lastAnimationTime: 0,

        // Menu navigation
        menuStack: [settings.items],
        currentItems: settings.items,
        keyMap: buildKeyMap(settings.items, settings.sliceKeys),

        // Constants
        // Start at noon (-π/2), optionally offset by half a slice to center first slice at noon
        startOffset: -Math.PI / 2 - (settings.pointingNoon ? (Math.PI / settings.items.length) : 0),
        iconRanges,
    };

    return state;
}

/**
 * Get the current global state.
 * Throws if state hasn't been initialized.
 *
 * @returns The global state object
 * @throws Error if called before initializeState()
 */
export function getState(): PieMenuState {
    if (!state) {
        throw new Error('State not initialized. Call initializeState first.');
    }
    return state;
}

/**
 * Build a key-to-index mapping for keyboard navigation.
 * Maps both custom item keys and configured slice keys (1-0) to indices.
 * Also maps numpad and digit key variants for digits.
 *
 * @param itemList - List of menu items
 * @param sliceKeys - Optional array of slice key strings (defaults to settings)
 * @returns Map from key string to item index
 */
export function buildKeyMap(itemList: PieMenuItem[], sliceKeys?: string[]): Map<string, number> {
    const map = new Map<string, number>();

    // Get slice keys from settings if not passed explicitly
    const keys = sliceKeys ?? state?.settings.sliceKeys ?? ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

    itemList.forEach((item, index) => {
        // Custom item key takes precedence
        if (item.key) {
            map.set(item.key.toLowerCase(), index);
        }

        // Add configured slice key for this position
        if (index < keys.length && keys[index]) {
            const key = keys[index].toLowerCase();
            map.set(key, index);

            // Also map numpad version if it's a digit
            if (/^\d$/.test(key)) {
                map.set('numpad' + key, index);
                map.set('digit' + key, index);
            }
        }
    });
    return map;
}

/**
 * Build the path (array of indices) to an item in the current menu stack.
 * Used for config file updates when editing items in nested menus.
 *
 * @param itemIndex - Index of item in current menu (-1 for parent path only)
 * @returns Array of indices from root to the item
 */
export function buildMenuPath(itemIndex: number): number[] {
    const s = getState();
    const menuPath: number[] = [];

    for (let i = 0; i < s.menuStack.length - 1; i++) {
        const parentItems = s.menuStack[i];
        const childItems = s.menuStack[i + 1];
        for (let j = 0; j < parentItems.length; j++) {
            if (parentItems[j].items === childItems) {
                menuPath.push(j);
                break;
            }
        }
    }

    if (itemIndex >= 0) {
        menuPath.push(itemIndex);
    }

    return menuPath;
}

/**
 * Check if a menu item has children (is a sub-menu parent).
 *
 * @param item - Menu item to check
 * @returns true if item has a non-empty items array
 */
export function hasChildren(item: PieMenuItem): boolean {
    return item.items !== undefined && Array.isArray(item.items) && item.items.length > 0;
}

/**
 * Reset highlight and extension animation arrays for current menu.
 * Called when navigating between menus to clear previous animation state.
 */
export function resetAnimationArrays(): void {
    const s = getState();
    s.highlightAmounts.fill(0);
    s.highlightAmounts.length = s.currentItems.length;
    s.extensionAmounts.fill(0);
    s.extensionAmounts.length = s.currentItems.length;
    for (let i = 0; i < s.currentItems.length; i++) {
        s.highlightAmounts[i] = 0;
        s.extensionAmounts[i] = 0;
    }
}
