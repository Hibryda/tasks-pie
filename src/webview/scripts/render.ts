/**
 * @fileoverview Canvas rendering functions for the pie menu.
 *
 * Handles all drawing operations:
 * - Pie slices with category colors and gradients
 * - Slice hover/selection highlights with smooth animation
 * - Slice extension (pop-out) animation
 * - Icons with optional drop shadow or inset shadow
 * - Separators and borders
 * - Back button in center for sub-menus
 * - Category labels positioned around the pie
 * - Key labels on slices
 * - Empty state instructions
 *
 * Uses HTML5 Canvas 2D API with requestAnimationFrame for smooth animations.
 * All sizes are relative (rem units) for consistent scaling.
 *
 * @module webview/render
 */

import { getState, hasChildren } from './state';
import { findCategorySpans, blendColors, adjustColor, hexToRgb, rgbToHex } from './utils';

/**
 * Draw the entire pie menu
 */
export function draw(): void {
    const s = getState();
    const { ctx, size, centerX, centerY, outerRadius, innerRadius, separatorWidth, settings, themeColors, isLightTheme, remSize } = s;
    const pieShadow = settings.shadows.pie;

    ctx.clearRect(0, 0, size, size);

    // Handle empty state - show instructions
    if (s.currentItems.length === 0) {
        drawEmptyState();
        return;
    }

    // Draw shadow (theme-aware)
    if (pieShadow) {
        ctx.save();
        if (isLightTheme) {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
            ctx.shadowBlur = 1.5 * remSize;
        } else {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
            ctx.shadowBlur = 2 * remSize;
        }
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0.4 * remSize;

        ctx.beginPath();
        ctx.arc(centerX, centerY, outerRadius, 0, Math.PI * 2);
        ctx.fillStyle = themeColors.baseColor;
        ctx.fill();
        ctx.restore();
    }

    // Draw sectors (non-extended first, then extended on top)
    const itemCount = s.currentItems.length;
    const extendedSectors: number[] = [];

    for (let i = 0; i < itemCount; i++) {
        const ext = s.extensionAmounts[i] || 0;
        if (ext > 0.001) {
            extendedSectors.push(i);
        } else {
            drawSector(i);
        }
    }

    // Draw extended sectors on top with their own shadow
    for (const i of extendedSectors) {
        drawSector(i);
    }

    // Draw inner circle (theme-aware)
    ctx.beginPath();
    ctx.arc(centerX, centerY, innerRadius - 2, 0, Math.PI * 2);
    if (isLightTheme) {
        ctx.fillStyle = 'rgba(240, 240, 240, 0.95)';
    } else {
        ctx.fillStyle = 'rgba(30, 30, 30, 0.95)';
    }
    ctx.fill();

    // Draw back button indicator in center when in sub-menu
    if (s.menuStack.length > 1) {
        ctx.font = `${1.4 * remSize}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = themeColors.textColor;
        ctx.fillText('◀ Back', centerX, centerY + innerRadius * 0.4);
    }

    // Draw inner border (theme-aware)
    if (separatorWidth > 0) {
        ctx.beginPath();
        ctx.arc(centerX, centerY, innerRadius, 0, Math.PI * 2);
        ctx.strokeStyle = themeColors.borderColor;
        ctx.lineWidth = separatorWidth;
        ctx.stroke();
    }

    // Draw outer border arcs per-sector (to respect extension)
    if (separatorWidth > 0) {
        const anglePerItem = (Math.PI * 2) / itemCount;

        for (let i = 0; i < itemCount; i++) {
            const ext = s.extensionAmounts[i] || 0;
            const outerR = outerRadius * (1 + ext);
            const sAngle = s.startOffset + (i * anglePerItem);
            const eAngle = sAngle + anglePerItem;

            ctx.beginPath();
            ctx.arc(centerX, centerY, outerR, sAngle, eAngle);
            ctx.strokeStyle = themeColors.borderColor;
            ctx.lineWidth = separatorWidth;
            ctx.stroke();
        }
    }
}

/**
 * Draw the empty state with instructions
 */
function drawEmptyState(): void {
    const s = getState();
    const { ctx, centerX, centerY, outerRadius, innerRadius, themeColors, isLightTheme, remSize, settings } = s;

    // Draw a subtle circle background
    ctx.beginPath();
    ctx.arc(centerX, centerY, outerRadius, 0, Math.PI * 2);
    if (isLightTheme) {
        ctx.fillStyle = 'rgba(200, 200, 200, 0.3)';
    } else {
        ctx.fillStyle = 'rgba(60, 60, 60, 0.5)';
    }
    ctx.fill();

    // Draw inner circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, innerRadius, 0, Math.PI * 2);
    if (isLightTheme) {
        ctx.fillStyle = 'rgba(240, 240, 240, 0.95)';
    } else {
        ctx.fillStyle = 'rgba(30, 30, 30, 0.95)';
    }
    ctx.fill();

    // Draw instruction text
    ctx.fillStyle = themeColors.textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Title
    ctx.font = `bold ${2 * remSize}px sans-serif`;
    ctx.fillText('No items configured', centerX, centerY - 3 * remSize);

    // Instructions
    ctx.font = `${1.4 * remSize}px sans-serif`;
    if (isLightTheme) {
        ctx.fillStyle = 'rgba(80, 80, 80, 0.8)';
    } else {
        ctx.fillStyle = 'rgba(180, 180, 180, 0.8)';
    }

    const modifierKey = settings.previewModifier === 'meta' ? 'Cmd' :
        settings.previewModifier.charAt(0).toUpperCase() + settings.previewModifier.slice(1);

    ctx.fillText('To add an item:', centerX, centerY + 0.5 * remSize);
    ctx.fillText(`• Press ${modifierKey}+A`, centerX, centerY + 2.5 * remSize);
    ctx.fillText('• Or right-click → Add new item', centerX, centerY + 4.5 * remSize);
    ctx.fillText(`• Press ${modifierKey}+Z to load a template`, centerX, centerY + 6.5 * remSize);
}

/**
 * Draw a single sector with animated highlight
 */
export function drawSector(index: number): void {
    const s = getState();
    const { ctx, centerX, centerY, outerRadius, innerRadius, separatorWidth, settings, themeColors, isLightTheme, fontSize, startOffset, remSize } = s;

    const itemCount = s.currentItems.length;
    const anglePerItem = (Math.PI * 2) / itemCount;
    const startAngle = startOffset + (index * anglePerItem);
    const endAngle = startAngle + anglePerItem;
    const item = s.currentItems[index];
    const highlightAmount = s.highlightAmounts[index] || 0;
    const extensionAmount = s.extensionAmounts[index] || 0;
    const pieShadow = settings.shadows.pie;

    // Calculate extended outer radius
    const extendedOuterRadius = outerRadius * (1 + extensionAmount);

    // Get base color (theme-aware using VS Code CSS variables)
    let themedBaseColor: string;
    if (item.category && settings.colors.categories[item.category]) {
        const categoryColor = settings.colors.categories[item.category];
        themedBaseColor = blendColors(categoryColor, themeColors.baseColor, 1 - settings.colors.categoryBlend);
    } else {
        themedBaseColor = themeColors.baseColor;
    }

    // Interpolate to highlighted color based on animation amount
    const highlightedColor = isLightTheme ? adjustColor(themedBaseColor, 25) : adjustColor(themedBaseColor, 40);
    const bgColor = blendColors(themedBaseColor, highlightedColor, highlightAmount);

    // Draw shadow for extended sectors
    if (extensionAmount > 0.001 && pieShadow) {
        ctx.save();
        if (isLightTheme) {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
            ctx.shadowBlur = 1 * remSize;
        } else {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
            ctx.shadowBlur = 1.5 * remSize;
        }
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0.2 * remSize;

        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, extendedOuterRadius, startAngle, endAngle);
        ctx.closePath();
        ctx.fillStyle = bgColor;
        ctx.fill();
        ctx.restore();
    }

    // Draw sector
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, extendedOuterRadius, startAngle, endAngle);
    ctx.closePath();

    const gradient = ctx.createRadialGradient(
        centerX, centerY, innerRadius,
        centerX, centerY, extendedOuterRadius
    );
    const gradientAdjust = isLightTheme ? -5 : 10;
    gradient.addColorStop(0, adjustColor(bgColor, gradientAdjust));
    gradient.addColorStop(1, bgColor);
    ctx.fillStyle = gradient;
    ctx.fill();

    // Draw separators (theme-aware)
    if (separatorWidth > 0) {
        ctx.beginPath();
        ctx.moveTo(
            centerX + Math.cos(startAngle) * innerRadius,
            centerY + Math.sin(startAngle) * innerRadius
        );
        ctx.lineTo(
            centerX + Math.cos(startAngle) * extendedOuterRadius,
            centerY + Math.sin(startAngle) * extendedOuterRadius
        );
        ctx.strokeStyle = themeColors.borderColor;
        ctx.lineWidth = separatorWidth;
        ctx.stroke();
    }

    // Icon position (adjusted for extension)
    const midAngle = startAngle + anglePerItem / 2;
    const iconPosRadius = (innerRadius + extendedOuterRadius) / 2;
    const baseIconX = centerX + Math.cos(midAngle) * iconPosRadius;
    const baseIconY = centerY + Math.sin(midAngle) * iconPosRadius;

    // Determine text color (theme-aware)
    const normalTextColor = hexToRgb(themeColors.textColor);
    let highlightTextColor: { r: number; g: number; b: number };
    if (isLightTheme) {
        highlightTextColor = { r: 50, g: 50, b: 50 };
    } else {
        highlightTextColor = { r: 255, g: 255, b: 255 };
    }
    const textColor = rgbToHex(
        normalTextColor.r + (highlightTextColor.r - normalTextColor.r) * highlightAmount,
        normalTextColor.g + (highlightTextColor.g - normalTextColor.g) * highlightAmount,
        normalTextColor.b + (highlightTextColor.b - normalTextColor.b) * highlightAmount
    );

    // Draw icon with optional shadow
    ctx.save();
    ctx.font = `${fontSize}px "${settings.fontFamily}", "Segoe UI Symbol", "Symbols Nerd Font", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    const displayText = item.icon || item.name.charAt(0).toUpperCase();

    // Measure the actual glyph bounds to center it properly
    const metrics = ctx.measureText(displayText);
    const actualWidth = metrics.actualBoundingBoxRight + metrics.actualBoundingBoxLeft;
    const iconX = baseIconX - actualWidth / 2 - metrics.actualBoundingBoxLeft;
    const iconY = baseIconY;

    const iconShadow = settings.shadows.icon;
    if (iconShadow.type) {
        const extent = iconShadow.extent;
        if (iconShadow.type === 'inner') {
            // True inset shadow using "opposite winding" / cutout technique
            drawInsetShadowIcon(ctx, displayText, iconX, iconY, baseIconX, baseIconY, textColor, fontSize, isLightTheme, settings.fontFamily, remSize, extent, iconShadow.color);
        } else {
            // Drop shadow effect (raised/embossed)
            if (iconShadow.color) {
                ctx.shadowColor = iconShadow.color;
            } else if (isLightTheme) {
                ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
            } else {
                ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
            }
            if (isLightTheme) {
                ctx.shadowBlur = 0.3 * remSize * extent;
                ctx.shadowOffsetX = 0.1 * remSize * extent;
                ctx.shadowOffsetY = 0.1 * remSize * extent;
            } else {
                ctx.shadowBlur = 0.4 * remSize * extent;
                ctx.shadowOffsetX = 0.1 * remSize * extent;
                ctx.shadowOffsetY = 0.2 * remSize * extent;
            }
            ctx.fillStyle = textColor;
            ctx.fillText(displayText, iconX, iconY);
        }
    } else {
        ctx.fillStyle = textColor;
        ctx.fillText(displayText, iconX, iconY);
    }
    ctx.restore();

    // Draw arrow indicator for items with children
    if (hasChildren(item)) {
        const arrowRadius = extendedOuterRadius - 1.2 * remSize;
        const arrowX = centerX + Math.cos(midAngle) * arrowRadius;
        const arrowY = centerY + Math.sin(midAngle) * arrowRadius;
        const arrowSize = 0.6 * remSize;

        ctx.save();
        ctx.translate(arrowX, arrowY);
        ctx.rotate(midAngle);

        ctx.beginPath();
        ctx.moveTo(arrowSize, 0);
        ctx.lineTo(-arrowSize / 2, -arrowSize * 0.6);
        ctx.lineTo(-arrowSize / 2, arrowSize * 0.6);
        ctx.closePath();

        ctx.fillStyle = textColor;
        ctx.fill();
        ctx.restore();
    }

    // Draw key label in corner of slice
    if (settings.keyLabels.show) {
        const keyLabel = getKeyLabel(index, item);
        if (keyLabel) {
            const keyFontSize = settings.keyLabels.fontSize * remSize;
            // Position key label with fixed 2rem distance from both outer edge and separator
            const keyOffset = 2 * remSize;
            const keyRadius = extendedOuterRadius - keyOffset;

            // Calculate the angular offset that corresponds to keyOffset distance at keyRadius
            // Arc length = radius * angle, so angle = arc length / radius
            const angularOffset = keyOffset / keyRadius;
            const keyAngle = startAngle + angularOffset;

            const keyX = centerX + Math.cos(keyAngle) * keyRadius;
            const keyY = centerY + Math.sin(keyAngle) * keyRadius;

            ctx.save();
            ctx.font = `${keyFontSize}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            // Use slightly muted text color for key labels
            ctx.fillStyle = isLightTheme
                ? 'rgba(80, 80, 80, 0.7)'
                : 'rgba(200, 200, 200, 0.6)';
            ctx.fillText(keyLabel, keyX, keyY);
            ctx.restore();
        }
    }
}

/**
 * Draw icon with inset shadow effect
 */
function drawInsetShadowIcon(
    ctx: CanvasRenderingContext2D,
    displayText: string,
    iconX: number,
    iconY: number,
    baseIconX: number,
    baseIconY: number,
    textColor: string,
    fontSize: number,
    isLightTheme: boolean,
    fontFamily: string,
    remSize: number,
    extent: number,
    customColor: string | null
): void {
    const padding = 4 * remSize;
    const iconSize = fontSize * 2 + padding * 2;

    // Canvas 1: Create the shadow-casting mask (solid with text hole)
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = iconSize;
    maskCanvas.height = iconSize;
    const maskCtx = maskCanvas.getContext('2d')!;

    maskCtx.font = ctx.font;
    maskCtx.textAlign = 'left';
    maskCtx.textBaseline = 'middle';

    // Measure text for centering
    const offMetrics = maskCtx.measureText(displayText);
    const offActualWidth = offMetrics.actualBoundingBoxRight + offMetrics.actualBoundingBoxLeft;
    const offTextX = iconSize / 2 - offActualWidth / 2 - offMetrics.actualBoundingBoxLeft;
    const offTextY = iconSize / 2;

    // Fill entire mask canvas
    maskCtx.fillStyle = '#000';
    maskCtx.fillRect(0, 0, iconSize, iconSize);

    // Cut out text shape (creates the hole)
    maskCtx.globalCompositeOperation = 'destination-out';
    maskCtx.fillText(displayText, offTextX, offTextY);

    // Canvas 2: Draw shadow by rendering the mask with shadow settings
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = iconSize;
    shadowCanvas.height = iconSize;
    const shadowCtx = shadowCanvas.getContext('2d')!;

    // Set shadow (will fall into the text-shaped hole)
    const shadowBlur = (isLightTheme ? 0.2 * remSize : 0.3 * remSize) * extent;
    const shadowOffsetX = (isLightTheme ? 0.15 * remSize : 0.2 * remSize) * extent;
    const shadowOffsetY = (isLightTheme ? 0.15 * remSize : 0.2 * remSize) * extent;
    if (customColor) {
        shadowCtx.shadowColor = customColor;
    } else {
        shadowCtx.shadowColor = isLightTheme ? 'rgba(0, 0, 0, 0.45)' : 'rgba(0, 0, 0, 0.7)';
    }
    shadowCtx.shadowBlur = shadowBlur;
    shadowCtx.shadowOffsetX = shadowOffsetX;
    shadowCtx.shadowOffsetY = shadowOffsetY;

    // Draw the mask - shadow falls into the hole
    shadowCtx.drawImage(maskCanvas, 0, 0);

    // Clear the mask itself, keep only the shadow
    shadowCtx.shadowColor = 'transparent';
    shadowCtx.globalCompositeOperation = 'destination-out';
    shadowCtx.drawImage(maskCanvas, 0, 0);

    // Draw the base text on main canvas
    ctx.fillStyle = textColor;
    ctx.fillText(displayText, iconX, iconY);

    // Overlay the inset shadow
    ctx.drawImage(shadowCanvas, baseIconX - iconSize / 2, baseIconY - iconSize / 2);
}

/**
 * Get display key label for an item at the given index
 * Returns custom key if set, otherwise configured slice key from settings
 */
function getKeyLabel(index: number, item: { key?: string }): string | null {
    const s = getState();

    if (item.key) {
        // Custom key - display it (uppercase for better visibility)
        return item.key.toUpperCase();
    }

    // Use configured slice key from settings
    if (index < s.settings.sliceKeys.length && s.settings.sliceKeys[index]) {
        return s.settings.sliceKeys[index].toUpperCase();
    }

    return null;
}

/**
 * Create category labels around the pie menu
 */
export function createCategoryLabels(): void {
    const s = getState();

    if (!s.settings.categoryLabels.show) return;

    const spans = findCategorySpans();
    s.categoryLabelsContainer.innerHTML = '';

    const itemCount = s.currentItems.length;
    const anglePerItem = (Math.PI * 2) / itemCount;

    for (const span of spans) {
        const startAngle = s.startOffset + (span.startIndex * anglePerItem);
        const endAngle = s.startOffset + ((span.endIndex + 1) * anglePerItem);
        const midAngle = (startAngle + endAngle) / 2;

        const labelRadius = s.outerRadius + 2 * s.remSize;
        const labelX = s.centerX + Math.cos(midAngle) * labelRadius;
        const labelY = s.centerY + Math.sin(midAngle) * labelRadius;

        const label = document.createElement('div');
        label.className = 'category-label';
        label.textContent = span.category;

        label.style.fontFamily = `"${s.settings.categoryLabels.fontFamily}", sans-serif`;
        label.style.fontSize = s.settings.categoryLabels.fontSize + 'rem';

        const color = s.settings.colors.categories[span.category] || s.settings.colors.text;
        label.style.color = color;

        label.style.left = labelX + 'px';
        label.style.top = labelY + 'px';

        if (Math.cos(midAngle) > 0.3) {
            label.style.transform = 'translate(0, -50%)';
            label.style.textAlign = 'left';
        } else if (Math.cos(midAngle) < -0.3) {
            label.style.transform = 'translate(-100%, -50%)';
            label.style.textAlign = 'right';
        } else {
            label.style.transform = 'translate(-50%, -50%)';
            label.style.textAlign = 'center';
        }

        s.categoryLabelsContainer.appendChild(label);
    }
}
