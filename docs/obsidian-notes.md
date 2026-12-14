# Obsidian → /notes setup

You write in Obsidian. A small background job on your Mac (`scripts/notes-autopublish.sh`) commits and pushes changes in `notes/` to `main`. Vercel sees the push and rebuilds the site. Git is also your backup. No Obsidian community plugins are needed.

```
Obsidian (notes/ vault) --autopublish job--> GitHub (main) --auto deploy--> Vercel /notes
```

## One-time setup (Mac)

1. Clone the repo (skip if you already have it). Keep it outside `Documents`, `Desktop`, `Downloads` and iCloud Drive, for example in `~/code`. macOS blocks background jobs from those folders.

   ```bash
   git clone https://github.com/infinityp913/ananthp.git ~/code/ananthp
   ```

2. Make sure `git push` works from Terminal in the repo. If it asks for a login, run `gh auth login` once (GitHub CLI) or set up an SSH key.
3. Keep the repo on `main`:

   ```bash
   git checkout main
   ```

4. Install the background job:

   ```bash
   ~/code/ananthp/scripts/notes-autopublish.sh install
   ```

5. In Obsidian: **Open folder as vault** → select `ananthp/notes` (the `notes` folder, not the repo root). Vault settings in `notes/.obsidian/` are already in the repo: attachments go to `attachments/`, links use `[[wikilinks]]`, templates live in `_templates/`.
6. Optional: **Settings → Core plugins → Templates** → on. Use the `Note` template for new notes.

### How the job behaves

- Runs every 5 minutes. Publishes when a note changed and you have not edited for 2 minutes.
- Commits **only** `notes/`. Uncommitted website code is left alone.
- Skips when the repo is not on `main`, or a merge/rebase is in progress.
- On a failure (no network, conflict, GitHub login), shows a macOS notification and retries on the next run. Your notes stay committed locally.

Commands:

```bash
scripts/notes-autopublish.sh run        # publish now
scripts/notes-autopublish.sh status     # installed? last log lines
scripts/notes-autopublish.sh uninstall  # stop the job
```

Log: `~/Library/Logs/ananthp-notes-autopublish.log`.

### Alternative: Obsidian Git plugin

If you prefer a plugin (needed for publishing from the iPhone): **Settings → Community plugins** → turn them on → install **Git** (by Vinzent). Its settings are pre-filled from the repo (commit and push 10 minutes after you stop editing). Do not run the plugin and the background job at the same time.

## Writing a note

Any `.md` file in the vault is published at `/notes/<file-name-slug>`. Frontmatter is optional:

```yaml
---
title: My note          # default: the file name
date: 2026-11-22        # used for sorting; newest first
updated: 2026-11-30     # optional
tags: [ml, life]
description: One line for the list and SEO   # default: first paragraph
draft: true             # keep it off the site (still backed up)
---
```

Supported Obsidian syntax: `[[Note]]`, `[[Note|alias]]`, `[[Note#Heading]]`, `![[image.png]]`, callouts (`> [!tip] Title`), tags, tables, code blocks. Backlinks show at the bottom of each note. Links to notes that do not exist (or are drafts) render as dashed text, not broken links.

Not published: `draft: true` / `publish: false`, anything in a folder or file that starts with `_` or `.`, and `README.md`.

## Important

- **The GitHub repo is public.** Drafts are hidden from the site but anyone can read them on GitHub. Keep private notes in a separate vault, or make the repo private (Vercel still deploys private repos).
- Each push triggers a Vercel build. The 2-minute quiet period keeps this low.
- Keep the repo on `main`. The job does nothing on other branches.
- Mobile: Obsidian Git works on iOS/Android but is slow and limited. Prefer the desktop app for publishing.

## How it works in the code

- `lib/notes.js` — reads `notes/`, parses frontmatter (gray-matter), renders Markdown (markdown-it) with wikilinks, callouts, heading anchors and backlinks.
- `pages/notes/index.js` — card list with search and tag filter.
- `pages/notes/[slug].js` — one note, statically generated.
- `scripts/copy-note-assets.js` — runs before `dev`/`build`, copies vault images to `public/note-assets/` (git-ignored).
- `scripts/notes-autopublish.sh` — commits and pushes `notes/` to `main` (macOS launchd job).
