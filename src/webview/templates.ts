/**
 * HTML templates for the pie menu webview
 */

/**
 * Main container structure
 */
export function getBodyHtml(): string {
    return `
    <div id="container">
        <div id="pie-menu">
            <canvas id="canvas"></canvas>
            <div id="tooltip"></div>
            <div id="center-text"></div>
            <div id="category-labels"></div>
        </div>
        ${getIconPickerHtml()}
        ${getConfirmDialogHtml()}
        ${getEditDialogHtml()}
        ${getContextMenuHtml()}
        ${getTemplateDialogHtml()}
    </div>
    `;
}

/**
 * Icon picker dialog
 */
function getIconPickerHtml(): string {
    return `
        <div id="icon-picker">
            <div id="icon-picker-header">
                <span id="icon-picker-title">Select Icon for: <span id="icon-picker-item-name"></span></span>
                <span id="icon-picker-hint">Arrows: navigate | Enter: select | Esc: cancel</span>
            </div>
            <div id="icon-picker-grid"></div>
            <div id="icon-picker-footer">
                <span id="icon-picker-selected">
                    <span id="icon-picker-selected-char"></span>
                    <span id="icon-picker-selected-code"></span>
                </span>
            </div>
        </div>
    `;
}

/**
 * Confirmation dialog for item removal
 */
function getConfirmDialogHtml(): string {
    return `
        <div id="confirm-dialog">
            <div id="confirm-dialog-header">
                <h3 id="confirm-dialog-title">Remove Item</h3>
            </div>
            <div id="confirm-dialog-body">
                <p id="confirm-dialog-message">
                    Are you sure you want to remove "<span id="confirm-dialog-item-name"></span>"?
                </p>
                <div id="confirm-dialog-warning" style="display: none;">
                    This item has nested children that will also be removed.
                </div>
            </div>
            <div id="confirm-dialog-footer">
                <button class="confirm-dialog-btn confirm-dialog-btn-cancel" id="confirm-dialog-cancel">Cancel (Esc/n)</button>
                <button class="confirm-dialog-btn confirm-dialog-btn-confirm" id="confirm-dialog-confirm">Remove (Enter/y)</button>
            </div>
            <div id="confirm-dialog-hint">Press Y to confirm, N or Esc to cancel</div>
        </div>
    `;
}

/**
 * Edit/Add item dialog
 */
