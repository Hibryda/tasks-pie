/**
 * @fileoverview Predefined pie menu templates.
 *
 * Contains ready-to-use configurations for common development scenarios.
 * Templates include icons from Hack Nerd Font and cover general use,
 * Node.js, Python, and Rust development workflows.
 *
 * All templates include:
 * - Common Git submenu with commit, push, pull, sync, stage, unstage, discard, and branch commands
 * - Category-based color coding for visual grouping
 * - Variable substitution examples (e.g., ${file}, ${selectedText}) in command args
 * - Terminal commands using workbench.action.terminal.sendSequence
 *
 * @module templates
 */

import { PieMenuConfig, PieMenuItem } from './types';

/**
 * Template metadata for display in UI
 */
export interface Template {
    id: string;
    name: string;
    description: string;
    config: PieMenuConfig;
}

/**
 * Common Git commands submenu used across templates
 */
const gitSubmenu: PieMenuItem = {
    name: 'Git',
    icon: '\uf1d3', // nf-fa-git
    tooltip: 'Git commands',
    category: 'git',
    items: [
        { name: 'Commit', icon: '\uf417', command: 'git.commit', tooltip: 'Commit staged changes' }, // nf-oct-git_commit
        { name: 'Push', icon: '\uf40a', command: 'git.push', tooltip: 'Push to remote' }, // nf-oct-cloud_upload
        { name: 'Pull', icon: '\uf409', command: 'git.pull', tooltip: 'Pull from remote' }, // nf-oct-cloud_download
        { name: 'Sync', icon: '\uf46a', command: 'git.sync', tooltip: 'Sync (pull & push)' }, // nf-oct-sync
        { name: 'Stage All', icon: '\uf067', command: 'git.stageAll', tooltip: 'Stage all changes' }, // nf-fa-plus
        { name: 'Unstage All', icon: '\uf068', command: 'git.unstageAll', tooltip: 'Unstage all' }, // nf-fa-minus
        { name: 'Discard All', icon: '\uf1f8', command: 'git.cleanAll', tooltip: 'Discard all changes' }, // nf-fa-trash
        { name: 'Branch', icon: '\ue725', command: 'git.branch', tooltip: 'Create branch' }, // nf-dev-git_branch
    ]
};

/**
 * General template - common VS Code commands for any project
 */
const generalTemplate: Template = {
    id: 'general',
    name: 'General',
    description: 'Common VS Code commands for any project',
    config: {
        fontFamily: 'Hack Nerd Font',
        items: [
            { name: 'Terminal', icon: '\uf120', command: 'workbench.action.terminal.toggleTerminal', tooltip: 'Toggle terminal', category: 'tools' }, // nf-fa-terminal
            { name: 'Explorer', icon: '\uf07c', command: 'workbench.view.explorer', tooltip: 'Show explorer', category: 'nav' }, // nf-fa-folder_open
            { name: 'Search', icon: '\uf002', command: 'workbench.action.findInFiles', args: [{ query: '${selectedText}' }], tooltip: 'Search selected text in files', category: 'nav' }, // nf-fa-search
            gitSubmenu,
            { name: 'Debug', icon: '\uf188', command: 'workbench.action.debug.start', tooltip: 'Start debugging', category: 'debug' }, // nf-fa-bug
            { name: 'Problems', icon: '\uf071', command: 'workbench.actions.view.problems', tooltip: 'Show problems', category: 'debug' }, // nf-fa-warning
            { name: 'Format', icon: '\uf121', command: 'editor.action.formatDocument', tooltip: 'Format document', category: 'tools' }, // nf-fa-code
            { name: 'Reveal', icon: '\uf07b', command: 'revealFileInOS', tooltip: 'Reveal file in OS', category: 'nav' }, // nf-fa-folder
            { name: 'Commands', icon: '\uf0a0', command: 'workbench.action.showCommands', tooltip: 'Command palette', category: 'nav' }, // nf-fa-hdd_o
        ],
        colors: {
            categories: {
                'tools': '#61afef',
                'nav': '#98c379',
                'git': '#e5c07b',
                'debug': '#e06c75'
            }
        }
    }
};

/**
 * Node.js template - includes npm/yarn commands and JS/TS tooling
 */
