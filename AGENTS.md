# Settings Map: instructions for coding agents

Read `README.md` first. Before a commit: `npm run typecheck && npm run lint && npm test`, and
`npm run e2e` when anything under `src/` changes.

- Strict TypeScript, Biome, `.ts` suffixes on relative imports. Names say what the thing is; a doc
  comment on every module, class, function and exported constant.
- Test first under `tests/` with vitest, and add a regression test for every bug fixed. Never
  weaken a test to make it pass.
- It shows; it never acts. No code may click, tick, submit or fill in anything on a site.
- A mark on the wrong switch is worse than none. Match whole names, never parts of them or class
  names, and read nothing where two settings can't be told apart.
- Every name and address has a source in `docs/sources.md`. Don't add one from memory alone.
- Off the settings pages read the address and nothing else.
- Nothing leaves the browser: no `fetch`, no remote code, no analytics. A new permission or site
  needs the owner's say and a line in `docs/store/listing.md`.
- Wording follows the family's brand guide: "your browser", one-line popup instructions, no
  exclamation marks, no "powerful", "seamless" or "simply".
- `tools/promo-stage.ts`, `tools/store-frames.ts` and `tools/promo-music.ts` are the family's
  shared files. Copy them from the brand kit; never edit them here.
- Conventional Commits. Work on a branch and open a pull request; never push to `main`.
