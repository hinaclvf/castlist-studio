"use strict";

const graphemeSegmenter = typeof Intl.Segmenter === "function"
  ? new Intl.Segmenter("ja", { granularity: "grapheme" }) : null;

function verticalGlyphs(name) {
  return graphemeSegmenter ? Array.from(graphemeSegmenter.segment(name), part => part.segment) : Array.from(name);
}

function writeVertical(ctx, glyphs, x, y, size) {
  glyphs.forEach((glyph, i) => {
    ctx.save();
    ctx.translate(x, y + i * size * 1.1);
    if (/^[ー〜～…‥―‐（）()［］\[\]｛｝{}「」『』【】〈〉《》〔〕]$/u.test(glyph)) ctx.rotate(Math.PI / 2);
    else if (/^[、。，．]$/u.test(glyph)) ctx.translate(size * 0.4, -size * 0.4);
    ctx.fillText(glyph, 0, 0);
    ctx.restore();
  });
}

function drawRules(ctx, half, distance, thickness, scale, style) {
  const fade = half + 5 * scale;
  const gradient = ctx.createLinearGradient(-fade, 0, fade, 0);
  gradient.addColorStop(0, "transparent");
  gradient.addColorStop(0.2, style.gradMode ? style.gradStart : style.textColor);
  if (style.gradMode) gradient.addColorStop(0.5, style.gradMid);
  gradient.addColorStop(0.8, style.gradMode ? style.gradEnd : style.textColor);
  gradient.addColorStop(1, "transparent");
  ctx.strokeStyle = gradient;
  ctx.lineWidth = thickness;
  ctx.lineCap = "round";
  ctx.globalAlpha = 0.7;
  if (style.neonEffect) {
    ctx.shadowBlur = 12 * scale;
    ctx.shadowColor = style.gradMode ? style.gradMid : style.textColor;
  }
  for (const offset of [distance, distance + thickness * 3]) {
    ctx.beginPath();
    ctx.moveTo(-half, offset);
    ctx.quadraticCurveTo(0, offset - thickness * 0.4, half, offset);
    ctx.stroke();
  }
}

function drawRoster(ctx, names, art, style, scale, fontFamily) {
  const vertical = style.writingMode === "vertical";
  // A trailing newline or empty spreadsheet cell does not occupy a column.
  let end = names.length;
  while (end > 0 && !hasText(names[end - 1])) end--;
  if (!end) return false;
  const groupCount = Number(style.columns);
  const perRow = vertical ? Math.ceil(end / groupCount) : groupCount;
  const slots = [];
  let rowOffset = 0;
  let lastGlyph = 0;
  for (let i = 0; i < end; i += perRow) {
    let rowDepth = 0;
    names.slice(i, Math.min(i + perRow, end)).forEach((name, column) => {
      if (!hasText(name)) return;
      const glyphs = vertical ? verticalGlyphs(name) : [];
      const depth = vertical ? (glyphs.length - 1) * 1.1 : 0;
      rowDepth = Math.max(rowDepth, depth);
      lastGlyph = Math.max(lastGlyph, rowOffset + depth);
      slots.push({ name, glyphs, column, rowOffset, depth });
    });
    rowOffset += rowDepth + 2.2;
  }
  const { width, height } = art;
  const top = style.yOffset * height / 1080;
  const center = width / 2 + style.xOffset * width / 1920;
  const distance = style.lineDistance * scale;
  const thickness = style.lineWidth * scale;
  const allowance = vertical ? 25 * scale : Math.max(0, distance + thickness * 3.5);
  const maxSize = style.maxFontSize * scale * (slots.length > 16 ? 0.85 : 1);
  let fittingSize = (height - top - allowance) / (lastGlyph + 0.65);
  const rowWidth = width * 0.92;
  const lineLeft = Math.max(0, thickness - distance);
  const lineRight = Math.max(0, distance + thickness * 3.5);
  if (vertical) {
    const slotWidth = rowWidth / perRow;
    fittingSize = Math.min(fittingSize, slotWidth, 2 * (slotWidth - Math.max(lineLeft, lineRight)));
  }
  const size = Math.min(maxSize, Math.max(8 * scale, fittingSize));
  let spacing = style.xSpacing * width / 1920;
  if (vertical) {
    const nameWidth = Math.max(size / 2, lineLeft) + Math.max(size / 2, lineRight);
    const availableGap = Math.max(0, (rowWidth - perRow * nameWidth) / Math.max(1, perRow - 1));
    spacing = nameWidth + Math.min(style.verticalGap * scale, availableGap);
  }
  ctx.font = "700 " + size + "px " + fontFamily;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = style.textColor;
  let clipped = false;

  for (const slot of slots) {
    const columnOffset = (slot.column - (perRow - 1) / 2) * spacing;
    const x = center + (vertical ? -columnOffset : columnOffset);
    const y = top + slot.rowOffset * size;
    let left, right, upper, lower, half, ruleY;
    if (vertical) {
      writeVertical(ctx, slot.glyphs, x, y, size);
      ruleY = y + slot.depth * size / 2;
      half = (slot.depth + 1) * size / 2 + Math.min(25 * scale, size * 0.45);
      left = x + Math.min(-size / 2, distance - thickness);
      right = x + Math.max(size / 2, distance + thickness * 3.5);
      upper = ruleY - half;
      lower = ruleY + half;
    } else {
      ctx.fillText(slot.name, x, y);
      const metrics = ctx.measureText(slot.name);
      ruleY = y;
      half = metrics.width / 2 + 25 * scale;
      left = x - half;
      right = x + half;
      upper = y + Math.min(-metrics.actualBoundingBoxAscent, distance - thickness);
      lower = y + Math.max(metrics.actualBoundingBoxDescent, distance + thickness * 3.5);
    }
    ctx.save();
    ctx.translate(x, ruleY);
    // Swap the axes so the same two strokes run down the right of a vertical name.
    if (vertical) ctx.transform(0, 1, 1, 0, 0, 0);
    drawRules(ctx, half, distance, thickness, scale, style);
    ctx.restore();
    clipped ||= left < 0 || right > width || upper < 0 || lower > height;
  }
  return clipped;
}
