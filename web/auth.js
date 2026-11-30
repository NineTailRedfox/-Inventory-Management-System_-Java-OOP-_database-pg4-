var Auth = (function () {
  var UK = 'ims_users', SK = 'ims_session';
  var DEFAULTS = [
    { username: 'admin', password: 'admin123', role: 'ADMIN', name: 'Administrator' },
    { username: 'staff', password: 'staff123', role: 'STAFF', name: 'Shop Staff' }
  ];
  function rd(s, k) { try { return JSON.parse(s.getItem(k)); } catch (e) { return null; } }
  function wr(s, k, v) { try { s.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  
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
    if (!u) return false;
    wr(sessionStorage, SK, u.username);
    return true;
  }
  
  function logout() { try { sessionStorage.removeItem(SK); } catch (e) { /* ignore */ } location.href = 'login.html'; }
  
  function guard(role) {
    var u = current();
    if (!u) { location.replace('login.html'); return null; }
    if (role === 'ADMIN' && u.role !== 'ADMIN') { location.replace('panel.html'); return null; }
    return u;
  }
  
  function chrome() {
    var u = current(); if (!u) return;
    
    // Automatically detect the current page from the URL
    var path = window.location.pathname;
    var page = path.split("/").pop();
    
    if (!document.querySelector('.userbar')) {
      var links = [['panel.html', 'Control Panel'], ['index.html', 'Inventory'], ['users.html', u.role === 'ADMIN' ? 'Users &amp; Settings' : 'My Account']];
      var bar = document.createElement('div');
      bar.className = 'userbar';
      
      bar.innerHTML = '<div class="wrap ub"><nav>' + links.map(function (l) {
        // If the link matches the current page, highlight it
        var isActive = page === l[0] || (page === '' && l[0] === 'index.html');
        return '<a href="' + l[0] + '"' + (isActive ? ' class="on"' : '') + '>' + l[1] + '</a>';
      }).join('') + '</nav><span>' + esc(u.name) + ' <em class="role">' + u.role + '</em> <button class="btn sm" id="btnLogout" style="margin-left: 10px;">Log out</button></span></div>';
      
      document.body.insertBefore(bar, document.body.firstChild);
      document.getElementById('btnLogout').onclick = logout;
    }

    if (!document.querySelector('.foot')) {
      var f = document.createElement('footer');
      f.className = 'foot';
      f.innerHTML = '<b>Brew &amp; Beans Inventory System</b><br>Group 4 &middot; Java Programming &middot; Angkor University<br>Sample data is fictional &middot; End of page';
      document.body.appendChild(f);
    }
  }
  
  return { users: users, saveUsers: saveUsers, current: current, login: login, logout: logout, guard: guard, chrome: chrome };
})();