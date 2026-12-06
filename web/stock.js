/* stock.js - shared logic for stock-in.html and stock-out.html.
   The page sets <body data-mode="IN"> or <body data-mode="OUT">. */
document.addEventListener('DOMContentLoaded', function () {
  var me = Auth.guard(); if (!me) return;
  Auth.chrome();

  var $ = function (s) { return document.querySelector(s); };
  var MODE = document.body.getAttribute('data-mode');          // 'IN' or 'OUT'
  var IS_IN = MODE === 'IN';
  var esc = Store.esc;

  function toast(msg, bad) {
    var t = $('#toast'); t.textContent = msg; t.className = 'toast' + (bad ? ' bad' : ''); t.hidden = false;
    clearTimeout(toast.h); toast.h = setTimeout(function () { t.hidden = true; }, 2800);
  }

  function fillProducts(keep) {
    var items = Store.items();
    $('#product').innerHTML = '<option value="">-- Choose a product --</option>' + items.map(function (p) {
      return '<option value="' + esc(p.id) + '">' + esc(p.id) + ' - ' + esc(p.name) + ' (' + p.qty + ' in stock)</option>';
    }).join('');
    if (keep) $('#product').value = keep;
  }

  function preview() {
    var p = Store.find($('#product').value), q = parseInt($('#qty').value, 10);
    var box = $('#preview');
    if (!p) { box.innerHTML = 'Choose a product to see its current stock.'; return; }
    var after = isNaN(q) || q <= 0 ? null : (IS_IN ? p.qty + q : p.qty - q);
    var html = '<b>' + esc(p.name) + '</b> &middot; reorder level ' + p.reorder + '<br>Current stock: <b>' + p.qty + '</b>';
    if (after !== null) {
      if (after < 0) html += '<br><span style="color:var(--low-text);font-weight:700">Not enough stock: this would go below 0.</span>';
      else {
        html += ' &rarr; after this movement: <b>' + after + '</b>';
        if (after <= p.reorder) html += '<br><span style="color:var(--med-text);font-weight:700">Low stock warning: ' + after + ' is at or below the reorder level.</span>';
        html += '<br>Value of this movement: <b>' + Store.money(q * p.price) + '</b>';
      }
    }
    box.innerHTML = html;
  }

  function drawRecent() {
    var today = new Date().toDateString(), sumQty = 0, sumVal = 0, n = 0;
    var mine = Store.tx().filter(function (t) { return t.type === MODE; });
    mine.forEach(function (t) {
      if (new Date(t.date).toDateString() === today) { n++; sumQty += t.qty; sumVal += t.qty * (t.price || 0); }
    });
    $('#tCount').textContent = n;
    $('#tQty').textContent = sumQty;
    $('#tVal').textContent = Store.money(sumVal);
    $('#rows').innerHTML = mine.slice(0, 10).map(function (t) {
      return '<tr><td>' + esc(new Date(t.date).toLocaleString()) + '</td><td>' + esc(t.id) + '</td><td>' + esc(t.name || '') + '</td>' +
        '<td class="num">' + t.qty + '</td><td class="num">' + (t.before != null ? t.before + ' &rarr; ' + t.after : '') + '</td>' +
        '<td>' + esc(t.ref || '') + '</td><td>' + esc(t.user || '') + '</td><td>' + esc(t.note || '') + '</td></tr>';
    }).join('');
    $('#empty').hidden = mine.length > 0;
  }

  function refresh() { fillProducts($('#product').value); preview(); drawRecent(); }
  window.refresh = refresh;

  $('#product').onchange = preview;
  $('#qty').oninput = preview;

  $('#fMove').onsubmit = function (e) {
    e.preventDefault();
    $('#err').textContent = '';
    var id = $('#product').value;
    if (!id) { $('#err').textContent = 'Please choose a product.'; return; }
    var ref = $('#ref').value.replace(/,/g, ';').trim();
    var r = Store.move(MODE, id, $('#qty').value, $('#note').value, me.username, ref);
    if (!r.ok) { $('#err').textContent = r.error; return; }
    toast('Stock ' + (IS_IN ? 'In' : 'Out') + ' recorded. ' + r.product.name + ' is now ' + r.product.qty + '.');
    $('#qty').value = ''; $('#note').value = ''; $('#ref').value = '';
    fillProducts(id); preview(); drawRecent();
  };

  fillProducts(new URLSearchParams(location.search).get('id') || '');
  preview(); drawRecent();
});