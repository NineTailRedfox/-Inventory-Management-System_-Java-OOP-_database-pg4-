/* If any script crashes, show the error on screen instead of a blank page. */
window.addEventListener('error', function (e) {
  var d = document.createElement('div');
  d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;background:#b91c1c;color:#fff;padding:10px 16px;font:14px/1.4 sans-serif';
  d.textContent = 'Page error: ' + e.message + ' (' + String(e.filename || '').split('/').pop() + ' line ' + e.lineno + ')';
  (document.body || document.documentElement).appendChild(d);
});

var Auth = (function () {
  var UK = 'ims_users', SK = 'ims_session';
  var DEFAULTS = [
    { username: 'admin', password: 'admin123', role: 'ADMIN', name: 'Administrator' },
    { username: 'staff', password: 'staff123', role: 'STAFF', name: 'Shop Staff' }
  ];
  function rd(s, k) { try { return JSON.parse(s.getItem(k)); } catch (e) { return null; } }
  function wr(s, k, v) {
    if (s === localStorage && typeof Store !== 'undefined') { Store.put(k, v); return; }   // goes to the shared server when it is running
    try { s.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ }
  }
  
  
  function users() {
    var u = rd(localStorage, UK);
    if (!u || !u.length) { u = DEFAULTS.slice(); wr(localStorage, UK, u); }
    return u;
  }
  function saveUsers(u) { wr(localStorage, UK, u); }
  
  function current() {
    var n = rd(sessionStorage, SK);
    return n ? (users().filter(function (x) { return x.username === n; })[0] || null) : null;
  }
  
  function login(name, pass) {
    var n = name.trim().toLowerCase();
    var u = users().filter(function (x) { return x.username === n && x.password === pass; })[0];
    if (!u) { if (typeof Store !== 'undefined') Store.log(n || '(blank)', 'LOGIN_FAILED', 'Wrong username or password'); return false; }
    wr(sessionStorage, SK, u.username);
    if (typeof Store !== 'undefined') Store.log(u.username, 'LOGIN', u.name + ' (' + u.role + ') signed in');
    return true;
  }
  
  function logout() {
    var u = current();
    if (u && typeof Store !== 'undefined') Store.log(u.username, 'LOGOUT', u.name + ' signed out');
    try { sessionStorage.removeItem(SK); } catch (e) { /* ignore */ } location.href = 'login.html'; }
  
  function guard(role) {
    var u = current();
    if (!u) { location.replace('login.html'); return null; }
    if (role === 'ADMIN' && u.role !== 'ADMIN') { location.replace('panel.html'); return null; }
    return u;
  }
  
  // This function will only auto-inject if the page doesn't already have a layout (like panel.html or users.html)
  function chrome() {
    var u = current(); if (!u) return;
    
    // If the page already has the sidebar built-in, do nothing!
    if (document.querySelector('.sidebar')) return;

    var file = window.location.pathname.split('/').pop() || 'index.html';
    var page = file;
    
    var sidebarHtml = `
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-header">
          <div class="logo">☕</div>
          <div>
            <h1>Brew &amp; Beans</h1>
            <p>Inventory System</p>
          </div>
        </div>
        <nav class="nav-links">
          <a href="panel.html" class="${page === 'panel.html' ? 'active' : ''}"><span>📊</span> Dashboard</a>
          <a href="index.html" class="${page === 'index.html' ? 'active' : ''}"><span>📦</span> Inventory</a>
          <a href="stock-in.html" class="${page === 'stock-in.html' ? 'active' : ''}"><span>📥</span> Stock In</a>
          <a href="stock-out.html" class="${page === 'stock-out.html' ? 'active' : ''}"><span>📤</span> Stock Out</a>
          <a href="reports.html" class="${page === 'reports.html' ? 'active' : ''}"><span>📑</span> Stock Report</a>
          <a href="suppliers.html" class="${page === 'suppliers.html' ? 'active' : ''}"><span>🚚</span> Suppliers</a>
          ${u.role === 'ADMIN' ? `<a href="user-log.html" class="${page === 'user-log.html' ? 'active' : ''}"><span>🕘</span> User Log</a>
          <a href="users.html" class="${page === 'users.html' ? 'active' : ''}"><span>👥</span> Manage Users</a>` : `<a href="users.html" class="${page === 'users.html' ? 'active' : ''}"><span>👤</span> My Account</a>`}
        </nav>
        <div class="sidebar-footer">
          <a href="#" id="btnLogout" class="btn-logout">
            <span>🚪</span> Log Out
          </a>
          <p id="dataCheck" style="font-size:11px;line-height:1.5;margin-bottom:6px;"></p>
          <p>© 2026 Brew &amp; Beans</p>
        </div>
      </aside>
    `;

    var mainContent = document.createElement('main');
    mainContent.className = 'main-content';
    mainContent.id = 'mainContent';
    
    while (document.body.firstChild) {
        mainContent.appendChild(document.body.firstChild);
    }
    
    var appLayout = document.createElement('div');
    appLayout.className = 'app-layout';
    appLayout.innerHTML = sidebarHtml;
    appLayout.appendChild(mainContent);
    
    document.body.appendChild(appLayout);

    // Add user profile to topbar
    var topbar = document.querySelector('.topbar');
    if (topbar && !topbar.querySelector('.user-profile')) {
        var userProfile = document.createElement('div');
        userProfile.className = 'user-profile';
        userProfile.innerHTML = `
            <span>${u.name} <span class="badge admin-badge">${u.role}</span></span>
            <div class="avatar">${u.name.charAt(0).toUpperCase()}</div>
        `;
        topbar.appendChild(userProfile);
    }

    // Data check line: every page prints the SAME numbers from the same Store.
    function dataCheck() {
      var el = document.getElementById('dataCheck');
      if (!el || typeof Store === 'undefined') return;
      var st = Store.stats();
      el.textContent = 'Data: ' + st.count + ' products, ' + Store.money(st.value) + ', ' + st.lowCount + ' low (' +
        (Store.online() ? 'shared server' : 'local only: ' + (location.protocol === 'file:' ? 'file' : location.host)) + ')';
    }
    window.dataCheck = dataCheck;
    dataCheck();
    window.addEventListener('storage', dataCheck);

    // Live refresh: if another tab changes the data, re-draw this page (fixes stale dashboards)
    window.addEventListener('storage', function (e) { if (e.key && e.key.indexOf('ims_') === 0 && window.refresh) window.refresh(); });
    window.addEventListener('pageshow', function (e) { if (e.persisted && window.refresh) window.refresh(); });

    // Attach logout event
    var loBtn = document.getElementById('btnLogout');
    if (loBtn) loBtn.onclick = function(e) { e.preventDefault(); logout(); };
  }
  
  return { users: users, saveUsers: saveUsers, current: current, login: login, logout: logout, guard: guard, chrome: chrome };
})();