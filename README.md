# Scrap Arena

Top-down car demolition derby for phones (landscape).

Play: https://scrap-arena.3dp.workers.dev

## Layout
- `src/` — the source: `index.html` (page template), `styles.css`, `js/*.js` (game code, joined in name order),
  `data/*.json` (maps, sprites, asset list), `assets/` (every picture), `vendor/` (three.js)
- `tools/build.py` — builds the site into the repo root: `index.html`, `game-<hash>.js`, `game-<hash>.css`,
  `vendor/three-<hash>.js`, `assets/**/<name>-<hash>.<ext>`. File names carry their content hash, so phones and
  Cloudflare keep them for good and an update only downloads what changed. Run `python3 tools/build.py`, then commit.
- The Worker serves `/` from `main` and `/dev/` from `dev`, straight from this repo.
- `worker/worker.js` — Cloudflare Worker: serves the game + leaderboard / daily-challenge API (D1 database `scrap-arena`)
