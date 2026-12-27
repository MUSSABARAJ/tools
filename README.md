# Tools
Static pages, no server, no accounts: `baytna/` (weekly meals on a budget, home fire escape map, fair division), `speak/` (emergency medical card), `circle/` (savings circle ledger), `toolbox/` (device tests and everyday tools), `paid-twice/` (duplicate payment finder), `digits/` (Benford's law checker, reads files with `paid-twice/core.js`).
qrcode.js: qrcode-generator 2.0.4 (MIT, Kazuhiko Arase). Fonts: Readex Pro (OFL, toolbox/fonts/LICENSE.txt), Alexandria (OFL, baytna/fonts/LICENSE.txt).
`./build.sh` makes `_site/`, the public copy with the offline worker (`sw.js`) and the sitemap. A new tool needs its folder in both lists there, its card in `index.html` and its address in `tests/browser.js`.
Checks: `node --test tests/*.test.js`, then `./build.sh && node tests/browser.js` (needs Playwright). They also run on GitHub before every deploy.
