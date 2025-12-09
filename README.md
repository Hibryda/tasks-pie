# Tasks Pie Menu

A radial pie menu for executing tasks and commands in VS Code.

![VS Code Version](https://img.shields.io/badge/VS%20Code-1.85.0+-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## Why?

Not everyone needs quick visual access to frequently used commands—but I did.

While working with Kubernetes clusters running various daemons and frontends consuming their outputs, I found it time-consuming to repeatedly run VS Code tasks that start, stop, or refresh different components. Sure, there are other solutions: keybindings, status bar extensions, and the like. None of them fully worked for me.

At the same time, I've always found the pie menus in Blender incredibly useful. They enable fast selection while providing a visual cue to help decide which action to take.

There was no such extension for VS Code, so I built one. It's now capable of far more than just task selection and comes packed with features. Enjoy.

![Tasks Pie Menu in action](assets/tasks-pie-gif.gif)

## Features

- **Radial Pie Menu**: Circular menu that appears at the center of your editor
- **Task & Command Execution**: Run VS Code tasks, commands, or shell scripts with a single click or keystroke
- **Nested Submenus**: Organize items into categories with unlimited nesting depth
- **Keyboard Navigation**: Quick access via number keys (1-0), arrow keys, or custom key bindings
- **Preview Mode**: Hold a modifier key to preview items without executing
- **In-Menu Editing**: Right-click to add, edit, or remove items directly from the menu
- **Icon Picker**: Browse and select from Nerd Font icons
- **Category Colors**: Visual grouping with customizable category colors
- **Animations**: Hover effects, slice extensions, and transition animations
- **Theme Integration**: Adapts to your VS Code theme (light/dark)
- **Live Configuration**: Changes to config files are applied instantly without reload
- **Templates**: Quick-start templates for General, Node.js, Python, and Rust projects

## Installation

1. Install from the VS Code Marketplace (coming soon)
2. Or install manually:
   ```bash
   # Clone the repository
   git clone https://github.com/Hibryda/tasks-pie.git
   cd tasks-pie

   # Install dependencies
   npm install

   # Compile
   npm run compile

   # Package (requires vsce)
   npx vsce package

   # Install the .vsix file
   code --install-extension tasks-pie-menu-0.0.1.vsix
   ```

## Quick Start

1. Press `Ctrl+Shift+Space` to open the pie menu (or use the command palette: "Pie Menu: Show")
2. Click a slice or press its number key to execute
3. Right-click anywhere to add new items or edit existing ones
4. Create a configuration file with "Pie Menu: Create Configuration File"

> **Tip**: Customize the trigger keybinding via `Ctrl+K Ctrl+S` → search "Pie Menu: Show"

## Templates

The extension includes predefined templates to quickly set up your pie menu for common workflows. Templates are available via:

- **Empty Screen**: When no configuration exists, press `Modifier + Z` or right-click and select "Load Template"
- **Context Menu**: Right-click anywhere on the pie menu and select "Load Template"
- **Keyboard**: Press `Modifier + Z` (default: `Alt + Z`)

### Available Templates

| Template | Description |
|----------|-------------|
| **General** | Common VS Code commands for any project (terminal, explorer, search with ${selectedText}, git, debug, format, reveal in OS) |
| **Node.js** | Node.js/TypeScript development with npm commands and `node ${file}` runner |
| **Python** | Python development with `python ${file}` runner and `pip install ${selectedText}` |
| **Rust** | Rust development with Cargo terminal commands and `cargo add ${selectedText}` |

All templates use Hack Nerd Font icons, include variable substitution examples (${file}, ${selectedText}), and share a common Git submenu with commit, push, pull, sync, stage, unstage, discard, and branch commands.

> **Note**: Applying a template will replace your current configuration. A confirmation dialog will appear if you have existing items.

## Configuration

### Configuration File

The pie menu is configured via a `.vscode/pie-menu.json` file in your workspace. The configuration file is automatically created when you add your first item or apply a template.

```json
{
  "fontFamily": "Hack Nerd Font",
  "items": [
    {
      "name": "Build",
      "icon": "\uf085",
      "command": "task:npm: build",
      "tooltip": "Run npm build",
      "category": "dev"
    },
    {
      "name": "Test",
      "icon": "\uf0c3",
      "command": "workbench.action.tasks.test",
      "category": "dev"
    },
    {
      "name": "Git",
      "icon": "\uf1d3",
      "tooltip": "Git commands",
      "category": "git",
      "items": [
        { "name": "Commit", "icon": "\uf417", "command": "git.commit" },
        { "name": "Push", "icon": "\uf40a", "command": "git.push" }
      ]
    }
  ],
  "colors": {
    "categories": {
      "dev": "#4fc3f7",
      "git": "#ff8a65"
    }
  }
}
```

### Item Properties

| Property | Required | Description |
|----------|----------|-------------|
| `name` | Yes | Display name for the menu item |
| `command` | No* | VS Code command or `task:taskName` for tasks |
| `args` | No | Arguments array to pass to the command (supports variable substitution) |
| `icon` | No | Unicode icon character (Nerd Fonts recommended) |
| `tooltip` | No | Tooltip shown on hover |
| `category` | No | Category for grouping and coloring |
| `items` | No* | Child items for nested sub-menu |

*Either `command` or `items` is required (mutually exclusive).

### Command Types

**VS Code Command** - Execute any VS Code command:
```json
{ "name": "Toggle Sidebar", "command": "workbench.action.toggleSidebarVisibility" }
```

**Task** - Run a VS Code task by name (prefix with `task:`):
```json
{ "name": "Build", "command": "task:npm: build" }
```

**Submenu** - Create nested menus with the `items` array:
```json
{
  "name": "Docker",
  "icon": "\uf308",
  "items": [
    { "name": "Build", "icon": "\uf085", "command": "task:docker build" },
    { "name": "Run", "icon": "\uf04b", "command": "task:docker run" }
  ]
}
```

### Categories

Define category colors that blend with slice backgrounds:
```json
{
  "colors": {
    "categories": {
      "build": "#4caf50",
      "test": "#2196f3",
      "git": "#ff9800",
      "docker": "#03a9f4"
    }
  }
}
```

Category colors are applied to consecutive items of the same category, creating visual groupings.

### Variable Substitution

Commands and arguments support VS Code-style variables that are replaced with values from the active editor when the pie menu was opened:

| Variable | Description |
|----------|-------------|
| `${file}` | Full path to the current file |
| `${fileBasename}` | Filename with extension (e.g., `app.ts`) |
| `${fileBasenameNoExtension}` | Filename without extension (e.g., `app`) |
| `${fileDirname}` | Directory containing the file |
| `${fileExtname}` | File extension including dot (e.g., `.ts`) |
| `${relativeFile}` | File path relative to workspace |
| `${workspaceFolder}` | Workspace root path |
| `${lineNumber}` | Current cursor line number (1-based) |
| `${selectedText}` | Currently selected text |

**Example: Run current file in terminal**
```json
{
  "name": "Run File",
  "icon": "\uf04b",
  "command": "workbench.action.terminal.sendSequence",
  "args": [{ "text": "node ${file}\n" }]
}
```

**Example: Open file's directory**
```json
{
  "name": "Open Folder",
  "icon": "\uf07b",
  "command": "revealFileInOS",
  "args": ["${fileDirname}"]
}
```

**Example: Search for selected text**
```json
{
  "name": "Search",
  "icon": "\uf002",
  "command": "workbench.action.findInFiles",
  "args": [{ "query": "${selectedText}" }]
}
```

**Example: Task with file variable**
```json
{
  "name": "Compile",
  "icon": "\uf085",
  "command": "task:compile-${fileBasenameNoExtension}"
}
```

Variables with null values (e.g., no file open) are replaced with empty strings.

## VS Code Settings

Customize the appearance and behavior in VS Code settings (`Ctrl+,`):

| Setting | Default | Description |
|---------|---------|-------------|
| `tasksPieMenu.backgroundOpacity` | `1` | Background opacity (0.5-1.0) |
| `tasksPieMenu.size` | `0.5` | Size as fraction of viewport (0.3-0.9) |
| `tasksPieMenu.radiusRatio` | `2` | Outer/inner radius ratio (1.5-4) |
| `tasksPieMenu.fontFamily` | `Hack Nerd Font` | Font for icons (Nerd Fonts recommended) |
| `tasksPieMenu.fontSize` | `null` | Icon font size in rem (auto if null) |
| `tasksPieMenu.separatorWidth` | `0.2` | Separator line width in rem |
| `tasksPieMenu.sliceExtension` | `0` | Hover extension amount (0-0.2) |
| `tasksPieMenu.previewModifier` | `alt` | Modifier key for preview mode |
| `tasksPieMenu.pointingNoon` | `false` | Center first slice at top |
| `tasksPieMenu.colors.background` | `#2d2d2d` | Default slice background |
| `tasksPieMenu.colors.hover` | `#007acc` | Hover highlight color |
| `tasksPieMenu.colors.text` | `#cccccc` | Icon/text color |
| `tasksPieMenu.colors.border` | `#3c3c3c` | Separator line color |
| `tasksPieMenu.colors.categoryBlend` | `0.6` | Category color blend (0-1) |
| `tasksPieMenu.transitions.hover` | `150` | Hover transition duration (ms) |
| `tasksPieMenu.transitions.sliceExtension` | `150` | Extension animation duration (ms) |
| `tasksPieMenu.shadows.pie` | `true` | Show pie menu shadow |
| `tasksPieMenu.shadows.icon` | `none` | Icon shadow: none/outer/inner |
| `tasksPieMenu.categoryLabels.show` | `true` | Show category labels |
| `tasksPieMenu.categoryLabels.fontSize` | `2.2` | Category label font size (rem) |
| `tasksPieMenu.keyLabels.show` | `false` | Show key labels on slices |
| `tasksPieMenu.keyLabels.fontSize` | `1.5` | Key label font size (rem) |
| `tasksPieMenu.sliceKeys` | `{slice1: "1", ...}` | Custom key bindings per slice |

## Keyboard Shortcuts

### Trigger Keybinding

The default keybinding to open the pie menu is `Ctrl+Shift+Space` (`Cmd+Shift+Space` on Mac). You can customize this to any key combination through VS Code's keybinding system:

1. Open **Keyboard Shortcuts** (`Ctrl+K Ctrl+S` or `Cmd+K Cmd+S` on Mac)
2. Search for "Pie Menu: Show"
3. Click the pencil icon and press your desired key combination
4. Or edit `keybindings.json` directly:
   ```json
   {
     "key": "ctrl+alt+j",
     "command": "tasksPieMenu.show"
   }
   ```

### In-Menu Keys

| Key | Action |
|-----|--------|
| `1-9, 0` | Select slice 1-10 (customizable via settings) |
| `Arrow Left/Right` | Navigate between slices |
| `Arrow Up/Down` | Jump to opposite slice |
| `Enter` | Execute selected slice |
| `Escape` | Deselect / Go back / Close |
| `Backspace` | Go back to parent menu |
| `Modifier + Number` | Preview without executing |
| `Modifier + A` | Add new item |
| `Modifier + Z` | Open template selector |

While in preview mode (holding modifier):
| Key | Action |
|-----|--------|
| `I` | Open icon picker for previewed item |
| `N` | Edit name/properties of previewed item |
| `M` | Remove (minus) previewed item |

## In-Menu Editing

Right-click on the pie menu to access editing options:

- **On a slice**: Edit, change icon, or remove the item
- **On empty space**: Add a new item at that position
- **On background**: Add a new item to the end
- **Load Template**: Apply a predefined template (with confirmation if items exist)

The edit dialog allows you to:
- Set name and icon (with validation - name is required)
- Enter VS Code command or select a task from a dropdown
- Add command arguments as a JSON array (with variable substitution support)
- Configure as a submenu container
- Assign a category for visual grouping
- Set a custom tooltip

## Icons

This extension works best with [Nerd Fonts](https://www.nerdfonts.com/) installed. Nerd Fonts provide thousands of icons from popular icon sets like:

- Font Awesome
- Devicons
- Octicons
- Weather Icons
- Material Design Icons
- And many more

The built-in icon picker helps you browse and select icons visually.

## Commands

| Command | Description |
|---------|-------------|
| `Pie Menu: Show` | Open the pie menu |
| `Pie Menu: Create Configuration File` | Generate a template pie-menu.json |
| `Pie Menu: Refresh` | Reload configuration from file |

## Architecture

The extension consists of:

- **Extension Host** (`src/extension.ts`): Manages lifecycle, commands, and file watching
- **Config Manager** (`src/ConfigManager.ts`): Handles loading and merging configurations
- **Templates** (`src/templates.ts`): Predefined pie menu configurations
- **Webview** (`src/webview/`): Canvas-based pie menu rendered in a webview panel
  - `render.ts`: Canvas drawing logic
  - `state.ts`: Centralized state management
  - `keyboard.ts` / `mouse.ts`: Input handling
  - `animation.ts`: Smooth transitions via requestAnimationFrame
  - `dialogs/`: Edit, confirm, icon picker, template, and context menu dialogs

## Development

```bash
# Install dependencies
npm install

# Compile TypeScript
npm run compile

# Watch mode
npm run watch

# Lint
npm run lint

# Generate documentation
npm run docs

# Serve documentation locally
npm run docs:serve
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) for details.

## Acknowledgments

- [Blender](https://www.blender.org/) for pioneering pie menus in creative software
- [radialMenu](https://github.com/victorqribeiro/radialMenu) by Victor Ribeiro for the implementation inspiration
- [Nerd Fonts](https://www.nerdfonts.com/) for the icon collection
- The VS Code team for the extension API
- [Claude](https://www.anthropic.com/claude) by Anthropic for making development less cumbersome
