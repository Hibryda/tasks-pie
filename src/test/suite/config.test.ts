/**
 * @fileoverview Unit tests for config.ts functions.
 *
 * Tests variable substitution and other pure functions that don't
 * require the VS Code API.
 *
 * @module test/suite/config.test
 */

import * as assert from 'assert';
import { substituteVariables, substituteVariablesInValue } from '../../config';
import { FileContext } from '../../types';

suite('Config Module', () => {
    suite('substituteVariables', () => {
        const mockContext: FileContext = {
            file: '/workspace/src/app.ts',
            fileBasename: 'app.ts',
            fileBasenameNoExtension: 'app',
            fileDirname: '/workspace/src',
            fileExtname: '.ts',
            relativeFile: 'src/app.ts',
            workspaceFolder: '/workspace',
            lineNumber: 42,
            selectedText: 'myFunction',
        };

        test('should substitute ${file}', () => {
            const result = substituteVariables('echo ${file}', mockContext);
            assert.strictEqual(result, 'echo /workspace/src/app.ts');
        });

        test('should substitute ${fileBasename}', () => {
            const result = substituteVariables('Running ${fileBasename}', mockContext);
            assert.strictEqual(result, 'Running app.ts');
        });

        test('should substitute ${fileBasenameNoExtension}', () => {
            const result = substituteVariables('compile-${fileBasenameNoExtension}', mockContext);
            assert.strictEqual(result, 'compile-app');
        });

        test('should substitute ${fileDirname}', () => {
            const result = substituteVariables('cd ${fileDirname}', mockContext);
            assert.strictEqual(result, 'cd /workspace/src');
        });

        test('should substitute ${fileExtname}', () => {
            const result = substituteVariables('Extension: ${fileExtname}', mockContext);
            assert.strictEqual(result, 'Extension: .ts');
        });

        test('should substitute ${relativeFile}', () => {
            const result = substituteVariables('Path: ${relativeFile}', mockContext);
            assert.strictEqual(result, 'Path: src/app.ts');
        });

        test('should substitute ${workspaceFolder}', () => {
            const result = substituteVariables('cd ${workspaceFolder}', mockContext);
            assert.strictEqual(result, 'cd /workspace');
        });

        test('should substitute ${lineNumber}', () => {
            const result = substituteVariables('goto ${lineNumber}', mockContext);
            assert.strictEqual(result, 'goto 42');
        });

        test('should substitute ${selectedText}', () => {
            const result = substituteVariables('search ${selectedText}', mockContext);
            assert.strictEqual(result, 'search myFunction');
        });

        test('should substitute multiple variables', () => {
            const result = substituteVariables(
                'node ${file} from ${workspaceFolder}',
                mockContext
            );
            assert.strictEqual(result, 'node /workspace/src/app.ts from /workspace');
        });

        test('should leave unknown variables unchanged', () => {
            const result = substituteVariables('${unknownVar} ${file}', mockContext);
            assert.strictEqual(result, '${unknownVar} /workspace/src/app.ts');
        });

        test('should handle null values as empty string', () => {
            const contextWithNulls: FileContext = {
                file: null,
                fileBasename: null,
                fileBasenameNoExtension: null,
                fileDirname: null,
                fileExtname: null,
                relativeFile: null,
                workspaceFolder: null,
                lineNumber: null,
                selectedText: null,
            };
            const result = substituteVariables('File: ${file}, Line: ${lineNumber}', contextWithNulls);
            assert.strictEqual(result, 'File: , Line: ');
        });

        test('should handle text without variables', () => {
            const result = substituteVariables('no variables here', mockContext);
            assert.strictEqual(result, 'no variables here');
        });

        test('should handle empty string', () => {
            const result = substituteVariables('', mockContext);
            assert.strictEqual(result, '');
        });

        test('should handle selected text with special characters', () => {
            const contextWithSpecialText: FileContext = {
                ...mockContext,
                selectedText: 'hello\nworld\ttab',
            };
            const result = substituteVariables('text: ${selectedText}', contextWithSpecialText);
            assert.strictEqual(result, 'text: hello\nworld\ttab');
        });

        test('should handle paths with spaces', () => {
            const contextWithSpaces: FileContext = {
                ...mockContext,
                file: '/my workspace/my file.ts',
                workspaceFolder: '/my workspace',
            };
            const result = substituteVariables('cd "${workspaceFolder}"', contextWithSpaces);
            assert.strictEqual(result, 'cd "/my workspace"');
        });
    });

    suite('substituteVariablesInValue', () => {
        const mockContext: FileContext = {
            file: '/workspace/src/app.ts',
            fileBasename: 'app.ts',
            fileBasenameNoExtension: 'app',
            fileDirname: '/workspace/src',
            fileExtname: '.ts',
            relativeFile: 'src/app.ts',
            workspaceFolder: '/workspace',
            lineNumber: 42,
            selectedText: 'searchTerm',
        };

        test('should substitute in simple string', () => {
            const result = substituteVariablesInValue('${file}', mockContext);
            assert.strictEqual(result, '/workspace/src/app.ts');
        });

        test('should substitute in array of strings', () => {
            const result = substituteVariablesInValue(
                ['${file}', '${fileBasename}'],
                mockContext
            );
            assert.deepStrictEqual(result, ['/workspace/src/app.ts', 'app.ts']);
        });

        test('should substitute in object values', () => {
            const result = substituteVariablesInValue(
                { text: 'node ${file}\n', query: '${selectedText}' },
                mockContext
            );
            assert.deepStrictEqual(result, {
                text: 'node /workspace/src/app.ts\n',
                query: 'searchTerm',
            });
        });

        test('should substitute in nested objects', () => {
            const result = substituteVariablesInValue(
                {
                    outer: {
                        inner: '${workspaceFolder}',
                        deep: { value: '${lineNumber}' },
                    },
                },
                mockContext
            );
            assert.deepStrictEqual(result, {
                outer: {
                    inner: '/workspace',
                    deep: { value: '42' },
                },
            });
        });

        test('should substitute in array of objects', () => {
            const result = substituteVariablesInValue(
                [{ text: 'python ${file}\n' }],
                mockContext
            );
            assert.deepStrictEqual(result, [{ text: 'python /workspace/src/app.ts\n' }]);
        });

        test('should preserve non-string primitives', () => {
            const result = substituteVariablesInValue(
                { str: '${file}', num: 123, bool: true, nil: null },
                mockContext
            );
            assert.deepStrictEqual(result, {
                str: '/workspace/src/app.ts',
                num: 123,
                bool: true,
                nil: null,
            });
        });

        test('should handle mixed arrays', () => {
            const result = substituteVariablesInValue(
                ['${file}', 42, true, { key: '${selectedText}' }],
                mockContext
            );
            assert.deepStrictEqual(result, [
                '/workspace/src/app.ts',
                42,
                true,
                { key: 'searchTerm' },
            ]);
        });

        test('should handle empty structures', () => {
            assert.deepStrictEqual(substituteVariablesInValue([], mockContext), []);
            assert.deepStrictEqual(substituteVariablesInValue({}, mockContext), {});
        });

        test('should handle undefined', () => {
            const result = substituteVariablesInValue(undefined, mockContext);
            assert.strictEqual(result, undefined);
        });

        test('should handle terminal sendSequence args pattern', () => {
            // This is the common pattern for terminal commands
            const args = [{ text: 'cargo add ${selectedText}\n' }];
            const result = substituteVariablesInValue(args, mockContext);
            assert.deepStrictEqual(result, [{ text: 'cargo add searchTerm\n' }]);
        });

        test('should handle findInFiles args pattern', () => {
            // This is the common pattern for search commands
            const args = [{ query: '${selectedText}' }];
            const result = substituteVariablesInValue(args, mockContext);
            assert.deepStrictEqual(result, [{ query: 'searchTerm' }]);
        });
    });
});
