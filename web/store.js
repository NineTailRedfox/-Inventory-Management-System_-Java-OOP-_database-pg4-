/* store.js - ONE shared data layer for every page.
   Dashboard, Inventory, Stock In/Out, Reports and User Log all read and write
   through this file, so the numbers can never disagree. Load it BEFORE auth.js. */
var Store = (function () {
  var IK = 'ims_items', TK = 'ims_tx', LK = 'ims_log';

  var SAMPLE = [
    ['COFFEE','CB001','Arabica Beans 1kg',18.5,12,5,'Medium'],
    ['COFFEE','CB002','Robusta Beans 1kg',14,3,5,'Dark'],
    ['COFFEE','CB003','Decaf Beans 1kg',19.5,4,3,'Medium'],
    ['DAIRY','DA001','Fresh Milk 1L',1.4,6,5,'2026-12-07'],
    ['DAIRY','DA002','Condensed Milk 380g',1.2,10,4,'2027-06-30'],
    ['DAIRY','DA003','Oat Milk 1L',2.8,8,4,'2026-12-20'],
    ['PACKAGING','PK001','Paper Cup 12oz',0.05,300,100,'12oz'],
    ['PACKAGING','PK002','Cup Lid',0.03,40,50,'Standard'],
    ['PACKAGING','PK003','Paper Cup 16oz',0.06,250,100,'16oz'],
    ['PACKAGING','PK004','Paper Straw',0.01,500,200,'Regular']
  ];
  var TYPES = { COFFEE: 'Coffee Bean', DAIRY: 'Dairy', PACKAGING: 'Packaging' };

  // ---- SHARED SERVER (run-web.bat) ----
  // When the Java web server is running it holds the ONE true copy of the data, so every
  // address (file://, localhost, other tabs) shows the same numbers. Without it, each
  // browser address keeps its own private copy (that is what caused different totals).
  var API = 'http://localhost:8080/api/state';
  var KEYS = ['ims_items', 'ims_tx', 'ims_log', 'ims_users', 'ims_suppliers'];
  var online = false;

  function http(method, url, body, async, cb) {
    try {
      var x = new XMLHttpRequest();
      x.open(method, url, !!async);
      if (async) x.onload = function () { cb(x.status === 200 ? x.responseText : null); };
      if (async) x.onerror = function () { cb(null); };
      x.send(body || null);
      if (!async) return x.status === 200 ? x.responseText : null;
    } catch (e) { if (async) cb(null); else return null; }
    return null;
  }

  // On every page load: copy the server's data into this browser (server = truth).
  (function pull() {
    var t = http('GET', API);
    if (t === null) { online = false; return; }
    try {
      var o = JSON.parse(t);
      online = true;
      KEYS.forEach(function (k) {
        try { if (o[k] !== undefined) localStorage.setItem(k, JSON.stringify(o[k])); else localStorage.removeItem(k); } catch (e) { /* ignore */ }
      });
    } catch (e) { online = false; }
  })();

  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) {
    var s = JSON.stringify(v);
    try { localStorage.setItem(k, s); } catch (e) { /* storage unavailable */ }
    if (online && KEYS.indexOf(k) > -1 && http('POST', API + '?key=' + k, s) === null) online = false;
  }

  // Every 3 seconds ask the server whether someone else changed the data, and redraw.
  setInterval(function () {
    if (!online) return;
    http('GET', API, null, true, function (t) {
      if (t === null) { online = false; return; }
      var o; try { o = JSON.parse(t); } catch (e) { return; }
      var changed = false;
      KEYS.forEach(function (k) {
        var mine = localStorage.getItem(k);
        if (o[k] === undefined) { if (mine !== null) { localStorage.removeItem(k); changed = true; } }
        else { var theirs = JSON.stringify(o[k]); if (theirs !== mine) { localStorage.setItem(k, theirs); changed = true; } }
      });
      if (changed) { if (window.refresh) window.refresh(); if (window.dataCheck) window.dataCheck(); }
    });
  }, 3000);

  // Orange warning if the server is not running.
  document.addEventListener('DOMContentLoaded', function () {
    if (online) return;
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99998;background:#a16207;color:#fff;padding:8px 16px;font:13px/1.4 sans-serif;text-align:center';
    d.textContent = 'Shared server is not running. Data is saved only for this browser address (' + (location.protocol === 'file:' ? 'file' : location.host) + '), so other addresses can show different numbers. Start run-web.bat and open http://localhost:8080';
    document.body.appendChild(d);
  });
  function sample() {
    return SAMPLE.map(function (a) { return { type: a[0], id: a[1], name: a[2], price: a[3], qty: a[4], reorder: a[5], extra: a[6] }; });
  }

  // ---- products ----
  function items() {
    var i = read(IK);
    if (!Array.isArray(i) || !i.length) { i = sample(); write(IK, i); }   // seed once, same for every page
    return i;
  }
  function saveItems(i) { write(IK, i); }
  function find(id) { return items().filter(function (p) { return p.id === id; })[0]; }

  // ---- ONE definition of every calculation ----
  function isLow(p) { return p.qty <= p.reorder; }
  function isMed(p) { return !isLow(p) && p.qty <= p.reorder * 2; }
  function status(p) { return isLow(p) ? 'LOW' : (isMed(p) ? 'MEDIUM' : 'OK'); }
  function value(p) { return p.qty * p.price; }
  function stats() {
    var list = items(), total = 0, low = [];
    list.forEach(function (p) { total += value(p); if (isLow(p)) low.push(p); });
    return { count: list.length, value: total, low: low, lowCount: low.length };
  }
  function money(n) { return '$' + Number(n).toFixed(2); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ---- suppliers ----
  var SUPPLIER_SAMPLE = [
    { id: 'S001', name: 'Angkor Coffee Roasters', phone: '', email: '' },
    { id: 'S002', name: 'Mekong Dairy Supply', phone: '', email: '' },
    { id: 'S003', name: 'Khmer Packaging Co.', phone: '', email: '' }
  ];
  function suppliers() {
    var s = read('ims_suppliers');
    if (!Array.isArray(s)) { s = SUPPLIER_SAMPLE.map(function (x) { return { id: x.id, name: x.name, phone: x.phone, email: x.email }; }); write('ims_suppliers', s); }
    return s;
  }
  function saveSuppliers(s) { write('ims_suppliers', s); }
  function findSupplier(id) { return suppliers().filter(function (x) { return x.id === id; })[0]; }

  // ---- stock transactions ----
  function tx() { return read(TK) || []; }
  function saveTx(t) { write(TK, t); }

  /** Apply a stock movement. Returns {ok, error, product}. Also writes the user log. */
  function move(type, id, qty, note, user, extra, supplierId, client) {
    var list = items(), p = list.filter(function (x) { return x.id === id; })[0];
    if (!p) return { ok: false, error: 'Product not found.' };
    qty = parseInt(qty, 10);
    if (isNaN(qty) || qty <= 0) return { ok: false, error: 'Quantity must be a whole number greater than 0.' };
    if (type === 'OUT' && qty > p.qty)
      return { ok: false, error: 'Not enough stock for ' + p.name + ': only ' + p.qty + ' left, but ' + qty + ' requested.' };
    var sup = (type === 'IN' && supplierId) ? findSupplier(supplierId) : null;
    if (type === 'IN' && supplierId && !sup) return { ok: false, error: 'Supplier not found.' };
    var before = p.qty;
    p.qty += type === 'IN' ? qty : -qty;
    saveItems(list);
    var t = tx();
    t.unshift({ date: new Date().toISOString(), id: p.id, name: p.name, type: type, qty: qty, before: before, after: p.qty,
                price: p.price, ref: extra || '', supplierId: sup ? sup.id : '', supplierName: sup ? sup.name : '', client: type === 'OUT' ? String(client || '') : '', note: String(note || '').replace(/,/g, ';').trim(), user: user || 'system' });
    saveTx(t);
    log(user, 'STOCK_' + type, p.id + ' ' + p.name + ' x' + qty + ' (' + before + ' -> ' + p.qty + ')' + (sup ? ' from ' + sup.name : '') + (type === 'OUT' && client ? ' to ' + client : ''));
    return { ok: true, product: p };
  }

  // ---- user activity log ----
  function logs() { return read(LK) || []; }
  function log(user, action, detail) {
    var l = logs();
    l.unshift({ date: new Date().toISOString(), user: user || 'unknown', action: action, detail: detail || '' });
    if (l.length > 1000) l.length = 1000;
    write(LK, l);
  }
  function clearLogs() { write(LK, []); }

  function resetSample() { write(IK, sample()); write(TK, []); }

  // download helper (CSV export)
  function download(name, text) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
    a.download = name; a.click(); URL.revokeObjectURL(a.href);
  }
  function csvCell(v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }

  return { TYPES: TYPES, items: items, saveItems: saveItems, find: find, isLow: isLow, isMed: isMed, status: status,
           value: value, stats: stats, money: money, esc: esc, tx: tx, saveTx: saveTx, move: move, logs: logs, log: log,
           clearLogs: clearLogs, suppliers: suppliers, saveSuppliers: saveSuppliers, findSupplier: findSupplier, put: write, online: function () { return online; }, resetSample: resetSample, download: download, csvCell: csvCell, sample: sample };
})();