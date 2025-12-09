/**
 * Build script for the webview TypeScript and CSS bundles
 * Uses esbuild to compile and bundle all webview scripts and styles
 */

const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'webview', 'scripts');
const stylesDir = path.join(__dirname, 'webview', 'styles');
const outDir = path.join(__dirname, '..', 'out', 'webview');
const outFile = path.join(outDir, 'bundle.js');
const outCssFile = path.join(outDir, 'bundle.css');

async function build() {
    // Ensure output directory exists
    if (!fs.existsSync(outDir)) {
        fs.mkdirSync(outDir, { recursive: true });
    }

    try {
        // Build JavaScript bundle
        await esbuild.build({
            entryPoints: [path.join(srcDir, 'main.ts')],
            bundle: true,
            minify: process.env.NODE_ENV === 'production',
            sourcemap: false,
            target: ['es2020'],
            format: 'iife',
            outfile: outFile,
            external: [],
            define: {
                '__PIE_MENU_SETTINGS__': 'window.__PIE_MENU_SETTINGS__'
            },
            logLevel: 'info',
        });

        console.log('Webview JS bundle built successfully:', outFile);

        // Build CSS bundle
        await esbuild.build({
            entryPoints: [path.join(stylesDir, 'index.css')],
            bundle: true,
            minify: process.env.NODE_ENV === 'production',
            outfile: outCssFile,
            logLevel: 'info',
        });

        console.log('Webview CSS bundle built successfully:', outCssFile);

        // Generate JS exports for both bundles
        const bundleContent = fs.readFileSync(outFile, 'utf-8');
        const cssContent = fs.readFileSync(outCssFile, 'utf-8');
        const exportFile = path.join(outDir, 'bundleString.js');

        fs.writeFileSync(exportFile, `"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.webviewBundleScript = void 0;
exports.webviewBundleStyles = void 0;
exports.webviewBundleScript = ${JSON.stringify(bundleContent)};
exports.webviewBundleStyles = ${JSON.stringify(cssContent)};
`);

        console.log('Bundle string exports generated:', exportFile);

    } catch (error) {
        console.error('Build failed:', error);
        process.exit(1);
    }
}

build();
