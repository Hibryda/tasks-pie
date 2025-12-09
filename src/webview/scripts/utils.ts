/**
 * @fileoverview Utility functions for the pie menu webview.
 *
 * Contains helper functions for:
 * - Color manipulation (RGB/hex conversion, blending, brightness adjustment)
 * - Theme detection and color generation from VS Code CSS variables
 * - Category span calculation for label positioning
 * - Icon character generation for the icon picker
 * - Hit detection (which slice is under the cursor)
 * - Tooltip and center text updates
 *
 * @module webview/utils
 */

import type { RGB, ThemeColors, CategorySpan, IconEntry, PieMenuItem } from './types';
import { getState } from './state';

/**
 * Parse a hex color string to RGB components.
 *
 * @param hex - Hex color string with or without # prefix
 * @returns Object with r, g, b values (0-255)
 */
export function hexToRgb(hex: string): RGB {
    const h = hex.replace('#', '');
    return {
        r: parseInt(h.slice(0, 2), 16),
        g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16)
    };
}

/**
 * Convert RGB values to hex color string.
 * Clamps values to 0-255 range.
 *
 * @param r - Red component (0-255)
 * @param g - Green component (0-255)
 * @param b - Blue component (0-255)
 * @returns Hex color string like "#ff5500"
 */
export function rgbToHex(r: number, g: number, b: number): string {
    return '#' + [r, g, b].map(x =>
        Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')
    ).join('');
}

/**
 * Blend two colors together using linear interpolation.
 *
 * @param color1 - First hex color (t=0)
 * @param color2 - Second hex color (t=1)
 * @param t - Blend factor (0-1)
 * @returns Blended hex color string
 */
export function blendColors(color1: string, color2: string, t: number): string {
    const c1 = hexToRgb(color1);
    const c2 = hexToRgb(color2);
    return rgbToHex(
        c1.r * (1 - t) + c2.r * t,
        c1.g * (1 - t) + c2.g * t,
        c1.b * (1 - t) + c2.b * t
    );
}

/**
 * Adjust color brightness by adding amount to each RGB channel.
 * Positive amount lightens, negative darkens.
 */
export function adjustColor(color: string, amount: number): string {
    const rgb = hexToRgb(color);
    return rgbToHex(
        rgb.r + amount,
        rgb.g + amount,
        rgb.b + amount
    );
}

/**
 * Get the background color for a menu item based on its category.
 * Falls back to base background if item has no category or category has no color.
 *
 * @param item - The menu item
 * @returns Blended hex color for the item's background
 */
export function getItemColor(item: PieMenuItem): string {
    const s = getState();
    if (item.category && s.settings.colors.categories[item.category]) {
        const categoryColor = s.settings.colors.categories[item.category];
        return blendColors(categoryColor, s.settings.colors.background, 1 - s.settings.colors.categoryBlend);
    }
    return s.settings.colors.background;
}

/**
 * Extract theme-aware colors from VS Code CSS variables.
 * Adjusts colors based on light/dark theme for better contrast.
 * Falls back to settings colors if CSS variables are not available.
 *
 * @returns Object with baseColor, borderColor, and textColor
 */
export function getThemeColors(): ThemeColors {
    const s = getState();
    const computedStyle = getComputedStyle(document.documentElement);

    const vscodeEditorBackground = computedStyle.getPropertyValue('--vscode-editor-background').trim() || s.settings.colors.background;
    const vscodeEditorForeground = computedStyle.getPropertyValue('--vscode-editor-foreground').trim() || s.settings.colors.text;
    const vscodeSidebarBackground = computedStyle.getPropertyValue('--vscode-sideBar-background').trim() || s.settings.colors.background;
    const vscodePanelBorder = computedStyle.getPropertyValue('--vscode-panel-border').trim() || s.settings.colors.border;

    let adjustedBaseColor = vscodeSidebarBackground || vscodeEditorBackground;
    let adjustedBorderColor = vscodePanelBorder;
    const adjustedTextColor = vscodeEditorForeground;

    if (s.isLightTheme) {
        adjustedBaseColor = adjustColor(adjustedBaseColor, -8);
        adjustedBorderColor = adjustColor(adjustedBorderColor, -10);
    } else {
        adjustedBaseColor = adjustColor(adjustedBaseColor, 15);
        adjustedBorderColor = adjustColor(adjustedBorderColor, 20);
    }

    return {
        baseColor: adjustedBaseColor,
        borderColor: adjustedBorderColor,
        textColor: adjustedTextColor
    };
}

