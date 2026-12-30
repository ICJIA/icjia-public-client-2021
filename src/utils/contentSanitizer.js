/**
 * Content Pipeline — intercepts all CMS (Strapi 3) content before display
 * to fix misspellings, SiteImprove false-positive triggers, and other
 * content-level issues that cannot be fixed at the CMS source.
 *
 * Architecture:
 *   The pipeline is a chain of plugin functions. Each plugin receives a
 *   string (HTML or plain text) and returns a transformed string. Plugins
 *   are executed in registration order.
 *
 *   Two parallel pipelines exist:
 *     - htmlPipeline:  for rendered HTML (article bodies, markdown output)
 *     - textPipeline:  for plain text (titles, summaries, meta tags)
 *
 * Usage:
 *   import { sanitizeContent, sanitizeText } from "@/utils/contentSanitizer";
 *
 *   // For HTML body content (after markdown render + DOMPurify):
 *   const cleanHtml = sanitizeContent(rawHtml);
 *
 *   // For plain text (titles, summaries):
 *   const cleanText = sanitizeText(rawText);
 *
 * Adding a new plugin:
 *   1. Write a function:  (text: string) => string
 *   2. Register it:       registerHtmlPlugin(myPlugin)
 *                    or:  registerTextPlugin(myPlugin)
 *                    or:  registerPlugin(myPlugin)  // both pipelines
 *   3. Plugins run in registration order after the built-in plugins.
 */

// ═══════════════════════════════════════════════════════════════════
// PLUGIN: fixMisspellings
// Corrects known CMS typos. Add new entries alphabetically.
// ═══════════════════════════════════════════════════════════════════

const MISSPELLINGS = [
  // Genuine typos (SiteImprove scan 2026-04-11)
  [/\bactivites\b/gi, "activities"],
  [/\bandthe\b/gi, "and the"],
  [/\bAssesing\b/gi, "Assessing"],
  [/\bBehavorial\b/gi, "Behavioral"],
  [/\bBuiding\b/gi, "Building"],
  [/\bChallange\b/gi, "Challenge"],
  [/\bCommunnity\b/gi, "Community"],
  [/\bcounites\b/gi, "counties"],
  [/\bDecription\b/gi, "Description"],
  [/\bdefendent\b/gi, "defendant"],
  [/\beligilble\b/gi, "eligible"],
  [/\bfollowin\b(?!g)/gi, "following"],
  [/\bIlliois\b/gi, "Illinois"],
  [/\bIndependant\b/gi, "Independent"],
  [/\bindependantly\b/gi, "independently"],
  [/\bInitative\b/gi, "Initiative"],
  [/\bInstitue\b/gi, "Institute"],
  [/\bJounral\b/gi, "Journal"],
  [/\blangauge\b/gi, "language"],
  [/\bllinois\b/gi, "Illinois"],
  [/\bNewletter\b/gi, "Newsletter"],
  [/\boversite\b/gi, "oversight"],
  [/\bpayed\b/gi, "paid"],
  [/\bprogam\b(?!m)/gi, "program"],
  [/\bprograming\b/gi, "programming"],
  [/\bReserah\b/gi, "Research"],
  [/\bReserach\b/gi, "Research"],
  [/\bResearh\b/gi, "Research"],
  [/\brepresenation\b/gi, "representation"],
  [/\bRetreived\b/gi, "Retrieved"],
  [/\bseperated\b/gi, "separated"],
  [/\bseperately\b/gi, "separately"],
  [/\bsubtance\b/gi, "substance"],
  [/\bTThe\b/g, "The"],
  // Retired mailbox still typed in CMS records (2026-12-21)
  [/\bcja\.irc@illinois\.gov\b/gi, "cja.info@illinois.gov"],
];

