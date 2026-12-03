"use strict";

const byId = id => document.getElementById(id);
const canvas = byId("preview");
const namesField = byId("names");
const sourceText = ["", "", "", ""];
let groups = sourceText.map(rosterNames);
let selected = 0;
let background = null;
let loadRevision = 0;
let loading = false;
let exporting = false;
let feedbackTimer;
const templates = {
  suminagashi: { url: "assets/suminagashi.png", name: "墨流し", info: "汎用テンプレート" },
  dersotique: { url: "assets/dersotique.png", name: "デルソティーク", info: "原作テンプレート" }
};
let requestedFormat = "original";
let selectedFile = null;
const storageKey = "castlist-studio.style.v1";
const fontFamily = '"Noto Serif JP Variable", "Yu Mincho", "Hiragino Mincho ProN", serif';
const ranges = [
  { id: "yOffset", label: "上下位置", min: 0, max: 1080, initial: 480, axis: "y" },
  { id: "xOffset", label: "左右位置", min: -960, max: 960, initial: 0, axis: "x" },
  { id: "xSpacing", label: "2列の間隔", min: 0, max: 1800, initial: 650, axis: "x" },
  { id: "maxFontSize", label: "文字サイズ", min: 8, max: 280, initial: 48 },
  { id: "lineDistance", label: "文字からの距離", min: -60, max: 160, initial: 30 },
  { id: "lineWidth", label: "線の太さ", min: 0.5, max: 12, step: 0.5, initial: 1.5 }
];
const defaults = {
  ...Object.fromEntries(ranges.map(item => [item.id, item.initial])),
  textColor: "#273a33", gradStart: "#647e6c", gradMid: "#b09a62", gradEnd: "#839985",
  neonEffect: false, gradMode: true
};
let style = { ...defaults };

function defaultStyle(kind) {
  if (kind === "dersotique") return { ...defaults, textColor: "#1a1a1a", gradStart: "#ff0000", gradMid: "#0000ff", gradEnd: "#ffff00" };
  return defaults;
}

function announce(message) {
  clearTimeout(feedbackTimer);
  byId("feedback").textContent = message;
  feedbackTimer = setTimeout(() => { byId("feedback").textContent = ""; }, 6500);
}

function syncButtons() {
  byId("save").disabled = !background || loading || exporting;
  byId("save-all").disabled = byId("save").disabled || !groups.some(names => names.length);
}

function typeScale(art) {
  return Math.min(art.width / (art.height > art.width ? 1080 : 1920), art.height / 1080);
}

function paintBackground(ctx, art, index) {
  const { width, height, image, kind } = art;
  if (kind !== "suminagashi") {
    const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
    const w = Math.round(image.naturalWidth * scale);
    const h = Math.round(image.naturalHeight * scale);
    if (w !== width || h !== height) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
    return;
  }
  ctx.save();
  const tall = height > width;
  if (tall) {
    ctx.translate(width, 0);
    ctx.rotate(Math.PI / 2);
  }
  ctx.drawImage(image, 0, 0, tall ? height : width, tall ? width : height);
  ctx.restore();

  const titleSize = tall ? 108 : 124;
  const y = height * (tall ? 0.205 : 0.19);
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = titleSize + "px Georgia, 'Times New Roman', serif";
  ctx.fillStyle = "#2c4940";
  ctx.fillText("Cast List", width / 2, y);
  const ruleY = y + titleSize * 0.83;
  const label = "第" + (index + 1) + "インスタンス";
  ctx.font = "500 28px 'Yu Mincho', 'Hiragino Mincho ProN', serif";
  ctx.fillStyle = "#536458";
  ctx.fillText(label, width / 2, ruleY);
  const gap = ctx.measureText(label).width / 2 + 25;
  ctx.strokeStyle = "#ac985f";
  ctx.lineWidth = 1.8;
  const length = tall ? 72 : 105;
  ctx.beginPath();
  ctx.moveTo(width / 2 - gap - length, ruleY);
  ctx.lineTo(width / 2 - gap, ruleY);
  ctx.moveTo(width / 2 + gap, ruleY);
  ctx.lineTo(width / 2 + gap + length, ruleY);
  ctx.stroke();
  ctx.restore();
}

