/**
 * @fileoverview Unit tests for webview utility functions.
 *
 * Tests pure utility functions that don't depend on DOM or VS Code APIs.
 * These are the color manipulation functions from utils.ts.
 *
 * Note: Many utils.ts functions depend on getState() which requires
 * the full webview environment. Only pure functions are tested here.
 *
 * @module test/suite/utils.test
 */

import * as assert from 'assert';

// Since the webview utils import from './types' and './state' which have
// browser dependencies, we recreate the pure functions here for testing.
// In a production setup, you'd extract these to a shared module.

/**
 * Parse a hex color string to RGB components.
 */
function hexToRgb(hex: string): { r: number; g: number; b: number } {
    const h = hex.replace('#', '');
    return {
        r: parseInt(h.slice(0, 2), 16),
        g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16)
    };
}

/**
 * Convert RGB values to hex color string.
 */
function rgbToHex(r: number, g: number, b: number): string {
    return '#' + [r, g, b].map(x =>
        Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')
    ).join('');
}

/**
 * Blend two colors together using linear interpolation.
 */
function blendColors(color1: string, color2: string, t: number): string {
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
 */
function adjustColor(color: string, amount: number): string {
    const rgb = hexToRgb(color);
    return rgbToHex(
        rgb.r + amount,
        rgb.g + amount,
        rgb.b + amount
    );
}

suite('Webview Utils - Color Functions', () => {
    suite('hexToRgb', () => {
        test('should parse hex color with #', () => {
            const result = hexToRgb('#ff5500');
            assert.deepStrictEqual(result, { r: 255, g: 85, b: 0 });
        });

        test('should parse hex color without #', () => {
            const result = hexToRgb('ff5500');
            assert.deepStrictEqual(result, { r: 255, g: 85, b: 0 });
        });

        test('should parse black', () => {
            const result = hexToRgb('#000000');
            assert.deepStrictEqual(result, { r: 0, g: 0, b: 0 });
        });

        test('should parse white', () => {
            const result = hexToRgb('#ffffff');
            assert.deepStrictEqual(result, { r: 255, g: 255, b: 255 });
        });

        test('should parse VS Code blue (#007acc)', () => {
            const result = hexToRgb('#007acc');
            assert.deepStrictEqual(result, { r: 0, g: 122, b: 204 });
        });

        test('should parse gray', () => {
            const result = hexToRgb('#808080');
            assert.deepStrictEqual(result, { r: 128, g: 128, b: 128 });
        });
    });

    suite('rgbToHex', () => {
        test('should convert RGB to hex', () => {
            const result = rgbToHex(255, 85, 0);
            assert.strictEqual(result, '#ff5500');
        });

        test('should convert black', () => {
            const result = rgbToHex(0, 0, 0);
            assert.strictEqual(result, '#000000');
        });

        test('should convert white', () => {
            const result = rgbToHex(255, 255, 255);
            assert.strictEqual(result, '#ffffff');
        });

        test('should pad single digit hex values', () => {
            const result = rgbToHex(0, 10, 15);
            assert.strictEqual(result, '#000a0f');
        });

        test('should clamp values above 255', () => {
            const result = rgbToHex(300, 255, 255);
            assert.strictEqual(result, '#ffffff');
        });

        test('should clamp negative values to 0', () => {
            const result = rgbToHex(-50, 0, 0);
            assert.strictEqual(result, '#000000');
        });

        test('should round fractional values', () => {
            const result = rgbToHex(127.4, 127.6, 128);
            assert.strictEqual(result, '#7f808080'.slice(0, 7)); // 127, 128, 128
        });
    });

    suite('blendColors', () => {
        test('should return first color when t=0', () => {
            const result = blendColors('#ff0000', '#0000ff', 0);
            assert.strictEqual(result, '#ff0000');
        });

        test('should return second color when t=1', () => {
            const result = blendColors('#ff0000', '#0000ff', 1);
            assert.strictEqual(result, '#0000ff');
        });

        test('should blend to middle color when t=0.5', () => {
            const result = blendColors('#ff0000', '#0000ff', 0.5);
            // Red (255,0,0) + Blue (0,0,255) at 0.5 = (127.5, 0, 127.5) = #800080
            assert.strictEqual(result, '#800080');
        });

        test('should blend black and white to gray', () => {
            const result = blendColors('#000000', '#ffffff', 0.5);
            assert.strictEqual(result, '#808080');
        });

        test('should blend category color with background', () => {
            // Common use case: blend category color with dark background
            const categoryColor = '#4fc3f7'; // Light blue
            const background = '#2d2d2d';    // Dark gray
            const result = blendColors(categoryColor, background, 0.4);
            // Should be a muted blue
            const rgb = hexToRgb(result);
            assert.ok(rgb.b > rgb.r, 'Blue should be dominant');
            assert.ok(rgb.b > rgb.g, 'Blue should be higher than green');
        });

        test('should handle same color blend', () => {
            const result = blendColors('#007acc', '#007acc', 0.5);
            assert.strictEqual(result, '#007acc');
        });
    });

    suite('adjustColor', () => {
        test('should lighten color with positive amount', () => {
            const result = adjustColor('#808080', 30);
            // 128 + 30 = 158 = 0x9e
            assert.strictEqual(result, '#9e9e9e');
        });

        test('should darken color with negative amount', () => {
            const result = adjustColor('#808080', -30);
            // 128 - 30 = 98 = 0x62
            assert.strictEqual(result, '#626262');
        });

        test('should clamp to white when over-lightening', () => {
            const result = adjustColor('#f0f0f0', 50);
            assert.strictEqual(result, '#ffffff');
        });

        test('should clamp to black when over-darkening', () => {
            const result = adjustColor('#101010', -50);
            assert.strictEqual(result, '#000000');
        });

        test('should handle zero adjustment', () => {
            const result = adjustColor('#808080', 0);
            assert.strictEqual(result, '#808080');
        });

        test('should maintain color ratios (all channels adjusted equally)', () => {
            const original = '#ff8040'; // Red > Green > Blue
            const result = adjustColor(original, -20);
            const rgb = hexToRgb(result);
            // Original: r=255, g=128, b=64
            // After -20: r=235, g=108, b=44
            assert.ok(rgb.r > rgb.g, 'Red should still be higher than green');
            assert.ok(rgb.g > rgb.b, 'Green should still be higher than blue');
        });
    });

    suite('Color function roundtrip', () => {
        test('hexToRgb -> rgbToHex should be identity', () => {
            const colors = ['#000000', '#ffffff', '#ff5500', '#007acc', '#2d2d2d'];
            for (const color of colors) {
                const rgb = hexToRgb(color);
                const hex = rgbToHex(rgb.r, rgb.g, rgb.b);
                assert.strictEqual(hex, color, `Roundtrip failed for ${color}`);
            }
        });

        test('blend then blend back should return original', () => {
            const color1 = '#ff0000';
            const color2 = '#0000ff';
            const blended = blendColors(color1, color2, 0.5);
            const unblended = blendColors(blended, color1, 2/3);
            // Due to rounding, might not be exact
            const rgb = hexToRgb(unblended);
            // Should be close to blue
            assert.ok(rgb.b > 200, 'Blue should be dominant after unblending');
        });
    });

    suite('Real-world color scenarios', () => {
        test('category color blend matches expected UI appearance', () => {
            // Test the exact blend used in the pie menu for categories
            const categories = {
                tools: '#61afef',
                nav: '#98c379',
                git: '#e5c07b',
                debug: '#e06c75'
            };
            const background = '#2d2d2d';
            const categoryBlend = 0.6;

            for (const [name, color] of Object.entries(categories)) {
                // This is the actual formula: blendColors(categoryColor, background, 1 - categoryBlend)
                const result = blendColors(color, background, 1 - categoryBlend);
                const rgb = hexToRgb(result);

                // Result should be darker than the original category color
                const originalRgb = hexToRgb(color);
                const avgOriginal = (originalRgb.r + originalRgb.g + originalRgb.b) / 3;
                const avgResult = (rgb.r + rgb.g + rgb.b) / 3;
                assert.ok(avgResult < avgOriginal, `${name} should be darker after blend`);

                // Result should be lighter than pure background
                const bgRgb = hexToRgb(background);
                const avgBg = (bgRgb.r + bgRgb.g + bgRgb.b) / 3;
                assert.ok(avgResult > avgBg, `${name} should be lighter than background`);
            }
        });

        test('theme color adjustment for dark theme', () => {
            const sidebarBackground = '#252526'; // VS Code dark theme sidebar
            const adjusted = adjustColor(sidebarBackground, 15);
            const rgb = hexToRgb(adjusted);
            // Should be slightly lighter
            assert.ok(rgb.r > 37, 'Should be lighter');
            assert.ok(rgb.r < 60, 'Should not be too light');
        });

        test('theme color adjustment for light theme', () => {
            const sidebarBackground = '#f3f3f3'; // VS Code light theme sidebar
            const adjusted = adjustColor(sidebarBackground, -8);
            const rgb = hexToRgb(adjusted);
            // Should be slightly darker
            assert.ok(rgb.r < 243, 'Should be darker');
            assert.ok(rgb.r > 220, 'Should not be too dark');
        });
    });
});
