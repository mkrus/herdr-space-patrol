#!/bin/sh
# Copies the mod into Herdr's folder (HERDR_APP_HOME, else ~/.config/herdr-app).
# Herdr reloads it at once. Run it again after a change or an update.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
target=${HERDR_APP_HOME:-$HOME/.config/herdr-app}/mods/space-patrol
[ -L "$target" ] && rm "$target"
mkdir -p "$target"
rsync -a --delete --exclude gpui-kit.d.ts --exclude jsconfig.json "$here/mods/space-patrol/" "$target/"
echo "Installed to $target"
