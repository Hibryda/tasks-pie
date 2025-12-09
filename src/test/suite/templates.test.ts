/**
 * @fileoverview Unit tests for templates.ts.
 *
 * Tests template structure, validity, and helper functions.
 *
 * @module test/suite/templates.test
 */

import * as assert from 'assert';
import { templates, getTemplateById } from '../../templates';
import { PieMenuItem } from '../../types';

suite('Templates Module', () => {
    suite('templates array', () => {
        test('should have at least one template', () => {
            assert.ok(templates.length > 0, 'Expected at least one template');
        });

        test('should have General, Node.js, Python, and Rust templates', () => {
            const ids = templates.map(t => t.id);
            assert.ok(ids.includes('general'), 'Missing general template');
            assert.ok(ids.includes('node'), 'Missing node template');
            assert.ok(ids.includes('python'), 'Missing python template');
            assert.ok(ids.includes('rust'), 'Missing rust template');
        });

        test('each template should have required properties', () => {
            for (const template of templates) {
                assert.ok(template.id, `Template missing id`);
                assert.ok(template.name, `Template ${template.id} missing name`);
                assert.ok(template.description, `Template ${template.id} missing description`);
                assert.ok(template.config, `Template ${template.id} missing config`);
                assert.ok(template.config.items, `Template ${template.id} missing config.items`);
                assert.ok(Array.isArray(template.config.items), `Template ${template.id} items should be array`);
            }
        });

        test('each template should specify Hack Nerd Font', () => {
            for (const template of templates) {
                assert.strictEqual(
                    template.config.fontFamily,
                    'Hack Nerd Font',
                    `Template ${template.id} should use Hack Nerd Font`
                );
            }
        });

        test('each template should have category colors defined', () => {
            for (const template of templates) {
                assert.ok(
                    template.config.colors?.categories,
                    `Template ${template.id} should have category colors`
                );
                const categories = template.config.colors!.categories!;
                assert.ok(
                    Object.keys(categories).length > 0,
                    `Template ${template.id} should have at least one category color`
                );
            }
        });
    });

    suite('getTemplateById', () => {
        test('should return General template for "general"', () => {
            const template = getTemplateById('general');
            assert.ok(template, 'Expected to find general template');
            assert.strictEqual(template!.id, 'general');
            assert.strictEqual(template!.name, 'General');
        });

        test('should return Node.js template for "node"', () => {
            const template = getTemplateById('node');
            assert.ok(template, 'Expected to find node template');
            assert.strictEqual(template!.id, 'node');
            assert.strictEqual(template!.name, 'Node.js');
        });

        test('should return Python template for "python"', () => {
            const template = getTemplateById('python');
            assert.ok(template, 'Expected to find python template');
            assert.strictEqual(template!.id, 'python');
            assert.strictEqual(template!.name, 'Python');
        });

        test('should return Rust template for "rust"', () => {
            const template = getTemplateById('rust');
            assert.ok(template, 'Expected to find rust template');
            assert.strictEqual(template!.id, 'rust');
            assert.strictEqual(template!.name, 'Rust');
        });

        test('should return undefined for unknown id', () => {
            const template = getTemplateById('nonexistent');
            assert.strictEqual(template, undefined);
        });

        test('should return undefined for empty string', () => {
            const template = getTemplateById('');
            assert.strictEqual(template, undefined);
        });
    });

    suite('Template item validation', () => {
        /**
         * Recursively validate menu items in a template.
         * Each item must have a name and either command or items.
         */
        function validateItems(items: PieMenuItem[], path: string = ''): void {
            for (let i = 0; i < items.length; i++) {
                const item = items[i];
                const itemPath = path ? `${path}.items[${i}]` : `items[${i}]`;

                assert.ok(item.name, `${itemPath} must have a name`);
                assert.ok(
                    item.command || (item.items && item.items.length > 0),
                    `${itemPath} "${item.name}" must have either command or items`
                );

                // Validate nested items recursively
                if (item.items && item.items.length > 0) {
                    validateItems(item.items, `${itemPath} (${item.name})`);
                }
            }
        }

        test('all template items should be valid', () => {
            for (const template of templates) {
                validateItems(template.config.items);
            }
        });

        test('all templates should have Git submenu', () => {
            for (const template of templates) {
                const gitItem = template.config.items.find(item => item.name === 'Git');
                assert.ok(gitItem, `Template ${template.id} should have Git submenu`);
                assert.ok(gitItem!.items, `Git item in ${template.id} should have sub-items`);
                assert.ok(
                    gitItem!.items!.length >= 4,
                    `Git submenu in ${template.id} should have at least 4 items`
                );
            }
        });
    });

    suite('Template variable substitution examples', () => {
        test('General template should have search with ${selectedText}', () => {
            const template = getTemplateById('general')!;
            const searchItem = template.config.items.find(item => item.name === 'Search');
            assert.ok(searchItem, 'General template should have Search item');
            assert.ok(searchItem!.args, 'Search item should have args');
            const args = searchItem!.args as Array<{ query?: string }>;
            assert.ok(
                args.some(arg => arg.query === '${selectedText}'),
                'Search should use ${selectedText}'
            );
        });

        test('Node.js template should have run file with ${file}', () => {
            const template = getTemplateById('node')!;
            const runItem = template.config.items.find(item => item.name === 'Run File');
            assert.ok(runItem, 'Node template should have Run File item');
            assert.ok(runItem!.args, 'Run File item should have args');
            const args = runItem!.args as Array<{ text?: string }>;
            assert.ok(
                args.some(arg => arg.text?.includes('${file}')),
                'Run File should use ${file}'
            );
        });

        test('Python template should have pip install with ${selectedText}', () => {
            const template = getTemplateById('python')!;
            const pythonSubmenu = template.config.items.find(item => item.name === 'Python');
            assert.ok(pythonSubmenu?.items, 'Python template should have Python submenu');
            const pipItem = pythonSubmenu!.items!.find(item => item.name === 'pip install');
            assert.ok(pipItem, 'Python submenu should have pip install');
            assert.ok(pipItem!.args, 'pip install should have args');
            const args = pipItem!.args as Array<{ text?: string }>;
            assert.ok(
                args.some(arg => arg.text?.includes('${selectedText}')),
                'pip install should use ${selectedText}'
            );
        });

        test('Rust template should have cargo add with ${selectedText}', () => {
            const template = getTemplateById('rust')!;
            const cargoAddItem = template.config.items.find(item => item.name === 'cargo add');
            assert.ok(cargoAddItem, 'Rust template should have cargo add item');
            assert.ok(cargoAddItem!.args, 'cargo add should have args');
            const args = cargoAddItem!.args as Array<{ text?: string }>;
            assert.ok(
                args.some(arg => arg.text?.includes('${selectedText}')),
                'cargo add should use ${selectedText}'
            );
        });
    });

    suite('Template icons', () => {
        /**
         * Check if a string contains a Nerd Font icon (unicode character).
         * Nerd Font icons are typically in the Private Use Area (U+E000-U+F8FF).
         */
        function hasNerdFontIcon(icon: string | undefined): boolean {
            if (!icon) return false;
            const code = icon.charCodeAt(0);
            // Nerd Font icons are in various unicode ranges
            return (
                (code >= 0xE000 && code <= 0xF8FF) || // Private Use Area
                (code >= 0xF0000 && code <= 0xFFFFD) || // Supplementary Private Use Area-A
                (code >= 0x100000 && code <= 0x10FFFD) // Supplementary Private Use Area-B
            );
        }

        /**
         * Recursively count items with icons.
         */
        function countItemsWithIcons(items: PieMenuItem[]): { total: number; withIcon: number } {
            let total = 0;
            let withIcon = 0;

            for (const item of items) {
                total++;
                if (hasNerdFontIcon(item.icon)) {
                    withIcon++;
                }
                if (item.items) {
                    const nested = countItemsWithIcons(item.items);
                    total += nested.total;
                    withIcon += nested.withIcon;
                }
            }

            return { total, withIcon };
        }

        test('all template items should have Nerd Font icons', () => {
            for (const template of templates) {
                const { total, withIcon } = countItemsWithIcons(template.config.items);
                assert.strictEqual(
                    withIcon,
                    total,
                    `Template ${template.id}: ${total - withIcon} items missing icons`
                );
            }
        });
    });

    suite('Template categories', () => {
        /**
         * Get all unique categories used in items.
         */
        function getUsedCategories(items: PieMenuItem[]): Set<string> {
            const categories = new Set<string>();
            for (const item of items) {
                if (item.category) {
                    categories.add(item.category);
                }
                if (item.items) {
                    const nested = getUsedCategories(item.items);
                    nested.forEach(c => categories.add(c));
                }
            }
            return categories;
        }

        test('all used categories should have colors defined', () => {
            for (const template of templates) {
                const usedCategories = getUsedCategories(template.config.items);
                const definedColors = template.config.colors?.categories || {};

                for (const category of usedCategories) {
                    assert.ok(
                        category in definedColors,
                        `Template ${template.id}: category "${category}" used but no color defined`
                    );
                }
            }
        });

        test('all templates should have common categories', () => {
            const commonCategories = ['git', 'debug'];
            for (const template of templates) {
                const definedColors = template.config.colors?.categories || {};
                for (const category of commonCategories) {
                    assert.ok(
                        category in definedColors,
                        `Template ${template.id}: should have "${category}" category color`
                    );
                }
            }
        });
    });
});
