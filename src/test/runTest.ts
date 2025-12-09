/**
 * @fileoverview Test runner entry point.
 *
 * Downloads and launches VS Code with the extension loaded,
 * then runs the test suite using Mocha.
 *
 * @module test/runTest
 */

import * as path from 'path';
import { runTests, downloadAndUnzipVSCode, resolveCliArgsFromVSCodeExecutablePath } from '@vscode/test-electron';

async function main() {
    try {
        // The folder containing the Extension Manifest package.json
        const extensionDevelopmentPath = path.resolve(__dirname, '../../');

        // The path to the extension test script
        const extensionTestsPath = path.resolve(__dirname, './suite/index');

        // Download VS Code and get the executable path
        const vscodeExecutablePath = await downloadAndUnzipVSCode();
        const [cliPath, ...args] = resolveCliArgsFromVSCodeExecutablePath(vscodeExecutablePath);

        // Download VS Code, unzip it and run the integration test
        await runTests({
            vscodeExecutablePath: cliPath,
            extensionDevelopmentPath,
            extensionTestsPath,
            launchArgs: [
                ...args,
                '--disable-gpu',
                '--disable-extensions'
            ]
        });
    } catch (err) {
        console.error('Failed to run tests:', err);
        process.exit(1);
    }
}

main();
