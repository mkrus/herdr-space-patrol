#!/bin/sh
# Copies the mod into Herdr's folder (HERDR_APP_HOME, else ~/.config/herdr-app).
# Herdr reloads it at once. Run it again after a change or an update.
# Adds the space-patrol layout too, but never replaces one that is there.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
home=${HERDR_APP_HOME:-$HOME/.config/herdr-app}
target=$home/mods/space-patrol
[ -L "$target" ] && rm "$target"
mkdir -p "$target"
rsync -a --delete --exclude gpui-kit.d.ts --exclude jsconfig.json "$here/mods/space-patrol/" "$target/"
echo "Installed to $target"
layout=$home/layouts/space-patrol.json
if [ -e "$layout" ] || [ -L "$layout" ]; then
  echo "Kept your layout $layout"
else
  mkdir -p "$home/layouts"
  cp "$here/layouts/space-patrol.json" "$layout"
  echo "Added the layout $layout"
fi