const nodeTemplate: Template = {
    id: 'node',
    name: 'Node.js',
    description: 'Node.js/TypeScript development with npm commands',
    config: {
        fontFamily: 'Hack Nerd Font',
        items: [
            { name: 'Terminal', icon: '\uf120', command: 'workbench.action.terminal.toggleTerminal', tooltip: 'Toggle terminal', category: 'tools' },
            {
                name: 'npm',
                icon: '\ue71e', // nf-dev-nodejs_small
                tooltip: 'npm commands',
                category: 'build',
                items: [
                    { name: 'Install', icon: '\uf019', command: 'task:npm: install', tooltip: 'npm install' }, // nf-fa-download
                    { name: 'Build', icon: '\uf085', command: 'task:npm: build', tooltip: 'npm run build' }, // nf-fa-cogs
                    { name: 'Dev', icon: '\uf04b', command: 'task:npm: dev', tooltip: 'npm run dev' }, // nf-fa-play
                    { name: 'Test', icon: '\uf0c3', command: 'task:npm: test', tooltip: 'npm test' }, // nf-fa-flask
                    { name: 'Lint', icon: '\uf00c', command: 'task:npm: lint', tooltip: 'npm run lint' }, // nf-fa-check
                    { name: 'Start', icon: '\uf04b', command: 'task:npm: start', tooltip: 'npm start' },
                ]
            },
            { name: 'Run File', icon: '\ue74e', command: 'workbench.action.terminal.sendSequence', args: [{ text: 'node ${file}\n' }], tooltip: 'Run current file with Node', category: 'build' }, // nf-dev-nodejs
            { name: 'Search', icon: '\uf002', command: 'workbench.action.findInFiles', args: [{ query: '${selectedText}' }], tooltip: 'Search selected text', category: 'nav' },
            gitSubmenu,
            { name: 'Debug', icon: '\uf188', command: 'workbench.action.debug.start', tooltip: 'Start debugging', category: 'debug' },
            { name: 'Problems', icon: '\uf071', command: 'workbench.actions.view.problems', tooltip: 'Show problems', category: 'debug' },
            { name: 'Format', icon: '\uf121', command: 'editor.action.formatDocument', tooltip: 'Format document', category: 'tools' },
            { name: 'Explorer', icon: '\uf07c', command: 'workbench.view.explorer', tooltip: 'Show explorer', category: 'nav' },
        ],
        colors: {
            categories: {
                'tools': '#61afef',
                'nav': '#98c379',
                'build': '#c678dd',
                'git': '#e5c07b',
                'debug': '#e06c75'
            }
        }
    }
};

/**
 * Python template - includes Python/pip commands and test runners
 */
const pythonTemplate: Template = {
    id: 'python',
    name: 'Python',
    description: 'Python development with pip and pytest',
    config: {
        fontFamily: 'Hack Nerd Font',
        items: [
            { name: 'Terminal', icon: '\uf120', command: 'workbench.action.terminal.toggleTerminal', tooltip: 'Toggle terminal', category: 'tools' },
            {
                name: 'Python',
                icon: '\ue73c', // nf-dev-python
                tooltip: 'Python commands',
                category: 'build',
                items: [
                    { name: 'Run File', icon: '\uf04b', command: 'python.execInTerminal', tooltip: 'Run Python file' },
                    { name: 'Run Tests', icon: '\uf0c3', command: 'python.runTests', tooltip: 'Run tests' },
                    { name: 'Debug File', icon: '\uf188', command: 'python.debugInTerminal', tooltip: 'Debug Python file' },
                    { name: 'REPL', icon: '\uf120', command: 'python.startREPL', tooltip: 'Start Python REPL' },
                    { name: 'Select Env', icon: '\ue235', command: 'python.setInterpreter', tooltip: 'Select interpreter' },
                    { name: 'pip install', icon: '\uf019', command: 'workbench.action.terminal.sendSequence', args: [{ text: 'pip install ${selectedText}\n' }], tooltip: 'pip install selected text' },
                ]
            },
            { name: 'Run', icon: '\uf04b', command: 'workbench.action.terminal.sendSequence', args: [{ text: 'python ${file}\n' }], tooltip: 'Run file with python', category: 'build' },
            { name: 'Search', icon: '\uf002', command: 'workbench.action.findInFiles', args: [{ query: '${selectedText}' }], tooltip: 'Search selected text', category: 'nav' },
            gitSubmenu,
            { name: 'Debug', icon: '\uf188', command: 'workbench.action.debug.start', tooltip: 'Start debugging', category: 'debug' },
            { name: 'Problems', icon: '\uf071', command: 'workbench.actions.view.problems', tooltip: 'Show problems', category: 'debug' },
            { name: 'Format', icon: '\uf121', command: 'editor.action.formatDocument', tooltip: 'Format document', category: 'tools' },
            { name: 'Explorer', icon: '\uf07c', command: 'workbench.view.explorer', tooltip: 'Show explorer', category: 'nav' },
        ],
        colors: {
            categories: {
                'tools': '#61afef',
                'nav': '#98c379',
                'build': '#3776ab',
                'git': '#e5c07b',
                'debug': '#e06c75'
            }
        }
    }
};

