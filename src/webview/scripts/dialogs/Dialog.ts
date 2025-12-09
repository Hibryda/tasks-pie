/**
 * Base Dialog class with common functionality
 */

import { getState } from '../state';

export abstract class Dialog<T extends HTMLElement = HTMLElement> {
    protected element: T;
    protected _isActive = false;

    constructor(elementId: string) {
        this.element = document.getElementById(elementId) as T;
    }

    get isActive(): boolean {
        return this._isActive;
    }

    open(): void {
        this._isActive = true;
        this.element.classList.add('visible');
        this.onOpen();
    }

    close(): void {
        this._isActive = false;
        this.element.classList.remove('visible');
        this.onClose();
        getState().container.focus();
    }

    /** Called after dialog becomes visible */
    protected onOpen(): void {
        // Override in subclass
    }

    /** Called after dialog is hidden */
    protected onClose(): void {
        // Override in subclass
    }

    /** Initialize event listeners - call once during setup */
    abstract initListeners(): void;
}
