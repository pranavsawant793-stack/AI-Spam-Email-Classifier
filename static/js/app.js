/* =========================================================
   SpamSense AI — shared front-end logic
   Auth, scan history and OTP all go through the Flask + PostgreSQL API.
   ========================================================= */
(function (w) {
  'use strict';

  /* ---------- Icons ---------- */
  const P = {
    leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z"/><path d="M2 21c0-3 1.9-5.4 5.1-6"/>',
    shield: '<path d="M12 3 4 6v6c0 4.5 3.2 8.2 8 9 4.8-.8 8-4.5 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>',
    shieldx: '<path d="M12 3 4 6v6c0 4.5 3.2 8.2 8 9 4.8-.8 8-4.5 8-9V6l-8-3Z"/><path d="m10 10 4 4M14 10l-4 4"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    checkc: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 7 9 6 9-6"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 4.3-1"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    scan: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M7 12h10"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 21a2 2 0 0 0 4 0"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    trend: '<path d="m3 17 6-6 4 4 8-8M15 7h6v6"/>',
    db: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    cloud: '<path d="M7 18a4 4 0 0 1-.6-8A6 6 0 0 1 18 9.5 4.3 4.3 0 0 1 17.5 18H7Z"/>',
    code: '<path d="m8 8-5 4 5 4M16 8l5 4-5 4M14 5l-4 14"/>',
    sheet: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M10 3v18"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    download: '<path d="M12 3v12m0 0-4-4m4 4 4-4M4 21h16"/>',
    alert: '<path d="M12 3 2 20h20L12 3Z"/><path d="M12 10v4M12 17h.01"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4V8Z"/><circle cx="12" cy="13" r="3.5"/>',
    google: '<path d="M21 12.2c0-.7-.1-1.3-.2-1.9H12v3.6h5.1a4.4 4.4 0 0 1-1.9 2.9v2.4h3.1c1.8-1.7 2.7-4.1 2.7-7Z"/><path d="M12 21c2.6 0 4.7-.9 6.3-2.4l-3.1-2.4c-.9.6-2 .9-3.2.9-2.5 0-4.6-1.7-5.3-3.9H3.5v2.5A9.5 9.5 0 0 0 12 21Z"/><path d="M6.7 13.2a5.700 5.700 0 0 1 0-3.700V7H3.500a9.500 9.500 0 0 0 0 8.500l3.200-2.300Z"/>',
    github: '<path d="M9 19c-4 1.3-4-2-6-2.500m12 5v-3.500c0-1 .1-1.400-.5-2 2.800-.3 5.500-1.400 5.500-6a4.600 4.600 0 0 0-1.300-3.200 4.200 4.200 0 0 0-.1-3.200s-1.100-.3-3.500 1.300a12 12 0 0 0-6.200 0C6.500 2.800 5.400 3.100 5.400 3.100a4.200 4.200 0 0 0-.1 3.200A4.600 4.600 0 0 0 4 9.500c0 4.600 2.700 5.700 5.500 6-.6.600-.6 1.200-.5 2V21"/>'
  };
  function svg(name, cls) {
    return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[name] || '') + '</svg>';
  }
  function hydrateIcons(root) {
    (root || document).querySelectorAll('[data-i]').forEach(function (el) {
      if (el.dataset.done) return;
      el.insertAdjacentHTML('afterbegin', svg(el.dataset.i));
      el.dataset.done = 1;
      if (el.tagName === 'SPAN' && !el.className && !el.textContent.trim() && el.children.length === 1) {
        el.replaceWith(el.firstElementChild);
      }
    });
  }

  /* ---------- Background ---------- */
  function injectBackground() {
    if (document.querySelector('.moss-bg')) return;
    var h = '<div class="moss-bg"></div><div class="moss-grain"></div><div class="moss-vignette"></div>';
    for (var i = 0; i < 14; i++) {
      h += '<span class="spore" style="left:' + (Math.random() * 100) + '%;top:' + (30 + Math.random() * 65) +
        '%;animation-delay:' + (Math.random() * 9).toFixed(1) + 's;animation-duration:' + (7 + Math.random() * 7).toFixed(1) + 's"></span>';
    }
    document.body.insertAdjacentHTML('afterbegin', h);
  }

  /* ---------- Toast ---------- */
  function toast(msg, type) {
    var t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.className = 'toast' + (type === 'err' ? ' err' : '');
    t.innerHTML = svg(type === 'err' ? 'alert' : 'checkc') + '<span>' + esc(msg) + '</span>';
    requestAnimationFrame(function () { t.classList.add('show'); });
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.remove('show'); }, 3200);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- Storage ---------- */
  var K = { users: 'ss_users', session: 'ss_session', pending: 'ss_pending', history: 'ss_history', prefs: 'ss_prefs' };
  function get(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- API helper (adds the CSRF header the Flask backend requires) ---------- */
  async function api(path, opts) {
    opts = opts || {};
    var init = { method: opts.method || 'GET', credentials: 'same-origin', headers: { 'X-Requested-With': 'SpamSense' } };
    if (opts.body !== undefined) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opts.body); }
    var r;
    try { r = await fetch(path, init); }
    catch (e) { throw new Error('Cannot reach the server. Is "python app.py" still running?'); }
    var data = await r.json().catch(function () { return { ok: false, error: 'Unexpected server response.' }; });
    if (!r.ok || data.ok === false) { var err = new Error(data.error || 'Request failed.'); err.status = r.status; err.data = data; throw err; }
    return data;
  }

  /* ---------- Auth: the server session is authoritative, sessionStorage only caches the profile ---------- */
  var Auth = {
    current: function () { try { return JSON.parse(sessionStorage.getItem('ss_server_user') || 'null'); } catch (e) { return null; } },
    set: function (u) { try { sessionStorage.setItem('ss_server_user', JSON.stringify(u)); } catch (e) {} },
    sync: async function () {
      try { var d = await api('/api/me'); if (d.user) { this.set(d.user); return d.user; } } catch (e) {}
      sessionStorage.removeItem('ss_server_user'); return null;
    },
    update: function (patch) { var u = this.current(); if (!u) return null; Object.assign(u, patch); this.set(u); return u; },
    logout: function () {
      api('/api/auth/logout', { method: 'POST', body: {} }).catch(function () {}).then(function () {
        sessionStorage.removeItem('ss_server_user'); sessionStorage.removeItem('ss_otp'); location.href = 'login.html';
      });
    }
  };
  // Protected pages call SS.ready(fn): fn runs only once the server confirms the login.
  function ready(fn) {
    Auth.sync().then(function (u) { if (!u) { location.replace('login.html'); return; } fn(u); });
  }

  /* ---------- PostgreSQL-backed scan history (cache only for rendering the current page) ---------- */
  var historyCache = [];
  var History = {
    all: function () { return historyCache; },
    load: async function () {
      try { historyCache = (await api('/api/history')).items || []; }
      catch (e) { if (e.status === 401) { Auth.logout(); } throw e; }
      return historyCache;
    },
    add: async function (rec) { var d = await api('/api/history', { method: 'POST', body: rec }); historyCache.unshift(d.item); return d.item; },
    remove: async function (id) { await api('/api/history/' + encodeURIComponent(id), { method: 'DELETE' }); historyCache = historyCache.filter(function (x) { return String(x.id) !== String(id); }); },
    clear: async function () { await api('/api/history', { method: 'DELETE' }); historyCache = []; }
  };

  /* ---------- Spam analysis (client-side heuristic demo) ---------- */
  var RULES = [
    { re: /\b(free|winner|won|prize|jackpot|lottery|congratulations)\b/gi, w: 14, why: 'Contains prize / "free" bait words' },
    { re: /\b(urgent|immediately|act now|limited time|expires?|last chance|final notice|within 24 hours)\b/gi, w: 14, why: 'Uses artificial urgency to pressure you' },
    { re: /\b(verify|confirm|update|suspend(ed)?|locked|unusual activity|security alert)\b.{0,40}\b(account|password|card|bank|login|identity)\b/gi, w: 24, why: 'Phishing pattern: asks to verify account or credentials' },
    { re: /\b(otp|cvv|pin|password|ssn|aadhaar|pan card|card number)\b/gi, w: 16, why: 'Requests sensitive personal or financial data' },
    { re: /\b(viagra|cialis|casino|bet(ting)?|loan approved|crypto giveaway|double your|get rich|earn \$?\d+|work from home|investment opportunity)\b/gi, w: 18, why: 'Matches known spam / scam categories' },
    { re: /\b(click (here|below|the link)|tap (here|the link)|claim (now|your))\b/gi, w: 14, why: 'Pushes you to click an unverified link' },
    { re: /(https?:\/\/|www\.)\S+/gi, w: 6, why: 'Contains external link(s)' },
    { re: /\b(bit\.ly|tinyurl|goo\.gl|t\.co|cutt\.ly|is\.gd|rb\.gy)\/\S+/gi, w: 14, why: 'Uses a shortened URL that hides the destination' },
    { re: /[$₹€£]\s?\d[\d,]{2,}/g, w: 8, why: 'Mentions large money amounts' },
    { re: /(!{2,}|\${2,})/g, w: 6, why: 'Excessive punctuation / symbols' },
    { re: /\b(dear (customer|user|friend|winner)|valued customer)\b/gi, w: 8, why: 'Generic, impersonal greeting' }
  ];
  function analyze(text) {
    var score = 0, reasons = [], hits = [];
    RULES.forEach(function (r) {
      var m = text.match(r.re);
      if (m) { score += Math.min(r.w * (1 + (m.length - 1) * 0.25), r.w * 1.8); reasons.push(r.why); hits = hits.concat(m.slice(0, 3)); }
    });
    var letters = text.replace(/[^A-Za-z]/g, '');
    if (letters.length > 20 && (text.replace(/[^A-Z]/g, '').length / letters.length) > 0.5) { score += 10; reasons.push('Excessive use of CAPITAL LETTERS'); }
    score = Math.max(2, Math.min(99, Math.round(score)));
    var label = score >= 60 ? 'Spam' : score >= 30 ? 'Suspicious' : 'Safe';
    if (!reasons.length) reasons.push('No spam, phishing or scam indicators detected');
    return { score: score, label: label, reasons: reasons, hits: hits };
  }

  /* ---------- Utils ---------- */
  function ago(iso) {
    var s = Math.max(1, Math.floor((Date.now() - new Date(iso)) / 1000));
    if (s < 60) return s + 's ago';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    return Math.floor(s / 86400) + 'd ago';
  }
  function fmtDate(iso) {
    return new Date(iso).toLocaleString(undefined, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  function tagHTML(label) {
    var c = label === 'Spam' ? 'spam' : label === 'Safe' ? 'safe' : 'sus';
    return '<span class="tag ' + c + '">' + (label === 'Spam' ? svg('shieldx') : label === 'Safe' ? svg('shield') : svg('alert')) + label + '</span>';
  }
  function initials(name) {
    return (name || 'U').trim().split(/\s+/).slice(0, 2).map(function (p) { return p[0]; }).join('').toUpperCase();
  }

  /* ---------- App shell (sidebar + topbar) ---------- */
  function renderShell(active, title, sub) {
    var u = Auth.current(); if (!u) return null;
    var nav = [
      ['dashboard.html', 'grid', 'Dashboard'],
      ['history.html', 'clock', 'Scan History'],
      ['profile.html', 'user', 'Profile']
    ];
    var side = document.getElementById('sidebar');
    side.innerHTML =
      '<a href="index.html" class="logo"><span class="logo-mark">' + svg('leaf') + '</span>SPAMSENSE</a>' +
      '<div><div class="side-label" style="margin-bottom:10px">Menu</div><nav class="side-nav">' +
      nav.map(function (n) { return '<a href="' + n[0] + '" class="' + (n[0] === active ? 'active' : '') + '">' + svg(n[1]) + n[2] + '</a>'; }).join('') +
      '</nav></div>' +
      '<div><div class="side-label" style="margin-bottom:10px">Account</div><nav class="side-nav">' +
      '<a href="profile.html#security">' + svg('lock') + 'Security</a>' +
      '<a href="profile.html#api">' + svg('key') + 'API Access</a>' +
      '<a href="#" id="logoutLink">' + svg('logout') + 'Log out</a></nav></div>' +
      '<div class="side-card glass"><h5>' + esc(u.plan || 'Pro') + ' plan</h5><p>Monthly scan quota</p>' +
      '<div class="meter"><i style="width:' + Math.min(100, 20 + History.all().length * 3) + '%"></i></div>' +
      '<a href="index.html#pricing" class="btn btn-primary btn-sm btn-block">Upgrade</a></div>';
    document.getElementById('logoutLink').addEventListener('click', function (e) { e.preventDefault(); Auth.logout(); });

    var top = document.getElementById('topbar');
    top.innerHTML =
      '<div style="display:flex;gap:14px;align-items:center"><button class="icon-btn menu-btn" id="menuBtn" aria-label="Menu">' + svg('menu') + '</button>' +
      '<div><h1>' + title + '</h1><div class="sub">' + sub + '</div></div></div>' +
      '<div class="top-right"><label class="search">' + svg('search') + '<input id="globalSearch" placeholder="Search scans…"></label>' +
      '<button class="icon-btn" aria-label="Notifications">' + svg('bell') + '<span class="badge"></span></button>' +
      '<a href="profile.html" class="avatar" title="' + esc(u.name) + '">' + esc(initials(u.name)) + '</a></div>';
    document.getElementById('menuBtn').addEventListener('click', function () { side.classList.toggle('open'); });
    document.addEventListener('click', function (e) {
      if (side.classList.contains('open') && !side.contains(e.target) && !e.target.closest('#menuBtn')) side.classList.remove('open');
    });
    var gs = document.getElementById('globalSearch');
    if (gs) gs.addEventListener('keydown', function (e) { if (e.key === 'Enter') location.href = 'history.html?q=' + encodeURIComponent(gs.value); });
    return u;
  }

  /* ---------- Public nav toggle + reveal ---------- */
  function initPublic() {
    var b = document.getElementById('burger'), l = document.getElementById('navLinks');
    if (b && l) b.addEventListener('click', function () { l.classList.toggle('open'); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: .12 });
    document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
  }

  function pwToggle() {
    document.querySelectorAll('.toggle-eye').forEach(function (b) {
      b.innerHTML = svg('eye');
      b.addEventListener('click', function () {
        var inp = b.parentElement.querySelector('input'); var show = inp.type === 'password';
        inp.type = show ? 'text' : 'password'; b.innerHTML = svg(show ? 'eyeoff' : 'eye');
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    injectBackground(); hydrateIcons(); pwToggle(); initPublic();
  });

  w.SS = { api: api, ready: ready, svg: svg, hydrateIcons: hydrateIcons, toast: toast, esc: esc, Auth: Auth, History: History, analyze: analyze,
    ago: ago, fmtDate: fmtDate, tagHTML: tagHTML, initials: initials, renderShell: renderShell, get: get, set: set, K: K };
})(window);
