/**
 * Template Selection Dialog
 * Allows users to select a predefined pie menu template
 */

import { Dialog } from './Dialog';
import { getState } from '../state';
import { getDialogManager } from './index';

export interface TemplateInfo {
    id: string;
    name: string;
    description: string;
}

export class TemplateDialog extends Dialog {
    private templateList: HTMLElement;
    private cancelBtn: HTMLElement;
    private selectedTemplateId: string | null = null;

    constructor() {
        super('template-dialog');
        this.templateList = document.getElementById('template-dialog-list')!;
        this.cancelBtn = document.getElementById('template-dialog-cancel')!;
    }

    /** Set available templates */
    setTemplates(templates: TemplateInfo[]): void {
        this.templateList.innerHTML = '';
        this.selectedTemplateId = null;

        for (const template of templates) {
            const item = document.createElement('div');
            item.className = 'template-dialog-item';
            item.dataset.templateId = template.id;

            item.innerHTML = `
                <div class="template-dialog-item-name">${template.name}</div>
                <div class="template-dialog-item-desc">${template.description}</div>
            `;

            item.addEventListener('click', () => this.selectTemplate(template.id));
            this.templateList.appendChild(item);
        }
    }

    private selectTemplate(templateId: string): void {
        // Update selection visual
        const items = this.templateList.querySelectorAll('.template-dialog-item');
        items.forEach(item => {
            if ((item as HTMLElement).dataset.templateId === templateId) {
                item.classList.add('selected');
            } else {
                item.classList.remove('selected');
            }
        });

        this.selectedTemplateId = templateId;
        this.applyTemplate();
    }

    private applyTemplate(): void {
        if (!this.selectedTemplateId) return;

        const s = getState();
        const templateId = this.selectedTemplateId; // Save before close clears it

        // If there are existing items, show confirmation
        if (s.currentItems.length > 0) {
            this.close();
            const dialogManager = getDialogManager();
            dialogManager.confirm.openForTemplateConfirm(templateId);
        } else {
            // Apply directly
            s.vscode.postMessage({
                type: 'applyTemplate',
                templateId: templateId
            });
            this.close();
        }
    }

    protected onOpen(): void {
        this.selectedTemplateId = null;
        // Remove selection highlight
        const items = this.templateList.querySelectorAll('.template-dialog-item');
        items.forEach(item => item.classList.remove('selected'));
    }

    protected onClose(): void {
        this.selectedTemplateId = null;
    }

    initListeners(): void {
        this.cancelBtn.addEventListener('click', () => this.close());

        // Keyboard navigation
        this.element.addEventListener('keydown', (e) => {
            if (!this.isActive) return;

            const items = Array.from(this.templateList.querySelectorAll('.template-dialog-item')) as HTMLElement[];
            if (items.length === 0) return;

            const currentIndex = items.findIndex(item => item.classList.contains('selected'));

            switch (e.key) {
                case 'ArrowDown':
                case 'ArrowRight':
                    e.preventDefault();
                    const nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
                    const nextId = items[nextIndex].dataset.templateId;
                    if (nextId) {
                        this.highlightTemplate(nextId);
                    }
                    break;
                case 'ArrowUp':
                case 'ArrowLeft':
                    e.preventDefault();
                    const prevIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
                    const prevId = items[prevIndex].dataset.templateId;
                    if (prevId) {
                        this.highlightTemplate(prevId);
                    }
                    break;
                case 'Enter':
                    e.preventDefault();
                    if (this.selectedTemplateId) {
                        this.applyTemplate();
                    } else if (currentIndex >= 0) {
                        const id = items[currentIndex].dataset.templateId;
                        if (id) this.selectTemplate(id);
                    }
                    break;
            }
        });
    }

    private highlightTemplate(templateId: string): void {
        const items = this.templateList.querySelectorAll('.template-dialog-item');
        items.forEach(item => {
            if ((item as HTMLElement).dataset.templateId === templateId) {
                item.classList.add('selected');
            } else {
                item.classList.remove('selected');
            }
        });
        this.selectedTemplateId = templateId;
    }
}
