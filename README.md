# TableSnap — 100% Offline Web Table to Clean CSV, Excel & JSON (Chrome Extension MV3)

Extract any HTML `<table>` on any webpage into **Excel-ready UTF-8-BOM CSV**, **one-click Clipboard TSV** (paste straight into Excel / Google Sheets), or **structured JSON** — with zero cloud uploads, zero tracking, and minimal permissions (`activeTab`, `scripting`).

## Features
- **100% Offline & Private**: Runs locally inside your browser; never sends page data to any server.
- **Real `colspan` & `rowspan` Expansion**: Keeps merged headers and grouped rows aligned for Excel pivot tables.
- **Smart Currency & Number Cleaning**: Optional toggle turns `$1,234.50`, `($450.00)`, `NT$ 12,800` into clean numeric columns (`1234.50`, `-450.00`, `12800`).
- **Excel-Safe UTF-8 BOM CSV**: Opens cleanly in Microsoft Excel without garbled Chinese/Japanese/UTF-8 text.
- **Visual Table Highlighting**: Hover any detected table in the popup to highlight and scroll to it on the page.

## Install Locally (Developer Mode)
1. Download or clone this repository.
2. Open `chrome://extensions/` and turn on **Developer mode**.
3. Click **Load unpacked** and select this folder.

## Run Automated Unit Tests
```bash
node tests/test_lib.mjs
```

## Need Batch Local PDF Invoices / Receipts → Multi-Sheet Excel?
Check out our offline **Pro Automation Toolkits** (PayPal / Card / Crypto): [https://soldevtools.sell.app](https://soldevtools.sell.app)

## More Free Offline Tools

- Free browser calculators: https://tlf2232003-lgtm.github.io/dev-finance-tools/
- pdf-invoice-csv-lite (PyPI): https://pypi.org/project/pdf-invoice-csv-lite/ — offline PDF invoices/receipts to CSV
- Open-source MIT repos: https://github.com/tlf2232003-lgtm/pdf-invoice-csv-lite · https://github.com/tlf2232003-lgtm/llm-cost-auditor-lite · https://github.com/tlf2232003-lgtm/sol-fee-inspector · https://github.com/tlf2232003-lgtm/tablesnap-chrome-extension
- Pro automation toolkits: https://soldevtools.sell.app
