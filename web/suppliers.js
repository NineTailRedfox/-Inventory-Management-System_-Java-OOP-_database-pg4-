/* suppliers.js - Supplier Management page. Everyone can view; only Admin can add, edit or delete. */
document.addEventListener('DOMContentLoaded', function () {
  var me = Auth.guard(); if (!me) return;
  Auth.chrome();
  var $ = function (s) { return document.querySelector(s); };
  var esc = Store.esc, ADMIN = me.role === 'ADMIN', editingId = null;

  if (!ADMIN) $('#btnAdd').hidden = true;

  function toast(msg, bad) {
    var t = $('#toast'); t.textContent = msg; t.className = 'toast' + (bad ? ' bad' : ''); t.hidden = false;
    clearTimeout(toast.h); toast.h = setTimeout(function () { t.hidden = true; }, 2600);
  }

  // delivery numbers come from the Stock In records (same data as the Stock Report)
  function statsFor(id) {
    var d = 0, q = 0, last = '';
    Store.tx().forEach(function (t) {
      if (t.type === 'IN' && t.supplierId === id) { d++; q += t.qty; if (t.date > last) last = t.date; }
    });
    return { d: d, q: q, last: last };
  }

  function draw() {
    var all = Store.suppliers(), q = $('#search').value.trim().toLowerCase(), totalD = 0, totalQ = 0;
    var list = all.filter(function (s) { return !q || (s.id + ' ' + s.name + ' ' + s.phone + ' ' + s.email).toLowerCase().indexOf(q) > -1; });
    all.forEach(function (s) { var x = statsFor(s.id); totalD += x.d; totalQ += x.q; });
    $('#sCount').textContent = all.length;
    $('#sDel').textContent = totalD;
    $('#sUnits').textContent = totalQ;
    $('#rows').innerHTML = list.map(function (s) {
      var x = statsFor(s.id);
      var btns = ADMIN ? '<button class="btn sm" data-a="edit" data-id="' + esc(s.id) + '">Edit</button><button class="btn sm danger" data-a="del" data-id="' + esc(s.id) + '">Delete</button>' : '';
      return '<tr><td>' + esc(s.id) + '</td><td><b>' + esc(s.name) + '</b></td><td>' + esc(s.phone || '-') + '</td><td>' + esc(s.email || '-') + '</td>' +
        '<td class="num">' + x.d + '</td><td class="num">' + x.q + '</td><td>' + (x.last ? esc(new Date(x.last).toLocaleDateString()) : '-') + '</td><td class="act">' + btns + '</td></tr>';
    }).join('');
    $('#empty').hidden = list.length > 0;
  }
  window.refresh = draw;

  function nextId(list) {
    var max = 0;
    list.forEach(function (s) { var n = parseInt(String(s.id).replace(/\D/g, ''), 10); if (!isNaN(n) && n > max) max = n; });
    return 'S' + String(max + 1).padStart(3, '0');
  }

  function openDlg(s) {
    editingId = s ? s.id : null;
    $('#dTitle').textContent = s ? 'Edit Supplier' : 'Add Supplier';
    $('#dName').value = s ? s.name : ''; $('#dPhone').value = s ? s.phone : ''; $('#dEmail').value = s ? s.email : '';
    $('#dErr').textContent = '';
    $('#dlg').showModal();
  }
  $('#btnAdd').onclick = function () { openDlg(null); };
  $('#dCancel').onclick = function () { $('#dlg').close(); };
  $('#search').oninput = draw;

  $('#fSup').onsubmit = function (e) {
    e.preventDefault();
    var name = $('#dName').value.trim(), phone = $('#dPhone').value.trim(), email = $('#dEmail').value.trim();
    var err = '';
    if (!name) err = 'Supplier name is required.';
    else if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) err = 'Please enter a valid email address.';
    if (err) { $('#dErr').textContent = err; return; }
    var list = Store.suppliers();
    if (editingId) {
      var s = list.filter(function (x) { return x.id === editingId; })[0];
      s.name = name; s.phone = phone; s.email = email;
      Store.log(me.username, 'SUPPLIER_UPDATE', s.id + ' ' + name);
    } else {
      var id = nextId(list);
      list.push({ id: id, name: name, phone: phone, email: email });
      Store.log(me.username, 'SUPPLIER_ADD', id + ' ' + name);
    }
    Store.saveSuppliers(list); draw(); $('#dlg').close();
    toast(editingId ? 'Supplier updated.' : 'Supplier added.');
  };

  $('#rows').onclick = function (e) {
    var a = e.target.getAttribute('data-a'), id = e.target.getAttribute('data-id');
    if (!a) return;
    var s = Store.findSupplier(id);
    if (a === 'edit') openDlg(s);
    else if (a === 'del') {
      var n = statsFor(id).d;
      if (confirm('Delete ' + s.name + '?' + (n ? '\n\nIts ' + n + ' past deliveries stay in the history.' : ''))) {
        Store.saveSuppliers(Store.suppliers().filter(function (x) { return x.id !== id; }));
        Store.log(me.username, 'SUPPLIER_DELETE', id + ' ' + s.name);
        draw(); toast('Supplier deleted.');
      }
    }
  };
  draw();
});