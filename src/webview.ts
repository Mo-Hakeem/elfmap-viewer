import { ParsedElf } from './parser';

export function getElfWebviewContent(parsed: ParsedElf & { ldRegions?: Record<string, { origin: number; length: number }> }, fileName: string): string {
  const payload = JSON.stringify({ fileName, ...parsed }).replace(/<\//g, '<\\/');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline';">
<style>
  :root { color-scheme: dark light; }
  * { box-sizing: border-box; }
  html, body { height: 100%; margin: 0; }
  body {
    font-family: var(--vscode-font-family, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif);
    font-size: 12px;
    background: var(--vscode-editor-background, #1e1e1e);
    color: var(--vscode-editor-foreground, #d4d4d4);
    display: flex; flex-direction: column; overflow: hidden;
  }
  .mono { font-family: var(--vscode-editor-font-family, 'Cascadia Code', Consolas, monospace); }
  #toolbar {
    display: flex; gap: 8px; align-items: center; flex-wrap: wrap;
    padding: 8px 12px;
    background: var(--vscode-editorWidget-background, #252526);
    border-bottom: 1px solid var(--vscode-panel-border, #3c3c3c);
    flex: 0 0 auto;
  }
  #title { font-weight: 600; font-size: 13px; margin-right: 4px; }
  input[type="text"] {
    background: var(--vscode-input-background, #3c3c3c);
    color: var(--vscode-input-foreground, #d4d4d4);
    border: 1px solid var(--vscode-input-border, #555);
    padding: 3px 8px; border-radius: 3px; font: inherit; width: 240px;
  }
  input[type="text"]:focus {
    outline: 1px solid var(--vscode-focusBorder, #007fd4);
    outline-offset: -1px;
  }
  #tabs {
    display: flex; gap: 2px; padding: 6px 12px 0;
    background: var(--vscode-editorWidget-background, #252526);
    border-bottom: 1px solid var(--vscode-panel-border, #3c3c3c);
    flex: 0 0 auto;
  }
  .tab {
    padding: 6px 12px; border: 1px solid transparent; border-bottom: none;
    border-radius: 4px 4px 0 0; background: transparent;
    color: var(--vscode-descriptionForeground, #999); cursor: pointer;
  }
  .tab:hover { color: var(--vscode-editor-foreground, #d4d4d4); }
  .tab.active {
    background: var(--vscode-editor-background, #1e1e1e);
    color: var(--vscode-editor-foreground, #fff);
    border-color: var(--vscode-panel-border, #3c3c3c);
    font-weight: 600;
  }
  .badge {
    display: inline-block; margin-left: 5px; padding: 0 5px;
    border-radius: 8px; font-size: 10px;
    background: rgba(128,128,128,0.22);
  }
  #content { flex: 1 1 auto; overflow: auto; padding: 12px; }
  .cards {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 10px; margin-bottom: 14px;
  }
  .card {
    background: var(--vscode-editorWidget-background, #252526);
    border: 1px solid var(--vscode-panel-border, #3c3c3c);
    border-radius: 5px; padding: 10px 12px;
  }
  .card-title { font-weight: 600; font-size: 11px; color: var(--vscode-descriptionForeground, #999); margin-bottom: 4px; text-transform: uppercase; }
  .card-val { font-size: 16px; font-weight: 600; }
  .card-sub { color: var(--vscode-descriptionForeground, #999); font-size: 11px; margin-top: 4px; word-break: break-all; }
  .val-flash { color: #569cd6; }
  .val-ram { color: #b5cea8; }
  .val-file { color: #dcdcaa; }
  .sum-text { color: #569cd6; }
  .sum-rodata { color: #c586c0; }
  .sum-data { color: #b5cea8; }
  .sum-bss { color: #d7ba7d; }
  table { width: 100%; border-collapse: collapse; }
  th, td {
    text-align: left; padding: 5px 8px;
    border-bottom: 1px solid var(--vscode-panel-border, #2d2d2d);
    vertical-align: top;
  }
  th {
    position: sticky; top: 0; z-index: 1;
    background: var(--vscode-editorWidget-background, #252526);
    color: var(--vscode-descriptionForeground, #aaa);
    font-weight: 600; font-size: 11px; user-select: none;
  }
  th.sortable { cursor: pointer; }
  th.sortable:hover { color: var(--vscode-editor-foreground, #fff); }
  tr:hover td { background: var(--vscode-list-hoverBackground, #2a2d2e); }
  .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .addr { color: var(--vscode-textLink-foreground, #569cd6); white-space: nowrap; }
  .sec-name { color: var(--vscode-symbolIcon-structForeground, #c586c0); font-weight: 600; }
  .pill {
    display: inline-block; padding: 1px 6px; border-radius: 3px; font-size: 10px;
    background: rgba(86, 156, 214, 0.16); color: var(--vscode-textLink-foreground, #9cdcfe);
  }
  .mini-bar {
    display: inline-block; height: 6px; border-radius: 3px;
    background: var(--vscode-textLink-foreground, #569cd6); vertical-align: middle;
  }
  .muted { color: var(--vscode-descriptionForeground, #888); }
  .copyable { cursor: pointer; }
  .copyable:hover { text-decoration: underline; }
  .delta-up { color: #f48771; font-size: 11px; margin-left: 4px; }
  .delta-dn { color: #89d185; font-size: 11px; margin-left: 4px; }
  .right { margin-left: auto; display: inline-flex; gap: 6px; align-items: center; }
  button {
    background: var(--vscode-input-background, #3c3c3c);
    color: var(--vscode-input-foreground, #d4d4d4);
    border: 1px solid var(--vscode-input-border, #555);
    padding: 3px 8px; border-radius: 3px; font: inherit; cursor: pointer;
  }
  button:hover { filter: brightness(1.15); }
  #toast {
    position: fixed; bottom: 18px; right: 18px; padding: 4px 10px;
    background: var(--vscode-notifications-background, #333);
    color: var(--vscode-notifications-foreground, #fff);
    border: 1px solid var(--vscode-focusBorder, #007fd4);
    border-radius: 3px; font-size: 11px; opacity: 0; pointer-events: none; transition: opacity 0.15s;
  }
  #toast.show { opacity: 1; }
</style>
</head>
<body>
<div id="toolbar">
  <span id="title" class="mono"></span>
  <input id="search" type="text" placeholder="Filter sections, symbols, strings...">
  <label><input type="checkbox" id="hideDebug"> Hide debug &amp; empty</label>
  <span class="right">
    <button id="diffBtn" type="button">Compare Baseline</button>
    <button id="expCsvBtn" type="button">Export CSV</button>
    <button id="expJsonBtn" type="button">Export JSON</button>
  </span>
</div>
<div id="tabs"></div>
<div id="content"></div>
<div id="toast"></div>

<script>
const vscode = typeof acquireVsCodeApi === 'function' ? acquireVsCodeApi() : null;
let DATA = ${payload};
let BASE = null;
let activeTab = 'sections';
let symSort = { key: 'value', dir: 1 };
let secSort = { key: 'index', dir: 1 };
let summaryCollapsed = false;

const titleEl = document.getElementById('title');
const searchEl = document.getElementById('search');
const hideDebugEl = document.getElementById('hideDebug');
const tabsEl = document.getElementById('tabs');
const contentEl = document.getElementById('content');
const toastEl = document.getElementById('toast');

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.remove('show'), 1400);
}
function fmtDelta(d) {
  if (!d) return '';
  const sign = d > 0 ? '+' : '';
  return '<span class="' + (d > 0 ? 'delta-up' : 'delta-dn') + ' mono">(' + sign + d.toLocaleString() + ' B)</span>';
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function hex(n) {
  if (!Number.isFinite(n)) return '-';
  return '0x' + BigInt(Math.trunc(n)).toString(16).toUpperCase().padStart(8, '0');
}
function fmtBytes(n) {
  if (n >= 1048576) return n.toLocaleString() + ' B (' + (n / 1048576).toFixed(2) + ' MiB)';
  if (n >= 1024) return n.toLocaleString() + ' B (' + (n / 1024).toFixed(1) + ' KiB)';
  return n.toLocaleString() + ' B';
}
function fmtShort(n) {
  if (n >= 1048576) return (n / 1048576).toFixed(2) + ' MiB';
  if (n >= 1024) return (n / 1024).toFixed(1) + ' KiB';
  return n + ' B';
}

function renderSummaryCards() {
  const h = DATA.header;
  const t = DATA.totals;
  const bt = BASE ? BASE.totals : null;
  const dbgSecs = DATA.sections.filter(s => /^\.z?debug_/.test(s.name)).sort((a, b) => b.size - a.size);
  const dbgTotal = dbgSecs.reduce((a, s) => a + s.size, 0);
  return '<div class="cards">' +
    '<div class="card"><div class="card-title">Target &amp; Entry</div>' +
      '<div class="card-val mono">' + esc(h.machine) + ' (' + esc(h.elfClass) + ')</div>' +
      '<div class="card-sub mono">' + esc(h.type) + ' &bull; ' + esc(h.endian) + '-endian &bull; entry <span class="copyable" data-copy="' + hex(h.entry) + '">' + hex(h.entry) + '</span>' +
        (DATA.armAttributes ? '<br>' + esc(DATA.armAttributes) : '') + '</div>' +
    '</div>' +
    '<div class="card"><div class="card-title">Flash (ROM)</div>' +
      '<div class="card-val val-flash">' + fmtShort(t.flash) + (bt ? fmtDelta(t.flash - bt.flash) : '') + '</div>' +
      '<div class="card-sub mono">text <span class="sum-text">' + fmtShort(t.text) + '</span> + rodata <span class="sum-rodata">' + fmtShort(t.rodata) + '</span> + data <span class="sum-data">' + fmtShort(t.data) + '</span></div>' +
    '</div>' +
    '<div class="card"><div class="card-title">RAM</div>' +
      '<div class="card-val val-ram">' + fmtShort(t.ram) + (bt ? fmtDelta(t.ram - bt.ram) : '') + '</div>' +
      '<div class="card-sub mono">data <span class="sum-data">' + fmtShort(t.data) + '</span> + bss <span class="sum-bss">' + fmtShort(t.bss) + '</span></div>' +
    '</div>' +
    '<div class="card"><div class="card-title">Debug Info</div>' +
      '<div class="card-val" style="color:#f48771;">' + fmtShort(dbgTotal) + '</div>' +
      '<div class="card-sub mono">' + (dbgSecs.slice(0, 3).map(s => esc(s.name) + ' ' + fmtShort(s.size)).join('<br>') || 'none') + '</div>' +
    '</div>' +
    '<div class="card"><div class="card-title">File Info</div>' +
      '<div class="card-val val-file">' + fmtShort(DATA.fileSize) + '</div>' +
      '<div class="card-sub mono">SHA-256: ' + esc(DATA.sha256.slice(0, 16)) + '...' +
        (DATA.buildId ? '<br>Build ID: ' + esc(DATA.buildId) : '') +
        (BASE ? '<br>Baseline: ' + esc(BASE.fileName) : '') + '</div>' +
    '</div>' +
  '</div>';
}

function renderTabs() {
  const tabs = [
    { id: 'sections', label: 'Sections', count: DATA.sections.length },
    { id: 'symbols', label: 'Symbols', count: DATA.symbols.length },
    { id: 'phdrs', label: 'Program Headers', count: DATA.programHeaders.length },
    { id: 'strings', label: 'Strings', count: DATA.strings.length },
  ];
  tabsEl.innerHTML = tabs.map(t =>
    '<button class="tab' + (activeTab === t.id ? ' active' : '') + '" data-tab="' + t.id + '">' +
      esc(t.label) + '<span class="badge">' + t.count.toLocaleString() + '</span>' +
    '</button>'
  ).join('');
}

function ldBudgetHtml() {
  const regs = DATA.ldRegions;
  if (!regs) return '';
  const rows = Object.entries(regs).map(([name, r]) => {
    let used = 0;
    for (const s of DATA.sections) {
      if ((s.rawFlags & 0x2) === 0) continue; // SHF_ALLOC only
      if (s.size > 0 && s.addr >= r.origin && s.addr < r.origin + r.length) used += s.size;
    }
    const pct = r.length > 0 ? Math.min(100, used / r.length * 100) : 0;
    const cls = pct > 90 ? 'bar-crit' : pct > 75 ? 'bar-warn' : 'bar-ok';
    return '<tr><td class="mono sec-name">' + esc(name) + '</td>' +
      '<td class="num mono muted">' + hex(r.origin) + '</td>' +
      '<td class="num mono">' + fmtBytes(r.length) + '</td>' +
      '<td class="num mono">' + fmtBytes(used) + ' (' + pct.toFixed(1) + '%)</td>' +
      '<td><span class="mini-bar" style="width:' + Math.max(2, pct) + 'px;background:' + (cls === 'bar-crit' ? '#f48771' : cls === 'bar-warn' ? '#dcdcaa' : '#4ec9b0') + ';"></span></td></tr>';
  }).join('');
  return '<div class="card" style="margin-bottom:10px;"><div class="card-title">LD Memory Budget (' + Object.keys(regs).length + ' regions)</div>' +
    '<table style="margin-top:6px;"><thead><tr><th>Region</th><th class="num">Origin</th><th class="num">Length</th><th class="num">Used</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>';
}

function renderSections(q, hideDebug) {
  const rows = DATA.sections
    .filter(s => {
      if (hideDebug && (s.size === 0 || s.name.startsWith('.debug_'))) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.type.toLowerCase().includes(q) || s.flags.toLowerCase().includes(q);
    })
    .slice()
    .sort((a, b) => {
      const av = a[secSort.key], bv = b[secSort.key];
      if (typeof av === 'string') return av.localeCompare(bv) * secSort.dir;
      return (av - bv) * secSort.dir;
    });

  const maxSz = rows.reduce((m, r) => Math.max(m, r.size), 1);
  const arrow = (k) => secSort.key === k ? (secSort.dir < 0 ? ' &#9662;' : ' &#9652;') : '';

  let html = '<div style="margin-bottom:8px;"><button id="toggleSummaryBtn" type="button">' + (summaryCollapsed ? '&#9656; ' : '&#9662; ') + 'Summary</button></div>';
  if (!summaryCollapsed) html += renderSummaryCards();
  html += ldBudgetHtml();
  html += '<table><thead><tr>' +
    '<th class="sortable num" data-secsort="index">#' + arrow('index') + '</th>' +
    '<th class="sortable" data-secsort="name">Name' + arrow('name') + '</th>' +
    '<th class="sortable" data-secsort="type">Type' + arrow('type') + '</th>' +
    '<th>Flags</th>' +
    '<th class="sortable num" data-secsort="addr">Addr' + arrow('addr') + '</th>' +
    '<th class="num">Offset</th>' +
    '<th class="sortable num" data-secsort="size">Size' + arrow('size') + '</th>' +
    '<th>Share</th>' +
    '</tr></thead><tbody>';

  const baseSecMap = BASE ? new Map(BASE.sections.map(x => [x.name, x.size])) : null;
  for (const s of rows) {
    const w = s.size > 0 ? Math.max(2, Math.round((s.size / maxSz) * 100)) : 0;
    const diff = baseSecMap && baseSecMap.has(s.name) ? fmtDelta(s.size - baseSecMap.get(s.name)) : '';
    html += '<tr>' +
      '<td class="num muted">' + s.index + '</td>' +
      '<td class="mono sec-name copyable" data-copy="' + esc(s.name) + '">' + esc(s.name || '(null)') + '</td>' +
      '<td class="mono">' + esc(s.type) + '</td>' +
      '<td><span class="pill mono">' + esc(s.flags) + '</span></td>' +
      '<td class="num mono addr copyable" data-copy="' + hex(s.addr) + '">' + hex(s.addr) + '</td>' +
      '<td class="num mono muted">' + hex(s.offset) + '</td>' +
      '<td class="num mono">' + fmtBytes(s.size) + diff + '</td>' +
      '<td>' + (w ? '<span class="mini-bar" style="width:' + w + 'px"></span>' : '') + '</td>' +
    '</tr>';
  }
  html += '</tbody></table>';
  return html;
}

let symLimit = 2000;
let strLimit = 2000;

function renderSymbols(q) {
  const rows = DATA.symbols
    .filter(s => !q || s.name.toLowerCase().includes(q) || s.section.toLowerCase().includes(q) || s.type.toLowerCase().includes(q))
    .slice()
    .sort((a, b) => {
      const av = a[symSort.key], bv = b[symSort.key];
      if (typeof av === 'string') return av.localeCompare(bv) * symSort.dir;
      return (av - bv) * symSort.dir;
    });
  const arrow = (k) => symSort.key === k ? (symSort.dir < 0 ? ' &#9662;' : ' &#9652;') : '';

  let html = '<div class="muted" style="margin-bottom:6px;">Showing ' + Math.min(rows.length, symLimit).toLocaleString() + ' of ' + rows.length.toLocaleString() + ' symbols</div>';
  html += '<table><thead><tr>' +
    '<th class="sortable num" data-symsort="value">Address' + arrow('value') + '</th>' +
    '<th class="sortable num" data-symsort="size">Size' + arrow('size') + '</th>' +
    '<th class="sortable" data-symsort="type">Type' + arrow('type') + '</th>' +
    '<th class="sortable" data-symsort="bind">Bind' + arrow('bind') + '</th>' +
    '<th class="sortable" data-symsort="section">Section' + arrow('section') + '</th>' +
    '<th class="sortable" data-symsort="name">Name' + arrow('name') + '</th>' +
    '</tr></thead><tbody>';

  for (const s of rows.slice(0, symLimit)) {
    html += '<tr>' +
      '<td class="num mono addr copyable" data-copy="' + hex(s.value) + '">' + hex(s.value) + '</td>' +
      '<td class="num mono">' + s.size.toLocaleString() + ' B</td>' +
      '<td class="mono">' + esc(s.type) + '</td>' +
      '<td class="mono muted">' + esc(s.bind) + '</td>' +
      '<td class="mono sec-name">' + esc(s.section) + '</td>' +
      '<td class="mono copyable" data-copy="' + esc(s.name) + '"><strong>' + esc(s.name) + '</strong></td>' +
    '</tr>';
  }
  html += '</tbody></table>';
  if (rows.length > symLimit) html += '<div style="margin-top:8px;"><button type="button" id="symMore">Show more (' + (rows.length - symLimit).toLocaleString() + ' remaining)</button></div>';
  if (BASE && BASE.symbols) {
    const cur = new Set(DATA.symbols.map(s => s.name));
    const base = new Set(BASE.symbols.map(s => s.name));
    const added = [...cur].filter(n => !base.has(n));
    const removed = [...base].filter(n => !cur.has(n));
    if (added.length || removed.length) {
      const list = (title, items, color) => '<div style="min-width:200px;"><div class="card-title">' + title + '</div><ul style="margin:4px 0;padding-left:18px;max-height:160px;overflow:auto;">' +
        items.slice(0, 50).map(n => '<li class="mono" style="color:' + color + ';font-size:11px;">' + esc(n) + '</li>').join('') + '</ul></div>';
      html += '<div class="card" style="margin-top:10px;"><div class="card-title">Symbol diff vs ' + esc(BASE.fileName) + '</div><div class="muted">+' + added.length.toLocaleString() + ' added, -' + removed.length.toLocaleString() + ' removed</div>' +
        '<div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:6px;">' + list('Added', added, '#3fb950') + list('Removed', removed, '#f85149') + '</div></div>';
    }
  }
  if (BASE && DATA.archiveMembers && BASE.archiveMembers) {
    const curM = new Set(DATA.archiveMembers);
    const baseM = new Set(BASE.archiveMembers);
    const mAdded = [...curM].filter(n => !baseM.has(n));
    const mRemoved = [...baseM].filter(n => !curM.has(n));
    if (mAdded.length || mRemoved.length) {
      html += '<div class="card" style="margin-top:10px;"><div class="card-title">Archive member diff vs ' + esc(BASE.fileName) + '</div><div class="muted">+' + mAdded.length + ' added, -' + mRemoved.length + ' removed</div>' +
        '<div class="mono" style="margin-top:4px;font-size:11px;">' +
        (mAdded.length ? '<span style="color:#3fb950;">+' + esc(mAdded.slice(0, 20).join(', ')) + (mAdded.length > 20 ? '…' : '') + '</span>' : '') +
        (mAdded.length && mRemoved.length ? ' &nbsp;|&nbsp; ' : '') +
        (mRemoved.length ? '<span style="color:#f85149;">-' + esc(mRemoved.slice(0, 20).join(', ')) + (mRemoved.length > 20 ? '…' : '') + '</span>' : '') +
        '</div></div>';
    }
  }
  return html;
}

function renderPhdrs(q) {
  const rows = DATA.programHeaders.filter(p => !q || p.type.toLowerCase().includes(q) || p.flags.toLowerCase().includes(q));
  let html = '<table><thead><tr><th>#</th><th>Type</th><th>Flags</th><th class="num">Offset</th><th class="num">VAddr</th><th class="num">PAddr</th><th class="num">FileSz</th><th class="num">MemSz</th><th class="num">Align</th></tr></thead><tbody>';
  for (const p of rows) {
    html += '<tr>' +
      '<td class="muted">' + p.index + '</td>' +
      '<td class="mono"><strong>' + esc(p.type) + '</strong></td>' +
      '<td><span class="pill mono">' + esc(p.flags) + '</span></td>' +
      '<td class="num mono muted">' + hex(p.offset) + '</td>' +
      '<td class="num mono addr">' + hex(p.vaddr) + '</td>' +
      '<td class="num mono addr">' + hex(p.paddr) + '</td>' +
      '<td class="num mono">' + fmtBytes(p.filesz) + '</td>' +
      '<td class="num mono">' + fmtBytes(p.memsz) + '</td>' +
      '<td class="num mono muted">' + hex(p.align) + '</td>' +
    '</tr>';
  }
  html += '</tbody></table>';
  return html;
}

function renderStrings(q) {
  const rows = DATA.strings.filter(s => !q || s.value.toLowerCase().includes(q) || s.section.toLowerCase().includes(q));
  let html = '<div class="muted" style="margin-bottom:6px;">Showing ' + Math.min(rows.length, strLimit).toLocaleString() + ' of ' + rows.length.toLocaleString() + ' strings</div>';
  html += '<table><thead><tr><th class="num">Address</th><th>Section</th><th>String</th></tr></thead><tbody>';
  for (const s of rows.slice(0, strLimit)) {
    html += '<tr><td class="num mono addr">' + hex(s.addr) + '</td><td class="mono sec-name">' + esc(s.section) + '</td><td class="mono" style="word-break:break-all;">' + esc(s.value) + '</td></tr>';
  }
  html += '</tbody></table>';
  if (rows.length > strLimit) html += '<div style="margin-top:8px;"><button type="button" id="strMore">Show more (' + (rows.length - strLimit).toLocaleString() + ' remaining)</button></div>';
  return html;
}

function render() {
  titleEl.textContent = DATA.fileName;
  renderTabs();
  const q = searchEl.value.trim().toLowerCase();
  const hideDebug = hideDebugEl.checked;
  if (activeTab === 'sections') contentEl.innerHTML = renderSections(q, hideDebug);
  else if (activeTab === 'symbols') contentEl.innerHTML = renderSymbols(q);
  else if (activeTab === 'phdrs') contentEl.innerHTML = renderPhdrs(q);
  else contentEl.innerHTML = renderStrings(q);
  const symMore = contentEl.querySelector('#symMore');
  if (symMore) symMore.onclick = () => { symLimit += 2000; render(); };
  const strMore = contentEl.querySelector('#strMore');
  if (strMore) strMore.onclick = () => { strLimit += 2000; render(); };
}

tabsEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-tab]');
  if (!btn) return;
  activeTab = btn.dataset.tab;
  render();
});

contentEl.addEventListener('click', (e) => {
  if (e.target.closest('#toggleSummaryBtn')) {
    summaryCollapsed = !summaryCollapsed;
    render();
    return;
  }
  const sh = e.target.closest('th[data-secsort]');
  if (sh) {
    const k = sh.dataset.secsort;
    if (secSort.key === k) secSort.dir *= -1;
    else { secSort.key = k; secSort.dir = (k === 'name' || k === 'type' || k === 'index') ? 1 : -1; }
    render();
    return;
  }
  const sy = e.target.closest('th[data-symsort]');
  if (sy) {
    const k = sy.dataset.symsort;
    if (symSort.key === k) symSort.dir *= -1;
    else { symSort.key = k; symSort.dir = (k === 'size') ? -1 : 1; }
    render();
  }
});

document.addEventListener('click', (e) => {
  const cp = e.target.closest('[data-copy]');
  if (cp) {
    if (vscode) vscode.postMessage({ type: 'copy', text: cp.dataset.copy });
    showToast('Copied ' + cp.dataset.copy);
  }
});

document.getElementById('diffBtn').addEventListener('click', () => {
  if (vscode) vscode.postMessage({ type: 'pickBaseline' });
});
document.getElementById('expCsvBtn').addEventListener('click', () => {
  let lines = [];
  if (activeTab === 'symbols') {
    lines = ['Name,Value,Size,Type,Bind,Visibility,Section'];
    for (const s of DATA.symbols) lines.push([JSON.stringify(s.name), hex(s.value), s.size, s.type, s.bind, s.visibility, JSON.stringify(s.section)].join(','));
  } else if (activeTab === 'phdrs') {
    lines = ['Index,Type,Flags,Offset,Vaddr,Paddr,Filesz,Memsz,Align'];
    for (const p of DATA.programHeaders) lines.push([p.index, p.type, p.flags, hex(p.offset), hex(p.vaddr), hex(p.paddr), p.filesz, p.memsz, p.align].join(','));
  } else if (activeTab === 'strings') {
    lines = ['Addr,Section,Value'];
    for (const s of DATA.strings) lines.push([hex(s.addr), JSON.stringify(s.section), JSON.stringify(s.value)].join(','));
  } else {
    lines = ['Index,Name,Type,Flags,Addr,Offset,Size'];
    for (const s of DATA.sections) lines.push([s.index, JSON.stringify(s.name), JSON.stringify(s.type), s.flags, hex(s.addr), hex(s.offset), s.size].join(','));
  }
  if (vscode) vscode.postMessage({ type: 'exportFile', ext: 'csv', content: lines.join('\\n') });
});
document.getElementById('expJsonBtn').addEventListener('click', () => {
  if (vscode) vscode.postMessage({ type: 'exportFile', ext: 'json', content: JSON.stringify(DATA, null, 2) });
});

searchEl.addEventListener('input', render);
hideDebugEl.addEventListener('change', render);

window.addEventListener('message', (e) => {
  const msg = e.data;
  if (msg && msg.type === 'update' && msg.payload) {
    DATA = msg.payload;
    render();
  } else if (msg && msg.type === 'baseline' && msg.payload) {
    BASE = msg.payload;
    showToast('Comparing against ' + BASE.fileName);
    render();
  }
});

render();
</script>
</body>
</html>`;
}
