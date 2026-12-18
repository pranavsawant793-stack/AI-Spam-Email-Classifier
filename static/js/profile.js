(function () {
  'use strict';
  SS.ready(function () {
    var u = SS.renderShell('profile.html', 'Your Profile', 'Manage your account, security and API access.');
    if (!u) return;
    SS.hydrateIcons();
    var $ = function (s) { return document.querySelector(s); };

    function fill() {
      u = SS.Auth.current();
      var h = SS.History.all();
      $('#pAvatar').textContent = SS.initials(u.name);
      $('#pName').textContent = u.name; $('#pEmail').textContent = u.email;
      $('#pPlan').textContent = (u.plan || 'Pro') + ' plan';
      $('#sTotal').textContent = h.length;
      $('#sSpam').textContent = h.filter(function (x) { return x.label === 'Spam'; }).length;
      $('#sSince').textContent = new Date(u.created || Date.now()).toLocaleDateString(undefined, { month: 'short', year: '2-digit' });
      $('#name').value = u.name || ''; $('#email').value = u.email || ''; $('#phone').value = u.phone || '';
      $('#org').value = u.org || ''; $('#role').value = u.role || '';
      var av = document.querySelector('.topbar .avatar'); if (av) av.textContent = SS.initials(u.name);
      if (!newKey) $('#apiKey').textContent = u.apiKey;
    }
    var newKey = '';
    SS.History.load().then(fill).catch(function (e) { SS.toast(e.message, 'err'); fill(); });

    /* tabs */
    function tab(name) {
      document.querySelectorAll('#tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === name); });
      document.querySelectorAll('.tab-pane').forEach(function (p) { p.classList.toggle('on', p.id === 'tab-' + name); });
    }
    document.querySelectorAll('#tabs button').forEach(function (b) { b.addEventListener('click', function () { tab(b.dataset.tab); history.replaceState(null, '', '#' + b.dataset.tab); }); });
    function fromHash() { var hash = location.hash.slice(1); if (['info', 'security', 'api', 'prefs'].indexOf(hash) > -1) tab(hash); }
    fromHash(); window.addEventListener('hashchange', fromHash);

    /* personal info -> PUT /api/profile */
    $('#infoForm').addEventListener('submit', async function (e) {
      e.preventDefault();
      var err = $('#infoErr'), name = $('#name').value.trim(); err.textContent = '';
      if (name.length < 2) return (err.textContent = 'Please enter your name.');
      try {
        var r = await SS.api('/api/profile', { method: 'PUT', body: { name: name, org: $('#org').value.trim(), role: $('#role').value.trim() } });
        SS.Auth.set(r.user); fill(); SS.toast('Profile saved.');
      } catch (ex) { err.textContent = ex.message; }
    });

    /* password -> POST /api/password */
    $('#pwForm').addEventListener('submit', async function (e) {
      e.preventDefault();
      var form = e.target, err = $('#pwErr'), cur = $('#cur').value, np = $('#np').value; err.textContent = '';
      if (!cur) return (err.textContent = 'Enter your current password.');
      if (np.length < 8 || !/[A-Za-z]/.test(np) || !/\d/.test(np)) return (err.textContent = 'New password needs 8+ characters with letters and numbers.');
      if (np !== $('#cp').value) return (err.textContent = 'New passwords do not match.');
      try { await SS.api('/api/password', { method: 'POST', body: { current: cur, new: np } }); form.reset(); SS.toast('Password updated.'); }
      catch (ex) { err.textContent = ex.message; }
    });

    /* API key: the server only keeps a hash, so the full key exists in the browser right after regenerating */
    var shown = false;
    function drawKey() { $('#apiKey').textContent = shown && newKey ? newKey : (newKey ? newKey.slice(0, 8) + '••••••••••••' + newKey.slice(-4) : u.apiKey); }
    $('#showKey').addEventListener('click', function () {
      if (!newKey) return SS.toast('Regenerate the key to see a full key — it is shown only once.', 'err');
      shown = !shown; this.innerHTML = SS.svg(shown ? 'eyeoff' : 'eye'); drawKey();
    });
    $('#copyKey').addEventListener('click', function () {
      if (!newKey) return SS.toast('Regenerate the key first; the stored key cannot be read back.', 'err');
      if (navigator.clipboard) navigator.clipboard.writeText(newKey).then(function () { SS.toast('API key copied.'); }, function () { SS.toast('Copy failed — reveal and copy manually.', 'err'); });
      else SS.toast('Copy is not supported in this browser.', 'err');
    });
    $('#regenKey').addEventListener('click', async function () {
      try {
        var r = await SS.api('/api/api-key', { method: 'POST', body: {} });
        newKey = r.key; shown = true; SS.Auth.set(r.user); $('#showKey').innerHTML = SS.svg('eyeoff'); drawKey();
        SS.toast('New API key generated. Copy it now — it will not be shown again after you leave this page.');
      } catch (ex) { SS.toast(ex.message, 'err'); }
    });

    /* preferences (stored on this device) */
    var prefs = SS.get(SS.K.prefs, { alerts: true, weekly: false, autosave: true, strict: false });
    document.querySelectorAll('[data-pref]').forEach(function (c) {
      c.checked = !!prefs[c.dataset.pref];
      c.addEventListener('change', function () { prefs[c.dataset.pref] = c.checked; SS.set(SS.K.prefs, prefs); SS.toast('Preference saved.'); });
    });

    /* logout + delete account -> DELETE /api/account */
    $('#logoutBtn').addEventListener('click', function () { SS.Auth.logout(); });
    var modal = $('#confirm');
    $('#delAcc').addEventListener('click', function () { $('#delPw').value = ''; $('#delErr').textContent = ''; modal.classList.add('show'); $('#delPw').focus(); });
    $('#cNo').addEventListener('click', function () { modal.classList.remove('show'); });
    modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.remove('show'); });
    $('#cYes').addEventListener('click', async function () {
      var pw = $('#delPw').value; $('#delErr').textContent = '';
      if (!pw) return ($('#delErr').textContent = 'Enter your password to confirm.');
      try {
        await SS.api('/api/account', { method: 'DELETE', body: { password: pw } });
        sessionStorage.clear(); location.href = 'index.html';
      } catch (ex) { $('#delErr').textContent = ex.message; }
    });
  });
})();
