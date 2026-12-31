# Obsidian → /notes setup

You write in Obsidian. **Notes Publisher**, a small plugin that lives in this repo (`notes/.obsidian/plugins/notes-publisher/`), commits and pushes changes in `notes/` to `main`. Vercel sees the push and rebuilds the site. Git is also your backup.

```
Obsidian (notes/ vault) --Notes Publisher--> GitHub (main) --auto deploy--> Vercel /notes
```

The plugin is our own code with no build step: read `main.js` to see everything it does. It talks only to `git` (Mac) or `api.github.com` (iPhone). No community plugins are downloaded.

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

Command palette: **Notes Publisher: Publish notes now**, **Notes Publisher: Pull latest notes**. The status bar and ribbon icon show the same on the Mac.

## iPhone setup

On the iPhone there is no `git` and no clone. The same plugin switches to its **GitHub API** mode: it downloads `notes/` from GitHub into the phone vault and uploads your changes as commits to `main`.

1. **Create a GitHub token** (any browser): github.com → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**. Repository access: **Only select repositories** → `ananthp`. Permissions: **Contents → Read and write**. Copy the token.
2. **Create a new, empty vault on the iPhone**: in Obsidian, **Create new vault**, name it (for example `Notes`), and turn **Store in iCloud** on. iCloud is only used to get the plugin onto the phone (the iPhone Files app hides `.obsidian`). Use a new vault, not an old one with other files.
3. **Install the plugin from the Mac** (after iCloud shows the new vault on the Mac):

   ```bash
   scripts/install-phone-plugin.sh "Notes"
   ```

4. **On the iPhone**: close and reopen Obsidian → **Settings → Community plugins → Turn on community plugins** → enable **Notes Publisher**. Do not use **Browse**.
5. **Settings → Notes Publisher → GitHub token**: paste the token. It is stored on the phone only, never in a vault file. Tap **Test**.
6. Close and reopen Obsidian. Your notes download from GitHub.

How it behaves on the phone:

- Publishes after the quiet period, and when you leave the app (iOS may pause it before it finishes; the next open retries).
- Gets new notes when you open the app or return to it.
- Tap the **upload** icon in the ribbon, or run **Publish notes now**, to publish at once.
- If a note changed on the phone and on the Mac before a sync, GitHub's version stays and the phone's version is saved and published as `Note (phone conflict …).md`. Merge them by hand.
- Notes that were in the vault before the first sync (like Obsidian's "Welcome" note) are never uploaded unless you edit them.
- After the plugin is updated in the repo, run `scripts/install-phone-plugin.sh` again.

## Writing a note

Any `.md` file in the vault is published at `/notes/<file-name-slug>`. Frontmatter is optional:

```yaml
---
title: My note          # default: the file name
date: 2026-11-22        # when you wrote it. Added automatically on first publish if missing
updated: 2026-11-30T09:30  # sorting, latest first (falls back to date). Set automatically on every publish
tags: [ml, life]
description: One line for the list and SEO   # default: first paragraph
draft: true             # keep it off the site (still backed up)
---
```

Each time Notes Publisher publishes a new or changed note, it sets `updated:` to the current time, so the note moves to the top of the list. If the note has no `date:`, it also adds `date: <today>`. Nothing else in the note changes. Notes in `_` folders and `README.md` are left alone.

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
- `notes/.obsidian/plugins/notes-publisher/` — the Obsidian plugin: git engine (Mac) and GitHub API engine (iPhone).
- `scripts/install-phone-plugin.sh` — copies the plugin into an iCloud vault for the iPhone.