function fixMisspellings(text) {
  let result = text;
  for (const [pattern, replacement] of MISSPELLINGS) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

// ═══════════════════════════════════════════════════════════════════
// PLUGIN: fixApostrophes
// Restores apostrophes stripped by Strapi slug generation when those
// slugs leak into titles/headings. Only runs on text pipeline since
// HTML bodies rarely have this issue.
// ═══════════════════════════════════════════════════════════════════

const APOSTROPHES = [
  [/\bDont\b(?!')/g, "Don't"],
  [/\bWomens\b(?!')/g, "Women's"],
  [/\bCommunitys\b(?!')/g, "Community's"],
  [/\bCountys\b(?!')/g, "County's"],
  [/\bStates\sAttorneys\b/g, "State's Attorney's"],
];

function fixApostrophes(text) {
  let result = text;
  for (const [pattern, replacement] of APOSTROPHES) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

// ═══════════════════════════════════════════════════════════════════
// PLUGIN: fixCmsImages
// Adds alt attributes to CMS images that are missing them.
// ═══════════════════════════════════════════════════════════════════

function fixCmsImages(html) {
  // Add alt text to images missing the alt attribute entirely
  return html.replace(/<img\b((?![^>]*\balt\s*=)[^>]*)>/gi, (match, attrs) => {
    // Try to derive alt from src filename
    const srcMatch = attrs.match(/src=["']([^"']+)["']/i);
    let alt = "";
    if (srcMatch) {
      alt = srcMatch[1]
        .split("/")
        .pop()
        .replace(/[-_]/g, " ")
        .replace(/\.[^.]+$/, "")
        .replace(/\s[a-f0-9]{8,}$/i, "")
        .trim();
    }
    return `<img alt="${alt}"${attrs}>`;
  });
}

// ═══════════════════════════════════════════════════════════════════
// PLUGIN: fixCmsContrast
// Fixes white-on-light contrast issues in CMS inline styles/classes.
// ═══════════════════════════════════════════════════════════════════

function fixCmsContrast(html) {
  let result = html;

  // Fix dark backgrounds with conflicting color: #000!important.
  // CMS authors set background: #3C5984 (dark blue) but color: #000 (black),
  // making text invisible. Change text to white.
  result = result.replace(
    /background:\s*(#[2-5][0-9a-f]{5})\s*!important;\s*color:\s*#000\s*!important/gi,
    "background: $1 !important; color: #fff !important"
  );

  // Word-pasted tables use the default Office blue (#4F81BD) as the
  // header fill, which only yields 4.03:1 contrast against white text
  // (below the 4.5:1 AA minimum). Replace it with a darker shade
  // (#2E5E97, ~6.3:1) that is visually similar but compliant.
  // Covers both the bgcolor HTML attribute and the inline style form.
  result = result.replace(/bgcolor=["']#4F81BD["']/gi, 'bgcolor="#2E5E97"');
  result = result.replace(/background(?:-color)?:\s*#4F81BD/gi, (m) =>
    m.replace(/#4F81BD/i, "#2E5E97")
  );
  result = result.replace(
    /background(?:-color)?:\s*rgb\(\s*79\s*,\s*129\s*,\s*189\s*\)/gi,
    (m) => m.replace(/rgb\([^)]*\)/i, "rgb(46, 94, 151)")
  );

  // Replace CSS named color "red" (#ff0000) — 3.99:1 on white, fails AA.
  // CMS authors paste "color: red" for deadlines/emphasis; swap to #c00
  // (5.89:1 on white, 5.74:1 on #f6f8fa), same visual intent, AA-compliant.
  result = result.replace(/color:\s*(red|#ff0000|#f00)\b/gi, "color: #c00");
  result = result.replace(
    /color:\s*rgb\(\s*255\s*,\s*0\s*,\s*0\s*\)/gi,
    "color: #c00"
  );

  // Convert .white-heading class to inline style.
  // DOMPurify strips <style> tags, so class-based colors like
  // .white-heading {color: #fff !important} are lost after sanitization.
  // Inject inline color directly on elements that use the class.
  result = result.replace(
    /\{\.white-heading\b/g,
    '{style="color: #fff !important" .white-heading'
  );

  // Also handle HTML elements with class="white-heading" (non-markdown)
  result = result.replace(
    /class="([^"]*\bwhite-heading\b[^"]*)"/g,
    (match, classes) => {
      return `class="${classes}" style="color: #fff !important"`;
    }
  );

  return result;
}

// ═══════════════════════════════════════════════════════════════════
// PLUGIN: fixCmsTables
// Eliminates SiteImprove SC 1.3.1 "Table cell missing context" and
// "No data cells assigned to table header" by assigning proper
// scope/headers/id relationships at pre-render time.
//
// For simple tables: ensures thead/tbody exist, adds scope="col" to
// column headers and scope="row" to row headers.
//
// For complex tables (colspan/rowspan): assigns unique id to every
// <th>, computes the set of governing headers for each <td>, and
// writes the ids into a headers="..." attribute. Removes scope on
// complex tables because headers supersedes scope per WCAG H43.
//
// Also repairs tables with only <th> rows (orphan headers) by marking
// them as presentational so SiteImprove does not flag them as broken
// data tables.
// ═══════════════════════════════════════════════════════════════════

let tableIdCounter = 0;

function fixCmsTables(html) {
  if (!html || typeof html !== "string") return html;
  if (html.indexOf("<table") === -1) return html;

  let doc;
  try {
    doc = new DOMParser().parseFromString(html, "text/html");
  } catch (_e) {
    return html;
  }
  const tables = doc.querySelectorAll("table");
  if (!tables.length) return html;

  tables.forEach((table) => {
    const tableIdx = tableIdCounter++;
    // Strip zero-cell rows first. markdown-it-multimd-table emits an empty
    // <tr></tr> for section-label rows authored as `| Label ||` (the trailing
    // colspan pipes drop the cell). Those empty rows are SiteImprove sia-r68
    // "Container element is empty"; an empty *leading* row also makes
    // getColumnCount() return 0, which aborts complex-table header assignment
    // and cascades into sia-r77/r46. A cell-less row conveys nothing, so
    // removing it is safe and clears all three at once.
    removeEmptyRows(table);
    // TH elements should not carry headers attrs — they define, not
    // reference, headers. CMS authors sometimes paste tables with stale
    // headers="..." on TH cells pointing at non-existent ids (axe
    // td-headers-attr). Strip them so nothing references a bad id.
    table
      .querySelectorAll("th[headers]")
      .forEach((th) => th.removeAttribute("headers"));
    ensureTableStructure(doc, table);

    // A single-column table conveys no row/column relationships — it is a
    // list styled as a table (CMS authors do this for bordered lists, often
    // with an empty header cell). Its cells then reference an empty/missing
    // header and SiteImprove sia-r77 flags them as "missing context". Mark
    // the table presentational and skip the data-table passes.
    if (markPresentationalIfSingleColumn(doc, table)) return;

    // Repairs to what the author typed, before headers are worked out.
    dropSurplusBlankHeader(table);
    joinRepeatedLabels(doc, table);
    promoteSubheadingRows(doc, table);

    // Always run the simple-table pass first — it promotes row-label
    // <td>s to <th scope="row"> and ensures <th scope="col"> on the
    // header row. Then always run the complex-table pass to assign
    // explicit id/headers attributes on every cell, which satisfies
    // SiteImprove sia-r46 "No data cells assigned to table header"
    // unambiguously (H43 allows scope OR headers; explicit headers
    // attrs are the safer option across scanner interpretations).
    fixSimpleTable(doc, table);
    // Empty <th> cells cannot label anything: left in place they are orphan
    // headers (sia-r46 "no data cells assigned") or give referencing cells no
    // context (sia-r77). Demote them to blank <td>s — the
    // W3C pattern for the blank corner between row and column headers — after
    // promotion (which may create empty <th>) and before id/headers wiring.
    demoteEmptyHeaderCells(doc, table);
    joinBlankCorner(table);
    fixComplexTable(doc, table, tableIdx);

    handleOrphanHeaders(doc, table);
  });

  return doc.body.innerHTML;
}

// Remove rows that contain no cells at all (see call site for why).
function removeEmptyRows(table) {
  table.querySelectorAll("tr").forEach((tr) => {
    if (tr.querySelectorAll("th, td").length === 0) tr.remove();
  });
}

// If no row has more than one cell, the table is single-column: it carries no
// tabular relationships. Mark it role="presentation" and strip header
// semantics so its cells are not treated as data cells (sia-r77). Returns
// true when it marked the table.
function markPresentationalIfSingleColumn(doc, table) {
  const rows = Array.from(table.querySelectorAll("tr"));
  if (!rows.length) return false;
  let maxCols = 0;
  rows.forEach((row) => {
    let n = 0;
    row.querySelectorAll("th, td").forEach((c) => {
      n += parseInt(c.getAttribute("colspan") || "1", 10);
    });
    if (n > maxCols) maxCols = n;
  });
  if (maxCols > 1) return false;
  makePresentational(doc, table);
  return true;
}

// Mark a table as layout. It may hold no <th> then: each becomes a <td> that
// looks the same (.cell-heading), or a blank one when it is empty.
function makePresentational(doc, table) {
  table.setAttribute("role", "presentation");
  table.querySelectorAll("th").forEach((th) => {
    const td = doc.createElement("td");
    const blank =
      !(th.textContent || "").trim() && !th.querySelector(CELL_MEDIA_SELECTOR);
    if (blank) {
      td.setAttribute(BLANK_CORNER, "");
    } else {
      for (const attr of th.attributes) {
        if (/^(scope|id|headers|abbr)$/.test(attr.name)) continue;
        td.setAttribute(attr.name, attr.value);
      }
      td.classList.add("cell-heading");
      td.innerHTML = th.innerHTML;
    }
    th.parentNode.replaceChild(td, th);
  });
}

// Marks a cell that is blank on purpose, so that it is not filled with "No
// data" and gets no headers. It used to be role="presentation", which a cell
// of a data table may not have (ARIA in HTML): it takes the cell out of its
// row, and a screen reader can then count the columns wrongly (WCAG 4.1.2).
const BLANK_CORNER = "data-blank-corner";

// Convert empty <th> cells (no text, no media) to blank <td>s so they carry
// no header semantics. fixCmsEmptyTableCells skips the marked cells, so these
// stay empty rather than being filled with the "No data" placeholder (a blank
// corner is not missing data).
function demoteEmptyHeaderCells(doc, table) {
  table.querySelectorAll("th").forEach((th) => {
    if ((th.textContent || "").trim()) return;
    if (th.querySelector(CELL_MEDIA_SELECTOR)) return;
    const td = doc.createElement("td");
    for (const attr of th.attributes) {
      if (/^(scope|id|style|bgcolor)$/.test(attr.name)) continue;
      td.setAttribute(attr.name, attr.value);
    }
    td.setAttribute(BLANK_CORNER, "");
    // A color of its own would make the blank cell a visible data cell with
    // no header (sia-r77). On the row it looks the same.
    const color = th.style.backgroundColor || th.getAttribute("bgcolor");
    const row = th.parentNode;
    if (color && !row.style.backgroundColor) row.style.backgroundColor = color;
    th.parentNode.replaceChild(td, th);
  });
}

function ensureTableStructure(doc, table) {
  // If no <thead> but first row is all-<th>, wrap it in <thead>
  if (!table.querySelector("thead")) {
    const firstRow = table.querySelector("tr");
    if (firstRow && firstRow.children.length > 0) {
      const allTh = Array.from(firstRow.children).every(
        (c) => c.tagName === "TH"
      );
      if (allTh) {
        const thead = doc.createElement("thead");
        table.insertBefore(thead, table.firstChild);
        thead.appendChild(firstRow);
      }
    }
  }

  // If rows exist outside <thead>/<tbody>, wrap them in <tbody>
  if (!table.querySelector("tbody")) {
    const looseRows = Array.from(table.children).filter(
      (c) => c.tagName === "TR"
    );
    if (looseRows.length) {
      const tbody = doc.createElement("tbody");
      looseRows.forEach((r) => tbody.appendChild(r));
      table.appendChild(tbody);
    }
  }

  normalizeRaggedRows(doc, table);
}

// CMS authors sometimes add a "continuation" row with a single cell in
// an otherwise multi-column table, used as a visual spillover of the
// previous row's data ("Performance Period | September 1, 2025, to"
// followed by a single-cell row "June 30. 2026"). Markdown or the CMS
// editor may emit that lone cell as <th> — which, after fixComplexTable
// assigns it an id, becomes a header that no <td> in the table
// references, triggering SiteImprove sia-r46 "No data cells assigned
// to table header". Convert any single-cell row in a multi-column
// table into <td colspan="N"> so the cell is semantically data, not a
// header, and gets properly associated with the column headers above
// via the usual headers="..." assignment.
//
// A row whose other columns are taken by cells spanning down from the rows
// above (a label with rowspan, in the rows of its group) is not a
// continuation row: its one cell already fills the row, and a colspan would
// add a column the table does not have.
function normalizeRaggedRows(doc, table) {
  const allRows = Array.from(table.querySelectorAll("tr"));
  if (allRows.length < 2) return;
  let maxCols = 0;
  const coveredFromAbove = allRows.map(() => 0);
  allRows.forEach((row, rowIdx) => {
    let count = 0;
    row.querySelectorAll("th, td").forEach((cell) => {
      const cs = cellSpan(cell, "colspan");
      count += cs;
      for (let r = 1; r < cellSpan(cell, "rowspan"); r++) {
        if (rowIdx + r < allRows.length) coveredFromAbove[rowIdx + r] += cs;
      }
    });
    if (count > maxCols) maxCols = count;
  });
  if (maxCols < 2) return;

  allRows.forEach((row, rowIdx) => {
    const cells = row.querySelectorAll("th, td");
    if (cells.length !== 1) return;
    const cell = cells[0];
    const currentSpan = parseInt(cell.getAttribute("colspan") || "1", 10);
    const span = maxCols - coveredFromAbove[rowIdx];
    if (currentSpan >= span) return;
    if (cell.tagName === "TH") {
      // Downgrade to <td colspan="span">
      const td = doc.createElement("td");
      td.innerHTML = cell.innerHTML;
      for (const attr of cell.attributes) {
        if (attr.name === "scope" || attr.name === "id") continue;
        td.setAttribute(attr.name, attr.value);
      }
      td.setAttribute("colspan", String(span));
      cell.parentNode.replaceChild(td, cell);
    } else {
      cell.setAttribute("colspan", String(span));
    }
  });
}

function promoteRowTdsToColumnHeaders(doc, row) {
  // Skip "No data" filler cells — they are corner/spacer positions in
  // two-level header rows. Promoting them to <th> creates orphan headers
  // that sia-r46 flags as "no data cells assigned to table header".
  row.querySelectorAll("td").forEach((td) => {
    const sr = td.querySelector(".sr-only");
    if (sr && sr.textContent.trim() === "No data") return;
    const th = doc.createElement("th");
    th.innerHTML = td.innerHTML;
    for (const attr of td.attributes) {
      th.setAttribute(attr.name, attr.value);
    }
    if (!th.getAttribute("scope")) th.setAttribute("scope", "col");
    td.parentNode.replaceChild(th, td);
  });
  row.querySelectorAll("th").forEach((th) => {
    if (!th.getAttribute("scope")) th.setAttribute("scope", "col");
  });
}

function isLikelyHeaderRow(row) {
  const cells = Array.from(row.querySelectorAll("td, th"));
  if (cells.length < 2) return false;
  if (cells.some((c) => c.hasAttribute("bgcolor"))) return true;
  const nonFiller = cells.filter((c) => {
    const sr = c.querySelector(".sr-only");
    return !(sr && sr.textContent.trim() === "No data");
  });
  if (nonFiller.length < 2) return false;
  const allBolded = nonFiller.every((c) => c.querySelector("strong, b"));
  if (!allBolded) return false;
  const avgLen =
    nonFiller.reduce((a, c) => a + (c.textContent || "").trim().length, 0) /
    nonFiller.length;
  return avgLen < 15;
}

// ── Tables authored without any <th> (WCAG 1.3.1) ──────────────────────
// A CMS table with no header cells at all used to get row headers from its
// first column, whatever that column held, and no column headers. In a table
// whose header row is styled only by class (the opioid article's Table 1,
// "Methadone | Buprenorphine | Naltrexone") every fact was then announced
// under a "row header" from the Methadone column. Such a table now gets its
// header row as column headers, and row headers only when its first column
// really labels the rows. The decision is made once, on the first pass, and
// kept on the table as data-row-headers="none": later passes see <th> cells
// and cannot tell an inferred header row from an authored one.
const NO_ROW_HEADERS_ATTR = "data-row-headers";
// A number, with or without a count or share after it: "1,032", "30.8 (4)".
const NUMBER_RX = /^[$(<>~+\-–]*[\d.,]+%?\)?\*?(\s*\([\d.,]+%?\))?$/;

const cellText = (cell) => {
  const sr = cell.querySelector(".sr-only");
  if (sr && sr.textContent.trim() === "No data") return "";
  return (cell.textContent || "").trim();
};
const cellSpan = (cell, name) => parseInt(cell.getAttribute(name) || "1", 10);

// Bold by <strong>/<b>, by a "bold" class, or by an inline font-weight.
function looksBold(cell) {
  if (cell.querySelector("strong, b")) return true;
  if (/(^|\s)bold(\s|$)/i.test(cell.getAttribute("class") || "")) return true;
  const m = (cell.getAttribute("style") || "").match(
    /font-weight\s*:\s*([^;]+)/i
  );
  return !!m && (/bold/i.test(m[1]) || parseInt(m[1], 10) >= 600);
}

// Text labels in the first column beside numbers in the other columns.
function labelsBesideNumbers(rows) {
  return labelCellsBesideNumbers(rows.map((row) => Array.from(row.children)));
}

// The same test on rows given as arrays of cells, first cell the label.
function labelCellsBesideNumbers(cellRows) {
  let rowCount = 0;
  let labels = 0;
  let values = 0;
  let numbers = 0;
  cellRows.forEach((cells) => {
    if (cells.length < 2) return;
    rowCount++;
    const label = cellText(cells[0]);
    if (label && !NUMBER_RX.test(label)) labels++;
    cells.slice(1).forEach((cell) => {
      const text = cellText(cell);
      if (!text) return;
      values++;
      if (NUMBER_RX.test(text)) numbers++;
    });
  });
  return (
    rowCount > 0 &&
    values > 0 &&
    labels >= 0.8 * rowCount &&
    numbers >= 0.8 * values
  );
}

// For a table with no <th>: promote a styled or spanned first row (plus the
// rows its first cell spans) to column headers, and mark the table when its
// first column does not label the rows.
function inferHeaderRows(doc, table) {
  const rows = Array.from(table.querySelectorAll("tr"));
  if (rows.length < 2) return;
  const first = Array.from(rows[0].children);
  if (first.length < 2) return;
  const corner = first[0];
  const filled = first.filter((cell) => cellText(cell));
  const styled =
    first.some((cell) => cell.hasAttribute("bgcolor")) ||
    (filled.length >= 2 && filled.every(looksBold));
  const spanned =
    !cellText(corner) ||
    cellSpan(corner, "rowspan") > 1 ||
    first.some((cell) => cellSpan(cell, "colspan") > 1);
  if (!styled && !spanned) return;

  const headerCount = Math.min(
    Math.max(cellSpan(corner, "rowspan"), 1),
    rows.length - 1
  );
  const firstColumnLabelsRows =
    !cellText(corner) || // a blank corner above the row labels
    (headerCount > 1 && cellSpan(corner, "rowspan") >= headerCount) ||
    first.slice(1).some((cell) => cellSpan(cell, "colspan") > 1) ||
    labelsBesideNumbers(rows.slice(headerCount));

  rows
    .slice(0, headerCount)
    .forEach((row) => promoteRowTdsToColumnHeaders(doc, row));
  if (!firstColumnLabelsRows) table.setAttribute(NO_ROW_HEADERS_ATTR, "none");
}

// ── Repairs to CMS tables as typed (WCAG 1.3.1) ────────────────────────

const isBlankCell = (cell) =>
  !cellText(cell) && !cell.querySelector(CELL_MEDIA_SELECTOR);
const rowWidth = (row) =>
  Array.from(row.children).reduce((n, c) => n + cellSpan(c, "colspan"), 0);
const hasRowspan = (table) =>
  Array.from(table.querySelectorAll("[rowspan]")).some(
    (cell) => cellSpan(cell, "rowspan") > 1
  );

// A stray "|" at the start of the header line puts a blank cell before the
// first heading. Every heading then stands one column to the right of its
// data, and "County" is announced under "Housing authority". Remove the blank
// when the header row is exactly one cell wider than every other row.
function dropSurplusBlankHeader(table) {
  const rows = Array.from(table.querySelectorAll("tr"));
  if (rows.length < 2 || hasRowspan(table)) return;
  const [header, ...body] = rows;
  const first = header.children[0];
  if (!first || cellSpan(first, "colspan") > 1 || !isBlankCell(first)) return;
  const width = rowWidth(header);
  if (width > 2 && body.every((row) => rowWidth(row) === width - 1))
    first.remove();
}

// "Age | 25 - 35 | 30.8", then "(blank) | 36 - 50 | 38.5": the blank means
// "as above". Let the label span its rows, so each value is announced with it,
// and make the second column's items ("36 - 50") headers of their rows. Only
// where every row with a blank first cell is an item beside numbers.
function joinRepeatedLabels(doc, table) {
  if (hasRowspan(table)) return;
  const rows = Array.from(table.querySelectorAll("tbody tr"));
  const isItem = (cell) =>
    !isBlankCell(cell) && !NUMBER_RX.test(cellText(cell));
  const itemRow = ({ children: [, item, ...values] }) =>
    item &&
    isItem(item) &&
    values.some((c) => !isBlankCell(c)) &&
    values.every((c) => isBlankCell(c) || NUMBER_RX.test(cellText(c)));
  const blank = rows.filter((r) => r.children[0] && isBlankCell(r.children[0]));
  if (!blank.length || rows[0] === blank[0] || !rows.every(itemRow)) return;
  let label = null;
  rows.forEach((row) => {
    const [first, item] = row.children;
    promoteRowLabel(doc, item);
    if (!isBlankCell(first)) {
      label = first;
      return;
    }
    label.setAttribute("rowspan", cellSpan(label, "rowspan") + 1);
    first.remove();
  });
}

// A row in the body that heads the rows under it: "(blank) | Number | %", or
// a new set of column headings part-way down. Its first cell is blank, its
// other cells are words or years, and the rows below are labels beside numbers.
function promoteSubheadingRows(doc, table) {
  if (hasRowspan(table) || !table.querySelector("th")) return;
  const rows = Array.from(table.querySelectorAll("tbody tr"));
  const isSubheading = rows.map((row) => {
    const [first, ...rest] = row.children;
    const filled = rest.filter((cell) => !isBlankCell(cell));
    return (
      Boolean(first) &&
      isBlankCell(first) &&
      filled.length > 1 &&
      filled.every((cell) => {
        const text = cellText(cell);
        return !NUMBER_RX.test(text) || /^(19|20)\d\d$/.test(text);
      })
    );
  });
  rows.forEach((row, i) => {
    if (!isSubheading[i]) return;
    const next = isSubheading.indexOf(true, i + 1);
    const below = rows.slice(i + 1, next === -1 ? undefined : next);
    if (!labelsBesideNumbers(below)) return;
    // Blank cells become spacers, as in the header row (demoteEmptyHeaderCells).
    promoteRowTdsToColumnHeaders(doc, row);
  });
}

// Two rows of column headings, the second of them in the body, with a blank
// corner cell in each ("(blank) | Men | Women", then "(blank) | Number | % ").
// Both rows belong in the <thead>, and the two blanks are one corner. The same
// holds for blanks side by side in the first row, over two columns of labels.
function joinBlankCorner(table) {
  const head = table.querySelectorAll("thead tr");
  const isCorner = (cell) =>
    Boolean(cell) && cell.hasAttribute(BLANK_CORNER) && isBlankCell(cell);
  const first = table.querySelector("tr");
  if (!first || !isCorner(first.children[0])) return;
  const corner = first.children[0];
  const body = table.querySelector("tbody tr");
  if (head.length === 1 && head[0] === first && body && !hasRowspan(table)) {
    const [blank, ...headings] = Array.from(body.children);
    const allHeadings =
      headings.length > 0 &&
      headings.every(
        (c) => c.tagName === "TH" && /^col/.test(c.getAttribute("scope") || "")
      );
    if (
      isCorner(blank) &&
      cellSpan(blank, "colspan") === cellSpan(corner, "colspan") &&
      allHeadings
    ) {
      first.parentNode.appendChild(body);
      blank.remove();
      corner.setAttribute("rowspan", "2");
    }
  }
  while (
    isCorner(corner.nextElementSibling) &&
    cellSpan(corner.nextElementSibling, "rowspan") ===
      cellSpan(corner, "rowspan")
  ) {
    const next = corner.nextElementSibling;
    corner.setAttribute(
      "colspan",
      cellSpan(corner, "colspan") + cellSpan(next, "colspan")
    );
    next.remove();
  }
}

function fixSimpleTable(doc, table) {
  // Strip stale headers attrs from <td> cells — simple tables use scope,
  // and CMS-authored headers="..." often reference non-TH ids (axe
  // td-headers-attr). scope on TH provides equivalent semantics.
  table
    .querySelectorAll("td[headers]")
    .forEach((td) => td.removeAttribute("headers"));

  // Anything inside <thead> is a column header by definition — promote
  // any <td> to <th scope="col"> (some CMS exports wrap header cells
  // in <td>).
  table
    .querySelectorAll("thead tr")
    .forEach((row) => promoteRowTdsToColumnHeaders(doc, row));

  // No header cells at all: find the header row, if any (see above).
  if (!table.querySelector("th")) inferHeaderRows(doc, table);
  const rowHeaders = table.getAttribute(NO_ROW_HEADERS_ATTR) !== "none";

  // Two-level / styled-td header pattern: the first <tbody> row may
  // actually be column headers rendered as styled <td> cells. Promote
  // it if it looks like headers AND the row after looks like data.
  const firstTbodyRow = table.querySelector("tbody tr");
  let promotedFirstTbody = false;
  if (firstTbodyRow && !firstTbodyRow.querySelector("th")) {
    if (isLikelyHeaderRow(firstTbodyRow)) {
      const next = firstTbodyRow.nextElementSibling;
      const nextFirst = next ? next.querySelector("td, th") : null;
      const nextText = nextFirst ? (nextFirst.textContent || "").trim() : "";
      if (nextText && !/^\d+[\d,.%$]*$/.test(nextText)) {
        promoteRowTdsToColumnHeaders(doc, firstTbodyRow);
        promotedFirstTbody = true;
      }
    }
  }

  // scope="col" on header row
  let headerRow = table.querySelector("thead tr");
  if (!headerRow) {
    const first = table.querySelector("tr");
    if (first && first.querySelector("th")) headerRow = first;
  }
  if (headerRow) {
    headerRow.querySelectorAll("th").forEach((th) => {
      if (!th.getAttribute("scope")) th.setAttribute("scope", "col");
    });
  }

  // A body row made only of <th> is a new set of column headings part-way
  // down ("Timing | Description | Example"): no cell in it labels the row.
  // Nor may a data cell reach down into it: then its headings are that cell's.
  const grid = tableGrid(table);
  table.querySelectorAll("tbody tr").forEach((row) => {
    const cells = Array.from(row.children);
    if (cells.length < 2 || cells.some((c) => c.tagName !== "TH")) return;
    const here = grid.slots[grid.rows.indexOf(row)];
    if (here.some((c) => c && c.parentNode !== row)) return;
    if (cells.some((c) => cellSpan(c, "rowspan") > 1)) return;
    if (cells.some((c) => c.getAttribute("scope"))) return;
    cells.forEach((th) => th.setAttribute("scope", "col"));
  });

  // scope="row" on first cell of each body row (or promote <td> to <th>)
  const bodyRows = table.querySelectorAll("tbody tr");
  const rows = bodyRows.length ? bodyRows : table.querySelectorAll("tr");
  const { position } = tableGrid(table);
  rows.forEach((row) => {
    if (row === headerRow) return;
    if (promotedFirstTbody && row === firstTbodyRow) return;
    const firstCell = row.querySelector("td:first-child, th:first-child");
    if (!firstCell) return;
    // In the rows of a group after its first, the first column is taken by
    // the group's label, which spans down from the first row, and the row's
    // first cell sits in the next column. That column is decided for the
    // whole group at once (labelGroupItems), not row by row.
    const at = position.get(firstCell);
    if (at && at.col > 0) return;
    if (firstCell.tagName === "TH") {
      if (!firstCell.getAttribute("scope"))
        firstCell.setAttribute("scope", "row");
      return;
    }
    // The first column does not label the rows (inferHeaderRows).
    if (!rowHeaders) return;
    // Don't promote the sole cell of a single-cell row. Such rows are
    // visual continuations of the previous row's data (handled by
    // normalizeRaggedRows into <td colspan="N">), not row labels.
    if (row.querySelectorAll("th, td").length < 2) return;
    promoteRowLabel(doc, firstCell);
  });
  if (rowHeaders) labelGroupItems(doc, table);
}

// Make a label cell a row header: a <td> holding text becomes
// <th scope="row">, and a <th> without a scope gets scope="row". Cells whose
// only content is the "No data" filler (placeholders for empty cells) and
// numbers are not row labels and are left alone.
function promoteRowLabel(doc, cell) {
  if (cell.tagName === "TH") {
    if (!cell.getAttribute("scope")) cell.setAttribute("scope", "row");
    return;
  }
  const srOnly = cell.querySelector(".sr-only");
  if (srOnly && srOnly.textContent.trim() === "No data") return;
  const text = (cell.textContent || "").trim();
  if (text.length > 0 && !/^\d+[\d,.%$]*$/.test(text)) {
    const th = doc.createElement("th");
    th.innerHTML = cell.innerHTML;
    for (const attr of cell.attributes) {
      th.setAttribute(attr.name, attr.value);
    }
    th.setAttribute("scope", "row");
    cell.parentNode.replaceChild(th, cell);
  }
}

// Where each cell sits on the table's grid, counting the rows and columns
// that cells spanning from above or from the left take up.
function tableGrid(table) {
  const rows = Array.from(table.querySelectorAll("tr"));
  const slots = rows.map(() => []);
  const position = new Map();
  rows.forEach((row, rowIdx) => {
    let col = 0;
    row.querySelectorAll("th, td").forEach((cell) => {
      while (slots[rowIdx][col]) col++;
      const rowspan = Math.max(1, cellSpan(cell, "rowspan") || 1);
      const colspan = Math.max(1, cellSpan(cell, "colspan") || 1);
      position.set(cell, { row: rowIdx, col, rowspan, colspan });
      for (let r = 0; r < rowspan && rowIdx + r < rows.length; r++) {
        for (let c = 0; c < colspan; c++) slots[rowIdx + r][col + c] = cell;
      }
      col += colspan;
    });
  });
  return { rows, slots, position };
}

// Rows grouped under a label in the first column that spans them
// (rowspan), like "Moderately or extremely open to offering MAT" over
// methadone, buprenorphine and naltrexone. The next column holds either
// each row's own label, beside the row's numbers, or data. It is decided
// once for the whole group, so every row of the group gets the same kind of
// cell there: the group's first row used to keep a data cell in that column
// ("methadone") while the other rows' cells, being their rows' first cells,
// became row headers, whatever they held (WCAG 1.3.1).
function labelGroupItems(doc, table) {
  const { rows, slots, position } = tableGrid(table);
  rows.forEach((row, rowIdx) => {
    const label = slots[rowIdx][0];
    if (!label || label.closest("thead")) return;
    const at = position.get(label);
    if (at.row !== rowIdx || at.rowspan < 2) return;
    // A blank corner or a column header spanning the header rows does not
    // label a group of body rows.
    if (label.hasAttribute(BLANK_CORNER)) return;
    if (/^col/.test(label.getAttribute("scope") || "")) return;
    const column = (cell) => (position.get(cell) || { col: -1 }).col;
    const groupRows = rows
      .slice(rowIdx, rowIdx + at.rowspan)
      .map((groupRow) =>
        Array.from(groupRow.querySelectorAll("th, td")).filter(
          (cell) => column(cell) >= at.colspan
        )
      );
    const items = groupRows
      .map((cells) => cells[0])
      .filter((cell) => cell && column(cell) === at.colspan);
    const itemsLabelRows =
      items.length === groupRows.length &&
      items.every((cell) => position.get(cell).rowspan === 1) &&
      labelCellsBesideNumbers(groupRows);
    if (itemsLabelRows) items.forEach((cell) => promoteRowLabel(doc, cell));
  });
}

// A header cell that labels its own row, or the rows it spans (a group),
// and not the cells below it.
const isRowHeader = (cell) => /^row/.test(cell.getAttribute("scope") || "");

// idPrefix: the runtime repair in src/a11y uses its own ("tbl"), so ids it
// adds never collide with the pipeline's.
function fixComplexTable(doc, table, tableIndex, idPrefix = "cmstbl") {
  const prefix = idPrefix + tableIndex + "-";
  const allRows = table.querySelectorAll("tr");
  if (!allRows.length) return;
  const numCols = getColumnCount(table);
  if (!numCols) return;

  const cellGrid = [];
  allRows.forEach(() => cellGrid.push(new Array(numCols).fill(null)));

  let thCounter = 0;
  allRows.forEach((row, rowIdx) => {
    let colIdx = 0;
    const cells = row.querySelectorAll("th, td");
    cells.forEach((cell) => {
      while (colIdx < numCols && cellGrid[rowIdx][colIdx] !== null) colIdx++;
      const rs = parseInt(cell.getAttribute("rowspan") || "1", 10);
      const cs = parseInt(cell.getAttribute("colspan") || "1", 10);

      if (cell.tagName === "TH") {
        if (!cell.getAttribute("id")) {
          cell.setAttribute("id", prefix + "h" + thCounter++);
        }
        // Keep scope alongside id — WCAG/W3C allow both, and some
        // SiteImprove rules accept either as programmatic association.
        // Column headers that govern columns of row-label THs
        // (e.g. "Task" labeling the row-header column) have no <td>
        // referencing them via headers, so their scope="col" is the
        // only signal that they are headers of that column.
      }

      for (let r = 0; r < rs && rowIdx + r < allRows.length; r++) {
        for (let c = 0; c < cs && colIdx + c < numCols; c++) {
          cellGrid[rowIdx + r][colIdx + c] = cell;
        }
      }
      colIdx += cs;
    });
  });

  allRows.forEach((row, rowIdx) => {
    let colIdx = 0;
    const cells = row.querySelectorAll("th, td");
    cells.forEach((cell) => {
      while (colIdx < numCols && cellGrid[rowIdx][colIdx] !== cell) colIdx++;
      if (cell.tagName === "TH") {
        const groups = groupHeadingsOf(cell, cellGrid, rowIdx, colIdx);
        if (groups.length) cell.setAttribute("headers", groups.join(" "));
      }
      // A spacer (demoteEmptyHeaderCells) holds nothing for headers to name.
      const spacer = cell.hasAttribute(BLANK_CORNER);
      if (cell.tagName === "TD" && !spacer) {
        const cs = parseInt(cell.getAttribute("colspan") || "1", 10);
        const headerIds = new Set();
        // Include every <th> above, not just the closest — group headers
        // (multi-row column headers) otherwise become orphan <th> cells
        // that sia-r46 and axe `th-has-data-cells` flag. A row header above
        // is not a column header: it labels its own row, and the rows of a
        // group or an empty cell below it were announced under the row
        // headers of earlier rows (WCAG 1.3.1).
        for (let c = colIdx; c < colIdx + cs && c < numCols; c++) {
          let lastSeen = null;
          for (let r = rowIdx - 1; r >= 0; r--) {
            const above = cellGrid[r][c];
            if (
              above &&
              above !== lastSeen &&
              above.tagName === "TH" &&
              above.getAttribute("id") &&
              !isRowHeader(above)
            ) {
              headerIds.add(above.getAttribute("id"));
              lastSeen = above;
            } else if (lastSeen && above && above.tagName === "TD") {
              // Data above these headers: headings further up belong to it,
              // and a new set part-way down the table replaces them.
              if (!isBlankCell(above)) break;
            }
          }
        }
        // Row headers: the nearest header cell to the left, and further left
        // any header that spans several rows, the label of the group the row
        // belongs to. The scan used to stop at the nearest one, so the values
        // of a group lost their group. A cell merged across several rows
        // (rowspan) answers for each of them, so it names the row header of
        // every row it spans: it used to name the first row's only, and the
        // others were headers of nothing (WCAG 1.3.1, sia-r46).
        const lastRow = Math.min(
          rowIdx + Math.max(1, cellSpan(cell, "rowspan") || 1),
          allRows.length
        );
        for (let r = rowIdx; r < lastRow; r++) {
          // A cell cannot span out of its own thead, tbody or tfoot.
          if (allRows[r].parentNode !== row.parentNode) break;
          let nearest = null;
          for (let c = colIdx - 1; c >= 0; c--) {
            const left = cellGrid[r][c];
            if (!left || left === nearest || left.tagName !== "TH") continue;
            if (!left.getAttribute("id")) continue;
            if (!nearest) {
              nearest = left;
              headerIds.add(left.getAttribute("id"));
            } else if (cellSpan(left, "rowspan") > 1 || isRowHeader(left)) {
              headerIds.add(left.getAttribute("id"));
            }
          }
        }
        if (headerIds.size) {
          cell.setAttribute("headers", [...headerIds].join(" "));
        }
      }
      colIdx += parseInt(cell.getAttribute("colspan") || "1", 10);
    });
  });
}

// The ids of the group headings (scope="colgroup") a header cell stands
// under: "Men" over "Number" and "%", or "Employment status" over "Employed"
// and "Unemployed". The values name them already; the headers between them and
// the values did not, so the two levels were not tied to each other (WCAG
// 1.3.1, technique H43). A column heading belongs to the headings directly
// above it, a row label to the nearest group heading above it, and then also to
// its own column's heading ("Trait"): naming one heading takes away the others
// that the browser would have worked out.
function groupHeadingsOf(cell, cellGrid, rowIdx, colIdx) {
  const idOf = (th) => th.getAttribute("id");
  const scopeOf = (c) =>
    (c && c.tagName === "TH" && c.getAttribute("scope")) || "";
  const rowLabel = isRowHeader(cell);
  const over = []; // the group headings directly over the column's heading
  let column = null;
  let group = null;
  let last = cell;
  for (let r = rowIdx - 1; r >= 0; r--) {
    const above = cellGrid[r][colIdx];
    if (above === last) continue;
    last = above;
    const isGroup = scopeOf(above) === "colgroup";
    if (!rowLabel || column) {
      if (!isGroup) break;
      over.unshift(idOf(above));
    } else if (isGroup) {
      group = group || above;
    } else if (scopeOf(above) === "col") {
      column = above;
    }
  }
  // Without a group the browser finds the column's heading by itself.
  if (rowLabel && !group && !over.length) return [];
  return [...over, ...[column, group].filter(Boolean).map(idOf)];
}

function getColumnCount(table) {
  const firstRow = table.querySelector("tr");
  if (!firstRow) return 0;
  let count = 0;
  firstRow.querySelectorAll("th, td").forEach((cell) => {
    count += parseInt(cell.getAttribute("colspan") || "1", 10);
  });
  return count;
}

// If a table has <th> cells but no <td> cells at all, it is a misused
// header-only block. Mark the table as presentational so SiteImprove
// does not flag orphan headers (SC 1.3.1 "No data cells assigned").
function handleOrphanHeaders(doc, table) {
  const ths = table.querySelectorAll("th");
  if (!ths.length) return;
  const tds = table.querySelectorAll("td");
  if (tds.length === 0) {
    makePresentational(doc, table);
  }
}

// ═══════════════════════════════════════════════════════════════════
// PLUGIN: fixCmsOrphanWhite
// CMS authors paste from Word with color:white on inner spans when the
// cell has a dark fill. Two failure modes result:
//   (a) No dark ancestor — white text lands on light bg (1.06:1,
//       invisible). Strip the color:white so text inherits default.
//   (b) Dark ancestor exists on a TD/TH, but axe-core's bg resolution
//       can't traverse through nested .MsoNormal / <strong> / <p>
//       wrappers reliably and attributes the span to a lighter ancestor
//       bg (e.g., the page or a striped <tr>), producing a false
//       contrast failure. Propagate the ancestor's inline background
//       onto the span itself so axe reads the bg at the text element
//       directly.
// ═══════════════════════════════════════════════════════════════════

const DARK_BG_COLOR_RX =
  /#(?:0[0-9a-f]|1[0-9a-f]|2[0-9a-f]|3[0-9a-f]|4[0-9a-f])/i;
const WHITE_COLOR_RX =
  /color\s*:\s*(?:white|#fff(?:fff)?|rgb\(\s*255\s*,\s*255\s*,\s*255\s*\))/i;

function findAncestorInlineBg(el) {
  for (let cur = el.parentElement; cur; cur = cur.parentElement) {
    const style = cur.getAttribute && cur.getAttribute("style");
    if (style) {
      const m = style.match(/background(?:-color)?:\s*(#[0-9a-f]{3,6})/i);
      if (m)
        return {
          source: "style",
          value: m[1],
          isDark: DARK_BG_COLOR_RX.test(m[1]),
        };
    }
    const bg = cur.getAttribute && cur.getAttribute("bgcolor");
    if (bg && /^#?[0-9a-f]{3,6}$/i.test(bg)) {
      const hex = bg.startsWith("#") ? bg : "#" + bg;
      return {
        source: "bgcolor",
        value: hex,
        isDark: DARK_BG_COLOR_RX.test(hex),
      };
    }
  }
  return null;
}

function fixCmsOrphanWhite(html) {
  if (!html || typeof html !== "string") return html;
  if (!WHITE_COLOR_RX.test(html)) return html;

  let doc;
  try {
    doc = new DOMParser().parseFromString(html, "text/html");
  } catch (_e) {
    return html;
  }

  let changed = false;
  doc.querySelectorAll('[style*="color"]').forEach((el) => {
    const style = el.getAttribute("style") || "";
    if (!WHITE_COLOR_RX.test(style)) return;
    if (/background(?:-color)?:/i.test(style)) return; // already has own bg

    const ancestor = findAncestorInlineBg(el);
    if (ancestor && ancestor.isDark) {
      // Propagate the dark background down to this element so axe-core
      // resolves contrast at the text-element level and sees white-on-dark.
      el.setAttribute(
        "style",
        `${style.replace(/;?\s*$/, "")}; background-color: ${ancestor.value};`
      );
      changed = true;
      return;
    }

    // No dark bg anywhere up the tree — strip color:white so text
    // inherits the default (readable) color.
    const stripped = style
      .replace(
        /(?:^|;)\s*color\s*:\s*(?:white|#fff(?:fff)?|rgb\(\s*255\s*,\s*255\s*,\s*255\s*\))\s*(?:!important)?\s*;?/gi,
        ";"
      )
      .replace(/^;+|;+$/g, "")
      .replace(/;+/g, ";")
      .trim();
    if (stripped) el.setAttribute("style", stripped);
    else el.removeAttribute("style");
    changed = true;
  });

  return changed ? doc.body.innerHTML : html;
}

// ═══════════════════════════════════════════════════════════════════
// PLUGIN: fixCmsInvalidListChildren
// Word paste / ad-hoc markdown produces <ul><u>item</u></ul> or raw
// text directly inside a list — axe flags as "List element has direct
// children that are not allowed". Wrap every non-<li>/<script>/<template>
// direct child of <ul>/<ol> in a new <li>.
// ═══════════════════════════════════════════════════════════════════

const LIST_CHILD_ALLOWED = new Set(["LI", "SCRIPT", "TEMPLATE"]);

function fixCmsInvalidListChildren(html) {
  if (!html || typeof html !== "string") return html;
  if (!/<(ul|ol)\b/i.test(html)) return html;

  let doc;
  try {
    doc = new DOMParser().parseFromString(html, "text/html");
  } catch (_e) {
    return html;
  }

  let changed = false;
  doc.querySelectorAll("ul, ol").forEach((list) => {
    const toWrap = [];
    for (const node of Array.from(list.childNodes)) {
      if (node.nodeType === 1 && !LIST_CHILD_ALLOWED.has(node.tagName)) {
        toWrap.push(node);
      } else if (
        node.nodeType === 3 &&
        (node.textContent || "").trim() !== ""
      ) {
        toWrap.push(node);
      }
    }
    toWrap.forEach((node) => {
      const li = doc.createElement("li");
      list.insertBefore(li, node);
      li.appendChild(node);
      changed = true;
    });
  });

  return changed ? doc.body.innerHTML : html;
}

// ═══════════════════════════════════════════════════════════════════
// PLUGIN: fixCmsFocusablePre
// axe "scrollable-region-focusable": <pre> with overflow scrolls
// horizontally but isn't keyboard-focusable. Add tabindex="0" so
// keyboard users can scroll the code. Also add role="region" +
// aria-label so screen readers announce it meaningfully.
// ═══════════════════════════════════════════════════════════════════

function fixCmsFocusablePre(html) {
  if (!html || typeof html !== "string") return html;
  if (html.indexOf("<pre") === -1) return html;
  return html.replace(/<pre\b([^>]*)>/gi, (match, attrs) => {
    if (/\btabindex\s*=/i.test(attrs)) return match;
    return `<pre${attrs} tabindex="0">`;
  });
}

// ═══════════════════════════════════════════════════════════════════
// PLUGIN: fixCmsEmptyContainers
// Removes empty container elements that SiteImprove SC 1.3.1 flags as
// "Container element is empty" and empty headings. Preserves
// self-closing/void-content elements (images, iframes, etc.) even if
// their enclosing element has no text.
// ═══════════════════════════════════════════════════════════════════

const EMPTY_CONTAINER_TAGS = [
  "P",
  "DIV",
  "SPAN",
  "LI",
  // Empty inline formatting elements (e.g. `** **` / `****` in CMS markdown
  // renders <strong></strong>) are SiteImprove sia-r68 "Container element is
  // empty". They carry nothing, so remove them. Footnote <sup>/<sub> wrap an
  // <a> and are non-empty, so isElementEmpty leaves them alone.
  "STRONG",
  "EM",
  "B",
  "I",
  "U",
  "S",
  "CODE",
  "SUP",
  "SUB",
  "MARK",
  "SMALL",
];
const HEADING_TAGS = ["H1", "H2", "H3", "H4", "H5", "H6"];
const MEANINGFUL_CHILDREN = new Set([
  "IMG",
  "IFRAME",
  "VIDEO",
  "AUDIO",
  "SVG",
  "CANVAS",
  "OBJECT",
  "EMBED",
  "PICTURE",
  "INPUT",
  "BUTTON",
  "SELECT",
  "TEXTAREA",
  "HR",
  "BR",
]);

function isElementEmpty(el) {
  if ((el.textContent || "").trim().length > 0) return false;
  for (const child of el.children) {
    if (MEANINGFUL_CHILDREN.has(child.tagName)) return false;
    if (!isElementEmpty(child)) return false;
  }
  return true;
}

function fixCmsEmptyContainers(html) {
  if (!html || typeof html !== "string") return html;
  if (!/<(p|div|span|li|h[1-6])\b/i.test(html)) return html;

  let doc;
  try {
    doc = new DOMParser().parseFromString(html, "text/html");
  } catch (_e) {
    return html;
  }

  let changed = false;

  // Headings with no content are always invalid and should be removed.
  HEADING_TAGS.forEach((tag) => {
    doc.querySelectorAll(tag.toLowerCase()).forEach((el) => {
      if (isElementEmpty(el)) {
        el.remove();
        changed = true;
      }
    });
  });

  // Remove empty containers bottom-up so nested empties cascade.
  // Iterate from deepest to shallowest to avoid skipping.
  EMPTY_CONTAINER_TAGS.forEach((tag) => {
    const nodes = Array.from(doc.querySelectorAll(tag.toLowerCase()));
    // Reverse so deeper nodes evaluated first
    for (let i = nodes.length - 1; i >= 0; i--) {
      const el = nodes[i];
      if (!el.parentNode) continue; // already removed
      if (isElementEmpty(el)) {
        el.remove();
        changed = true;
      }
    }
  });

  return changed ? doc.body.innerHTML : html;
}

// ═══════════════════════════════════════════════════════════════════
// PLUGIN: fixCmsBreakRuns
// A CMS body can stack <br> tags to push the next block below a floated
// table: "Perspectives of Employers of Illinois Prison Work Release
// Participants" has up to eleven in a row after each of its tables. A
// screen reader says "blank" for each one, so the article went quiet for
// twenty lines (WCAG 1.3.2). Three or more in a row become one empty block
// that clears the float, with no lines of its own.
// ═══════════════════════════════════════════════════════════════════

const BREAK_RUN = /(?:<br\s*\/?>\s*){3,}/gi;
const BREAK_RUN_SPACER =
  '<span class="cms-break-run" style="display: block; clear: both; height: 1em"></span>';

function fixCmsBreakRuns(html) {
  if (!html || typeof html !== "string") return html;
  return html.replace(BREAK_RUN, BREAK_RUN_SPACER);
}

// ═══════════════════════════════════════════════════════════════════
// PLUGIN: fixCmsLinkAltText
// Adds accessible text to image-only links with no text alternative
// (SC 2.4.4 / 4.1.2). If the <img> has alt, use it on the link via
// aria-label. If the alt is also empty, derive from filename.
// ═══════════════════════════════════════════════════════════════════

function fixCmsLinkAltText(html) {
  if (!html || typeof html !== "string") return html;
  if (html.indexOf("<a") === -1) return html;

  let doc;
  try {
    doc = new DOMParser().parseFromString(html, "text/html");
  } catch (_e) {
    return html;
  }

  let changed = false;

  doc.querySelectorAll("a").forEach((a) => {
    const text = (a.textContent || "").trim();
    if (text.length > 0) return;
    if (a.getAttribute("aria-label")) return;
    if (a.getAttribute("aria-labelledby")) return;
    if (a.getAttribute("title")) {
      a.setAttribute("aria-label", a.getAttribute("title"));
      changed = true;
      return;
    }

    const img = a.querySelector("img");
    if (img) {
      const alt = (img.getAttribute("alt") || "").trim();
      if (alt.length > 0) {
        a.setAttribute("aria-label", alt);
        changed = true;
        return;
      }
      const src = img.getAttribute("src") || "";
      const derived = deriveLabelFromUrl(src);
      if (derived) {
        a.setAttribute("aria-label", derived);
        img.setAttribute("alt", derived);
        changed = true;
        return;
      }
    }

    // No image, no text - derive from href
    const href = a.getAttribute("href") || "";
    const derived = deriveLabelFromUrl(href);
    if (derived) {
      a.setAttribute("aria-label", derived);
      changed = true;
    }
  });

  return changed ? doc.body.innerHTML : html;
}

function deriveLabelFromUrl(url) {
  if (!url) return "";
  const segment = url.split(/[?#]/)[0].split("/").filter(Boolean).pop() || "";
  return segment
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s[a-f0-9]{8,}$/i, "")
    .trim();
}

// ═══════════════════════════════════════════════════════════════════
// PLUGIN: fixCmsDuplicateLinkText
// SiteImprove SC 2.4.4 "Links in the same context with the same text
// alternative" fires when two or more links in the same content block
// share identical accessible text but point at different destinations
// (e.g., "RSS" links to News, Funding, and Meetings feeds). Fix:
// append a path/filename-derived qualifier to aria-label so each link
// has a unique accessible name while keeping the visible text intact.
// ═══════════════════════════════════════════════════════════════════

function fixCmsDuplicateLinkText(html) {
  if (!html || typeof html !== "string") return html;
  if (html.indexOf("<a") === -1) return html;

  let doc;
  try {
    doc = new DOMParser().parseFromString(html, "text/html");
  } catch (_e) {
    return html;
  }

  const links = Array.from(doc.querySelectorAll("a[href]"));
  if (links.length < 2) return html;

  // Bucket links by accessible name, within each logical context
  // (closest ul/ol/p/section/article ancestor, or body as fallback).
  const byContext = new Map();
  links.forEach((a) => {
    const label = (a.getAttribute("aria-label") || a.textContent || "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
    if (!label) return;
    const href = (a.getAttribute("href") || "").trim();
    if (!href) return;
    const ctx =
      a.closest("ul, ol, p, section, article, div.markdown-body") || doc.body;
    const key = ctx + "::" + label;
    if (!byContext.has(key)) byContext.set(key, []);
    byContext.get(key).push({ a, href, label });
  });

  let changed = false;
  byContext.forEach((group) => {
    if (group.length < 2) return;
    // Check hrefs differ
    const uniqueHrefs = new Set(group.map((g) => g.href));
    if (uniqueHrefs.size < 2) return;
    group.forEach(({ a, href, label }) => {
      if (a.getAttribute("aria-label")) return;
      const qualifier = deriveLabelFromUrl(href);
      if (!qualifier || qualifier.toLowerCase() === label) return;
      a.setAttribute("aria-label", `${a.textContent.trim()}: ${qualifier}`);
      changed = true;
    });
  });

  return changed ? doc.body.innerHTML : html;
}

// ═══════════════════════════════════════════════════════════════════
// PLUGIN: fixCmsSameHrefLinkLabels
// SiteImprove sia-r81 "Do these links (in the same context) go to the
// same page?" flags when two or more links in the same content block
// point at the same href but expose different accessible names
// (different visible text, different aria-labels, or one text + one
// image alt). Screen-reader users then hear two distinct-sounding
// destinations that are actually one. Fix: normalize each group's
// aria-label to the longest accessible name in the group — visible
// text is left untouched; only the accessible name is unified.
// ═══════════════════════════════════════════════════════════════════

function fixCmsSameHrefLinkLabels(html) {
  if (!html || typeof html !== "string") return html;
  if (html.indexOf("<a") === -1) return html;

  let doc;
  try {
    doc = new DOMParser().parseFromString(html, "text/html");
  } catch (_e) {
    return html;
  }

  const links = Array.from(doc.querySelectorAll("a[href]"));
  if (links.length < 2) return html;

  // Compute accessible name: aria-label, else text, else img alt
  const accName = (a) => {
    const aria = (a.getAttribute("aria-label") || "").trim();
    if (aria) return aria;
    const text = (a.textContent || "").replace(/\s+/g, " ").trim();
    if (text) return text;
    const img = a.querySelector("img[alt]");
    if (img) return (img.getAttribute("alt") || "").trim();
    return "";
  };

  // Bucket by (context, href). Context = closest block ancestor.
  const byGroup = new Map();
  links.forEach((a) => {
    const href = (a.getAttribute("href") || "").trim();
    if (!href) return;
    const ctx =
      a.closest("ul, ol, p, section, article, div.markdown-body") || doc.body;
    const key = ctx.tagName + "|" + href;
    if (!byGroup.has(key)) byGroup.set(key, []);
    byGroup.get(key).push(a);
  });

  let changed = false;
  byGroup.forEach((group) => {
    if (group.length < 2) return;
    const names = group.map(accName).filter(Boolean);
    if (names.length < 2) return;
    const unique = new Set(names.map((n) => n.toLowerCase()));
    if (unique.size < 2) return; // Already consistent
    // Pick the longest, most descriptive name as the canonical label
    const canonical = names.reduce((a, b) => (b.length > a.length ? b : a), "");
    if (!canonical) return;
    group.forEach((a) => {
      if (accName(a).toLowerCase() === canonical.toLowerCase()) return;
      // WCAG 2.5.3 Label in Name (Level A): the accessible name must contain
      // the visible label text. Overriding a link's accessible name with a
      // sibling's longer text breaks that whenever the link's own visible
      // text isn't a substring of the canonical — and SiteImprove sia-r14
      // then flags the exact mismatch this plugin introduced (observed on
      // /about/dicra/, researchhub articles, and NOFO funding bodies). Only
      // unify when it stays label-in-name safe; otherwise leave the visible
      // text to serve as the accessible name.
      const visible = (a.textContent || "").replace(/\s+/g, " ").trim();
      if (visible && !canonical.toLowerCase().includes(visible.toLowerCase())) {
        return;
      }
      if (!a.getAttribute("aria-label")) {
        a.setAttribute("aria-label", canonical);
        changed = true;
      }
    });
  });

  return changed ? doc.body.innerHTML : html;
}

// ═══════════════════════════════════════════════════════════════════
// PLUGIN: fixCmsEmptyTableCells
// Eliminates SiteImprove sia-r77 "Table cell missing context" on CMS-
// authored data tables that use empty cells for visual formatting.
// The earlier fixCmsTables plugin assigns scope/headers relationships
// so a screen reader knows WHICH headers govern each cell, but an
// empty <td> still has no content for a screen reader to announce —
// SiteImprove flags this as context-missing.
//
// Brute-force fix: fill every empty <td> and <th> with an em-dash for
// sighted users and an sr-only "No data" label for assistive tech.
// The cell becomes non-empty structurally (satisfies sia-r77) and
// conveys intent ("there is no value here") to both audiences.
//
// Skips cells that already contain meaningful non-text content
// (images, iframes, svg, etc.) so media-only cells aren't overwritten.
// Runs AFTER fixCmsTables so the table's header/scope structure is
// already in place before cells are filled.
// ═══════════════════════════════════════════════════════════════════

const EMPTY_CELL_FILL =
  '<span aria-hidden="true">\u2014</span><span class="sr-only">No data</span>';
const CELL_MEDIA_SELECTOR =
  "img, iframe, svg, video, audio, canvas, object, embed, picture, input, button";

function fixCmsEmptyTableCells(html) {
  if (!html || typeof html !== "string") return html;
  if (html.indexOf("<table") === -1) return html;

  let doc;
  try {
    doc = new DOMParser().parseFromString(html, "text/html");
  } catch (_e) {
    return html;
  }

  // Only fill <td> cells. Empty <th> cells are intentionally left alone
  // — a blank header commonly marks a corner/spacer position (e.g. the
  // cell above a row-label column), and filling it with "No data" would
  // mislead screen readers into announcing a nonsensical header label.
  // sia-r77 flags data cells missing context, not empty headers.
  const cells = doc.querySelectorAll("td");
  if (!cells.length) return html;

  let changed = false;
  cells.forEach((cell) => {
    // Blank corners (demoteEmptyHeaderCells) are intentionally empty — don't fill them.
    if (cell.hasAttribute(BLANK_CORNER)) return;
    if ((cell.textContent || "").trim()) return;
    if (cell.querySelector(CELL_MEDIA_SELECTOR)) return;
    cell.innerHTML = EMPTY_CELL_FILL;
    changed = true;
  });

  return changed ? doc.body.innerHTML : html;
}

// ═══════════════════════════════════════════════════════════════════
// PLUGIN: unwrapBrokenLinks
// SiteImprove "Broken link (confirmed)" report flags external URLs
// that return 4xx/5xx or fail DNS resolution. These appear in CMS
// content authored years ago and reference resources that have since
// been moved or taken offline. Editorial cannot update them — content
// is locked. Fix: at render time, replace <a href="dead-url">text</a>
// with just `text` (no link), preserving the surrounding sentence so
// readers see the reference but cannot click into a 404.
//
// The list of confirmed-broken URLs lives in `brokenLinks.js` and is
// regenerated from each fresh SiteImprove export. Only "confirmed"
// entries are removed; "Needs review" entries (CAPTCHAs, rate limits,
// transient outages) are left alone.
// ═══════════════════════════════════════════════════════════════════

import { isBrokenUrl } from "./brokenLinks";
// PLUGIN: repairLinksInHtml (src/utils/linkRepair.js). A link typed without
// its https:// or mailto: is read by the browser as an address on this site.
// It runs before unwrapBrokenLinks, which judges a link by its full address.
import { repairLinksInHtml } from "./linkRepair";

function unwrapBrokenLinks(html) {
  if (!html || typeof html !== "string") return html;
  if (html.indexOf("<a") === -1) return html;

  let doc;
  try {
    doc = new DOMParser().parseFromString(html, "text/html");
  } catch (_e) {
    return html;
  }

  const links = doc.querySelectorAll("a[href]");
  if (!links.length) return html;

  let changed = false;
  links.forEach((a) => {
    const href = a.getAttribute("href") || "";
    if (!isBrokenUrl(href)) return;
    // Replace the <a> with its child nodes (preserves inline formatting
    // like <strong>, <em>, <code> inside the original link text).
    const parent = a.parentNode;
    if (!parent) return;
    while (a.firstChild) {
      parent.insertBefore(a.firstChild, a);
    }
    parent.removeChild(a);
    changed = true;
  });

  return changed ? doc.body.innerHTML : html;
}

// ═══════════════════════════════════════════════════════════════════
// PLUGIN: fixCmsFigureTableCaptions
// Strapi article content uses H4/H5/H6 inside <div class="article-table">
// and <div class="article-figure"> as captions/source/note labels.
// SiteImprove sia-r78 "Content missing after heading" fires because
// these "headings" have no body content — they are labels, not headings.
// Downgrade them to <p> with caption classes so the visual styling is
// preserved via CSS but they're no longer headings. Also adds <figure>/
// <caption>-equivalent semantics via role="figure" for screen readers.
// ═══════════════════════════════════════════════════════════════════

function fixCmsFigureTableCaptions(html) {
  if (!html || typeof html !== "string") return html;
  if (
    html.indexOf("article-table") === -1 &&
    html.indexOf("article-figure") === -1
  ) {
    return html;
  }

  let doc;
  try {
    doc = new DOMParser().parseFromString(html, "text/html");
  } catch (_e) {
    return html;
  }

  let changed = false;
  const containers = doc.querySelectorAll(".article-table, .article-figure");

  containers.forEach((container) => {
    const headings = container.querySelectorAll("h4, h5, h6");
    headings.forEach((h) => {
      const p = doc.createElement("p");
      // Preserve original class list + add caption class for CSS targeting.
      const level = h.tagName.toLowerCase(); // h4 / h5 / h6
      const existing = h.getAttribute("class") || "";
      p.setAttribute(
        "class",
        `article-caption article-caption--${level}${
          existing ? " " + existing : ""
        }`
      );
      // Copy any id/data-* attributes so anchors/tests still work.
      for (const attr of Array.from(h.attributes)) {
        if (attr.name === "class") continue;
        p.setAttribute(attr.name, attr.value);
      }
      while (h.firstChild) p.appendChild(h.firstChild);
      h.parentNode.replaceChild(p, h);
      changed = true;
    });
  });

  return changed ? doc.body.innerHTML : html;
}

// ═══════════════════════════════════════════════════════════════════
// wrapCmsTables (not a pipeline plugin: renderToHtml runs it once, on the
// finished HTML)
// A wide CMS table made a phone-width page scroll sideways, up to 896 px at
// 320 px (WCAG 1.4.10). Each table now sits in a region that scrolls sideways
// on its own. The region takes keyboard focus, so it can be scrolled without
// a mouse, and is named by the table's caption, by the caption a Research Hub
// article places above the table (p.article-caption, see
// fixCmsFigureTableCaptions), or else by its column headers. Layout tables
// (role="presentation") and tables inside other tables are left as they are.
// ═══════════════════════════════════════════════════════════════════

let tableRegionCounter = 0;

function tableRegionLabelElement(table) {
  const caption = Array.from(table.children).find(
    (child) => child.tagName === "CAPTION" && child.textContent.trim()
  );
  if (caption) return caption;
  const container = table.closest(".article-table");
  if (!container) return null;
  // compareDocumentPosition: 4 means the table follows the caption.
  return (
    Array.from(container.querySelectorAll(".article-caption")).find(
      (p) => p.textContent.trim() && p.compareDocumentPosition(table) & 4
    ) || null
  );
}

function tableRegionLabel(table) {
  const row = table.querySelector("tr");
  const headers = row
    ? Array.from(row.querySelectorAll("th"))
        .map((th) => th.textContent.replace(/\s+/g, " ").trim())
        .filter(Boolean)
        .join(", ")
    : "";
  if (!headers) return "Table";
  return `Table: ${
    headers.length > 100 ? `${headers.slice(0, 99).trim()}…` : headers
  }`;
}

// Tables with the same column headers would be regions with the same name,
// which a list of a page's regions cannot tell apart.
function numberSameNames(doc) {
  const byName = new Map();
  doc.querySelectorAll(".table-scroll[aria-label]").forEach((region) => {
    const name = region.getAttribute("aria-label");
    byName.set(name, [...(byName.get(name) || []), region]);
  });
  byName.forEach((regions, name) => {
    if (regions.length < 2) return;
    regions.forEach((region, i) =>
      region.setAttribute(
        "aria-label",
        `${name} (${i + 1} of ${regions.length})`
      )
    );
  });
}

function wrapCmsTables(html) {
  if (!html || typeof html !== "string") return html;
  if (html.indexOf("<table") === -1) return html;

  let doc;
  try {
    doc = new DOMParser().parseFromString(html, "text/html");
  } catch (_e) {
    return html;
  }
  const tables = Array.from(doc.querySelectorAll("table")).filter(
    (table) =>
      !/^(presentation|none)$/.test(table.getAttribute("role") || "") &&
      !(table.parentElement && table.parentElement.closest("table")) &&
      !(
        table.parentElement &&
        table.parentElement.classList.contains("table-scroll")
      )
  );
  if (!tables.length) return html;

  tables.forEach((table) => {
    const region = doc.createElement("div");
    region.setAttribute("class", "table-scroll");
    region.setAttribute("role", "region");
    region.setAttribute("tabindex", "0");
    const label = tableRegionLabelElement(table);
    if (label) {
      if (!label.id) label.id = `cms-table-caption-${tableRegionCounter++}`;
      region.setAttribute("aria-labelledby", label.id);
    } else {
      region.setAttribute("aria-label", tableRegionLabel(table));
    }
    table.parentNode.insertBefore(region, table);
    region.appendChild(table);
  });
  numberSameNames(doc);

  return doc.body.innerHTML;
}

// ═══════════════════════════════════════════════════════════════════
// Pipeline registry
// ═══════════════════════════════════════════════════════════════════

// Built-in plugins (always run first)
const htmlPlugins = [
  fixMisspellings,
  fixApostrophes,
  fixCmsImages,
  fixCmsContrast,
  fixCmsOrphanWhite,
  fixCmsInvalidListChildren,
  fixCmsFocusablePre,
  fixCmsFigureTableCaptions,
  fixCmsEmptyContainers,
  fixCmsBreakRuns,
  fixCmsLinkAltText,
  fixCmsDuplicateLinkText,
  fixCmsSameHrefLinkLabels,
  repairLinksInHtml,
  unwrapBrokenLinks,
  fixCmsTables,
  fixCmsEmptyTableCells,
];
const textPlugins = [fixMisspellings, fixApostrophes];

/**
 * Register a plugin for the HTML pipeline only (article bodies, markdown).
 */
function registerHtmlPlugin(fn) {
  htmlPlugins.push(fn);
}

/**
 * Register a plugin for the text pipeline only (titles, summaries).
 */
function registerTextPlugin(fn) {
  textPlugins.push(fn);
}

/**
 * Register a plugin for both pipelines.
 */
function registerPlugin(fn) {
  htmlPlugins.push(fn);
  textPlugins.push(fn);
}

// ═══════════════════════════════════════════════════════════════════
// Pipeline execution
// ═══════════════════════════════════════════════════════════════════

function runPipeline(plugins, input) {
  if (!input || typeof input !== "string") return input;
  let result = input;
  for (const plugin of plugins) {
    result = plugin(result);
  }
  return result;
}

/**
 * Sanitize HTML content (article bodies, rendered markdown).
 * Runs all registered HTML pipeline plugins in order.
 */
function sanitizeContent(html) {
  return runPipeline(htmlPlugins, html);
}

/**
 * Sanitize plain text (titles, summaries, meta descriptions).
 * Runs all registered text pipeline plugins in order.
 */
function sanitizeText(text) {
  return runPipeline(textPlugins, text);
}

// ═══════════════════════════════════════════════════════════════════
// Deep sanitizer for API response objects
// ═══════════════════════════════════════════════════════════════════

/**
 * Recursively sanitize all string values in an object/array.
 * Use as an axios response interceptor or on raw API data.
 */
function deepSanitize(obj) {
  if (typeof obj === "string") return sanitizeContent(obj);
  if (Array.isArray(obj)) return obj.map(deepSanitize);
  if (obj && typeof obj === "object") {
    const result = {};
    for (const key of Object.keys(obj)) {
      result[key] = deepSanitize(obj[key]);
    }
    return result;
  }
  return obj;
}

/**
 * Axios response interceptor that deep-sanitizes all response data.
 * Usage: api.interceptors.response.use(sanitizeResponse)
 */
function sanitizeResponse(response) {
  if (response.data) {
    response.data = deepSanitize(response.data);
  }
  return response;
}

export {
  sanitizeContent,
  sanitizeText,
  deepSanitize,
  sanitizeResponse,
  registerHtmlPlugin,
  registerTextPlugin,
  registerPlugin,
  // Expose individual plugins for testing/selective use
  fixMisspellings,
  fixApostrophes,
  fixCmsImages,
  fixCmsContrast,
  fixCmsTables,
  fixCmsEmptyContainers,
  fixCmsBreakRuns,
  fixCmsLinkAltText,
  fixCmsDuplicateLinkText,
  fixCmsSameHrefLinkLabels,
  unwrapBrokenLinks,
  fixCmsEmptyTableCells,
  // Also used outside the plugin list: renderToHtml wraps tables once, and
  // the runtime table repair in src/a11y reuses the header heuristic and
  // the header assignment.
  wrapCmsTables,
  fixSimpleTable,
  fixComplexTable,
  normalizeRaggedRows,
  // Expose data for external inspection
  MISSPELLINGS,
  APOSTROPHES,
};
