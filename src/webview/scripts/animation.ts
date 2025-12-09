/**
 * @fileoverview Animation loop for the pie menu.
 *
 * Uses requestAnimationFrame for smooth 60fps animations:
 * - Slice highlight transitions (hover/selection)
 * - Slice extension (pop-out) animations
 * - Easing between states
 *
 * Animation only runs when there are pending transitions,
 * stopping automatically when all animations complete.
 *
 * @module webview/animation
 */

import { getState } from './state';
import { draw } from './render';

/**
 * Animation loop for smooth transitions
 */
function animate(currentTime: number): void {
    const s = getState();

    if (s.lastAnimationTime === 0) {
        s.lastAnimationTime = currentTime;
    }
    const deltaTime = currentTime - s.lastAnimationTime;
    s.lastAnimationTime = currentTime;

    let needsRedraw = false;
    const transitionDuration = s.settings.transitions.hover || 150;
    const sliceExtension = s.settings.sliceExtension || 0;
    const sliceExtensionTransition = s.settings.transitions.sliceExtension || transitionDuration;

    const speed = transitionDuration > 0 ? deltaTime / transitionDuration : 1;
    const extensionSpeed = sliceExtensionTransition > 0 ? deltaTime / sliceExtensionTransition : 1;
    const itemCount = s.currentItems.length;

    for (let i = 0; i < itemCount; i++) {
        const isActive = (i === s.hoveredIndex || i === s.selectedIndex || i === s.previewIndex);
        const targetAmount = isActive ? 1 : 0;
        const currentAmount = s.highlightAmounts[i] || 0;

        // Highlight animation
        if (Math.abs(targetAmount - currentAmount) > 0.01) {
            if (targetAmount > currentAmount) {
                s.highlightAmounts[i] = Math.min(1, currentAmount + speed);
            } else {
                s.highlightAmounts[i] = Math.max(0, currentAmount - speed);
            }
            needsRedraw = true;
        } else if (currentAmount !== targetAmount) {
            s.highlightAmounts[i] = targetAmount;
            needsRedraw = true;
        }

        // Extension animation (only if sliceExtension > 0)
        if (sliceExtension > 0) {
            const targetExtension = isActive ? sliceExtension : 0;
            const currentExtension = s.extensionAmounts[i] || 0;

            if (Math.abs(targetExtension - currentExtension) > 0.001) {
                if (targetExtension > currentExtension) {
                    s.extensionAmounts[i] = Math.min(sliceExtension, currentExtension + sliceExtension * extensionSpeed);
                } else {
                    s.extensionAmounts[i] = Math.max(0, currentExtension - sliceExtension * extensionSpeed);
                }
                needsRedraw = true;
            } else if (currentExtension !== targetExtension) {
                s.extensionAmounts[i] = targetExtension;
                needsRedraw = true;
            }
        }
    }

    if (needsRedraw) {
        draw();
        s.animationFrameId = requestAnimationFrame(animate);
    } else {
        s.animationFrameId = null;
        s.lastAnimationTime = 0;
    }
}

/**
 * Start animation if not running
 */
export function startAnimation(): void {
    const s = getState();

    if (s.animationFrameId === null) {
        s.lastAnimationTime = 0;
        s.animationFrameId = requestAnimationFrame(animate);
    }
}
