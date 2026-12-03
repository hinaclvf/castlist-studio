"use strict";

function rosterNames(text) {
  return text === "" ? [] : text.split(/\r\n?|\n/u);
}

function hasText(line) {
  return /\S/u.test(line);
}

function readTable(text) {
  if (!text.includes("\t")) return null;
  const rows = rosterNames(text).map(row => row.split("\t"));
  const width = rows.reduce((longest, row) => Math.max(longest, row.length), 0);
  let columns;
  if (width <= 4) columns = Array.from({ length: width }, (_, i) => i);
  else if (width === 7) columns = [0, 2, 4, 6];
  else if (width === 8) columns = [1, 3, 5, 7];
  else return null;
  return new Map(columns.map((column, index) => [index, rows.map(row => row[column] ?? "")]));
}

function duplicatedNames(groups) {
  const locations = new Map();
  groups.forEach((names, index) => {
    for (const name of new Set(names.filter(hasText))) {
      if (!locations.has(name)) locations.set(name, []);
      locations.get(name).push(index + 1);
    }
  });
  return [...locations].filter(([, positions]) => positions.length > 1);
}
