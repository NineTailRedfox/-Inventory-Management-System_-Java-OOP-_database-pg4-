(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
    var me = Auth.guard();
  if (!me) return;
  Auth.chrome('index.html');
  var ADMIN = me.role === 'ADMIN';
  if (!ADMIN) {
    ['#btnAdd', '#btnReset', 'label[for="importFile"]'].forEach(function (s) { $(s).hidden = true; });
  }
  var TYPES = { COFFEE: 'Coffee Bean', DAIRY: 'Dairy', PACKAGING: 'Packaging' };
  var LABEL = { COFFEE: 'Roast level', DAIRY: 'Expiry date', PACKAGING: 'Size' };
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
  function fromSample() {
    return SAMPLE.map(function (a) { return { type: a[0], id: a[1], name: a[2], price: a[3], qty: a[4], reorder: a[5], extra: a[6] }; });
  }
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }

  var items = read('ims_items') || fromSample();
  var tx = read('ims_tx') || [];
  var editingId = null, stockMode = 'IN', stockId = null;

  function persist() { write('ims_items', items); write('ims_tx', tx); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return '$' + n.toFixed(2); }
  function find(id) { return items.filter(function (p) { return p.id === id; })[0]; }
  function isLow(p) { return p.qty <= p.reorder; }
  function toast(msg, bad) {
    var t = $('#toast'); t.textContent = msg; t.className = 'toast' + (bad ? ' bad' : ''); t.hidden = false;
    clearTimeout(toast.h); toast.h = setTimeout(function () { t.hidden = true; }, 2600);
  }
  function details(p) {
    if (p.type === 'COFFEE') return 'Roast: ' + esc(p.extra);
    if (p.type === 'DAIRY') return 'Expires: ' + esc(p.extra) + (p.extra < new Date().toISOString().slice(0, 10) ? ' (EXPIRED)' : '');
    return 'Size: ' + esc(p.extra);
  }

  function render() {
    var q = $('#search').value.trim().toLowerCase(), t = $('#typeFilter').value;
    var list = items.filter(function (p) {
      return (!t || p.type === t) && (!q || p.id.toLowerCase().indexOf(q) > -1 || p.name.toLowerCase().indexOf(q) > -1);
    });
    $('#rows').innerHTML = list.map(function (p) {
      var low = isLow(p);
      return '<tr><td>' + esc(p.id) + '</td><td>' + esc(p.name) + '</td><td><span class="chip">' + TYPES[p.type] + '</span></td>' +
        '<td class="num">' + p.qty + '</td><td class="num">' + money(p.price) + '</td><td class="num">' + p.reorder + '</td>' +
        '<td class="num">' + money(p.qty * p.price) + '</td><td>' + details(p) + '</td>' +
        '<td><span class="badge ' + (low ? 'low' : 'ok') + '">' + (low ? 'LOW' : 'OK') + '</span></td>' +
        '<td class="act"><button class="btn sm" data-a="in" data-id="' + esc(p.id) + '">+ In</button>' +
        '<button class="btn sm" data-a="out" data-id="' + esc(p.id) + '">&minus; Out</button>' +
        (ADMIN ? '<button class="btn sm" data-a="edit" data-id="' + esc(p.id) + '">Edit</button>' +
        '<button class="btn sm danger" data-a="del" data-id="' + esc(p.id) + '">Delete</button>' : '') + '</td></tr>';
    }).join('');
    $('#empty').hidden = list.length > 0;

    var total = items.reduce(function (s, p) { return s + p.qty * p.price; }, 0);
    var lows = items.filter(isLow);
    $('#sCount').textContent = items.length;
    $('#sValue').textContent = money(total);
    $('#sLow').textContent = lows.length;
    var box = $('#alertBox');
    box.hidden = lows.length === 0;
    box.textContent = lows.length ? 'Low stock alert: ' + lows.map(function (p) { return p.name + ' (' + p.qty + ' left)'; }).join(', ') : '';

    $('#hrows').innerHTML = tx.map(function (h) {
      return '<tr><td>' + esc(new Date(h.date).toLocaleString()) + '</td><td>' + esc(h.id) + '</td><td>' + h.type +
        '</td><td class="num">' + h.qty + '</td><td>' + esc(h.note || '') + '</td></tr>';
    }).join('');
    $('#hempty').hidden = tx.length > 0;
  }

  // ---- tabs and filters
  function tab(which) {
    $('#viewProducts').hidden = which !== 'P'; $('#viewHistory').hidden = which !== 'H';
    $('#tabP').classList.toggle('on', which === 'P'); $('#tabH').classList.toggle('on', which === 'H');
  }
  $('#tabP').onclick = function () { tab('P'); };
  $('#tabH').onclick = function () { tab('H'); };
  $('#search').oninput = render;
  $('#typeFilter').onchange = render;
  document.addEventListener('click', function (e) {
    var id = e.target.getAttribute && e.target.getAttribute('data-close');
    if (id) $('#' + id).close();
  });

  // ---- add / edit product
  function syncExtra() {
    var t = $('#pType').value;
    $('#pExtraLabel').textContent = LABEL[t];
    $('#pExtra').type = t === 'DAIRY' ? 'date' : 'text';
  }
  $('#pType').onchange = syncExtra;
  function openProduct(p) {
    editingId = p ? p.id : null;
    $('#pTitle').textContent = p ? 'Edit Product' : 'Add Product';
    $('#pErr').textContent = '';
    $('#pType').value = p ? p.type : 'COFFEE'; $('#pType').disabled = !!p;
    syncExtra();
    $('#pId').value = p ? p.id : ''; $('#pId').disabled = !!p;
    $('#pName').value = p ? p.name : '';
    $('#pPrice').value = p ? p.price : ''; $('#pQty').value = p ? p.qty : ''; $('#pReorder').value = p ? p.reorder : '';
    $('#pExtra').value = p ? p.extra : '';
    $('#dlgProduct').showModal();
  }
  function bad(s) { return !s || s.indexOf(',') > -1; }
  $('#fProduct').onsubmit = function (e) {
    e.preventDefault();
    var d = {
      type: $('#pType').value, id: $('#pId').value.trim().toUpperCase(), name: $('#pName').value.trim(),
      price: parseFloat($('#pPrice').value), qty: parseInt($('#pQty').value, 10),
      reorder: parseInt($('#pReorder').value, 10), extra: $('#pExtra').value.trim()
    };
    var err = '';
    if (bad(d.id)) err = 'Product ID must not be empty or contain a comma.';
    else if (!editingId && find(d.id)) err = 'A product with ID ' + d.id + ' already exists.';
    else if (bad(d.name)) err = 'Name must not be empty or contain a comma.';
    else if (isNaN(d.price) || d.price < 0) err = 'Price must be a number, 0 or more.';
    else if (isNaN(d.qty) || d.qty < 0) err = 'Quantity must be a whole number, 0 or more.';
    else if (isNaN(d.reorder) || d.reorder < 0) err = 'Reorder level must be a whole number, 0 or more.';
    else if (bad(d.extra)) err = LABEL[d.type] + ' is required (no commas).';
    if (err) { $('#pErr').textContent = err; return; }
    if (editingId) { var p = find(editingId); p.name = d.name; p.price = d.price; p.qty = d.qty; p.reorder = d.reorder; p.extra = d.extra; }
    else items.push(d);
    persist(); render(); $('#dlgProduct').close();
    toast(editingId ? 'Product updated.' : 'Product added.');
  };
  $('#btnAdd').onclick = function () { openProduct(null); };

  // ---- stock in / out
  function openStock(mode, id) {
    var p = find(id); stockMode = mode; stockId = id;
    $('#sTitle').textContent = mode === 'IN' ? 'Stock In' : 'Stock Out';
    $('#sInfo').textContent = p.name + ' (' + p.id + ') - current quantity: ' + p.qty;
    $('#sQty').value = ''; $('#sNote').value = ''; $('#sErr').textContent = '';
    $('#dlgStock').showModal();
  }
  $('#fStock').onsubmit = function (e) {
    e.preventDefault();
    var p = find(stockId), q = parseInt($('#sQty').value, 10);
    if (isNaN(q) || q <= 0) { $('#sErr').textContent = 'Quantity must be greater than 0.'; return; }
    if (stockMode === 'OUT' && q > p.qty) {
      $('#sErr').textContent = 'Not enough stock for ' + p.name + ': only ' + p.qty + ' left, but ' + q + ' requested.'; return;
    }
    p.qty += stockMode === 'IN' ? q : -q;
    tx.unshift({ date: new Date().toISOString(), id: p.id, type: stockMode, qty: q, note: $('#sNote').value.replace(/,/g, ';').trim() });
    persist(); render(); $('#dlgStock').close();
    toast('Stock ' + (stockMode === 'IN' ? 'In' : 'Out') + ' recorded. New quantity: ' + p.qty);
  };

  // ---- row actions
  $('#rows').onclick = function (e) {
    var a = e.target.getAttribute('data-a'), id = e.target.getAttribute('data-id');
    if (!a) return;
    if (a === 'in') openStock('IN', id);
    else if (a === 'out') openStock('OUT', id);
    else if (a === 'edit') openProduct(find(id));
    else if (a === 'del' && confirm('Delete ' + find(id).name + '?')) {
      items = items.filter(function (p) { return p.id !== id; });
      persist(); render(); toast('Product deleted.');
    }
  };

  // ---- CSV (same format as the Java program: data/inventory.csv)
  $('#btnExport').onclick = function () {
    var lines = ['# type,id,name,price,quantity,reorderLevel,extra'].concat(items.map(function (p) {
      return [p.type, p.id, p.name, p.price.toFixed(2), p.qty, p.reorder, p.extra].join(',');
    }));
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\n') + '\n'], { type: 'text/csv' }));
    a.download = 'inventory.csv'; a.click(); URL.revokeObjectURL(a.href);
  };
  $('#importFile').onchange = function (e) {
    var f = e.target.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      var out = [];
      String(r.result).split(/\r?\n/).forEach(function (line) {
        if (!line.trim() || line.charAt(0) === '#') return;
        var c = line.split(',');
        if (c.length < 7 || !TYPES[c[0]] || isNaN(parseFloat(c[3])) || isNaN(parseInt(c[4], 10)) || isNaN(parseInt(c[5], 10))) return;
        out.push({ type: c[0], id: c[1].toUpperCase(), name: c[2], price: parseFloat(c[3]), qty: parseInt(c[4], 10), reorder: parseInt(c[5], 10), extra: c[6] });
      });
      if (!out.length) toast('No valid products found in that file.', true);
      else if (confirm('Replace current data with ' + out.length + ' products from the file?')) { items = out; persist(); render(); toast('Imported ' + out.length + ' products.'); }
    };
    r.readAsText(f); e.target.value = '';
  };
  $('#btnReset').onclick = function () {
    if (confirm('Reset to the 10 sample products and clear the history?')) { items = fromSample(); tx = []; persist(); render(); toast('Sample data restored.'); }
  };

  render();
})();