/**
 * Initialize theme colors and store in global state.
 * Should be called once during webview initialization.
 */
export function initializeThemeColors(): void {
    const s = getState();
    s.themeColors = getThemeColors();
}

/**
 * Find contiguous spans of items with the same category.
 * Used for positioning category labels around the pie.
 *
 * @returns Array of category spans with start/end indices
 */
export function findCategorySpans(): CategorySpan[] {
    const s = getState();
    const spans: CategorySpan[] = [];
    let currentCat: string | null = null;
    let startIndex = 0;

    for (let i = 0; i < s.currentItems.length; i++) {
        const category = s.currentItems[i].category || null;
        if (category !== currentCat) {
            if (currentCat !== null) {
                spans.push({
                    category: currentCat,
                    startIndex: startIndex,
                    endIndex: i - 1
                });
            }
            currentCat = category;
            startIndex = i;
        }
    }

    if (currentCat !== null) {
        spans.push({
            category: currentCat,
            startIndex: startIndex,
            endIndex: s.currentItems.length - 1
        });
    }

    return spans;
}

/**
 * Generate icon characters from the predefined Nerd Font ranges.
 * Limits each range to 500 characters to avoid performance issues.
 *
 * @returns Array of icon entries with char and unicode code point
 */
export function generateIconCharacters(): IconEntry[] {
    const s = getState();
    const chars: IconEntry[] = [];

    for (const range of s.iconRanges) {
        const end = Math.min(range.end, range.start + 500);
        for (let code = range.start; code <= end; code++) {
            chars.push({
                char: String.fromCodePoint(code),
                code: code
            });
        }
    }

    return chars;
}

/**
 * Check if the configured preview modifier key is pressed.
 * Preview mode shows item details without executing.
 *
 * @param e - Keyboard event to check
 * @returns true if the preview modifier is held
 */
export function isPreviewModifierPressed(e: KeyboardEvent): boolean {
    const s = getState();
    switch (s.settings.previewModifier) {
        case 'alt': return e.altKey;
        case 'ctrl': return e.ctrlKey;
        case 'shift': return e.shiftKey;
        case 'meta': return e.metaKey;
        default: return e.altKey;
    }
}

/**
 * Determine which pie slice is at the given canvas coordinates.
 *
 * @param x - X coordinate on canvas
 * @param y - Y coordinate on canvas
 * @returns Slice index (0-based), -1 if outside pie, -2 if in center (back button area)
 */
export function getSectorAtPosition(x: number, y: number): number {
    const s = getState();
    const dx = x - s.centerX;
    const dy = y - s.centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // Center click (for back navigation)
    if (distance < s.innerRadius) {
        return -2;
    }

    if (distance > s.outerRadius) {
        return -1;
    }

    const itemCount = s.currentItems.length;
    const anglePerItem = (Math.PI * 2) / itemCount;

    let angle = Math.atan2(dy, dx);
    angle -= s.startOffset;
    if (angle < 0) angle += Math.PI * 2;

    const index = Math.floor(angle / anglePerItem);
    return index >= 0 && index < itemCount ? index : -1;
}

/**
 * Update the floating tooltip position and content.
 * Shows tooltip near cursor, adjusting to stay within bounds.
 *
 * @param x - Cursor X position
 * @param y - Cursor Y position
 * @param item - Menu item to show tooltip for, or null to hide
 */
export function updateTooltip(x: number, y: number, item: PieMenuItem | null): void {
    const s = getState();

    if (item && (item.tooltip || item.name)) {
        s.tooltip.textContent = item.tooltip || item.name;
        s.tooltip.classList.add('visible');

        const rect = s.canvas.getBoundingClientRect();
        const tooltipRect = s.tooltip.getBoundingClientRect();

        let tooltipX = x + 15;
        let tooltipY = y + 15;

        if (tooltipX + tooltipRect.width > rect.width) {
            tooltipX = x - tooltipRect.width - 15;
        }
        if (tooltipY + tooltipRect.height > rect.height) {
            tooltipY = y - tooltipRect.height - 15;
        }

        s.tooltip.style.left = tooltipX + 'px';
        s.tooltip.style.top = tooltipY + 'px';
    } else {
        s.tooltip.classList.remove('visible');
    }
}

/**
 * Update the center label text (shows current item name).
 *
 * @param item - Menu item to show name for, or null to hide
 */
export function updateCenterText(item: PieMenuItem | null): void {
    const s = getState();

    if (item) {
        s.centerText.textContent = item.name;
        s.centerText.classList.add('visible');
    } else {
        s.centerText.classList.remove('visible');
    }
}
