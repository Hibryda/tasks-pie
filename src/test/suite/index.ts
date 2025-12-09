/**
 * @fileoverview Mocha test runner configuration.
 *
 * Sets up Mocha to discover and run all test files in the suite directory.
 *
 * @module test/suite/index
 */

import * as path from 'path';
import Mocha from 'mocha';
import { glob } from 'glob';

export async function run(): Promise<void> {
    // Create the mocha test
    const mocha = new Mocha({
        ui: 'tdd',
        color: true,
        timeout: 10000,
        reporter: 'spec',
    });

    const testsRoot = path.resolve(__dirname, '.');

    // Find all test files
    const files = await glob('**/**.test.js', { cwd: testsRoot });

    console.log(`\nFound ${files.length} test file(s):`);
    files.forEach(f => console.log(`  - ${f}`));
    console.log('');

    // Add files to the test suite
    files.forEach((f: string) => mocha.addFile(path.resolve(testsRoot, f)));

    // Run the mocha test
    return new Promise((resolve, reject) => {
        mocha.run((failures: number) => {
            if (failures > 0) {
                reject(new Error(`${failures} tests failed.`));
            } else {
                resolve();
            }
        });
    });
}
