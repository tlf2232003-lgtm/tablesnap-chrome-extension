import { expandTableGrid, matrixToCsv, matrixToTsv, matrixToJson } from "./lib.js";

const statusEl = document.getElementById("status");
const listEl = document.getElementById("tableList");
const normNumsEl = document.getElementById("normNums");
const rescanBtn = document.getElementById("rescanBtn");

let activeTabId = null;
let lastScanned = [];

// Injected directly into the active tab via chrome.scripting.executeScript
function extractTablesInPage() {
  const tables = Array.from(document.querySelectorAll("table"));
  const results = [];
  tables.forEach((tbl, domIndex) => {
    const rect = tbl.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const rows = Array.from(tbl.querySelectorAll("tr")).filter((tr) => tr.closest("table") === tbl);
    if (rows.length < 2) return;

    const rowSpecs = rows
      .map((tr) => {
        const cells = Array.from(tr.children)
          .filter((el) => el.tagName === "TD" || el.tagName === "TH")
          .map((el) => ({
            text: el.innerText || el.textContent || "",
            colSpan: el.colSpan || 1,
            rowSpan: el.rowSpan || 1,
          }));
        return { cells };
      })
      .filter((r) => r.cells.length > 0);

    if (rowSpecs.length < 2) return;
    const maxCols = Math.max(...rowSpecs.map((r) => r.cells.length));
    if (maxCols < 2) return;

    const caption =
      tbl.querySelector("caption")?.innerText?.trim() ||
      tbl.getAttribute("aria-label") ||
      tbl.id ||
      `Table #${results.length + 1}`;

    results.push({
      domIndex,
      caption,
      rowSpecs,
    });
  });
  return {
    pageTitle: document.title || "table",
    tables: results,
  };
}

function highlightTableInPage(domIndex, active) {
  const tables = Array.from(document.querySelectorAll("table"));
  tables.forEach((t) => {
    if (t.dataset.tablesnapPrevOutline !== undefined) {
      t.style.outline = t.dataset.tablesnapPrevOutline;
      delete t.dataset.tablesnapPrevOutline;
    }
  });
  if (active && tables[domIndex]) {
    const t = tables[domIndex];
    t.dataset.tablesnapPrevOutline = t.style.outline || "";
    t.style.outline = "3px solid #38bdf8";
    t.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

function slugify(s) {
  return String(s || "table")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "table";
}

function triggerDownload(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderList(pageTitle) {
  listEl.innerHTML = "";
  if (!lastScanned.length) {
    statusEl.textContent = "No data tables found on this page.";
    return;
  }
  statusEl.textContent = `Found ${lastScanned.length} table${lastScanned.length === 1 ? "" : "s"} — 100% offline extraction.`;

  const opts = { normalizeNumbers: normNumsEl.checked };

  lastScanned.forEach((tbl, idx) => {
    const matrix = expandTableGrid(tbl.rowSpecs, opts);
    const rows = matrix.length;
    const cols = matrix[0]?.length || 0;
    const headerPreview = (matrix[0] || []).filter(Boolean).slice(0, 5).join(" | ") || "(no header)";

    const li = document.createElement("li");
    li.className = "item";
    li.innerHTML = `
      <div class="item-top">
        <span class="item-title">${tbl.caption.replace(/</g, "&lt;")}</span>
        <span class="badge">${rows} × ${cols}</span>
      </div>
      <div class="preview" title="${headerPreview.replace(/"/g, "&quot;")}">${headerPreview.replace(/</g, "&lt;")}</div>
      <div class="actions">
        <button class="btn-primary" data-act="csv">CSV (Excel)</button>
        <button data-act="tsv">Copy TSV</button>
        <button data-act="json">JSON</button>
      </div>
    `;

    li.addEventListener("mouseenter", () => {
      if (activeTabId !== null) {
        chrome.scripting.executeScript({
          target: { tabId: activeTabId },
          func: highlightTableInPage,
          args: [tbl.domIndex, true],
        }).catch(() => {});
      }
    });
    li.addEventListener("mouseleave", () => {
      if (activeTabId !== null) {
        chrome.scripting.executeScript({
          target: { tabId: activeTabId },
          func: highlightTableInPage,
          args: [tbl.domIndex, false],
        }).catch(() => {});
      }
    });

    const baseName = `${slugify(pageTitle)}-table-${idx + 1}`;
    li.querySelector('[data-act="csv"]').addEventListener("click", () => {
      const m = expandTableGrid(tbl.rowSpecs, { normalizeNumbers: normNumsEl.checked });
      triggerDownload(`${baseName}.csv`, matrixToCsv(m, { bom: true }), "text/csv;charset=utf-8");
    });
    li.querySelector('[data-act="tsv"]').addEventListener("click", async (ev) => {
      const m = expandTableGrid(tbl.rowSpecs, { normalizeNumbers: normNumsEl.checked });
      await navigator.clipboard.writeText(matrixToTsv(m));
      const btn = ev.currentTarget;
      const old = btn.textContent;
      btn.textContent = "Copied!";
      setTimeout(() => (btn.textContent = old), 1200);
    });
    li.querySelector('[data-act="json"]').addEventListener("click", () => {
      const m = expandTableGrid(tbl.rowSpecs, { normalizeNumbers: normNumsEl.checked });
      triggerDownload(`${baseName}.json`, matrixToJson(m), "application/json;charset=utf-8");
    });

    listEl.appendChild(li);
  });
}

async function scanActiveTab() {
  statusEl.textContent = "Scanning tables on this page…";
  listEl.innerHTML = "";
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !tab.url || /^(chrome|edge|about|chrome-extension):/.test(tab.url)) {
      statusEl.textContent = "Open any regular webpage with a table to export.";
      return;
    }
    activeTabId = tab.id;
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractTablesInPage,
    });
    lastScanned = result?.tables || [];
    renderList(result?.pageTitle || "table");
  } catch (err) {
    statusEl.textContent = `Could not inspect this page: ${err.message}`;
  }
}

normNumsEl.addEventListener("change", () => renderList("table"));
rescanBtn.addEventListener("click", scanActiveTab);
scanActiveTab();
