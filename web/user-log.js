/* user-log.js - logic for user-log.html (admin only) */
document.addEventListener('DOMContentLoaded', function () {
  var me = Auth.guard('ADMIN'); if (!me) return;        // admin only
  Auth.chrome();
  var $ = function (s) { return document.querySelector(s); };
  var esc = Store.esc, shown = [];

  function cls(a) {
    if (a === 'LOGIN' || a === 'STOCK_IN' || a === 'PRODUCT_ADD' || a === 'USER_ADD' || a === 'SUPPLIER_ADD') return 'ok';
    if (a === 'LOGIN_FAILED' || a === 'STOCK_OUT' || a.indexOf('DELETE') > -1 || a === 'RESET') return 'low';
    return 'med';
  }
  function fillSelect(sel, values, keep) {
    var first = sel.options[0].outerHTML;
    sel.innerHTML = first + values.map(function (v) { return '<option>' + esc(v) + '</option>'; }).join('');
    sel.value = keep;
  }

  function draw() {
    var all = Store.logs(), todayStr = new Date().toDateString();

    // top cards
    $('#lAll').textContent = all.length;
    $('#lLogin').textContent = all.filter(function (l) { return l.action === 'LOGIN' && new Date(l.date).toDateString() === todayStr; }).length;
    $('#lFail').textContent = all.filter(function (l) { return l.action === 'LOGIN_FAILED'; }).length;
    $('#lStock').textContent = all.filter(function (l) { return (l.action === 'STOCK_IN' || l.action === 'STOCK_OUT') && new Date(l.date).toDateString() === todayStr; }).length;

    // per-user report
    var users = {};
    all.forEach(function (l) {
      var u = users[l.user] = users[l.user] || { login: 0, sin: 0, sout: 0, other: 0, last: l.date };
      if (l.action === 'LOGIN') u.login++;
      else if (l.action === 'STOCK_IN') u.sin++;
      else if (l.action === 'STOCK_OUT') u.sout++;
      else if (l.action !== 'LOGOUT' && l.action !== 'LOGIN_FAILED') u.other++;
      if (l.date > u.last) u.last = l.date;
    });
    var names = Object.keys(users);
    $('#sumRows').innerHTML = names.length ? names.map(function (n) {
      var u = users[n];
      return '<tr><td><b>' + esc(n) + '</b></td><td class="num">' + u.login + '</td><td class="num">' + u.sin + '</td><td class="num">' + u.sout +
        '</td><td class="num">' + u.other + '</td><td>' + esc(new Date(u.last).toLocaleString()) + '</td></tr>';
    }).join('') : '<tr><td colspan="6" class="muted">No activity yet.</td></tr>';

    // filters
    var actions = []; all.forEach(function (l) { if (actions.indexOf(l.action) < 0) actions.push(l.action); });
    fillSelect($('#fUser'), names, $('#fUser').value);
    fillSelect($('#fAction'), actions.sort(), $('#fAction').value);

    var q = $('#search').value.trim().toLowerCase(), fu = $('#fUser').value, fa = $('#fAction').value, fd = $('#fDate').value;
    shown = all.filter(function (l) {
      return (!fu || l.user === fu) && (!fa || l.action === fa) &&
             (!fd || new Date(l.date).toLocaleDateString('en-CA') === fd) &&
             (!q || (l.detail + ' ' + l.user + ' ' + l.action).toLowerCase().indexOf(q) > -1);
    });
    $('#rows').innerHTML = shown.map(function (l) {
      return '<tr><td>' + esc(new Date(l.date).toLocaleString()) + '</td><td>' + esc(l.user) + '</td><td><span class="badge ' + cls(l.action) + '">' +
        esc(l.action.replace('_', ' ')) + '</span></td><td>' + esc(l.detail) + '</td></tr>';
    }).join('');
    $('#empty').hidden = shown.length > 0;
  }
  window.refresh = draw;

  ['#search'].forEach(function (s) { $(s).oninput = draw; });
  ['#fUser', '#fAction', '#fDate'].forEach(function (s) { $(s).onchange = draw; });
  $('#btnExport').onclick = function () {
    var lines = ['dateTime,user,action,details'].concat(shown.map(function (l) { return [l.date, l.user, l.action, l.detail].map(Store.csvCell).join(','); }));
    Store.download('user-log.csv', lines.join('\n') + '\n');
  };
  $('#btnClear').onclick = function () {
    if (confirm('Delete the whole activity log? This cannot be undone.')) { Store.clearLogs(); Store.log(me.username, 'LOG_CLEARED', 'Activity log was cleared'); draw(); }
  };
  draw();
});