function renderCard(target, names, art, settings, index) {
  const { width, height } = art;
  if (target.width !== width) target.width = width;
  if (target.height !== height) target.height = height;
  const ctx = target.getContext("2d");
  ctx.clearRect(0, 0, width, height);
  paintBackground(ctx, art, index);
  const scale = typeScale(art);
  const size = settings.maxFontSize * scale * (names.length > 16 ? 0.85 : 1);
  const originX = width / 2 + settings.xOffset * width / 1920;
  const spacing = settings.xSpacing * width / 1920;
  const top = settings.yOffset * height / 1080;
  const distance = settings.lineDistance * scale;
  const lineWidth = settings.lineWidth * scale;
  const margin = 25 * scale;
  let clipped = false;
  ctx.font = "700 " + size + "px " + fontFamily;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  names.forEach((name, i) => {
    const x = originX + (i % 2 === 0 ? -spacing : spacing) / 2;
    const y = top + Math.floor(i / 2) * size * 2.2;
    ctx.fillStyle = settings.textColor;
    ctx.fillText(name, x, y);
    const metrics = ctx.measureText(name);
    const half = metrics.width / 2;
    const left = x - half - margin;
    const right = x + half + margin;
    const gradient = ctx.createLinearGradient(left - 5 * scale, 0, right + 5 * scale, 0);
    gradient.addColorStop(0, "transparent");
    gradient.addColorStop(0.2, settings.gradMode ? settings.gradStart : settings.textColor);
    if (settings.gradMode) gradient.addColorStop(0.5, settings.gradMid);
    gradient.addColorStop(0.8, settings.gradMode ? settings.gradEnd : settings.textColor);
    gradient.addColorStop(1, "transparent");
    ctx.save();
    ctx.strokeStyle = gradient;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = "round";
    ctx.globalAlpha = 0.7;
    if (settings.neonEffect) {
      ctx.shadowBlur = 12 * scale;
      ctx.shadowColor = settings.gradMode ? settings.gradMid : settings.textColor;
    }
    for (const lineY of [y + distance, y + distance + lineWidth * 3]) {
      ctx.beginPath();
      ctx.moveTo(left, lineY);
      ctx.quadraticCurveTo(x, lineY - lineWidth * 0.4, right, lineY);
      ctx.stroke();
    }
    ctx.restore();
    clipped ||= left < 0 || right > width || y - metrics.actualBoundingBoxAscent < 0 ||
      y + metrics.actualBoundingBoxDescent > height || y + distance - lineWidth < 0 ||
      y + distance + lineWidth * 3.5 > height;
  });
  return clipped;
}

function preview() {
  if (background) byId("bounds-warning").hidden = !renderCard(canvas, groups[selected], background, style, selected);
}

function syncRoster() {
  groups = sourceText.map(rosterNames);
  let total = 0;
  for (const button of document.querySelectorAll("[data-instance]")) {
    const index = Number(button.dataset.instance);
    const count = groups[index].length;
    total += count;
    button.setAttribute("aria-pressed", String(index === selected));
    button.querySelector("span").textContent = count + " 名";
  }
  const label = "第" + (selected + 1) + "インスタンス";
  byId("current-label").textContent = label;
  namesField.setAttribute("aria-label", label + "のキャスト名");
  canvas.setAttribute("aria-label", label + "のキャスト表（" + groups[selected].length + "名）");
  byId("total-count").textContent = "合計 " + total + " 名";
  const duplicates = duplicatedNames(groups);
  byId("duplicates").hidden = !duplicates.length;
  byId("duplicates").textContent = duplicates.map(([name, ids]) =>
    "「" + name + "」が" + ids.map(n => "第" + n).join("・") + "に重複しています。").join("\n");
  syncButtons();
  preview();
}

function applyTable(table) {
  for (const [index, values] of table) sourceText[index] = values.join("\n");
  if (!table.has(selected) && table.size) selected = table.keys().next().value;
  namesField.value = sourceText[selected];
  syncRoster();
  announce([...table.keys()].sort().map(i => "第" + (i + 1)).join("・") + "の名簿を更新しました。");
}

