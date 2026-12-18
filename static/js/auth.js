/* SpamSense authentication: login, register and real-time OTP verification */
(function () {
  'use strict';
  var page = document.body.dataset.page;
  var $ = function (s) { return document.querySelector(s); };
  var err = $('#err');
  function showErr(m) { if (err) err.textContent = m || ''; }
  function busy(btn, on, label) { btn.disabled = on; btn.innerHTML = on ? '<span class="spin"></span> Please wait…' : label; if (!on) SS.hydrateIcons(btn); }
  function post(path, body) { return SS.api(path, { method: 'POST', body: body || {} }); }
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /* Remember what the OTP page needs. The code itself is never stored, except the demo code in screen mode. */
  function saveOtp(r) {
    var now = Date.now();
    try {
      sessionStorage.setItem('ss_otp', JSON.stringify({
        channel: r.channel, destination: r.destination, dev_code: r.dev_code || '',
        expires_at: now + (r.expires_in || 300) * 1000, resend_at: now + (r.resend_after || 30) * 1000, issued_at: now
      }));
    } catch (e) {}
  }

  /* ------------------------------------------------------------------ login */
  if (page === 'login') {
    var form = $('#loginForm'), btn = $('#submitBtn'), label = btn.innerHTML;
    form.addEventListener('submit', async function (e) {
      e.preventDefault(); showErr('');
      var email = $('#email').value.trim().toLowerCase(), pass = $('#password').value;
      if (!EMAIL.test(email)) return showErr('Please enter a valid email address.');
      if (!pass) return showErr('Please enter your password.');
      busy(btn, true, label);
      try {
        var r = await post('/api/auth/login', { email: email, password: pass, remember: $('#remember').checked });
        saveOtp(r); location.href = 'otp.html';
      } catch (ex) { showErr(ex.message); busy(btn, false, label); }
    });
    $('#forgot').addEventListener('click', function (e) { e.preventDefault(); SS.toast('Password reset is not available yet.', 'err'); });
    document.querySelectorAll('[data-soc]').forEach(function (b) { b.addEventListener('click', function () { SS.toast(b.dataset.soc + ' sign-in needs OAuth setup.', 'err'); }); });
  }

  /* ------------------------------------------------------------------ register */
  if (page === 'register') {
    var rf = $('#regForm'), rb = $('#submitBtn'), rl = rb.innerHTML, pw = $('#password'), bars = document.querySelectorAll('.strength i'), st = $('#strengthText');
    var score = function (p) { var s = 0; if (p.length >= 8) s++; if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++; return s; };
    pw.addEventListener('input', function () {
      var s = score(pw.value);
      bars.forEach(function (b, i) { b.classList.toggle('on', i < s); });
      st.textContent = pw.value ? ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'][s] : 'Use 8+ characters with letters, numbers & symbols';
    });
    rf.addEventListener('submit', async function (e) {
      e.preventDefault(); showErr('');
      var name = $('#name').value.trim(), email = $('#email').value.trim().toLowerCase(), phone = $('#phone').value.trim(), password = pw.value;
      if (name.length < 2) return showErr('Please enter your full name.');
      if (!EMAIL.test(email)) return showErr('Please enter a valid email address.');
      if (!/^\+?[0-9\s()-]{10,18}$/.test(phone)) return showErr('Enter your mobile number, e.g. +91 98765 43210.');
      if (password.length < 8) return showErr('Password must be at least 8 characters.');
      if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return showErr('Password needs both letters and numbers.');
      if (password !== $('#confirm').value) return showErr('Passwords do not match.');
      if (!$('#terms').checked) return showErr('Please accept the Terms and Privacy Policy.');
      busy(rb, true, rl);
      try {
        var r = await post('/api/auth/register', { name: name, email: email, phone: phone, password: password });
        saveOtp(r); location.href = 'otp.html';
      } catch (ex) { showErr(ex.message); busy(rb, false, rl); }
    });
  }

  /* ------------------------------------------------------------------ OTP page */
  if (page === 'otp') {
    var otp = null;
    try { otp = JSON.parse(sessionStorage.getItem('ss_otp') || 'null'); } catch (e) {}
    var boxes = Array.prototype.slice.call(document.querySelectorAll('#otpBox input'));
    var ob = $('#submitBtn'), ol = ob.innerHTML, busyFlag = false, rs = $('#resend'), expiryEl = $('#expiry');
    var CHANNEL_TEXT = { screen: 'your demo inbox (shown below)', email: 'your email', sms: 'your mobile' };

    function describe() {
      if (!otp) return;
      $('#maskedEmail').textContent = otp.destination || 'your device';
      $('#demoHint').textContent = otp.channel === 'screen'
        ? 'Demo mode: no real SMS is sent. The code is also printed in the Flask terminal. Switch OTP_MODE in .env to email or sms for real delivery.'
        : 'We just generated a fresh code and sent it to ' + CHANNEL_TEXT[otp.channel] + '. Older codes no longer work.';
      var demo = $('#demoSms');
      if (otp.channel === 'screen' && otp.dev_code) {
        demo.hidden = false; $('#demoCode').textContent = otp.dev_code.replace(/(\d{3})(\d{3})/, '$1 $2');
        $('#demoTime').textContent = new Date(otp.issued_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      } else { demo.hidden = true; }
    }

    function setOtpFromServer(s) {
      var now = Date.now();
      otp = otp || {};
      otp.channel = s.channel; otp.destination = s.destination;
      otp.expires_at = now + s.expires_in * 1000; otp.resend_at = now + s.resend_after * 1000;
      if (s.dev_code !== undefined) { otp.dev_code = s.dev_code || ''; otp.issued_at = now; }
      else if (s.channel !== 'screen') otp.dev_code = '';
      try { sessionStorage.setItem('ss_otp', JSON.stringify(otp)); } catch (e) {}
      describe(); tick();
    }

    function clearBoxes() { boxes.forEach(function (b) { b.value = ''; b.classList.remove('filled'); }); boxes[0].focus(); }
    function pad(n) { return (n < 10 ? '0' : '') + n; }

    /* one ticker drives both the expiry countdown and the resend button */
    function tick() {
      if (!otp) return;
      var now = Date.now(), left = Math.max(0, Math.ceil((otp.expires_at - now) / 1000)), wait = Math.max(0, Math.ceil((otp.resend_at - now) / 1000));
      expiryEl.className = 'expiry' + (left === 0 ? ' dead' : left <= 30 ? ' low' : '');
      expiryEl.innerHTML = left > 0 ? 'Code expires in <b>' + pad(Math.floor(left / 60)) + ':' + pad(left % 60) + '</b>' : '<b>Code expired</b> — request a new one';
      ob.disabled = busyFlag || left === 0;
      rs.disabled = wait > 0;
      rs.textContent = wait > 0 ? 'Resend in ' + wait + 's' : 'Resend code';
    }
    setInterval(tick, 500);

    describe(); tick();
    // The server is the source of truth (works after a page refresh too; also bounces us out if the session is gone).
    SS.api('/api/auth/otp-status').then(function (s) { setOtpFromServer(s); }).catch(function () { location.replace('login.html'); });

    boxes[0].focus();
    boxes.forEach(function (b, i) {
      b.addEventListener('input', function () {
        b.value = b.value.replace(/\D/g, '').slice(-1); b.classList.toggle('filled', !!b.value);
        if (b.value && i < 5) boxes[i + 1].focus();
        if (boxes.every(function (x) { return x.value; })) submit();
      });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'Backspace' && !b.value && i > 0) { boxes[i - 1].focus(); boxes[i - 1].value = ''; boxes[i - 1].classList.remove('filled'); }
        if (e.key === 'ArrowLeft' && i > 0) boxes[i - 1].focus();
        if (e.key === 'ArrowRight' && i < 5) boxes[i + 1].focus();
      });
      b.addEventListener('paste', function (e) {
        var t = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 6); if (!t) return;
        e.preventDefault(); t.split('').forEach(function (c, j) { boxes[j].value = c; boxes[j].classList.add('filled'); });
        boxes[Math.min(t.length, 5)].focus(); if (t.length === 6) submit();
      });
    });

    $('#demoFill').addEventListener('click', function () {
      if (!otp || !otp.dev_code) return;
      otp.dev_code.split('').forEach(function (c, j) { boxes[j].value = c; boxes[j].classList.add('filled'); });
      submit();
    });

    async function submit() {
      if (busyFlag) return; showErr('');
      var code = boxes.map(function (b) { return b.value; }).join('');
      if (code.length !== 6) return showErr('Please enter the 6-digit code.');
      busyFlag = true; busy(ob, true, ol);
      try {
        var r = await post('/api/auth/verify-otp', { code: code });
        SS.Auth.set(r.user); sessionStorage.removeItem('ss_otp'); SS.toast('Verified! Redirecting…'); location.href = 'dashboard.html';
      } catch (ex) {
        busyFlag = false; busy(ob, false, ol); tick(); showErr(ex.message);
        var box = $('#otpBox'); box.classList.add('shake'); setTimeout(function () { box.classList.remove('shake'); }, 450); clearBoxes();
      }
    }
    $('#otpForm').addEventListener('submit', function (e) { e.preventDefault(); submit(); });

    rs.addEventListener('click', async function () {
      if (rs.disabled) return; rs.disabled = true; showErr('');
      try { var r = await post('/api/auth/resend-otp'); setOtpFromServer(r); clearBoxes(); SS.toast('New code generated.'); }
      catch (ex) { showErr(ex.message); if (ex.data && ex.data.resend_after) { otp.resend_at = Date.now() + ex.data.resend_after * 1000; } tick(); }
    });
  }
})();
