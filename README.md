# SpamSense AI — Flask + PostgreSQL + real-time OTP (Windows / VS Code)

| Setting | Value |
|---|---|
| Database | `spasense` (created automatically) |
| PostgreSQL user / password | `postgres` / `siddhi` |
| Website | http://127.0.0.1:5000 |

## Run it (Windows 11, VS Code)
1. Install **Python 3.10+** (tick *Add Python to PATH*) and **PostgreSQL**. Make sure the PostgreSQL service is running and the `postgres` user's password is `siddhi`.
2. Unzip, then in VS Code: **File → Open Folder…** → this folder.
3. Open the VS Code terminal (PowerShell) and run:
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   python app.py
   ```
   (If PowerShell blocks the activate script: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.)
   Or just double-click **run_windows.bat**, or press **F5** in VS Code (config in `.vscode/launch.json`).
4. Open http://127.0.0.1:5000 → **Create account** → enter the code → dashboard.

The `spasense` database and its tables (`users`, `pending_registrations`, `otp_codes`, `scan_history`) are created on first start. You can watch them in pgAdmin (refresh the server tree).

## How the OTP works (real time)
Every login or registration makes the server generate a **brand-new random 6-digit code**, store only a keyed hash of it in `otp_codes`, and deliver it. Codes:
- expire after **5 minutes** (live countdown on the OTP page, survives a refresh),
- allow **5 wrong tries**, then lock until a new code is requested,
- are **single use**; requesting a new code invalidates the old one (30 s resend cooldown).

Choose delivery in `.env` with `OTP_MODE`:

| Mode | What happens | Needs |
|---|---|---|
| `screen` (default) | Code appears as a "Demo SMS" card on the OTP page and in the terminal. Only shown to requests from your own machine. | nothing |
| `email` | Real email to the user's address | SMTP settings (Gmail: use an *App password*) |
| `sms` | Real SMS to the phone number | Twilio account + `TWILIO_*` values |

A phone number cannot receive an SMS without an SMS provider, so `sms` mode needs your own Twilio credentials. Restart `python app.py` after editing `.env`.

## What was fixed vs. the original ZIP
- **Dashboard/history/profile were broken**: `app.js` defined `History` twice, so the second (browser-only demo) version overwrote the PostgreSQL one and `History.load` didn't exist. Removed.
- **Rate limiter locked you out**: the global "60 per hour" limit also counted every CSS/JS/HTML request. Now only API routes are limited.
- **Database**: now `spasense`, auto-created; password `siddhi` set in `.env`.
- **OTP**: own real-time engine (hashed, expiring, attempt-limited, single-use, resend cooldown) instead of a code stored in the session cookie; no Twilio needed to test.
- **Sessions**: server redirects protected pages to login, the front end re-checks `/api/me`, private pages are not cached after logout, "Remember me" works.
- **CSRF**: every write request must carry an `X-Requested-With` header.
- **Profile page now works**: save name/organisation/role, change password, regenerate API key (shown once), delete account (with password). Previously these showed "not connected" notices; the password handler had dead code after a `return`.
- Registration phone field no longer says "optional" while being required; 10-digit Indian numbers are auto-prefixed with +91.
- Preferences *Auto-save scans* and *Strict mode* now actually change scanning behaviour.

## Still demo-level
- The spam classifier is the original browser-side rule engine, not a trained model.
- Forgot-password, Google/GitHub sign-in, email alerts and weekly summaries are not implemented.
- For public hosting: HTTPS + `COOKIE_SECURE=true`, a strong `SECRET_KEY`, Redis for rate limits (`RATELIMIT_STORAGE_URI`), a WSGI server (waitress/gunicorn), `OTP_MODE=email` or `sms`.

## Troubleshooting
- *"Could not connect to PostgreSQL"* → start the service (Win+R → `services.msc` → postgresql-x64-NN) and check the password in `DATABASE_URL`.
- *Port 5000 busy* → set `PORT=5001` in `.env`.
