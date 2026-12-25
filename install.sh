#!/bin/sh
# Copies the mod into Herdr's folder (HERDR_APP_HOME, else ~/.config/herdr-app).
# Herdr reloads it at once. Run it again after a change or an update.
# Adds the two layouts and the LCARS theme too, but never replaces one that is there.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
home=${HERDR_APP_HOME:-$HOME/.config/herdr-app}
target=$home/mods/space-patrol
[ -L "$target" ] && rm "$target"
mkdir -p "$target"
rsync -a --delete --exclude gpui-kit.d.ts --exclude jsconfig.json "$here/mods/space-patrol/" "$target/"
echo "Installed to $target"
# add <folder> <file> <what>: copies a file of this repository, unless one is there.
add() {
  to=$home/$1/$2
  if [ -e "$to" ] || [ -L "$to" ]; then
    echo "Kept your $3 $to"
  else
    mkdir -p "$home/$1"
    cp "$here/$1/$2" "$to"
    echo "Added the $3 $to"
  fi
}
add themes space-patrol-lcars.json theme
add layouts space-patrol.json layout
add layouts space-patrol-lcars.json layout
