import assert from "node:assert/strict";
import { cleanCellText, expandTableGrid, matrixToCsv, matrixToTsv, matrixToJson } from "../lib.js";

// 1. Currency & negative accounting parenthesis normalization
assert.equal(cleanCellText("  $1,234.50 \n ", { normalizeNumbers: true }), "1234.50");
assert.equal(cleanCellText("($450.00)", { normalizeNumbers: true }), "-450.00");
assert.equal(cleanCellText("NT$ 12,800", { normalizeNumbers: true }), "12800");
assert.equal(cleanCellText("1,000,000", { normalizeNumbers: true }), "1000000");
assert.equal(cleanCellText("$1,234.50", { normalizeNumbers: false }), "$1,234.50");

// 2. Colspan + rowspan expansion
const grid = expandTableGrid(
  [
    { cells: [{ text: "Region", rowSpan: 2 }, { text: "Q1 Sales", colSpan: 2 }] },
    { cells: [{ text: "Jan" }, { text: "Feb" }] },
    { cells: [{ text: "Taipei" }, { text: "$1,200.50" }, { text: "($50.00)" }] },
  ],
  { normalizeNumbers: true }
);
assert.deepEqual(grid, [
  ["Region", "Q1 Sales", "Q1 Sales"],
  ["Region", "Jan", "Feb"],
  ["Taipei", "1200.50", "-50.00"],
]);

// 3. UTF-8 BOM CSV with quotes, commas, and CJK characters
const csv = matrixToCsv([
  ["名稱", "備註", "金額"],
  ["發票, #1", '含 "雙引號"', "1200.50"],
]);
assert.ok(csv.startsWith("\uFEFF"), "CSV must start with UTF-8 BOM for Excel compatibility");
assert.ok(csv.includes('"發票, #1","含 ""雙引號""",1200.50'));

// 4. TSV & JSON export with duplicate header deduplication
const tsv = matrixToTsv([["A", "B"], ["1", "2"]]);
assert.equal(tsv, "A\tB\n1\t2");

const json = JSON.parse(matrixToJson([["Name", "Name"], ["Alpha", "Beta"]]));
assert.deepEqual(json, [{ Name: "Alpha", Name_2: "Beta" }]);

console.log("ALL 4 TableSnap test suites passed!");
