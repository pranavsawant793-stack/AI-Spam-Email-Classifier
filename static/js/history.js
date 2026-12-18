(function () {
  'use strict';
  SS.ready(function () {
  if (!SS.renderShell('history.html', 'Scan History', 'Every message you have analyzed, in one place.')) return;
  SS.hydrateIcons();
  var $ = function (s) { return document.querySelector(s); };
  var PER = 8, page = 1, filtered = [];

  var qs = new URLSearchParams(location.search);
  if (qs.get('q')) $('#q').value = qs.get('q');
  var gs = document.getElementById('globalSearch'); if (gs) gs.value = qs.get('q') || '';

  function apply() {
    var q = $('#q').value.trim().toLowerCase(), l = $('#fLabel').value, c = $('#fChannel').value, s = $('#fSort').value;
    filtered = SS.History.all().filter(function (x) {
      return (!q || x.text.toLowerCase().indexOf(q) > -1) && (!l || x.label === l) && (!c || x.channel === c);
    });
    filtered.sort(function (a, b) {
      if (s === 'old') return new Date(a.at) - new Date(b.at);
      if (s === 'high') return b.score - a.score;
      if (s === 'low') return a.score - b.score;
      return new Date(b.at) - new Date(a.at);
    });
    var pages = Math.max(1, Math.ceil(filtered.length / PER)); if (page > pages) page = pages;
    draw(pages);
  }

  function draw(pages) {
    var start = (page - 1) * PER, rows = filtered.slice(start, start + PER);
    $('#rows').innerHTML = rows.length ? rows.map(function (r) {
      return '<tr><td class="msg-cell" title="' + SS.esc(r.text) + '">' + SS.esc(r.text) + '</td><td class="muted">' + SS.esc(r.channel) + '</td><td>' + SS.tagHTML(r.label) +
        '</td><td><b>' + r.score + '%</b></td><td class="muted" style="white-space:nowrap">' + SS.fmtDate(r.at) + '</td>' +
        '<td style="text-align:right;white-space:nowrap"><button class="icon-btn" style="display:inline-grid;width:36px;height:36px" data-view="' + r.id + '" aria-label="View">' + SS.svg('eye') + '</button> ' +
        '<button class="icon-btn" style="display:inline-grid;width:36px;height:36px" data-del="' + r.id + '" aria-label="Delete">' + SS.svg('trash') + '</button></td></tr>';
    }).join('') : '<tr><td colspan="6"><div class="empty"><div class="f-icon">' + SS.svg('scan') + '</div>No scans match your filters.</div></td></tr>';
    $('#info').textContent = filtered.length ? 'Showing ' + (start + 1) + '–' + Math.min(start + PER, filtered.length) + ' of ' + filtered.length : '0 results';
    $('#prev').disabled = page <= 1; $('#next').disabled = page >= pages;
    $('#prev').style.opacity = page <= 1 ? .4 : 1; $('#next').style.opacity = page >= pages ? .4 : 1;
  }

  ['q', 'fLabel', 'fChannel', 'fSort'].forEach(function (id) {
    $('#' + id).addEventListener(id === 'q' ? 'input' : 'change', function () { page = 1; apply(); });
  });
  $('#prev').addEventListener('click', function () { if (page > 1) { page--; apply(); } });
  $('#next').addEventListener('click', function () { page++; apply(); });

  /* modals */
  function open(id) { $(id).classList.add('show'); }
  function close(id) { $(id).classList.remove('show'); }
  document.querySelectorAll('.modal').forEach(function (m) { m.addEventListener('click', function (e) { if (e.target === m) m.classList.remove('show'); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') document.querySelectorAll('.modal').forEach(function (m) { m.classList.remove('show'); }); });
  $('#closeDetail').addEventListener('click', function () { close('#detail'); });

  var onYes = null;
  function confirmBox(title, text, fn) { $('#cTitle').textContent = title; $('#cText').textContent = text; onYes = fn; open('#confirm'); }
  $('#cNo').addEventListener('click', function () { close('#confirm'); });
  $('#cYes').addEventListener('click', function () { close('#confirm'); if (onYes) onYes(); });

  $('#rows').addEventListener('click', async function (e) {
    var v = e.target.closest('[data-view]'), d = e.target.closest('[data-del]');
    if (v) {
      var r = SS.History.all().find(function (x) { return x.id === v.dataset.view; }); if (!r) return;
      var c = r.label === 'Spam' ? '#ff6b6b' : r.label === 'Suspicious' ? '#ffcf5c' : '#c8f56a';
      $('#dBody').innerHTML = '<div class="verdict" style="margin-bottom:16px"><div class="gauge" style="--p:' + r.score + ';--c:' + c + '"><span style="color:' + c + '">' + r.score + '%</span></div>' +
        '<div>' + SS.tagHTML(r.label) + '<div class="muted" style="font-size:13px;margin-top:8px">' + SS.esc(r.channel) + ' · ' + SS.fmtDate(r.at) + '</div></div></div>' +
        '<div style="padding:14px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid var(--border-soft);font-size:14px;line-height:1.6;max-height:180px;overflow:auto;white-space:pre-wrap;word-break:break-word">' + SS.esc(r.text) + '</div>' +
        '<ul class="reasons">' + (r.reasons || []).map(function (x) { return '<li>' + SS.svg('alert') + '<span>' + SS.esc(x) + '</span></li>'; }).join('') + '</ul>';
      open('#detail');
    }
    if (d) confirmBox('Delete this scan?', 'This will permanently remove it from your history.', async function () { try { await SS.History.remove(d.dataset.del); SS.toast('Scan deleted.'); apply(); } catch(ex) { SS.toast(ex.message,'err'); } });
  });

  $('#clearBtn').addEventListener('click', function () {
    if (!SS.History.all().length) return SS.toast('History is already empty.', 'err');
    confirmBox('Clear entire history?', 'All scans will be permanently deleted. This cannot be undone.', async function () { try { await SS.History.clear(); SS.toast('History cleared.'); apply(); } catch(ex) { SS.toast(ex.message,'err'); } });
  });

  $('#exportBtn').addEventListener('click', function () {
    if (!filtered.length) return SS.toast('Nothing to export.', 'err');
    var q = function (s) { s = String(s == null ? '' : s); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    var csv = 'Date,Channel,Verdict,Score,Message\n' + filtered.map(function (r) {
      return [q(r.at), q(r.channel), q(r.label), r.score, q(r.text)].join(',');
    }).join('\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'spamsense-history.csv';
    document.body.appendChild(a); a.click(); a.remove(); SS.toast('CSV exported.');
  });

  SS.History.load().then(apply).catch(function(e){SS.toast(e.message,'err');});
  });
})();
