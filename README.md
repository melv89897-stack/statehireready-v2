# StateHireReady • first local build
Serve this directory with python -m http.server 8383 --bind 127.0.0.1 and open http://localhost:8383. The bundled index.html contains the assets. Use the top switch to leave the fictional demo. Use test information only. Browser storage is device and origin specific, unencrypted, shared across tabs and lost if cleared. Open one tab at a time.
 
## Development
Run npm ci, npm run build and npm test. With the server running, Python Playwright and /usr/bin/chromium installed, run python smoke.py. Edit the modules, never the generated index.html.
 
app.js owns routing and storage. model.js owns independent copies and dates. ui.js shares field controls. dashboard.js, jobs.js, profile.js, coach.js, resume.js and exams.js implement separate screens or features. See Walkthrough.md for scope.

## Guided workspace update
Use python3 server.py 8383 instead of the static server above to support links. Use a private test environment. The app includes a limited public HTTPS .ca.gov reader at /read. It may need HTTPS_PROXY. Do not expose this development server publicly. The public directory contains the app and its bundled PDF worker. Run npm ci and npm run build when changing sources.
Use npm test for unit tests and python guided_test.py 8383, python coaching.py and python smoke.py for browser tests. The guided test needs a reachable public CalCareers sample posting.
Local test data only. The app stores extracted posting text, selected courses and drafts in local storage. Raw uploads are not stored. Reading a URL sends it to this server. Up to six selected first-level links are attempted. Source review and corrections are necessary. No access to private CalCareers accounts. Use the exact final submission file to verify layout. PDF uses standard fonts. Word may paginate differently. On-device suggestions require the browser LanguageModel API and a ready model.
