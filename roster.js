"use strict";

const instanceHeader = /第\s*([1-4１-４一二三四])\s*インスタンス/u;
const instanceDigits = "一二三四";

function headerIndex(cell) {
  const match = cell.match(instanceHeader);
  if (!match) return null;
  const digit = match[1].normalize("NFKC");
  return instanceDigits.includes(digit) ? instanceDigits.indexOf(digit) : Number(digit) - 1;
}

function cleanName(cell) {
  if (["キャスト", "スタッフ"].includes(cell.trim())) return "";
  return cell.replace(/[\[［]IL[\]］]/gu, "")
    .replace(/[(（](わかんね|後半)[)）]/gu, "")
    .replace(/[\[［]ゲスト[\]］]|ゲスト/gu, "").trim();
}

function rosterNames(text) {
  return text.split(/\r\n?|\n/u).map(cleanName).filter(Boolean);
}

function readTable(text) {
  const rows = text.split(/\r\n?|\n/u).filter(row => row.includes("\t") || row.trim())
    .map(row => row.split("\t").map(cell => cell.trim()));
  const width = rows.reduce((longest, row) => Math.max(longest, row.length), 0);
  if (width < 2 && !rows.some(row => headerIndex(row[0]) !== null)) return null;

  // A:H and B:H include the role columns between the four name columns.
  const columns = width >= 8 ? [1, 3, 5, 7] : width === 7 ? [0, 2, 4, 6] :
    Array.from({ length: Math.min(width, 4) }, (_, i) => i);
  const targets = columns.map((_, i) => i);
  const groups = new Map();
  for (const row of rows) {
    if (row.some(cell => headerIndex(cell) !== null)) {
      columns.forEach((col, i) => {
        const index = headerIndex(row[col] || "") ??
          (width >= 7 && col > 0 ? headerIndex(row[col - 1] || "") : null);
        if (index !== null) {
          targets[i] = index;
          if (!groups.has(index)) groups.set(index, []);
        }
      });
      continue;
    }
    columns.forEach((col, i) => {
      const index = targets[i];
      if (!groups.has(index)) groups.set(index, []);
      const cell = row[col] || "";
      if (cleanName(cell)) groups.get(index).push(cell);
    });
  }
  return groups;
}

function duplicatedNames(groups) {
  const locations = new Map();
  groups.forEach((names, index) => {
    for (const name of new Set(names)) {
      if (!locations.has(name)) locations.set(name, []);
      locations.get(name).push(index + 1);
    }
  });
  return [...locations].filter(([, positions]) => positions.length > 1);
}
