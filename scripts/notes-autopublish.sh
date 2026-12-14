#!/bin/bash
# Publish Obsidian notes without an Obsidian plugin (macOS).
#
#   scripts/notes-autopublish.sh install    # run every 5 min in the background
#   scripts/notes-autopublish.sh uninstall  # stop it
#   scripts/notes-autopublish.sh status     # is it installed? last log lines
#   scripts/notes-autopublish.sh run        # publish now (what the job runs)
#
# "run" commits ONLY files under notes/ and pushes them to main.
# It does nothing when: you are not on main, notes/ has no changes,
# or a note changed in the last 2 minutes (you are still typing).

set -uo pipefail

LABEL="com.ananthp.notes-autopublish"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
LOG="$HOME/Library/Logs/ananthp-notes-autopublish.log"
INTERVAL=300 # seconds between checks
QUIET_MIN=2  # minutes without edits before publishing

SCRIPT="$(cd "$(dirname "$0")" && pwd)/$(basename "$0")"
REPO="$(cd "$(dirname "$0")/.." && pwd)"
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"

log() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*"; }

# Log an error and show a macOS notification so it is not missed.
fail() {
  log "error: $*"
  command -v osascript >/dev/null 2>&1 &&
    osascript -e "display notification \"$*\" with title \"Notes not published\"" >/dev/null 2>&1
}

run() {
  cd "$REPO" || { log "error: cannot open $REPO"; return 1; }

  local branch
  branch="$(git rev-parse --abbrev-ref HEAD 2>/dev/null)"
  if [ "$branch" != "main" ]; then
    log "skip: repo is on '$branch', not main"
    return 0
  fi
  if [ -d .git/rebase-merge ] || [ -d .git/rebase-apply ] || [ -f .git/MERGE_HEAD ]; then
    log "skip: a merge or rebase is in progress; finish it first"
    return 0
  fi
  # Commits made earlier but not pushed yet (for example after a conflict).
  local ahead
  ahead="$(git rev-list --count origin/main..HEAD 2>/dev/null || echo 0)"

  if [ -n "$(git status --porcelain -- notes)" ]; then
    # Only changed or new files count; a fresh pull must not look like typing.
    if [ -n "$(git ls-files -m -o --exclude-standard -z -- notes |
      xargs -0 -I{} find {} -maxdepth 0 -type f -mmin "-$QUIET_MIN" 2>/dev/null | head -n 1)" ]; then
      log "wait: a note changed less than $QUIET_MIN min ago"
      return 0
    fi
    git add -A -- notes
    if ! git commit -q -m "notes: update $(date '+%Y-%m-%d %H:%M')" -- notes; then
      fail "commit failed"
      return 1
    fi
  elif [ "$ahead" = "0" ]; then
    return 0 # nothing to publish
  fi

  if ! git pull -q --rebase --autostash origin main; then
    git rebase --abort >/dev/null 2>&1
    fail "could not pull from GitHub (a conflict or no network). Your notes are committed locally; run 'git pull --rebase' in the repo."
    return 1
  fi
  if ! git push -q origin main; then
    fail "push failed. Check that 'git push' works in Terminal (GitHub login)."
    return 1
  fi
  log "published: $(git log -1 --format='%h %s')"
}

install() {
  chmod +x "$SCRIPT"
  mkdir -p "$(dirname "$PLIST")" "$(dirname "$LOG")"
  cat >"$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array><string>/bin/bash</string><string>$SCRIPT</string><string>run</string></array>
  <key>StartInterval</key><integer>$INTERVAL</integer>
  <key>RunAtLoad</key><true/>
  <key>StandardOutPath</key><string>$LOG</string>
  <key>StandardErrorPath</key><string>$LOG</string>
</dict>
</plist>
EOF
  launchctl unload "$PLIST" >/dev/null 2>&1
  launchctl load "$PLIST"
  echo "Installed. Notes in $REPO/notes publish every $((INTERVAL / 60)) min."
  echo "Log: $LOG"
}

uninstall() {
  launchctl unload "$PLIST" >/dev/null 2>&1
  rm -f "$PLIST"
  echo "Uninstalled."
}

status() {
  if launchctl list 2>/dev/null | grep -q "$LABEL"; then echo "Installed and loaded."; else echo "Not installed."; fi
  [ -f "$LOG" ] && { echo "Last log lines:"; tail -n 5 "$LOG"; }
}

case "${1:-run}" in
  run) run ;;
  install) install ;;
  uninstall) uninstall ;;
  status) status ;;
  *) echo "usage: $0 [run|install|uninstall|status]"; exit 2 ;;
esac