namesField.addEventListener("paste", event => {
  const table = readTable(event.clipboardData?.getData("text/plain") || "");
  if (!table) return;
  event.preventDefault();
  applyTable(table);
});
namesField.addEventListener("input", () => {
  if (namesField.value.includes("\t")) {
    applyTable(readTable(namesField.value));
    return;
  }
  sourceText[selected] = namesField.value;
  syncRoster();
});
for (const button of document.querySelectorAll("[data-instance]")) {
  button.addEventListener("click", () => {
    selected = Number(button.dataset.instance);
    namesField.value = sourceText[selected];
    syncRoster();
  });
}
for (const button of document.querySelectorAll("[data-mode]")) {
  button.addEventListener("click", () => {
    for (const tab of document.querySelectorAll("[data-mode]")) {
      tab.setAttribute("aria-pressed", String(tab === button));
      byId(tab.dataset.mode + "-panel").hidden = tab !== button;
    }
  });
}

function createRanges() {
  for (const item of ranges) {
    const row = document.createElement("div");
    row.className = "range";
    const label = document.createElement("label");
    label.htmlFor = item.id;
    label.append(item.label);
    const output = document.createElement("output");
    output.id = item.id + "-value";
    output.setAttribute("for", item.id);
    label.append(output);
    const slider = document.createElement("input");
    Object.assign(slider, { type: "range", id: item.id, min: item.min, max: item.max,
      step: item.step || 1, value: item.initial });
    row.append(label, slider);
    byId(item.id.startsWith("line") ? "line-fields" : "position-fields").append(row);
  }
}

function syncStyle() {
  for (const [key, value] of Object.entries(style)) {
    const input = byId(key);
    if (input.type === "checkbox") input.checked = value;
    else input.value = value;
  }
  for (const item of ranges) {
    const sx = (background?.width || 1920) / 1920;
    const sy = (background?.height || 1080) / 1080;
    const scale = item.axis === "x" ? sx : item.axis === "y" ? sy : background ? typeScale(background) : 1;
    const value = Math.round(style[item.id] * scale * 10) / 10 + " px";
    byId(item.id + "-value").value = value;
    byId(item.id).setAttribute("aria-valuetext", value);
  }
  byId("gradient-colors").querySelectorAll("input").forEach(input => { input.disabled = !style.gradMode; });
}

function styleChanged() {
  const initial = defaultStyle(background?.kind);
  const overrides = Object.fromEntries(Object.entries(style).filter(([key, value]) => value !== initial[key]));
  try { localStorage.setItem(storageKey, JSON.stringify(overrides)); } catch { /* Storage is optional. */ }
  syncStyle();
  preview();
}

createRanges();
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
  for (const [key, initial] of Object.entries(defaults)) {
    const input = byId(key);
    const value = saved?.[key];
    if (input.type === "range" && Number.isFinite(value)) {
      input.value = value;
      style[key] = input.valueAsNumber;
    } else if (typeof initial === "boolean" && typeof value === "boolean") {
      style[key] = value;
    } else if (input.type === "color" && /^#[a-f\d]{6}$/i.test(value)) {
      style[key] = value;
    }
  }
} catch { /* Use the default style if browser storage is unavailable. */ }
for (const key of Object.keys(style)) {
  const input = byId(key);
  input.addEventListener("input", () => {
    style[key] = input.type === "range" ? input.valueAsNumber :
      input.type === "checkbox" ? input.checked : input.value;
    styleChanged();
  });
}
byId("reset-style").addEventListener("click", () => {
  style = { ...defaultStyle(background?.kind) };
  styleChanged();
  announce("文字と下線を初期値に戻しました。");
});

function updateFormat() {
  if (!background) return;
  const { image, kind } = background;
  const custom = kind === "custom";
  const format = requestedFormat === "original" && !custom ? "landscape" : requestedFormat;
  let width = format === "portrait" ? 1080 : 1920;
  let height = format === "portrait" ? 1920 : 1080;
  if (format === "original") {
    const scale = Math.min(1, 4096 / Math.max(image.naturalWidth, image.naturalHeight));
    width = Math.max(1, Math.round(image.naturalWidth * scale));
    height = Math.max(1, Math.round(image.naturalHeight * scale));
  }
  background = { ...background, width, height };
  for (const button of document.querySelectorAll("[data-format]")) {
    button.hidden = button.dataset.format === "original" && !custom;
    button.setAttribute("aria-pressed", String(button.dataset.format === format));
  }
  byId("dimensions").textContent = width + " × " + height + " px";
  syncStyle();
  preview();
}