function getEditDialogHtml(): string {
    return `
        <div id="edit-dialog">
            <div id="edit-dialog-header">
                <h3 id="edit-dialog-title">Edit Item</h3>
            </div>
            <div id="edit-dialog-body">
                <div class="edit-dialog-field">
                    <label class="edit-dialog-label" for="edit-dialog-name">Name <span class="edit-dialog-required">*</span></label>
                    <input type="text" class="edit-dialog-input" id="edit-dialog-name" placeholder="Item name" required>
                    <div class="edit-dialog-error" id="edit-dialog-name-error">Name is required</div>
                </div>
                <div class="edit-dialog-field" id="edit-dialog-icon-field">
                    <label class="edit-dialog-label" for="edit-dialog-icon">Icon <span class="edit-dialog-optional">(optional)</span></label>
                    <div class="edit-dialog-input-row">
                        <input type="text" class="edit-dialog-input edit-dialog-input-with-btn" id="edit-dialog-icon" placeholder="Icon character" readonly>
                        <button class="edit-dialog-input-btn" id="edit-dialog-icon-btn" title="Choose icon">🎨</button>
                    </div>
                </div>
                <div class="edit-dialog-field" id="edit-dialog-command-field">
                    <label class="edit-dialog-label" for="edit-dialog-command">Command <span class="edit-dialog-required">*</span></label>
                    <div class="edit-dialog-input-row">
                        <input type="text" class="edit-dialog-input edit-dialog-input-with-btn" id="edit-dialog-command" placeholder="VS Code command or task:taskname">
                        <button class="edit-dialog-input-btn" id="edit-dialog-task-btn" title="Select task">📋</button>
                    </div>
                    <select class="edit-dialog-select" id="edit-dialog-task-select" style="display: none;">
                        <option value="">-- Select a task --</option>
                    </select>
                    <div class="edit-dialog-error" id="edit-dialog-command-error">Command is required for non-container items</div>
                </div>
                <div class="edit-dialog-field" id="edit-dialog-args-field">
                    <label class="edit-dialog-label" for="edit-dialog-args">Arguments <span class="edit-dialog-optional">(optional, JSON array)</span></label>
                    <input type="text" class="edit-dialog-input" id="edit-dialog-args" placeholder='e.g. ["\${file}"] or [{"text": "echo \${fileBasename}\\n"}]'>
                    <div class="edit-dialog-help" id="edit-dialog-args-help">
                        Variables: <code>\${file}</code> <code>\${fileBasename}</code> <code>\${fileDirname}</code> <code>\${relativeFile}</code> <code>\${lineNumber}</code> <code>\${selectedText}</code>
                    </div>
                    <div class="edit-dialog-error" id="edit-dialog-args-error">Invalid JSON array</div>
                </div>
                <div class="edit-dialog-field">
                    <label class="edit-dialog-label" for="edit-dialog-tooltip">Tooltip (optional)</label>
                    <input type="text" class="edit-dialog-input" id="edit-dialog-tooltip" placeholder="Tooltip text">
                </div>
                <div class="edit-dialog-field">
                    <label class="edit-dialog-label" for="edit-dialog-category">Category (optional)</label>
                    <input type="text" class="edit-dialog-input" id="edit-dialog-category" placeholder="Category name">
                </div>
                <div class="edit-dialog-field" id="edit-dialog-container-field" style="display: none;">
                    <div class="edit-dialog-checkbox-row">
                        <input type="checkbox" class="edit-dialog-checkbox" id="edit-dialog-is-container">
                        <label class="edit-dialog-checkbox-label" for="edit-dialog-is-container">This is a container (sub-menu)</label>
                    </div>
                </div>
            </div>
            <div id="edit-dialog-footer">
                <button class="edit-dialog-btn edit-dialog-btn-cancel" id="edit-dialog-cancel">Cancel (Esc)</button>
                <button class="edit-dialog-btn edit-dialog-btn-save" id="edit-dialog-save">Save (Enter)</button>
            </div>
            <div id="edit-dialog-hint">Tab: next field | Enter: save | Esc: cancel</div>
        </div>
    `;
}

/**
 * Template selection dialog
 */
function getTemplateDialogHtml(): string {
    return `
        <div id="template-dialog">
            <div id="template-dialog-header">
                <h3 id="template-dialog-title">Select Template</h3>
            </div>
            <div id="template-dialog-body">
                <div id="template-dialog-list"></div>
            </div>
            <div id="template-dialog-footer">
                <button class="template-dialog-btn template-dialog-btn-cancel" id="template-dialog-cancel">Cancel (Esc)</button>
            </div>
            <div id="template-dialog-hint">↑↓ Navigate | Enter: Select | Esc: Cancel</div>
        </div>
    `;
}

/**
 * Context menu for right-click actions
 */
function getContextMenuHtml(): string {
    return `
        <div id="context-menu">
            <div class="context-menu-item" id="context-menu-icon">
                <span class="context-menu-item-icon">🎨</span>
                <span class="context-menu-item-label">Change Icon</span>
                <span class="context-menu-item-shortcut">i</span>
            </div>
            <div class="context-menu-item" id="context-menu-edit">
                <span class="context-menu-item-icon">✏️</span>
                <span class="context-menu-item-label">Edit Name & Command</span>
                <span class="context-menu-item-shortcut">n</span>
            </div>
            <div class="context-menu-separator" id="context-menu-remove-separator"></div>
            <div class="context-menu-item" id="context-menu-remove">
                <span class="context-menu-item-icon">🗑️</span>
                <span class="context-menu-item-label">Remove Item</span>
                <span class="context-menu-item-shortcut">m</span>
            </div>
            <div class="context-menu-separator" id="context-menu-add-separator"></div>
            <div class="context-menu-item" id="context-menu-add">
                <span class="context-menu-item-icon">➕</span>
                <span class="context-menu-item-label">Add New Item</span>
                <span class="context-menu-item-shortcut">a</span>
            </div>
            <div class="context-menu-separator" id="context-menu-template-separator"></div>
            <div class="context-menu-item" id="context-menu-template">
                <span class="context-menu-item-icon">📋</span>
                <span class="context-menu-item-label">Load Template</span>
                <span class="context-menu-item-shortcut">z</span>
            </div>
        </div>
    `;
}
