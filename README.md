# Space Patrol

A sidebar for the [Herdr](https://herdr.dev) app.
It shows your spaces grouped by profile, each in a frame with its tabs, panes and agents.
A pinned space stays when its last terminal closes.

![Space Patrol](preview.png)

## Features

- **Persistent spaces.**
  Pinning a space adds a small 🛸 home tab, so Herdr never closes the space.
  The home tab stays after the space's other tabs.
- **Mistral Vibe.**
  For a Vibe agent on this computer, rows show Vibe's session title.
  The row's tooltip and the home card show the model, reasoning effort and context.
  The card also shows tokens in and out, and cache hits.
  It shows no cost, since the mod has no Mistral prices.
  The mod looks for Vibe's session files in `~/.vibe` and in each profile's `VIBE_HOME`.
- **Home tab.**
  On the left: the space, buttons for a terminal and the profile's agent,
  each Claude account's 5-hour and 7-day limits, Codex's limits,
  the git state with the last commit and the branch's pull request, and notes kept with the space.
  On the right: a card for each agent, with its model, context, tokens in and out, cache hits,
  and an estimate of its cost at API list prices,
  then recently closed sessions to resume.
  An agent that keeps a task list (Claude Code's TaskCreate) shows its steps and how many are done,
  in a section that folds with a click.
  A finished list goes away after your next prompt to that agent.
  Below it, each running sub-agent shows what it does, its model, tokens and cost, and how long it runs.
  A faint outline of the 🛸 fills the bottom right corner, behind the cards.
- **Profiles.**
  A segmented selector at the bottom switches between profiles, each with a name and an icon.
  When the names do not all fit, only the active profile shows its name.
  In the LCARS layout, a column left of the sidebar takes the selector's place.
  A two-finger horizontal swipe over the sidebar, or over that column, goes to the next or previous profile.
  It returns to the space you last used in that profile.
  A profile has its own default agent and environment,
  for example `CLAUDE_CONFIG_DIR` for a separate Claude account.
  A space can change that: **Space settings…** in its menu picks its default agent,
  and the command each agent starts with in it, such as `claude --model sonnet`.
  Herdr's space order follows the profiles, so `cmd-alt-[`/`]` and `cmd-1..9` match the sidebar,
  except while the inactive spaces filter hides spaces.
- **Unfold button.**
  While the left sidebar is a rail, a `»` shows at the bottom, in place of the profile selector and its menu.
  The LCARS column then shows plain color blocks.
  Click it to unfold the sidebar.
- **Remote spaces.**
  When Herdr knows another machine, the new space dialog (`cmd-n`) has a machine picker.
  It starts on the shown space's machine.
  On another machine, a `~` in the folder is that machine's home, and the folder must exist there.
  The new space joins the active profile, as a local one does.
  Drag a remote space onto another space on the same machine to change the order.
  Herdr keeps each machine's spaces together, so a space cannot go above one on another machine.
- **Inactive spaces filter.**
  The funnel button next to + hides the spaces with no agent and no terminal, and shows them again.
  The palette command "Show or hide inactive spaces" does the same.
  A sidebar under 68px has no funnel button.
  A terminal at an idle shell prompt keeps its space visible.
  A pinned space with only its home tab counts as inactive.
  The shown space stays, and so does a space on another machine that is not ready.
  The filter is off by default, and stays as you set it across restarts.
  The list ends with the number of hidden spaces, such as "3 hidden spaces".
  `cmd-1..9`, `cmd-alt-[`/`]` and `alt-tab` still reach hidden spaces.
- **Auto sort.**
  With "Sort spaces automatically" on, each profile's spaces sort by agent status.
  The groups are blocked, working, idle (done too), then empty.
  The sort moves as few spaces as it can, each to the nearest edge of its new group.
  So blocked spaces queue: the one that asked first stays first.
  A space that turns blocked moves at once.
  Any other move waits until the new status has lasted 5 seconds.
  While the pointer is over the list, nothing moves.
  Spaces in no profile keep their order.
- **Agents in detail.**
  Each agent shows its status.
  A Claude Code agent also shows its last tool call, running sub-agents and background shells.
  Its tooltip gives the model, effort and context size,
  and how long it has had its status, such as "Working for 3m".
  A Vibe agent on this computer also shows its last tool call, but not while it is blocked.
  A program in a plain terminal shows its command line.
- **Git line.**
  Branch, changed and untracked files, ahead and behind, and conflicts.
  Icons open the repo's pull requests and issues on GitHub, or its open changes on Gerrit.
- **Open in editor.**
  Right-click a tab, a pane or a line under an agent to open its folder in an editor.
  The palette command "Open in editor" does the same for the focused pane,
  and E for the row the keyboard is on.
  In the menu, the arrow keys pick an editor and Return opens it.
  In a repo with several git worktrees, each editor lists a row per worktree, with its branch.
  The folder is the git repo's top level, else the terminal's folder, else the space's folder.
  The menu lists the editors you have installed, best match first:
  Xcode for an `.xcworkspace` or `.xcodeproj`, CLion and Qt Creator for a `CMakeLists.txt`,
  and Qt Creator for a `.pro` file.
  Each one opens the project file it matches.
  VS Code is always offered when it is installed, and opens the folder.
  It works for spaces on this computer only.
  Settings picks the default editor, which comes right after the project's own editors.
  You can add your own editors there too, such as `subl {path}`.
  A custom command must return once the editor opens, like `code` or `open -a`.
- **Recently closed sessions.**
  A terminal on this computer that closes adds at most one of its Claude or Vibe sessions to the list.
  That is usually the last one, and a Vibe session is listed only if Vibe saved it.
  Resume it from the space's + menu or its home tab.
- **git loom.**
  In a git repo with [git-loom](https://github.com/narnaud/git-loom) installed,
  the + menu opens `git-loom tui` in a tab that closes when it quits.
- **Right sidebar.**
  In a layout with a `sidebar-right` column, its panels show as tabs with icons, or stacked.
  Drag a tab to change the order.
  A mod can name its tab icon with `"icon": "<file>.svg"` in its own `mod.json`.
  The tab bar and the space list show the same icon for a mod that fills a tab.
  The home tab is the exception: the tab bar shows no icon for it, since its name, the 🛸, is its icon.
  Herdr's Files and Changes panels can join those tabs, in place of the tab bar's buttons.
  This applies to the LCARS top bar too.
  The column hides when its last panel goes, and shows again when a panel comes back.
  A column that you hid stays hidden.
  A button at the right end of the mod's top bar, before any window buttons, hides and shows the whole column.
  Its icon has a solid right part while the column shows.
  The palette command "Show or hide the right sidebar" does the same.
  A layout with another top bar has only the command.
- **Top tab bar.**
  In the shipped layout, the mod draws the top bar in Herdr's style.
  The **+** button follows the last tab, and a pinned space's home tab sits at the far right.
  `./install.sh` keeps a layout that you have.
  To get this bar there, set the `tabs` block's `content` to `{ "mod": "space-patrol", "props": { "part": "tabs" } }`.
- **LCARS look.**
  A second look, inspired by the computer screens of Star Trek.
  It has its own colors on black, the same in light and dark mode, for panels and terminals.
  Arms frame the window, spaces show as colored cards, and the profiles are blocks in a left column.
  The mod draws its own top tab bar there, with the tabs and + on a tan bar.
  A pinned space's home tab sits at the far right of that bar.
  With "Files and Changes in the tabs" off, their buttons are on a second small tan bar.
  It draws its own status bar too, in colored capitals on black.
  That bar shows the machine, the branch and the number of agents, and how many need you.
  Its command palette hint opens the palette.
  A narrow window shows less of the bar.
  The sidebar, the home tab, the menus and the dialogs take the look too.
  Each pane has a 2px frame, orange while it has the focus, with a thick title bar as its top.
  The bar shows the program's icon, the agent's status, the folder, and the pane's title in capitals.
  Buttons to split, zoom and close the pane show while the pointer is on the bar.
  A narrow pane shows fewer of these parts.
  With the keyboard in the sidebar, the focused pane's bar stays orange and its border does not.
  `./install.sh` keeps an LCARS layout that you have.
  The mod gives that layout the new pane frame when it shows, unless you changed the frame.
  An LCARS layout that you have also gets the mod's status bar, in place of Herdr's.
  The mod checks each layout name when the layout shows, until it finds nothing to replace.
  It replaces Herdr's status bar only in a block with the id `status`, no props and a height of 28px.
  To change the status bar by hand, first show the layout for a few seconds.
  Then set the `status` block's `content` in the layout file, such as `~/.config/herdr-app/layouts/space-patrol-lcars.json`.
  For the mod's status bar, use `{ "mod": "space-patrol", "props": { "part": "status" } }`.
  For Herdr's status bar, use `{ "mod": "workspace-status" }`.
  A copy of the layout under a new name counts as a new layout for this one-time replacement.
  Each card has a title bar, and an open one has a footer bar too.
  The footer bar has buttons for a new tab and the space menu.
  For a GitHub or Gerrit remote, it also has buttons for the git line's links.
  Above it, a line shows the git state or the folder.
  A rail shows fewer of these.
  **Look** in Settings switches between "Standard" and "LCARS".
  "Standard" goes back to the last layout without the LCARS look that the mod saw.
  A theme that you pick in Herdr overrides the LCARS colors.
  The LCARS layout ships with Herdr's Files and Changes panels only.
  A change of **Look** replaces the other layout's right sidebar panels with yours.
  A sidebar with only Files and Changes never replaces a fuller one.
  Panels come out of the LCARS look only after **Look** has once copied yours into it.
  A layout switch made in Herdr does not.
  The look is fan-made.
  It is not affiliated with or endorsed by the owners of Star Trek.
  Another mod can tell that the look shows: a block in `layout()` has mod `space-patrol` and `props.look` `"lcars"`.
  Space Patrol keeps that marker.
- **Settings.**
  The profile menu's **Settings…** picks the look, the active space's color and how the right sidebar shows.
  The LCARS look has no choice of active space color.
  Its "Sort spaces automatically" switch is off by default.
  While it is on, a local space drags only inside its status group.
  It also picks the default editor and keeps your custom editor commands.
- **Keyboard.**
  `cmd-shift-e` moves the keyboard to the sidebar.
  Arrows or J/K move, Enter opens, Left/Right fold, T and A open a terminal or an agent, Esc goes back.
  E on a tab or pane row opens the editor menu.
  When the right sidebar shows tabs, `cmd-shift-e` again moves the keyboard to them,
  and once more back to the sidebar.
  There, `cmd-shift-left`/`right` (or the arrows) switch tabs, and Esc goes back.
  `alt-tab` switches spaces as the macOS app switcher does: tap it for the last space,
  or hold `alt` and press `tab` again for older ones; `alt-shift-tab` steps back.
  `ctrl-alt-1`, `ctrl-alt-2` and `ctrl-alt-3` switch to the first three profiles.
  `ctrl-alt-w` goes to the agent that most recently began to wait for you.

## Install

1. Clone this repo and run `./install.sh`.
   It copies `mods/space-patrol` into `~/.config/herdr-app/mods/`.
   It also adds the `space-patrol` and `space-patrol-lcars` layouts to `~/.config/herdr-app/layouts/`,
   and the theme `space-patrol-lcars.json` to `~/.config/herdr-app/themes/`.
   It keeps a layout or theme of those names that is already there.
   Run it again to update the mod.
2. Switch to the layout:

   ```sh
   herdr-app do layout.switch '{"name":"space-patrol"}'
   ```

   For the LCARS look, use the name `space-patrol-lcars`.

   The layout was made with Herdr 0.1.21.
   To use the mod in a layout of your own instead, clone one first
   (`layout.clone {name: "main", as: "mine"}`),
   then replace the sidebar's lists with one block:

   ```json
   { "id": "space-patrol", "type": "block", "content": { "mod": "space-patrol" }, "min": 90 }
   ```

3. Merge `keys.json` into `~/.config/herdr-app/keys.json`.
   It binds `cmd-t`, `cmd-shift-t`, `cmd-n`, `cmd-shift-e`, `alt-tab`, `alt-shift-tab`,
   `ctrl-alt-1` to `ctrl-alt-3` and `ctrl-alt-w`.
   These keys work only while a layout with the mod shows.
4. Optional: give git loom tabs a git-branch icon in `~/.config/herdr-app/programs.json`:

   ```json
   { "programs": { "git-loom": { "name": "git loom", "icon": "mods/workspace-chrome/git-branch.svg", "tint": true } } }
   ```

5. Optional: for [Mistral Vibe](https://github.com/mistralai/mistral-vibe),
   add the `vibe` entry inside `programs` in `~/.config/herdr-app/programs.json`:

   ```json
   { "programs": { "vibe": { "name": "Vibe", "icon": "mods/space-patrol/vibe.svg", "tint": true, "run": ["vibe"] } } }
   ```

   Vibe tabs then show the name "Vibe" and the mod's glyph, and the + menu can start Vibe.
   `./install.sh` does not change `programs.json`.

If you used the `space-folders` mod, its folder groups become profiles on the first start.

## Notes

- Herdr's own folder for a space is where it was made from.
  The mod keeps its own folder for each space: the one chosen in its new space dialog,
  else the first terminal's folder.
  **Space settings…** in the space menu corrects it, and renames the space.
- Agent details, the git line and folder checks work for spaces on this computer only.
  The new space dialog is the exception: it checks a remote folder before it makes the space.
- The Vibe details come from Vibe's session files, so a Vibe update can break them.
  With a custom `save_dir` or with session logging off, they do not show,
  and closed Vibe sessions are not listed.
- The mod rearranges the shown layout's `sidebar-right` column to match its settings,
  and hides the column while it has no panels.
  While Files and Changes are tabs there, Herdr's tab bar hides its buttons for them, in every layout.
  They come back when the switch is off, or when another layout shows.
- `space-patrol.demo` (for example `herdr-app do space-patrol.demo`) toggles made-up data, for screenshots.

## Credits

The agent probe in `mods/space-patrol/probe.js` comes from Jeff Arese's
[herdr-agents-sidebar](https://github.com/jeffarese/herdr-agents-sidebar), under the MIT License.
See `THIRD-PARTY-NOTICES`.

The palette key text of the LCARS status bar comes from the `workspace-status` mod of
[Herdr](https://herdr.dev), under the Apache License 2.0.
See `THIRD-PARTY-NOTICES`.

The LCARS look uses the [Antonio](https://github.com/googlefonts/antonioFont) font,
under the SIL Open Font License.

## License

MIT. See `LICENSE`.
