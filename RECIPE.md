# Space Patrol

A sidebar that lists the spaces of the active profile, each in a framed, foldable box with its tabs, panes and agents.
Pinned spaces stay open when their last terminal closes.
A segmented profile selector sits at the bottom.

![Space Patrol](preview.png)

## What you see

- **Header**, 31px: "Spaces" in 11.5px `dim` text, and a + button that opens the new space dialog.
- **List**, filling the rest, with 8px side padding and a scrollbar.
  One frame per space of the active profile, in Herdr's order, 8px apart.
  Then an "Other spaces" fold for spaces in no profile.
- **Frame**: 1px `border`, radius 9, `surface` background.
  The active space's frame border is burnt yellow `#d4a017`.
- **Frame header**: flush with the frame, rounded on top only (radius 8).
  A folded space's header is rounded below too.
  Its background is `selected`, or `#d4a017` with near-black text `#1a1405` for the active space.
  - Row 1, 30px: fold chevron, name (`font_medium`), a pin icon when pinned,
    then + (new tab menu) and ⋯ (space menu).
    Folded, it also shows the tab count and the space's status mark.
  - Row 2, 11px text: the git line (branch icon, branch, `~N` edits, `?N` untracked, `↑N`, `↓N`, "⚠ merge"),
    else the folder.
    At its right end, a pull-request icon and an issue icon for GitHub remotes,
    or one pull-request icon for Gerrit remotes.
- **Tab rows**, 26px: tab index, program icon, label, status mark.
  A split tab shows a split-pane icon and the name Herdr's tab bar gives it,
  then one 24px row per pane with `├` / `└`.
- **Agent details**, 22px rows in 11.5px text under an agent:
  `›` its last tool call ("Edit · main.js", "Asks · …", "Wants Bash"),
  `↳` each running sub-agent or Codex run (with "bg" for background ones),
  `↳` terminals it started without a pane,
  `$` up to two background shells, then "+N more shells".
- **Empty pinned space**: "+ Terminal" and "+ <agent>" chips.
- **Profile bar**, 40px: a segmented control (28px, radius 8, 1px `border`) with one segment per profile,
  icon and name; the active segment is `selected` and bold.
  Segments show `!N` (blocked spaces) and `✓N` (done spaces).
  A ⋯ button opens the profile menu.

## How it behaves

- **Status marks** are shapes, never only colors: working is a spinning `spinner.svg`,
  blocked is a "!" tile, done is a check, idle is a ring.
- **Clicks**: a header selects the space; a tab row selects its tab; a pane row focuses the pane;
  a pane-less terminal row opens `terminal.peek`.
  Right-click on a header opens the space menu.
- **Drag** a header onto another header of the same profile to move it (`space.move`).
  A 2px accent line shows where it lands.
- **Pinning** adds a home tab: `tab.new {space, mod: "space-patrol", props: {home: spaceId}, name: "⌂", focus: false}`.
  A space with a home tab never closes.
  Unpin closes it, after a confirm if it is the only tab.
  The home tab shows the space name, profile and folder,
  Terminal (Enter or T) and agent (A) buttons, and "Recently closed" sessions to resume.
- **Space menu**: New terminal, New <agent>, Rename…, Pin/Unpin, Change folder…, Open in Finder,
  Profile (move to a profile or to Other), Delete space….
- **+ menu**: Terminal, the profile's agent, other installed agents (`knownAgents()`),
  git loom (in a repo with `git-loom` installed), and Resume for recently closed Claude sessions.
- **Profiles**: switching shows that profile's spaces and selects one of them if the shown space is elsewhere.
  When the shown space changes (keys, picker, clicks), the active profile follows it.
  Herdr's own space order is kept grouped by profile, in profile order, then spaces in no profile.
- **Profile menu**: Edit "<active>"…, New profile…, Move left, Move right, Delete "<active>"….
  The edit dialog has name, icon (text plus a grid of emoji), default agent command and environment.
  Deleting asks what to do with its spaces: move them to another profile, move them to Other, or close them.