for (const button of document.querySelectorAll("[data-format]")) {
  button.addEventListener("click", () => {
    requestedFormat = button.dataset.format;
    updateFormat();
  });
}

async function loadBackground(kind, file) {
  const revision = ++loadRevision;
  loading = true;
  syncButtons();
  const url = file ? URL.createObjectURL(file) : templates[kind].url;
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    if (revision !== loadRevision) return;
    if (!image.naturalWidth || !image.naturalHeight) throw new Error("Empty image");
    if (file) {
      const probe = document.createElement("canvas");
      probe.width = probe.height = 1;
      const ctx = probe.getContext("2d");
      ctx.drawImage(image, 0, 0, 1, 1);
      ctx.getImageData(0, 0, 1, 1);
    }
    const previous = background;
    const previousDefaults = defaultStyle(previous?.kind);
    const nextDefaults = defaultStyle(kind);
    for (const key of Object.keys(style)) {
      if (style[key] === previousDefaults[key]) style[key] = nextDefaults[key];
    }
    background = { image, url, kind };
    if (file) selectedFile = file;
    byId("template-choice").querySelector('[value="custom"]').hidden = !selectedFile;
    byId("template-choice").value = kind;
    byId("thumbnail").src = url;
    byId("background-name").textContent = file ? file.name : templates[kind].name;
    byId("background-info").textContent = file ? image.naturalWidth + " × " + image.naturalHeight + " px" : templates[kind].info;
    updateFormat();
    if (previous?.kind === "custom") URL.revokeObjectURL(previous.url);
    if (file) announce("背景画像を変更しました。");
  } catch {
    if (revision === loadRevision) {
      if (background) byId("template-choice").value = background.kind;
      announce(file ? "この画像を読み込めませんでした。PNG・JPEG・WebPなどの画像を選んでください。" : "背景を読み込めませんでした。再読み込みするか、画像を選択してください。");
    }
  } finally {
    if (file && background?.url !== url) URL.revokeObjectURL(url);
    if (revision === loadRevision) {
      loading = false;
      syncButtons();
    }
  }
}
byId("background-file").addEventListener("change", event => {
  const file = event.target.files[0];
  event.target.value = "";
  if (file) loadBackground("custom", file);
});
byId("template-choice").addEventListener("change", event => {
  const kind = event.target.value;
  loadBackground(kind, kind === "custom" ? selectedFile : null);
});

async function exportCards(all) {
  if (loading || exporting || !background) return;
  const art = background;
  const settings = { ...style };
  const cards = groups.map((names, index) => ({ names: [...names], index }))
    .filter(card => all ? card.names.length : card.index === selected);
  if (!cards.length) return;
  exporting = true;
  syncButtons();
  const output = document.createElement("canvas");
  try {
    const letters = cards.flatMap(card => card.names).join("");
    if (letters) await document.fonts.load("700 48px " + fontFamily, letters).catch(() => {});
    const files = [];
    for (const { index, names } of cards) {
      renderCard(output, names, art, settings, index);
      const blob = await new Promise(resolve => output.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("PNG encoding failed");
      files.push({ name: "instance_" + (index + 1) + ".png", blob });
    }
    const result = all ? await zipImages(files) : files[0].blob;
    const url = URL.createObjectURL(result);
    const link = document.createElement("a");
    link.download = all ? "castlist.zip" : files[0].name;
    link.href = url;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    announce(all ? files.length + "枚のPNGをZIPにまとめました。" : "PNGを書き出しました。");
  } catch {
    announce("画像を書き出せませんでした。背景画像のサイズを小さくして再度お試しください。");
  } finally {
    output.width = output.height = 1;
    exporting = false;
    syncButtons();
  }
}
byId("save").addEventListener("click", () => exportCards(false));
byId("save-all").addEventListener("click", () => exportCards(true));
byId("help").addEventListener("click", () => byId("guide").showModal());
byId("close-guide").addEventListener("click", () => byId("guide").close());
document.fonts.addEventListener("loadingdone", preview);
syncStyle();
syncRoster();
loadBackground("suminagashi", null);
