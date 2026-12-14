#!/bin/bash
# Copy the Notes Publisher plugin into an iCloud Obsidian vault (run on the Mac).
# The iPhone then gets it through iCloud.
#
#   scripts/install-phone-plugin.sh "Vault name"
#
# Run it again after the plugin changes to update the phone.
set -euo pipefail

VAULT_NAME="${1:-}"
ICLOUD="$HOME/Library/Mobile Documents/iCloud~md~obsidian/Documents"
REPO="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$REPO/notes/.obsidian"

if [ -z "$VAULT_NAME" ]; then
  echo "usage: $0 \"Vault name\""
  echo "iCloud vaults found:"
  ls -1 "$ICLOUD" 2>/dev/null | sed 's/^/  /' || echo "  (none: create one on the iPhone with 'Store in iCloud' on)"
  exit 2
fi

VAULT="$ICLOUD/$VAULT_NAME"
if [ ! -d "$VAULT" ]; then
  echo "No iCloud vault named '$VAULT_NAME' in $ICLOUD"
  exit 1
fi

DEST="$VAULT/.obsidian/plugins/notes-publisher"
mkdir -p "$DEST"
cp "$SRC/plugins/notes-publisher/main.js" "$SRC/plugins/notes-publisher/manifest.json" "$DEST/"

# Enable the plugin, and use the same vault settings as the Mac (only if not set yet).
[ -f "$VAULT/.obsidian/community-plugins.json" ] || printf '[\n  "notes-publisher"\n]\n' >"$VAULT/.obsidian/community-plugins.json"
for f in app.json templates.json; do
  [ -f "$VAULT/.obsidian/$f" ] || cp "$SRC/$f" "$VAULT/.obsidian/$f"
done

echo "Installed Notes Publisher $(grep -o '"version": *"[^"]*"' "$DEST/manifest.json" | cut -d'"' -f4) into '$VAULT_NAME'."
echo "On the iPhone: wait for iCloud to sync, reopen Obsidian, then"
echo "Settings > Community plugins > Turn on community plugins > enable Notes Publisher,"
echo "and paste your GitHub token in Settings > Notes Publisher."