/**
 * Rust template - includes Cargo commands and rust-analyzer integration
 */
const rustTemplate: Template = {
    id: 'rust',
    name: 'Rust',
    description: 'Rust development with Cargo commands',
    config: {
        fontFamily: 'Hack Nerd Font',
        items: [
            { name: 'Terminal', icon: '\uf120', command: 'workbench.action.terminal.toggleTerminal', tooltip: 'Toggle terminal', category: 'tools' },
            {
                name: 'Cargo',
                icon: '\ue7a8', // nf-dev-rust
                tooltip: 'Cargo commands',
                category: 'build',
                items: [
                    { name: 'Build', icon: '\uf085', command: 'workbench.action.terminal.sendSequence', args: [{ text: 'cargo build\n' }], tooltip: 'cargo build' },
                    { name: 'Run', icon: '\uf04b', command: 'workbench.action.terminal.sendSequence', args: [{ text: 'cargo run\n' }], tooltip: 'cargo run' },
                    { name: 'Test', icon: '\uf0c3', command: 'workbench.action.terminal.sendSequence', args: [{ text: 'cargo test\n' }], tooltip: 'cargo test' },
                    { name: 'Check', icon: '\uf00c', command: 'workbench.action.terminal.sendSequence', args: [{ text: 'cargo check\n' }], tooltip: 'cargo check' },
                    { name: 'Clippy', icon: '\uf0eb', command: 'workbench.action.terminal.sendSequence', args: [{ text: 'cargo clippy\n' }], tooltip: 'cargo clippy' },
                    { name: 'Doc', icon: '\uf02d', command: 'rust-analyzer.openDocs', tooltip: 'Open docs for item' },
                    { name: 'Expand', icon: '\uf065', command: 'rust-analyzer.expandMacro', tooltip: 'Expand macro' },
                ]
            },
            { name: 'cargo add', icon: '\uf019', command: 'workbench.action.terminal.sendSequence', args: [{ text: 'cargo add ${selectedText}\n' }], tooltip: 'cargo add selected crate', category: 'build' },
            { name: 'Search', icon: '\uf002', command: 'workbench.action.findInFiles', args: [{ query: '${selectedText}' }], tooltip: 'Search selected text', category: 'nav' },
            gitSubmenu,
            { name: 'Debug', icon: '\uf188', command: 'workbench.action.debug.start', tooltip: 'Start debugging', category: 'debug' },
            { name: 'Problems', icon: '\uf071', command: 'workbench.actions.view.problems', tooltip: 'Show problems', category: 'debug' },
            { name: 'Format', icon: '\uf121', command: 'editor.action.formatDocument', tooltip: 'Format document', category: 'tools' },
            { name: 'Explorer', icon: '\uf07c', command: 'workbench.view.explorer', tooltip: 'Show explorer', category: 'nav' },
        ],
        colors: {
            categories: {
                'tools': '#61afef',
                'nav': '#98c379',
                'build': '#dea584',
                'git': '#e5c07b',
                'debug': '#e06c75'
            }
        }
    }
};

/**
 * All available templates
 */
export const templates: Template[] = [
    generalTemplate,
    nodeTemplate,
    pythonTemplate,
    rustTemplate
];

/**
 * Get a template by its ID
 */
export function getTemplateById(id: string): Template | undefined {
    return templates.find(t => t.id === id);
}
