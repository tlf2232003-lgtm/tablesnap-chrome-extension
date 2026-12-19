// Pure, zero-dependency table normalization & serialization utilities.
// Shared by popup.js and automated unit tests.

export function cleanCellText(raw, { normalizeNumbers = false } = {}) {
  let s = String(raw ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\r?\n+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (normalizeNumbers && s) {
    // Convert formatted currency/numbers like "$1,234.50", "(450.00)", "€ 99.5" -> clean numeric string
    const negParens = s.match(/^\(\s*([$€£¥NT$USD\s]*)([\d,]+(?:\.\d+)?)\s*\)$/);
    if (negParens) {
      return "-" + negParens[2].replace(/,/g, "");
    }
    const curr = s.match(/^([+-]?)\s*(?:NT\$|US\$|USD|EUR|GBP|JPY|[$€£¥])\s*([\d,]+(?:\.\d+)?)$/);
    if (curr) {
      return (curr[1] === "-" ? "-" : "") + curr[2].replace(/,/g, "");
    }
    const commaNum = s.match(/^([+-]?[\d]{1,3}(?:,\d{3})+(?:\.\d+)?)$/);
    if (commaNum) {
      return commaNum[1].replace(/,/g, "");
    }
  }
  return s;
}

export function matrixToCsv(rows, { bom = true } = {}) {
  const escape = (val) => {
    const s = String(val ?? "");
    if (/[",\r\n]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  };
  const body = rows.map((row) => row.map(escape).join(",")).join("\r\n");
  return (bom ? "\uFEFF" : "") + body + "\r\n";
}

export function matrixToTsv(rows) {
  return rows
    .map((row) =>
      row
        .map((val) => String(val ?? "").replace(/\t/g, " ").replace(/\r?\n/g, " "))
        .join("\t")
    )
    .join("\n");
}

export function matrixToJson(rows) {
  if (!rows.length) return "[]";
  const headers = rows[0].map((h, idx) => (h && h.trim() ? h.trim() : `col_${idx + 1}`));
  // Deduplicate duplicate header names cleanly
  const seen = new Map();
  const uniqueHeaders = headers.map((h) => {
    const count = seen.get(h) || 0;
    seen.set(h, count + 1);
    return count === 0 ? h : `${h}_${count + 1}`;
  });
  const records = rows.slice(1).map((row) => {
    const obj = {};
    uniqueHeaders.forEach((key, i) => {
      obj[key] = row[i] ?? "";
    });
    return obj;
  });
  return JSON.stringify(records, null, 2);
}

// Expand a grid of row objects [{ cells: [{ text, colSpan, rowSpan }] }] into a rectangular 2D string matrix.
export function expandTableGrid(rowSpecs, options = {}) {
  const grid = [];
  for (let r = 0; r < rowSpecs.length; r++) {
    if (!grid[r]) grid[r] = [];
    let c = 0;
    for (const cell of rowSpecs[r].cells) {
      while (grid[r][c] !== undefined) c++;
      const text = cleanCellText(cell.text, options);
      const rs = Math.max(1, Number(cell.rowSpan) || 1);
      const cs = Math.max(1, Number(cell.colSpan) || 1);
      for (let dr = 0; dr < rs; dr++) {
        if (!grid[r + dr]) grid[r + dr] = [];
        for (let dc = 0; dc < cs; dc++) {
          // Fill spanned slots with empty string on secondary rows/cols? Better: repeat text for Excel pivot compatibility
          grid[r + dr][c + dc] = dr === 0 && dc === 0 ? text : text;
        }
      }
      c += cs;
    }
  }
  const maxCols = grid.reduce((m, row) => Math.max(m, row.length), 0);
  return grid.map((row) => {
    const padded = new Array(maxCols);
    for (let i = 0; i < maxCols; i++) {
      padded[i] = row[i] ?? "";
    }
    return padded;
  });
}
