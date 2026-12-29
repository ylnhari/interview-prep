# Interview Prep

A free, visual course for ML engineers, AI engineers, forward-deployed AI engineers and staff engineers. Learn a mechanism, predict an outcome, change a constraint, inspect feedback and produce evidence you can use at work or explain in an interview.

Choose one of four recommended role paths, skip ahead or search the complete catalogue. Six browse groups cover ML foundations, systems foundations and cases, production ML, AI engineering, optional decision systems, and practice/question banks. Paths change recommendations and project framing; they never restrict access or confer a job level.

Every numbered public lesson has its own view, with a canonical chapter/lesson link and Previous/Next navigation. Explanations and worked answers are directly visible. Existing animated diagrams and original interactive models explore decision thresholds, historical availability, request budgets and tenant scheduling on the relevant lessons. Controlled AI cases explore routing policy, missing evidence, unknown agent effects and measured inference delays. Coding concept pages link directly to selected topic teaching, visualizations and worked examples, followed by ordered LeetCode problems; applied practices retain their worked code and tests.

Progress is self-recorded learning evidence, not mastery, a credential or a prediction of interview success. Reading budgets are editorial estimates unless a resource explicitly gives a publisher duration.

Private packs are excluded from the public build. The canonical public course is published at **https://ylnhari.github.io/learn/interview/** (built from `packs/course` with `python engine/public_build.py --output-dir ../learn/interview --public-sync-config config/public-sync.json`); it never scans or uploads `dist/`. On merges to `main`, `interview-prep` still builds and validates `public-dist/`, while its GitHub Pages deploys only `redirect-dist/` redirects to the new URL.

**What a page gives you**

- Chapters in recommended order, each with a Key terms section (every term defined before use), animated concept diagrams (inline SVG, both themes), selected resources with format, provider, access labels and estimated study budgets, quick checks, a "map it onto your own work" recall exercise, practice exercises with marking guides, and optional explain-it-back practice.
- Question banks with answers inline (attempt before consulting references) and a general glossary. Private packs can add a round or interviewer profile with confirmed facts separated from inferences.
- A roadmap page (`index.html` on the public site, `dist/index.html` for local builds) linking tracks, chapters and sections with browser-saved progress.
- Progress is saved in the browser and can be exported or imported as a JSON file. Google sign-in is optional: when the public Spark configuration is present, a visitor can choose to sync compact course progress between devices. Guest learning always works without it. Sync covers completion, checks, quiz choices, exercise status and bounded answer drafts—not grading history—and does not include course content, private packs or profile data.

## See it online

The canonical public course and roadmap live at **https://ylnhari.github.io/learn/interview/** (built into `../learn/interview` with `--output-dir ../learn/interview`). A reviewed merge to `main` still builds and validates `public-dist/`, while GitHub Pages for the old `interview-prep` site deploys only `redirect-dist/` redirects (`index.html`, `course.html`, `404.html`) to the Learn location; pull requests receive secret-free checks first. The site remains useful without sign-in. When its explicitly public Firebase configuration is included, each visitor may opt into Google sign-in and sync their compact progress document. No private interview pack is part of the public artifact, and deployment never migrates, clears or writes user progress.

## Quick start

```
python engine/roadmap.py            # local workflow: builds available packs under packs/ plus dist/index.html
python engine/public_build.py       # public workflow: builds only packs/course into public-dist/
# Publish into Learn with optional public-only Firebase web config; omit --public-sync-config for a guest build.
python engine/public_build.py --output-dir ../learn/interview --public-sync-config config/public-sync.json
python engine/public_build.py --redirects-only --output-dir redirect-dist
python engine/serve.py              # loopback server; prints http://127.0.0.1:<port>/
node engine/check.js dist/course.html
node engine/test_io.js               # progress export/import round-trip
```

The static build and dependency-free checks need Python 3.9+ and Node 18+.
The full pull-request checks also test Firestore rules locally: use Node 20+,
Java 21, and `npm ci` to install the pinned development dependencies, then
`npm run test:public-rules`. These tools are not shipped to visitors. See
[the rules testing guide](docs/public-rules-testing.md).

## Your own packs stay private

`packs/*` is ignored by git except `packs/_template/` and `packs/course/`. Create `packs/<company-role>/<round>/content.js` from the template. A pack can carry an `overlays.js` that adds experience, recall exercises and spoken answers to shared chapters, and a one-sentence `honesty` rule that the grader applies to every exercise. Local builds may include such packs; `engine/public_build.py` never discovers or includes them.

## Authoring

For any assistant or human maintaining this project, start with `AGENTS.md` and
[the maintenance runbook](docs/maintenance.md). It covers progress compatibility,
publication checks and the optional owner-authorized downstream handoff. No chat
history, specific assistant subscription or private repository is needed to work
on the public course.

`docs/extending.md` explains how to add a chapter or a diagram in its own file. `docs/content-schema.md` is the contract: the content object, the two voices (coach vs candidate), define-before-use, the honesty rule, diagrams by id, recommended ordering. `engine/viz-catalog.md` lists the diagrams (about 170). Add a diagram to `engine/viz-lib.js` following its helper conventions (CSS-variable colours only, `uid`-prefixed ids, the shell's animation classes).

For the optional public sync design, data boundary, configuration shape and release path, see [docs/public-sync.md](docs/public-sync.md) and [docs/architecture-public-sync.md](docs/architecture-public-sync.md). The planning target is approximately 1,000 registered users; it is not a daily-active-user, availability or Firebase-quota guarantee.

## Layout

```
engine/    shell.html, viz-lib.js + viz/*.js (diagrams), viz-catalog.md, build.py, roadmap.py, public_build.py, check.js, serve.py, portlib.py
core/      library.js + one file per track — the shared chapters (window.PREP_CORE)
packs/     _template/  course/  <your private packs, ignored>
docs/      content-schema.md
dist/      local built pages (ignored)
public-dist/ allowlisted public course validation build
redirect-dist/ redirect-only GitHub Pages artifact for the old interview-prep URL
local/     machine-specific notes (ignored)
```

## Local server

`engine/serve.py` binds `127.0.0.1` only and resolves its port as `--port` → `INTERVIEW_PREP_PORT` → a workspace `ports.json` found by walking up from the repository → default `8781`. The resolver (`engine/portlib.py`) is self-contained; a fresh clone runs with no configuration.

## License

MIT.