- **New space dialog** (`cmd-n`): folder (with Choose…), name, and "Pin" (on by default).
  The new space joins the active profile.
  Spaces made elsewhere join the active profile too.
- **Keyboard**: `space-patrol.focusSidebar` or `pane.go` gives the sidebar the keyboard.
  Up/Down or K/J move an outline, Enter opens, Left/Right or H/L fold, T and A open a terminal or an agent, Esc leaves.

## Built from

- One block in the layout: `{ "id": "space-patrol", "type": "block", "content": { "mod": "space-patrol" }, "min": 90 }`.
- `mod.json`: `place: "none"`, `focusable: true`, palette entries for its commands.
- One `main.js` view with roles chosen by `props()`: the sidebar (none), `home`, `menu`, `add`,
  `profileMenu`, `profileEdit`, `profileDelete`, `newSpace`.
  Popups hand work that waits (folder checks, the folder picker) to the sidebar through shared state,
  because a popup's code stops when it closes.
- `store.js`: state in `shared("space-patrol")`:
  `{ active, profiles: [{ id, name, icon, agent: { run, env } }], of: {space: profile}, folded, folders }`.
  Closed sessions in `shared("space-patrol.closed")`.
  On first start it imports `~/.config/herdr-space-folders.json` groups as profiles, read only.
- `launch.js`: new tabs with `tab.new {space, folder, argv}`;
  the profile's environment goes in front through `env K=V …`, since tab commands take no environment.
  The git loom tab starts with `hc run --bg --no-parent --rm --cwd <folder> --label herdr.space=<id> --label herdr.tab=<new id>`,
  so it is a bare program that closes its tab when it ends.
- `git.js`: per space folder, `git rev-parse`, `git --no-optional-locks status --porcelain=v2 --branch`
  and `git remote -v`, at most 6 at once; refreshed on `watchFolder(top)` changes and every 60s while the window is active.
- `agents.js` + `probe.js`: the agent probe from herdr-agents-sidebar,
  run every 10s and within 1s of a status change, once per Claude config folder
  (the default and each profile's `CLAUDE_CONFIG_DIR`); `ps` every 5s for programs in plain terminals.
- `demo.js`: made-up data drawn while `space-patrol.demo` is on.
- Commands: `space.new`, `space.select`, `space.move`, `space.rename`, `space.close`,
  `tab.new`, `tab.select`, `tab.close`, `tab.rename`, `pane.focus`, `pane.go`, `terminal.peek`.
- Art: `mods/workspace-chrome/*.svg` and `mods/pane/split-right.svg` (shipped),
  plus its own `pull-request.svg` and `issue.svg`.

## Watch out

- A space's `folder` from Herdr is where it was made from, often another space's folder.
  Keep a folder per space: the one chosen in the dialog, else the first terminal's folder once,
  and check it exists before using it (a missing folder makes `tab.new` fail with "cannot start /bin/zsh").
- `tab.new` with `argv` starts the program in a login shell that stays when it ends.
  Use `hc run` with Herdr's labels for a tab that closes with its program.
- A popup's async work stops when the popup closes.
- `git status` without `--no-optional-locks` rewrites the index, which the folder watch sees: a loop.
- A mod reached through a symlink is not reloaded when its files change: copy it in (`install.sh`).
- Resume only works for Claude Code sessions the probe identified.
- Agent details, the git line and folder checks are for this computer only.

## Done when

- Pinning a space and closing all its terminals leaves the space and its frame; "+ Terminal" opens one in its folder.
- After a restart, pinned spaces, profiles, folds and the active profile are as they were.
- `cmd-alt-]` walks the active profile's spaces in sidebar order, then the next profile's, and the selector follows.
- An agent row shows its last tool call, and a running sub-agent shows as a `↳` row.
- In a GitHub repo, the git line's icons open its pull requests and issues in the browser.
- Quitting git loom (`q`) closes its tab.
- `herdr-app check ~/.config/herdr-app/mods/space-patrol` passes.
