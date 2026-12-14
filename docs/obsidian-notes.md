# Obsidian → /notes setup

You write in Obsidian. **Notes Publisher**, a small plugin that lives in this repo (`notes/.obsidian/plugins/notes-publisher/`), commits and pushes changes in `notes/` to `main`. Vercel sees the push and rebuilds the site. Git is also your backup.

```
Obsidian (notes/ vault) --Notes Publisher--> GitHub (main) --auto deploy--> Vercel /notes
```

The plugin is our own code, about 200 lines, with no build step: read `main.js` to see everything it does. It only runs `git` on your Mac and sends nothing anywhere else. No community plugins are downloaded.

## One-time setup (Mac)

1. Clone the repo (skip if you already have it):

   ```bash
   git clone https://github.com/infinityp913/ananthp.git
   ```

2. Make sure `git push` works from Terminal in the repo. If it asks for a login, run `gh auth login` once (GitHub CLI) or set up an SSH key.
3. Keep the repo on `main`:

   ```bash
   git checkout main
   ```

4. In Obsidian: **Open folder as vault** → select `ananthp/notes` (the `notes` folder, not the repo root). Vault settings in `notes/.obsidian/` are already in the repo: attachments go to `attachments/`, links use `[[wikilinks]]`, templates live in `_templates/`.
5. **Settings → Community plugins → Turn on community plugins** (this turns off Restricted mode). Obsidian then runs only the plugins already in the vault's plugins folder: Notes Publisher. Make sure **Notes Publisher** is on. Do not use **Browse**; that is where third-party plugins come from.
6. Optional: **Settings → Core plugins → Templates** → on. Use the `Note` template for new notes.

### How the plugin behaves

- The status bar shows `Notes: …` (ready, publishing, published 10:42, paused, error).
- Publishes after you stop editing for 2 minutes (change it in **Settings → Notes Publisher**).
- Pulls the latest notes when Obsidian opens.
- Commits **only** `notes/`. Uncommitted website code is left alone.
- Pauses when the repo is not on `main`, or a merge/rebase is in progress.
- On a failure (no network, conflict, GitHub login) it shows a notice and tries again 5 minutes later. Your notes stay committed locally.

Command palette: **Notes Publisher: Publish notes now**, **Notes Publisher: Pull latest notes**.

Desktop only. On the iPhone, Obsidian has no `git`; publishing from the phone needs a different approach.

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
- Each push triggers a Vercel build. The quiet period keeps this low.
- Keep the repo on `main`. The plugin does nothing on other branches.

## How it works in the code

- `lib/notes.js` — reads `notes/`, parses frontmatter (gray-matter), renders Markdown (markdown-it) with wikilinks, callouts, heading anchors and backlinks.
- `pages/notes/index.js` — card list with search and tag filter.
- `pages/notes/[slug].js` — one note, statically generated.
- `scripts/copy-note-assets.js` — runs before `dev`/`build`, copies vault images to `public/note-assets/` (git-ignored).
- `notes/.obsidian/plugins/notes-publisher/` — the Obsidian plugin that commits and pushes `notes/` to `main`.
