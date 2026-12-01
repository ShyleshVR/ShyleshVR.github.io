# shyleshvr.github.io

My portfolio: https://shyleshvr.github.io/

- `site/` is the portfolio itself: plain HTML, CSS and JavaScript, no build step. Its tiles hang in
  CSS 3D space and tilt toward the pointer; tapping one zooms it into a full page (`/#payflow`,
  `/#play`, `/#about`, ... open a page directly). The PayFlow page has a scroll-driven exploded view
  of the system, and the playground lets visitors break PayFlow and watch the incident agent fix it
  (`assets/js/sim.js`).
- `game/` is my old portfolio, a small game made with Vite and kaboom. It is served at `/game/`.
- `.github/workflows/workflow.yml` deploys both to GitHub Pages on every push to `main`.

## Updating the resume

`/resume/` redirects to a Google Drive file. To update the resume without changing any link, open
Google Drive in a browser, right-click the resume PDF, choose **Manage versions > Upload new version**,
and upload the new PDF. The Drive link stays the same, so nothing here needs to change.

## Running it locally

```sh
cd site && python3 -m http.server 8000     # the portfolio at http://localhost:8000
cd game && npm ci && npm run dev           # the old game
```
