(function () {
  'use strict';
  SS.ready(function () {
  var user = SS.renderShell('dashboard.html', 'Welcome back, ' + SS.esc(((SS.Auth.current() || {}).name || '').split(' ')[0]),'Here’s what SpamSense caught for you.');
  if (!user) return;
  SS.hydrateIcons();
  var $ = function (s) { return document.querySelector(s); };
  var COL = { Spam: '#ff6b6b', Suspicious: '#ffcf5c', Safe: '#c8f56a' };

  function render() {
    var h = SS.History.all();
    var spam = h.filter(function (x) { return x.label === 'Spam'; }).length;
    var sus = h.filter(function (x) { return x.label === 'Suspicious'; }).length;
    var safe = h.length - spam - sus;
    $('#kTotal').textContent = h.length.toLocaleString();
    $('#kSpam').textContent = spam.toLocaleString();
    $('#kSafe').textContent = safe.toLocaleString();
    $('#kRate').textContent = (h.length ? Math.round(((spam + sus) / h.length) * 100) : 0) + '%';
    $('#kRate').nextElementSibling.textContent = 'of scans flagged';
    $('#dTotal').innerHTML = SS.svg('trend') + 'All-time';
    $('#dSpam').innerHTML = SS.svg('shieldx') + (sus ? sus + ' suspicious' : 'None suspicious');
    $('#dSafe').innerHTML = SS.svg('check') + (h.length ? Math.round((safe / h.length) * 100) : 0) + '% of total';

    donut([['Spam', spam], ['Suspicious', sus], ['Safe', safe]], h.length);
    chart(h);
    recent(h.slice(0, 5));
  }

  function donut(parts, total) {
    var svg = $('#donut'), r = 15.9155, off = 0, html = '<circle cx="21" cy="21" r="' + r + '" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="4.5"/>';
    parts.forEach(function (p) {
      var pct = total ? (p[1] / total) * 100 : 0;
      if (pct > 0) html += '<circle cx="21" cy="21" r="' + r + '" fill="none" stroke="' + COL[p[0]] + '" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="' + Math.max(pct - 1.5, .5) + ' ' + (100 - Math.max(pct - 1.5, .5)) + '" stroke-dashoffset="' + (-off) + '"/>';
      off += pct;
    });
    html += '<g style="transform:rotate(90deg);transform-origin:21px 21px"><text x="21" y="22" text-anchor="middle" fill="#f3f6ee" font-size="7" font-weight="700" font-family="Inter,sans-serif">' + total + '</text><text x="21" y="27.5" text-anchor="middle" fill="#9aa591" font-size="2.8" font-family="Inter,sans-serif">SCANS</text></g>';
    svg.innerHTML = html;
    $('#legend').innerHTML = parts.map(function (p) {
      return '<div><i style="background:' + COL[p[0]] + '"></i>' + p[0] + '<b>' + p[1] + '</b></div>';
    }).join('');
  }

  function chart(h) {
    var days = [], i;
    for (i = 6; i >= 0; i--) { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i); days.push(d); }
    var thr = days.map(function () { return 0; }), saf = thr.slice();
    h.forEach(function (x) {
      var t = new Date(x.at); t.setHours(0, 0, 0, 0);
      var idx = days.findIndex(function (d) { return d.getTime() === t.getTime(); });
      if (idx >= 0) { if (x.label === 'Safe') saf[idx]++; else thr[idx]++; }
    });
    var W = 900, H = 260, pl = 34, pr = 14, pt = 14, pb = 32;
    var max = Math.max(4, Math.max.apply(null, thr.concat(saf))); max = Math.ceil(max / 2) * 2;
    var x = function (k) { return pl + (k * (W - pl - pr)) / 6; };
    var y = function (v) { return pt + (1 - v / max) * (H - pt - pb); };
    function path(a) {
      return a.map(function (v, k) {
        if (k === 0) return 'M' + x(0) + ' ' + y(v);
        var px = x(k - 1), py = y(a[k - 1]), cx = (px + x(k)) / 2;
        return 'C' + cx + ' ' + py + ' ' + cx + ' ' + y(v) + ' ' + x(k) + ' ' + y(v);
      }).join(' ');
    }
    var grid = '';
    for (i = 0; i <= 4; i++) {
      var v = (max / 4) * i;
      grid += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="rgba(255,255,255,.07)"/><text x="' + (pl - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="11" fill="#6b7564" font-family="Inter,sans-serif">' + Math.round(v) + '</text>';
    }
    var labels = days.map(function (d, k) {
      return '<text x="' + x(k) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="11" fill="#6b7564" font-family="Inter,sans-serif">' + d.toLocaleDateString(undefined, { weekday: 'short' }) + '</text>';
    }).join('');
    var dots = function (a, c) { return a.map(function (v, k) { return '<circle cx="' + x(k) + '" cy="' + y(v) + '" r="3.5" fill="#0a0f0a" stroke="' + c + '" stroke-width="2"><title>' + v + '</title></circle>'; }).join(''); };
    $('#chart').innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Scan activity chart">' +
      '<defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b6b" stop-opacity=".28"/><stop offset="1" stop-color="#ff6b6b" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="ag2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8f56a" stop-opacity=".25"/><stop offset="1" stop-color="#c8f56a" stop-opacity="0"/></linearGradient></defs>' + grid + labels +
      '<path d="' + path(saf) + ' L' + x(6) + ' ' + y(0) + ' L' + x(0) + ' ' + y(0) + 'Z" fill="url(#ag2)"/>' +
      '<path d="' + path(thr) + ' L' + x(6) + ' ' + y(0) + ' L' + x(0) + ' ' + y(0) + 'Z" fill="url(#ag)"/>' +
      '<path d="' + path(saf) + '" fill="none" stroke="#c8f56a" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="' + path(thr) + '" fill="none" stroke="#ff6b6b" stroke-width="2.4" stroke-linecap="round"/>' + dots(saf, '#c8f56a') + dots(thr, '#ff6b6b') + '</svg>';
  }

  function recent(rows) {
    $('#recent').innerHTML = rows.length ? rows.map(function (r) {
      return '<tr><td class="msg-cell">' + SS.esc(r.text) + '</td><td class="muted">' + SS.esc(r.channel) + '</td><td>' + SS.tagHTML(r.label) +
        '</td><td><b>' + r.score + '%</b></td><td class="muted">' + SS.ago(r.at) + '</td></tr>';
    }).join('') : '<tr><td colspan="5"><div class="empty">No scans yet — analyze your first message above.</div></td></tr>';
  }

  /* Scanner */
  var msg = $('#msg'), btn = $('#scanBtn'), btnHtml = btn.innerHTML;
  msg.addEventListener('input', function () { $('#count').textContent = msg.value.length + ' / 5000'; });
  document.querySelectorAll('[data-sample]').forEach(function (c) {
    c.addEventListener('click', function () { msg.value = c.dataset.sample; msg.dispatchEvent(new Event('input')); msg.focus(); });
  });
  btn.addEventListener('click', async function () {
    var text = msg.value.trim();
    if (text.length < 5) return SS.toast('Please enter a message to analyze.', 'err');
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Analyzing…';
    try {
      var r = SS.analyze(text);
      var prefs = SS.get(SS.K.prefs, { autosave: true, strict: false });
      if (prefs.strict && r.label === 'Safe' && r.score >= 20) { r.label = 'Suspicious'; r.reasons.push('Strict mode: borderline score flagged'); }
      var saved = prefs.autosave !== false;
      if (saved) await SS.History.add({ text: text, channel: $('#channel').value, score: r.score, label: r.label, reasons: r.reasons });
      var c = COL[r.label];
      var g = $('#gauge'); g.style.setProperty('--c', c); g.style.setProperty('--p', r.score);
      $('#gScore').textContent = r.score + '%'; $('#gScore').style.color = c;
      $('#vTag').innerHTML = SS.tagHTML(r.label);
      $('#vTitle').textContent = r.label === 'Spam' ? 'This looks like spam' : r.label === 'Suspicious' ? 'Be careful with this message' : 'This message looks safe';
      $('#vSub').textContent = 'Spam probability ' + r.score + '%' + (saved ? ' · saved to your history' : ' · not saved (auto-save is off)');
      $('#reasons').innerHTML = r.reasons.map(function (x) { return '<li>' + SS.svg(r.label === 'Safe' ? 'check' : 'alert') + '<span>' + SS.esc(x) + '</span></li>'; }).join('');
      $('#result').classList.add('show');
      btn.disabled = false; btn.innerHTML = btnHtml; SS.hydrateIcons(btn);
      render();
    } catch (e) { SS.toast(e.message || 'Could not save scan.', 'err'); } finally { btn.disabled = false; btn.innerHTML = btnHtml; SS.hydrateIcons(btn); }
  });

  SS.History.load().then(render).catch(function(e){SS.toast(e.message,'err');});
  });
})();
