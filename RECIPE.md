# Space Patrol

A sidebar that lists the spaces of the active profile, each in a framed, foldable box with its tabs, panes and agents.
Pinned spaces stay open when their last terminal closes.
A segmented profile selector sits at the bottom, except while the sidebar is a rail.

![Space Patrol](preview.png)

## What you see

- **Header**, 31px: "Spaces" in 11.5px `dim` text, the filter toggle, and a + button that opens the new space dialog.
  The rules below say at which widths the title and the toggle show.
  While the pointer pauses the auto sort, the `clock` icon shows in the row, with no text.
  In the standard look it follows "Spaces", except from 68 to 159px.
  In LCARS it is last in the row.
  When spaces wait to move, the icon is in `foreground` instead of `dim`.
  Its tooltip says the sort is paused while the pointer is over the list, and how many spaces move when it leaves.
  - A toggle button next to + turns the inactive spaces filter on and off.
  - The toggle is not a Tab stop, like the other header buttons.
  - A click on the toggle gives the keyboard to the focused pane.
  - A press dragged off the toggle leaves the keyboard on it, where no sidebar key acts.
    Escape or a click on the toggle then gives the keyboard to the focused pane.
  - Its icon is a funnel, outlined in `dim` while the filter is off.
  - While the filter is on, the funnel is solid, in a filled square, so shape and fill both show the state.
  - The filled square has a 6px corner radius.
  - The fill is `selected` with a `foreground` funnel, and in LCARS `accent` with `accent_foreground`.
  - Under the pointer, the off toggle looks like the other header buttons, and the on toggle keeps its fill.
  - Its tooltip is "Hide inactive spaces", and "Show inactive spaces" while the filter is on.
  - A screen reader gets a toggle button named "Hide inactive spaces", with its pressed state, in both states.
  - The toggle is on the inner side of +, so + keeps its side of the row in each look.
  - The standard row reads "Spaces", clock, free space, funnel, +.
  - The LCARS row reads "Spaces", +, funnel, search, sidebar button, clock.
  - The toggle shows from 68px of sidebar width, and not under 68px.
  - From 68 to 159px, the row is one line with the two buttons and no "Spaces" title, in both looks.
  - There the buttons are 20px, 4px apart, with 13px icons and 4px of side padding.
  - The standard row has them at its right, and the LCARS row at its left.
  - There the paused-sort clock is before the funnel in the standard look, and after it in LCARS.
  - Under 68px, the filter adds nothing to the "Spaces" row.
  - From 160px, the standard row keeps its sizes, and its funnel is 15px in a 26px button.
  - From 226px, the LCARS row keeps its sizes: a 17px title, 26px buttons and 8px gaps.
  - There the LCARS funnel is 15px.
  - From 160 to 225px, the LCARS row is compact: a 13px title, 22px buttons, 13px icons and 2px gaps.
  - The compact row has 8px of padding at its left and 4px at its right.
- **List**, filling the rest, with 8px side padding and a scrollbar.
  One frame per space of the active profile, in Herdr's order, 8px apart.
  Then an "Other spaces" fold for spaces in no profile.
  - While the inactive spaces filter is on, the two lines above cover only the spaces that the filter leaves visible.
  - The number in the "Other spaces" header counts its visible spaces only.
  - When the filter hides every space of "Other spaces", that header does not show.
  - "No spaces in <name> yet." still shows only for a profile with no spaces at all, hidden ones included.
  - The last item inside the scrolling list is plain text with the number of hidden spaces, such as "3 hidden spaces".
  - For one space, it reads "1 hidden space".
  - That text shows only while the filter is on and at least one space is hidden.
  - The count is 12px `dim` text.
  - Its padding is 4px above and below, and 10px at each side.
  - On a rail, it is centered 11.5px `dim` text in a short form, such as "+3".
  - On a rail, its padding is 4px above and below, with none at the sides.
  - The short form has a tooltip with the full words, such as "3 hidden spaces" or "1 hidden space".
  - A screen reader gets those full words too.
- **Frame**: 1px `border`, radius 9, `surface` background.
  The active space's frame border is the highlight color, burnt yellow `#d4a017` unless the settings change it.
  Its content is clipped at the border, so nothing sticks out when the sidebar is narrow.
- **Frame header**: flush with the frame, rounded on top only (radius 8).
  A folded space's header is rounded below too.
  Its background is `selected`, or the highlight color for the active space,
  with near-black text `#1a1405` on light colors and white on dark ones.
  - Row 1, 30px: fold chevron, name (`font_medium`),
    a globe icon for a space on another machine, with the tooltip "On <machine>",
    a pin icon when pinned,
    then + (new tab menu) and ⋯ (space menu).
    Folded, it shows no pin and no +.
    It shows the space's status mark only when that is working, blocked or done.
  - Row 2, 11px text: the git line (branch icon, branch, `~N` edits, `?N` untracked, `↑N`, `↓N`, "⚠ merge"),
    else the folder.
    At its right end, a pull-request icon and an issue icon for GitHub remotes,
    or one pull-request icon for Gerrit remotes.
- **Tab rows**, 26px: tab index, program icon, label, status mark.
  A mod pane shows the `icon` of its `mod.json`, here and in the tab bar.
  While the home tab has one pane, its top bar tab shows no icon.
  That tab never shows the saucer.
  This is an exception to the rule that a mod pane shows its `mod.json` icon.
  The home tab's saucer shows in its LCARS pane header.
  A split tab shows a split-pane icon and the name Herdr's tab bar gives it,
  then one 24px row per pane with `├` / `└`.
- **Agent details**, 22px rows in 11.5px text under an agent:
  `›` its last tool call ("Edit · main.js", "Asks · …", "Wants Bash"),
  `↳` each running sub-agent or Codex run (with "bg" for background ones),
  `↳` terminals it started without a pane,
  `$` up to two background shells, then "+N more shells".
- **Empty pinned space**: "+ Terminal" and "+ <agent>" chips.
- **Unfold button**, a 28px row at the sidebar's bottom: `»`, centered, only while the left sidebar is a rail.
  `»` is 13px text in `dim`, and `foreground` on hover, as in Herdr's `agents` mod.
  On a rail, `»` is the last row, since the profile bar does not show.
  The rest of the sidebar stays as it is, with the list.
  On a rail, the hidden spaces count has a short form in both looks, as under "List".
  From 68 to 159px, the "Spaces" row has its own form in both looks, as under "Header".
  The standard look has no other narrow view.
- **Profile bar**, 40px, only while the left sidebar is not a rail:
  a segmented control (28px, radius 8, 1px `border`) with one segment per profile,
  icon and name; the active segment is `selected` and bold.
  Segments show `!N` (blocked spaces) and `✓N` (done spaces).
  When a name would not fit in an equal share of the bar, the other segments show only their icon and counts.
  The active segment then takes the rest of the width.
  A ⋯ button opens the profile menu.
- **Editor menu**: "Open <name> in" in 11px `dim` text, then one row per editor.
  `<name>` is the folder's base name, such as "Open web-app in".
  A row shows the editor's name, and at the right the project file it opens, in `dim`.
  A right-click opens it as a popup at the pointer.
  The palette command and E open it as a small dialog centered in the window.
  One row has an outline, a 1px `foreground` border, as the sidebar's keyboard outline.
  In a repo with several worktrees, a row reads "<editor> · <worktree's base name>",
  and at the right its branch in `dim`, or the short hash of a detached HEAD.
  The rows are grouped by editor, with a 1px `border` line between groups, none before the first or after the last.
  With one worktree there are no lines, and the menu has one row per editor as above.
  The popup is 300px wide and the dialog 320px.
- **LCARS look**: a second look, inspired by the computer screens of Star Trek, in `space-patrol-lcars` and its copies.
  - It has one fixed LCARS palette on black, the same in light and dark mode, for panels and terminals.
    Every color is a `theme()` name that the layout sets.
    So the mod holds no color of its own, except the `#000000` or `#ffffff` ink of the space boxes.
    Text on an `accent` fill outside the space boxes is `accent_foreground`, with a picked theme too.
    So is text on a home tab card's color or on an arm color.
    The white or near-black rule of "Frame header" is for the standard look.
  - Labels are in Antonio, in capitals.
    These are section headers, dialog titles and section labels, and the right sidebar's tabs.
    So are the Files and Changes buttons, other buttons without a command name, and menu items without a name or command.
    So are the profile names in the profile column.
    Space names outside the cards keep their case, in the normal font.
    So do tab, pane and other profile names, branches, paths, commands, toggle texts and choice chips.
  - The sidebar, the home tab, and Space Patrol's own menus and dialogs get the look.
    So do the sidebar's tab rows, the top tab bar, the right sidebar's tab strip and the profile column.
    So does the status bar.
  - An arm runs across the top of the window and one across the bottom, each ending in an elbow at the left.
    An elbow's outer corner is square, so the window's own rounding clips it.
    The arms' right ends are square too.
    In full screen, the arms' right ends are round, and so are the elbows' outer corners, with a 14px radius at the top and 9px at the bottom.
  - Herdr's own parts keep their shapes and take the LCARS colors.
    These are Changes, Files, menus and confirm dialogs.
  - A Herdr status bar that a layout keeps also takes the LCARS colors.
  - "Frame" and "Frame header" describe the standard look's card.
    A space card has its own layout, shapes, colors and type, under "Space boxes" below.
  - Space boxes: a title bar, the rows, a footer line and a footer bar.
    - The rules here are for space cards only, "Other spaces" cards too.
      The one exception is the list padding on a rail, below.
    - The title bar is 26px high, as the top tab bar is, in the card color.
      It has a fold triangle at its left, then a gap on `background` with the title, then a rounded end.
      The title is in Antonio at 16.4px.
      The name's baseline is 20px below the top of the bar.
      At that size, the accents, cedillas and tails of Antonio's letters stay inside the bar.
      The rounded end is 14px wide with a 12px radius.
      The parts of the title bar are 4px apart.
      The status mark, the globe and the name are 5px apart.
      Where the spine meets the rows, the inner corners have an 8px radius.
      The top left radius is 14px on an open card and 12px on a folded one.
    - The fold triangle is filled, points down on an open card and right on a folded one, and has a 24 by 24px area.
    - The fold triangle's tooltip is "Unfold" on a folded card and "Fold" on an open one.
    - The title is at the right of the title bar, in Antonio capitals, in `foreground`.
      Branches, paths and tab names keep their case.
      A name with letters that Antonio lacks uses a fallback font.
    - A long name stays on one line and ends in an ellipsis, open or folded.
      A tooltip shows the full name of a cut name.
      At 160px or wider, a name that fits has no tooltip.
      The colored part at the left of the title bar keeps at least 28px.
    - Left of the name, the title bar shows the status mark when it is working, blocked or done, on open cards too.
      The globe of a space on another machine comes between the mark and the name.
      Its tooltip is "On <machine>".
    - A folded card is its title bar only, rounded at the left.
      Its right end is a ⋯ button, 30 by 26px and round at the right, for the space menu.
      It has no footer, + button or pin mark.
    - An open card's spine runs from the title bar down into the footer bar.
      The spine stays 10px wide on the active card and 5px on the others.
      The right side has no frame, and the rows stay on `background`.
    - The active card is `accent`, and every other card is `ansi5`.
    - Every card's title bar ends the same way, so color alone marks a folded active card.
    - Below the rows, a footer line on `background` shows the git line, else the folder.
      Its text is 11.5px.
      A space with neither has no footer line.
    - The git line has the branch icon and branch in `dim`, then "⚠ merge", `~N`, `?N`, `↑N` and `↓N` in bold `foreground`.
      The branch keeps at least 96px, or its full length when shorter, then ends in an ellipsis.
      The counts wrap to more lines.
    - The git line's tooltip starts with the branch name or "detached", then shows what the standard git line's tooltip shows.
    - A long folder path is cut before its last part, as in "~/code/cli…/integration", with no space there.
      The last part stays whole, and ends in an ellipsis only when it alone is too long.
      A cut first part does not show when it has less room than an ellipsis needs.
      A first part narrower than an ellipsis, such as "~", does not show when it is cut at all.
      A tooltip shows the full path.
    - The footer bar is one 18px bar in the card color, from the card's left edge to its right end.
      Its bottom left corner is rounded, and its right end is round at the top and bottom, all with a 9px radius.
      It has a left segment that takes the free width, then the buttons at the right, with 3px before each.
    - The buttons are pull requests, issues, + (new tab menu) and ⋯ (space menu), in that order.
      Each is 24 by 18px at every sidebar width, lower than the title bar by choice.
      A rail has no pull request or issue buttons.
    - Pull requests and issues show only where the standard git line has these icons, so Gerrit has one button.
      Their tooltips and actions are those of the icons.
    - Under the pointer, a footer button, a folded card's ⋯ and the fold triangle get an 18% tint of their ink.
    - A pinned space has the pin mark in the footer bar, just before the first button.
      Its tooltip is "Pinned: stays when its terminals close".
      The mark is not a button, and an unpinned card's bar is plain there.
      Pin and Unpin stay in the space menu.
    - The footer line and the footer bar take a click, right-click or drag as the title bar does.
      In the bar, this holds for the left segment, the pin mark and the gaps between buttons.
      A header dropped there counts as dropped on that card.
    - A right-click on a footer button, or on a folded card's ⋯, opens the space menu.
    - A 3px strip of clear space above the footer bar takes no click.
    - The fold triangle, the ⋯ on a folded card, and the footer bar's icons and pin are `#000000` or `#ffffff`.
      The choice uses the luminance threshold of `inkOn` in `main.js`, with no dim variant.
      A `#rgb` color counts as its `#rrggbb` form.
      Any other color that `inkOn` cannot read gets black ink.
      The "!" of a blocked mark stays `accent_foreground`.
    - The selected tab row is `selected`, with bold text.
    - A row under the pointer is `hover`.
    - An empty space's buttons are rounded, with a `border` outline.
    - The rules below apply on a rail, a sidebar under 160px, at every rail width unless a rule names one.
      There they take the place of the space box rules above that differ.
    - On a rail, the list has 4px side padding, in place of the 8px under "List".
    - On a rail, the title bar has no rounded end, and the gaps around the status mark are 2px.
      Its colored part at the left fills the free space, and is at least as wide as the fold triangle's area.
    - On a rail, the name is cut at the card's edge with no ellipsis, and a tooltip shows it in full.
    - On a rail, a folded card has no ⋯, and no card has a pin mark, pull request or issue button.
      `»` widens the sidebar to reach them.
    - On a rail, a folded card with a status mark shows no globe.
    - From 68px of rail width, the footer line shows the last `/` part of the branch, or the folder's own name.
      A long one ends in an ellipsis.
      A git line keeps the "⚠" merge mark and has no counts.
    - On a rail, the footer line keeps its tooltip.
      A git line shows the git tooltip, and a folder line shows the full path.
    - From 68px of rail width, the footer bar holds its rounded left corner, + and ⋯.
    - From 44 to 67px, the title bar shows only the fold triangle and the status mark, with no name or globe.
      The colored part at the left is at least 20px wide.
      When that part is narrower than 24px, the triangle's 24px area reaches over the gap and the edge of the status mark.
    - From 44 to 67px, there is no footer line, and the footer bar holds its rounded left corner and ⋯ only.
      The ⋯ menu's New terminal and New <agent> stand in for +.
      The other entries of the + menu (other agents, git loom and Resume) need a wider sidebar.
    - On a rail, a card's rows differ too.
      - A tab row shows its status mark after the tab number, and a pane row after its tree line.
      - An empty space's two buttons are stacked.
  - Every blocked mark is a `blocked` tile with an `accent_foreground` "!", in place of the tile in "Status marks".
    The other marks keep their shapes, in `working`, `done` and `idle`.
  - A header's keyboard outline is a 2px `foreground` ring with a 2px `background` gap.
  - A space box's keyboard outline surrounds its title bar, a folded card's ⋯ included.
    It does not surround the rows or the footer.
  - The drop line between cards is `foreground`, in place of the accent line of "Drag".
  - In every dialog, a chosen chip is filled `accent` and has a check mark.
    This replaces the picked chip style of "New space dialog" and Space settings.
  - The profile bar is a column left of the sidebar, in place of the segmented control of "Profile bar".
    It has one block for each profile, with its name and counts and no icon, and a ⋯ button.
    - The active profile's block is `background` with `accent` text.
      The others are `ansi4`.
      Every block has the column's width, 72px.
    - A 20px `accent` block sits above them, so the top elbow runs on into the column.
    - The ⋯ button is the `ansi9` block at the column's foot.
    - With more profiles than fit, the column scrolls, and ⋯ stays visible.
    - A long profile name truncates, with the full name in its tooltip.
      Names do not give way to "only their icon and counts".
    - While the left sidebar is a rail, the column draws plain color blocks, with no profiles and no ⋯ button.
    - With the left sidebar hidden, the column stays.
    - A two-finger horizontal swipe over the column switches profiles, as over the sidebar.
  - The top bar's tabs are an exact copy of the right sidebar's tab strip, below, on one tan `ansi11` bar.
    - The bar is 26px high, with rounded ends and a tan cap before the first tab.
      A tab dropped on the cap moves first.
    - The shown tab has `ansi11` text on `background`, and no `accent` fill.
      The other tabs have `accent_foreground` text.
    - A 2px `background` line separates one tab from the next, and one also follows the last tab.
      With a home tab, that line follows the last other tab, and none follows the home tab.
    - A tab not shown, under the pointer, has an `accent` fill and `accent_foreground` text.
      While a tab is dragged, no tab gets that fill.
    - The drop line is that of the right strip, 4px, `accent` where it touches the shown tab, else `background`.
    - A status mark on a tab sits on a `background` disc.
    - Tab names stay 12.8px.
    - All tab names are bold, not only the shown one.
    - The close button and the zoom "Z" take the tab's text color.
    - Full-color program icons, such as Claude's and Codex's, keep their own colors.
      Tinted program icons take the tab's text color.
    - The + button is on the same bar as the tabs, right after the last tab that is not the home tab.
      It has the tabs' `accent_foreground` text and `accent` hover fill.
    - With few tabs, the bar fills the free width, with tan after +.
      A drag on the tan after + moves the window.
    - With more tabs than fit, the tabs scroll, and none collapses to its icon.
      The cap, + and the bar's round end stay in place.
    - A dragged tab dims to 0.5 opacity while the pointer is over another tab.
      Over the home tab, a tab already last before it does not dim.
    - While a tab is dragged, + and the Files and Changes buttons get no `accent` fill.
    - A drag onto the cap scrolls the tabs to the first one.
    - The close button's hit area is 24 by 24, around its 12px icon.
    - The 2px line before + stands outside the scroll, so it stays with +.
      It is the line that follows the last tab that is not the home tab.
      The home tab has its own line, on its left.
    - The + segment is 30px wide.
      With no home tab, at least 13px of tan, with the bar's round end, follows it.
      With a home tab, at least 13px of tan stays between + and the home tab's line, and a drag there moves the window.
      The round end then follows the home tab.
    - A pinned space's home tab sits at the far right end of the tabs' bar, set apart from the other tabs.
    - It comes after + and the empty tan, and before the Files, Changes and window buttons.
    - The home tab is inside the tan bar, just before its round end, with a 2px `background` line on its left.
    - With more tabs than fit, the home tab stays fixed, and only the other tabs scroll.
    - The home tab cannot be dragged.
      A press on it, then a release on another tab, selects that tab.
    - A tab dropped on the home tab lands just before it in tab order.
    - With more tabs than fit, a drag over the home tab scrolls to the last other tab, if the dragged tab would move.
    - While a tab is over the home tab, the drop line shows where it lands, after the last other tab and before +.
    - Over the home tab, a tab that is already last before it does not move, so it shows no drop line.
    - A release on the home tab's 2px line counts as a release on the home tab.
    - The round end after the home tab is not a drop target.
    - Click, status mark, close button, right-click menu and double-click rename work on the home tab as on the others.
    - A space with only the home tab still shows it at the far right.
  - The Files and Changes buttons form a second, small tan bar, apart from the tabs' bar.
    - Like the tabs' bar, it is 26px high.
    - A 13px tan cap with a round end sits at each of its ends, like the cap of the tabs' bar.
      So it keeps its shape when its only button is open.
    - A 2px `background` line separates the two buttons.
    - When only one button shows, the bar has one segment.
    - With no button to show, there is no second bar.
    - An open button has `ansi11` text on `background`, like the shown tab.
    - A closed button has `accent_foreground` text on tan, with the same hover as a tab not shown.
    - Each button's icon takes the button's text color.
    - Each segment keeps a 9px side padding, a 5px gap, a 13px icon and a 14px Antonio label.
  - The window buttons stay outside both tan bars.
  - The top bar has 8px side insets, and 6px between its bars and buttons.
    The left inset is larger only where the macOS window buttons need the room.
  - Space Patrol's status bar (see "LCARS status bar") is colored LCARS text on `background`.
    - Its items are the machine, branch, agent count and "N need you", with the palette hint at the right.
    - It has no bar, fill, caps, round ends or lines, and no item has a background.
    - All its text is 12px bold Antonio in capitals, machine and branch names too.
      This is an exception to "Labels are in Antonio", where branches keep their case.
    - Names and the palette key can have letters that Antonio lacks.
      A fallback font draws them.
    - The machine is `ansi4`, the branch `ansi5`, the agent count `ansi11`, "N need you" `blocked` and the hint `accent`.
    - Its items are 26px high, with 1px clear above and below in its block, and it has no top line.
    - 18px separates the items.
    - It has 8px clear at its left and right, and a 6px side inset inside that.
      So the first item starts 14px from the status block's edge, 6px inside the pane's left edge.
    - The machine and branch icons are 14px, in their item's color.
    - A 5px gap separates an icon or the `blocked` mark from its text.
    - "N need you" is its own item after the agent count, with the `blocked` mark before its text.
    - The `blocked` mark is the 14px `blocked` tile of the LCARS status marks.
  - The right sidebar's tabs sit on one tan `ansi11` bar, like a segmented button.
    - It replaces the underline of "Right sidebar tabs".
    - The bar has rounded ends and the strip's full width, with the tabs at its left.
    - The shown tab has `ansi11` text on `background`.
      The other tabs have `accent_foreground` text.
    - A 2px `background` line separates one tab from the next, and one also follows the last tab.
    - Each tab's icon takes its text color.
    - The bar is 26px high.
    - A tan cap, 13px wide with a round left end, sits before the first tab, with no line after it.
      It shows also when the first tab is shown.
      A tab dropped on the cap moves first.
    - A tab not shown, under the pointer, has an `accent` fill and `accent_foreground` text.
    - While a tab is dragged, no tab gets that hover fill.
    - With the keyboard, the strip only adds its `accent` frame and tint around the bar.
    - The shown tab then stays `background`, not the `selected` one of "Keyboard".
    - The drop line is 4px wide, `accent` when it touches the shown tab, and `background` everywhere else.
    - It touches when the target is the shown tab, or the line is on a tan tab's edge next to it, separator included.
    - The drop line replaces the 2px `accent` line of "Right sidebar tabs".
    - In a narrow strip, an icon-only segment has less side padding than a titled one.
  - Panes have LCARS frames, mod panes and a tab's only pane too.
    - Herdr's pane frame draws a 2px border on all sides, `accent` on the focused pane while a pane has the keyboard, and `ansi5` otherwise.
    - The width is the same with and without focus, so only the color shows focus.
    - With the keyboard in the sidebar, the focused pane's header stays `accent`.
      Its border is `ansi5` then, so only the border differs from the header.
    - Space Patrol's own pane header draws the top bar, in place of Herdr's `pane` mod.
    - The header is 30px high and, while a pane has the keyboard, filled with the border's color.
      So the two read as one frame with a thick top.
    - The pane has radius 10 and gap 8.
    - The header's top corners have radius 6, inside the border.
      The border paints over the header, and a radius of 8 or 10 leaves a dark arc there.
    - The bar's parts, from the left, are the program icon, status mark, buttons, folder and title.
      They are 8px apart, after 10px of left padding.
    - 10px of space follows the title.
    - The icons and text on the bar are `accent_foreground`, SVG program icons too.
    - The title is right aligned near the right end of the bar, on the bar's own color.
    - The title is in 20px bold Antonio capitals, shorter than the header, with space above and below.
      For this title, the capitals replace the rule that pane names keep their case.
    - A terminal pane's title is its name, else its terminal title, else its program name.
    - The header strips leading status glyphs from the terminal title.
      A status glyph is a sign that a space follows, so ".zshrc" and "#123" keep theirs.
      A title of spinner or asterisk glyphs only also gives the program name.
      A leading `[ ! ]` or `[ . ]` mark that a space follows goes too.
    - A mod pane with no name shows the `title` of its `mod.json`, so the home tab reads "SPACE PATROL".
    - With no `title` in its `mod.json`, such a pane shows the folder name, as Herdr gives it.
    - A terminal pane with no name, terminal title or program name reads "SHELL".
    - The header does not read the title from the Claude transcript.
    - A terminal title that is only the terminal's address, with or without its machine prefix, is skipped.
    - A cut title has a tooltip with the full title.
    - The folder is 12.5px, and is cut at its start.
    - The program icon has a tooltip with the full folder.
    - A mod pane shows the icon that its `mod.json` names, else the terminal icon.
    - Space Patrol's `mod.json` names a small saucer as its icon, so the home tab's header shows it.
    - A status mark has its LCARS shape and sits on a 20px `background` disc.
      A blocked mark is the `blocked` tile, in place of Herdr's "Needs you".
    - An idle pane shows no status mark.
      The mark's slot stays when there is no mark.
    - The split, zoom and close buttons show only while the pointer is on the header.
    - Each button is 24 by 24, with 2px between them.
      A hovered button has an 18% `accent_foreground` tint.
    - Each button has a tooltip and a screen reader name: "Split right", "Split down", "Zoom" or "Unzoom", and "Close".
    - In a narrow pane, the folder truncates and hides first, and then the title truncates.
      The buttons stay.
    - A folder with under 56px of room does not show.
    - A title with under 40px of room for its letters does not show.
    - When the icon, mark and buttons do not fit, the icon goes first, then the mark.
    - Herdr's drag grip may cover a button or the status mark in a narrow split pane.
  - Space Patrol's menus and dialogs have an `accent` elbow frame and `ansi5` dividers.
  - An agent card on the home tab has a spine in its status color.
    The home tab's other cards use `ansi5` shapes.
  - On a home tab's agent card, a status mark sits beside the status chip, before it.
  - The home tab's Terminal button is filled `accent`, and its agent button `ansi4`.
  - It shows no stardate, no slab numbers, no logos and no official artwork.
  - A blocked agent gets no alert or behavior beyond what the standard look has.

## How it behaves

- **Status marks** are shapes, never only colors: working is a spinning `spinner.svg`,
  blocked is a white "!" on a solid tile of `blocked` at 72% brightness, done is a check, idle is a ring.
- **Clicks**: a header selects the space; a tab row selects its tab; a pane row focuses the pane;
  a pane-less terminal row opens `terminal.peek`.
  Right-click on a header opens the space menu;
  on a tab row, a pane row or a line under an agent, it opens the editor menu.
- **A new tab** in a folded space unfolds it, whatever made the tab.
- **Drag** a header onto another header of the same profile and the same machine to move it (`space.move`).
  The index counts all of Herdr's spaces, from 1.
  A 2px accent line shows where it lands.
  - Herdr keeps each machine's spaces together, after this computer's.
    So over a space on another machine there is no drop line, and a drop there sends no `space.move`.
  - While "Sort spaces automatically" is on, a local space in a profile drops only onto a space in the same status group.
    The sort keeps that order, since it is still in group order.
    Over a space in another group there is no drop line, and a drop there sends no `space.move`.
    "Other spaces" and spaces on other machines drag as with the sort off.
    In demo mode with the sort on, a drag does nothing.
- **Pinning** adds a home tab: `tab.new {space, mod: "space-patrol", props: {home: spaceId}, name: "🛸", focus: false}`.
  A space with a home tab never closes.
  Unpin closes it, after a confirm if it is the only tab.
  The sidebar marks a pinned space with Herdr's pin icon.
  Home tabs named "⌂" or "📌" by older versions are renamed.
  The sidebar's tick keeps the home tab last: `tab.move {id, index: <tab count>}`, at most once a second per tab.
- **The home tab** has two columns, which stack below 760px.
  The left one, 300px: the space name (22px), profile and folder;
  Terminal (Enter or T) and agent (A) buttons;
  a Plan usage card with a 5h and a 7d bar for each Claude account and Codex
  (`accent` below 50%, `working` below 80%, else `blocked`) and when each resets;
  a Git card (branch, ahead/behind, changes, last commit, the branch's pull request and its checks);
  a Notes card kept per space.
  The right one: "Agents · N" with the tokens and cost of all of them,
  a card per agent (program, model, effort, status chip; context bar; tokens in, out, cache hits, cost;
  what it is doing, its shells, its tab), then "Recently closed" sessions to resume.
  A click on a card focuses the agent's pane.
  A card whose agent keeps a task list has a Steps section above its last line:
  a chevron, "Steps", "N of M done" and a 64px bar in `done`, then a row per task.
  A done task has a check in `done` and dim text, the task in progress a filled 9px square in `working`,
  and a waiting one an empty square.
  A click on the head folds the section to that line, with the task in progress after it.
  It starts open while a task is left, and folded once all are done.
  A card whose agent has sub-agents running has a Sub-agents section after that:
  "Sub-agents" and "N running", then a row per sub-agent from the probe, in the order they started.
  A row has a 7px dot in `working`, the agent type, the description, "bg" for a background one,
  then its model, tokens in and out and cost, and how long it runs.
  Its tokens come from its own transcript, `subagents/agent-<id>.jsonl`, and count in the agent's totals too.
  At the bottom: "This tab keeps the space open while it is pinned. Unpin it from the space menu."
  Under it: "Space Patrol · GitHub", where "GitHub" is in `accent` and opens the mod's repository in the browser.
  Behind it all, at the bottom right, is a 480 by 240px outline of the 🛸.
  It is 24px from the right edge and 64px from the bottom.
  When the content is shorter than the tab, the text stays at the bottom, under the saucer.
  It is in `dim` at 0.25 opacity, does not scroll, and the cards cover it.
- **Space menu**: New terminal, New <agent>, Pin/Unpin, Space settings…, Open in Finder,
  Profile (move to a profile or to Other), Delete space….
- **Open in editor** opens a pane's folder in an editor that the person chooses from the editor menu.
  - The palette command "Open in editor" (`space-patrol.openInEditor`) opens the editor menu for the focused pane.
    It opens as a small dialog centered in the window, since the pointer can be anywhere.
    It has no key binding; `keys.json` does not change.
  - Right-click on a tab row, a pane row, or a line under an agent opens the editor menu.
  - A tab row acts on its one pane.
    A split tab's row acts on `leadPane`'s pane.
  - A line under an agent (`›`, `↳`, `$`) acts on that agent's pane.
  - A space header has no editor control; its right-click stays the space menu.
  - The folder: the git top level of the pane's `cwd` (`git rev-parse --show-toplevel`), else the `cwd` itself outside git.
  - In git, the menu then runs `git worktree list --porcelain` in that folder.
    The pane's own worktree comes first, then the others in git's order.
    Bare and prunable entries are left out; git marks a worktree whose folder is gone as prunable.
    One worktree, a folder outside git, or a failed git call gives the one folder.
  - Each worktree's top level is read for project files, all at once, and gets its editor rows by the rules below.
    The rows are then grouped by editor, in the editor order below, over all worktrees.
    An editor's group has one row per worktree it fits, in worktree order.
    An editor that fits no worktree has no group, and each editor is in one group only.
    A row opens its editor on its own worktree: its project file there, or that folder.
  - The palette command on a layout terminal block uses `focused()`'s `cwd`, since that block has no pane.
    That `cwd` goes through `git rev-parse --show-toplevel`, as a pane's `cwd` does.
  - A pane with no `cwd`, such as a mod pane or the home tab, uses the space's folder.
    The space's folder is used as it is, with no `git rev-parse`.
  - A space on another machine (`s.machine`) has no editor control, as for "Open in Finder": right-click and E do nothing there.
  - A terminal whose address has a "/" is on another machine too, since remote addresses have a `machine/` prefix.
    This holds for a pane's terminal and for `focused()`'s terminal on a layout terminal block.
    Right-click and E do nothing on such a pane's rows.
  - The palette command on such a space's pane or terminal posts the notice "Open in editor works for spaces on this computer only.".
    That notice has level warning.
  - A pane may have no `cwd` in a space with no folder.
    Then the palette command posts the notice "This pane has no folder.", with level warning.
    Right-click and E do nothing there.
  - The menu lists each installed editor that fits the folder, best match first.
    Order: the project matches (Xcode, CLion, Qt Creator), then the default editor, then the rest.
    The rest is VS Code when it is not the default, then the custom entries in their settings order.
    Each editor shows once, at its first place in that order.
    VS Code fits every folder and gets the folder.
  - The default editor from the Settings dialog is always in the list when it is installed, also when no project file matches it.
    A default editor that is not installed is hidden.
    An `editor` id that names no editor, such as a removed custom entry, counts as `vscode`.
  - Project files are looked for in the folder's top level only, never in subfolders.
  - An `.xcworkspace` or `.xcodeproj` offers Xcode, which gets the `.xcworkspace` before the `.xcodeproj`.
  - A `CMakeLists.txt` offers CLion and Qt Creator, which both get the `CMakeLists.txt`.
  - A `*.pro` file offers Qt Creator, which gets the `.pro` file when the folder has no `CMakeLists.txt`.
  - A folder with a `CMakeLists.txt` and a `.pro` file gives Qt Creator the `CMakeLists.txt`.
    Qt Creator still shows once.
  - With several files of one kind, an editor gets the file named after the folder, else the first by name.
    "Named after the folder" ignores case, so a folder `myapp` matches `MyApp.xcodeproj`.
    "First by name" sorts without regard to case.
  - Every other editor, and an editor with no matching file, gets the folder.
    Custom entries fit every folder and always get the folder.
    They count as installed, since the installed check knows only the built-in editors.
  - The menu finds the editors and project files only when it opens, never on the sidebar's tick.
    Until that ends, it shows one dim "Looking…" row.
    When it finds no editor, it shows one dim "No editor found" row.
  - A click on a row opens that editor and closes the menu; Esc closes it and opens nothing.
  - The menu takes the keyboard when it opens, in both forms.
    Once the rows appear, the first row has the outline; "Looking…" never has it.
    Up and Down move the outline by one row, over the lines between groups, and stop at the first and last row.
    The outlined row scrolls into view.
    Enter opens the outlined editor and closes the menu, as a click does.
    With "No editor found", Enter does nothing.
    The pointer does not move the outline.
  - Built-in editors open with `open -b <bundle id> <path>`.
  - A custom entry runs its command line as argv.
    The placeholder `{path}` is replaced by the path in each argument.
    The command never goes through a shell.
    A `~` at the start of the first argument stands for the home folder.
  - A custom command line with no `{path}` gets the path as its last argument.
  - A custom command must return once the editor opens, like `code` or `open -a`, since the sidebar waits for it to end.
    `README.md` "Features" says so.
  - At click time the sidebar checks the folder, not the project file.
    A folder gone then posts the error notice "Can't open in <editor>" with "<folder> is not a folder.".
    Nothing starts then.
  - An editor can fail to start: its `exec` rejects, or ends with a nonzero code.
    This holds for built-in and custom editors alike, so a custom command never fails silently.
    Then the sidebar posts the error notice "<editor> did not start".
    Its body is the first line of the stderr, or the error.
  - In demo mode, right-click and E on the sidebar's rows do nothing, since the demo's folders are made up.
    The palette command still acts on the real focused pane.
- **Space settings dialog** (Space settings… in the space menu, or `space-patrol.spaceSettings` for the active space):
  - "Name", sent with `space.rename` when it changes; empty gives the space its folder's name again.
  - "Folder" with Choose…, for spaces on this computer only.
    A typed folder that does not exist shows "<folder> is not a folder." in `blocked` and saves nothing.
    Empty drops the mod's folder, so the first terminal's folder is taken again.
  - "Default agent" chips, "Profile's (<program>)" first, then one per agent;
    then one command field per agent: the profile's agent, the installed ones (`knownAgents()`), and any the space keeps.
    A field's placeholder is the command the agent starts with otherwise.
    An empty field keeps that command.
    A default agent with an empty field keeps Herdr's command for it.
  - Save applies all of it; Esc or Cancel nothing.
  The space's default agent is what A, the home tab's button, the "+ <agent>" chip, New <agent> and `space-patrol.newAgent` start.
  Every agent the space starts uses the space's command for it, with the profile's environment in front.
  Resume is not changed.
- **+ menu**: Terminal, the space's default agent (its command, with "Space" or the profile's name at the right),
  other installed agents (`knownAgents()`),
  git loom (in a repo with `git-loom` installed), and Resume for recently closed Claude and Vibe sessions.
- **Mistral Vibe**: what the mod adds for a Vibe agent, beyond the status that Herdr reports.
  - With the `programs.json` entry that `README.md` documents, it has the name "Vibe" and the mod's glyph.
    The glyph is tinted, on Herdr's default tile color.
    It is then an installed agent that the + menu offers, as under "+ menu".
  - The glyph is the mod's own one-color drawing, not the Mistral logo.
  - `install.sh` does not change `programs.json`; the person adds the entry by hand.
  - The mod reads Vibe's session files for agents on this computer only.
    A Vibe agent on another machine shows no session data; it keeps its name and glyph.
  - Vibe's session folders are `~/.vibe` and each profile's `VIBE_HOME`.
  - Vibe's session title shows in sidebar rows, unnamed tabs' rows and home cards, where Claude Code's title shows.
    A pane's own name comes first.
  - A Vibe agent's home card shows its model, reasoning effort and context.
  - The card also shows its tokens in and out, and cache hits.
  - A Vibe agent's sidebar row tooltip gives the model, effort and context size.
  - The card's context shows a bar and "/ window".
    The window is the compaction threshold in Vibe's session files, as Vibe's own footer shows.
    It is not the model's context window.
    When no threshold was read for the session, the card shows the context tokens only, with no bar.
  - The card's cost reads "no price", as for Codex; the mod has no Mistral price table.
    A Vibe agent's tokens count in the "Agents" total, and a cost shown there then ends in "+".
  - A Vibe agent shows its last tool call, read from Vibe's journal,
    on the `›` line under its row and on its home card.
    It reads as the tool's name without its group, then its detail, such as "bash · npm test".
    The detail is the command, the file name of `path` or `file_path`, or the `query`.
    A call with none of these shows the name only.
    While Herdr reports the agent as blocked, no tool call shows, and no "Wants …".
    Vibe starts calls in parallel, so the last one is often not the one that waits for approval.
    Its home card then reads "Needs you".
  - A Vibe agent has no Steps section and no `$` background shell lines.
  - A Vibe agent has no sub-agent rows, and a `vibe -p` run that it starts has no `↳` row.
  - A Vibe session joins its space's "Recently closed" when its terminal closes, as a Claude session does.
    It takes Vibe's session title, else "Vibe session".
    When `vibe` exits and the terminal stays open, the session is not listed until the terminal closes.
    A terminal can run Claude Code and Vibe in turn, and lists one session when it closes.
    Only a session that the mod identified can be listed.
    Its sessions rank by when the mod last saw them there.
    With Claude Code alone, the session seen last is listed, with or without a prompt.
    With both apps, the terminal lists the session seen last among those that the mod counts as resumable.
    So a session with no prompt, of either app, does not hide one seen before it that the mod counts as resumable.
    The mod counts a Claude Code session as resumable once it holds a conversation.
    It counts a Vibe session as resumable once Vibe saved it.
    A Claude Code conversation is a transcript with an assistant turn.
    With both apps, a Claude Code session closed before its first reply ranks behind those that count as resumable.
    The same holds for one after `/clear` with no prompt.
    A second Vibe session that Vibe saved replaces the first, which is then not listed.
    When the mod counts none as resumable, the Claude Code session seen last is listed.
    The sidebar keeps these sessions in memory, so after a mod reload or a Herdr restart it knows only those seen since.
  - A session that Vibe never saved does not join "Recently closed".
    Vibe saves a session at its first message, or for a scheduled loop.
  - The + menu and the home tab resume it with `vibe --resume <id>`, with the profile's environment.
    `VIBE_HOME` is the folder where the session was found.
    For `~/.vibe`, the command sets no `VIBE_HOME`.
  - Vibe runs a resumed session's tools in the folder that the session saved.
    The command also passes `--workdir <folder>`, so that Herdr's pane and Vibe's footer show that folder.
    "Open in editor" on that pane then starts from it.
    The folder is `environment.working_directory` in the session's `meta.json`, else the pane's folder.
    With no folder to pass, or one that is gone, the command has no `--workdir`, and Vibe resumes as usual.
    With the session's folder gone, its shell commands fail.
- **Profiles**: switching shows that profile's spaces and selects one of them if the shown space is elsewhere.
  A swipe selects the space last visited in that profile, else its first space.
  When the shown space changes (keys, picker, clicks), the active profile follows it.
  Herdr's own space order is kept grouped by profile, in profile order, then spaces in no profile.
  - **Auto sort**: with "Sort spaces automatically" on, each profile's spaces follow the rules below.
    - Group order: blocked, working, idle, empty.
    - A space's group comes from its Herdr `status`, its most urgent agent: blocked, then done, then working, then idle.
      Herdr's API says so: `SpaceInfo.status` is the "Most urgent agent status in it (blocked > done > working > idle), or null" (`gpui-kit.d.ts`).
      Done and idle are one group, "idle", so viewing a done space moves nothing.
      A space with a working and a done agent counts as idle.
      Any `blocked` status counts, a permission prompt too.
      "Empty" is a space whose `status` is null, whatever terminals it has.
    - The sort moves as few spaces as it can, and each one as short a way as it can.
      Herdr's current order is the only order the sort keeps; it keeps no times.
      An order where each profile's spaces are in group order is right, and nothing moves.
      So inside a group, the order is whatever it was.
    - When the order is wrong, the sort keeps the largest set of a profile's spaces that are in group order.
      If two sets are equally large, it keeps the one with fewer spaces that just changed group.
      It moves each other space to the place in its group nearest to where it is.
    - So a space that changes group goes to the nearest edge of its new group:
      - to blocked: to the end of the blocked group, so the space that asked first stays first.
      - from blocked to working: to the start of the working group.
      - from idle or empty to working: to the end of the working group.
      - from working or blocked to idle: to the start of the idle group.
      - from empty to idle: to the end of the idle group.
      - to empty: to the start of the empty group.
      A space that already sits at that edge does not move.
    - Spaces with no profile ("Other spaces") keep their order.
      Spaces never sort across profiles.
    - Startup: the sort starts at the first read of `spaces()` that has a local space.
      That read gives each space its current group, with no wait.
      A new space is one that appears after the startup read.
      It joins its group at once and goes to the nearest place in it.
    - Timing: a space that turns blocked joins its new group at once.
      Any other change of group waits until the space's new status has lasted 5 seconds.
      If the status changes again during the wait, the wait starts again from the new status.
      If it returns to its old group before the wait ends, nothing moves.
      A space that waits keeps its old group until the wait ends.
    - A new space, or a space moved into a profile, joins its group at once, with no 5-second wait.
      If a space started with an agent reports a status within a few ticks, the normal rules apply then.
    - The active space has no special place.
    - While the pointer is over the list of spaces, the status sort moves nothing, so no space moves under a click.
      Groups and waits keep updating meanwhile.
      When the pointer leaves the list, the sort moves what it must, at once.
      The header's clock icon shows the pause, and its tooltip the count of spaces that wait to move.
      The profile grouping keeps running while the pointer is over the list.
    - Switching off clears all groups and all pending waits.
      At switch-on each space gets its current group, with no wait.
      Only the spaces that break their profile's group order move.
    - Groups and waits are kept only for local spaces in a profile.
      A space that leaves its profile, closes, or is on another machine loses them.
      So a space moved from one profile to another is new in its new profile.
    - A space missing from `spaces()` for a moment, such as in a layout reload, keeps its group.
      Its wait, if any, starts again when it returns, so a new status must last 5 seconds from then.
      A space that leaves its profile loses its group at once.
      A closed space loses it on the terms `prune()` uses for a closed space's data.
      That is once this computer's layout is ready, and at most every 30 seconds.
    - The sort moves Herdr's real order with `space.move`, so `cmd-alt-[`/`]` and `cmd-1..9` match the sidebar, except while the inactive spaces filter hides spaces.
      It sends no move when the order is right, and one move per space that must move.
    - If something else moves a space (Herdr, another mod), the sort fixes only what breaks the group order.
    - Spaces on other machines are not moved.
    - Turning the switch off leaves the spaces where they are.
    - Demo mode keeps its own fixed order.
      Only the status sort stops in demo mode, and it sends no `space.move` then.
      The existing profile grouping keeps running.
      Groups and waits keep updating from the real spaces.
      When demo mode ends, the sort goes on from those groups.
- **Profile menu**: Edit "<active>"…, New profile…, Move left, Move right, Delete "<active>"…, Settings….
  The edit dialog has name, icon (text plus a grid of emoji), default agent command and environment.
  Deleting asks what to do with its spaces: move them to another profile, move them to Other, or close them.
- **Settings dialog** (also `space-patrol.settings`): changes apply at once.
  - Active space color: 8 swatches and a hex field, beside a sample header.
  - "Right sidebar panels in tabs" (on by default): off, the panels are stacked.
  - "Files and Changes in the tabs" (on by default, only with tabs).
  - "Sort spaces automatically" (off by default): one global switch, applied at once.
    Its hint reads "Sorts each profile's spaces by agent status."
    It is never dimmed, since the sort needs no `sidebar-right` column.
    "Defaults" resets it too, so it turns the sort off.
    The switch-off rule then applies.
  The two panel switches are dimmed when the layout has no `sidebar-right` column.
  - "Editor" section: "Default editor" chips, one per built-in editor and custom entry.
    Under them, the hint "First in the editor menu after the project's own editors."
    Then one row per custom entry: a name field, a command field with the placeholder `code --new-window {path}`, and a remove button.
    Then "+ Add editor", which adds an empty row.
    With one or more rows, a hint below says what `{path}` becomes and that the command must return once the editor opens.
    A custom entry with an empty name or command is not shown in the editor menu.
    It gets no chip under "Default editor" either.
    The editor settings are global: no space or profile has its own.
    "Defaults" resets the default editor to VS Code and keeps the custom entries; it still resets the other settings.
    - The inactive spaces filter toggle is an exception: see "Inactive spaces filter".
  - "Look" is the first item in the Settings dialog, with two choices: "Standard" and "LCARS".
    It shows the look of the shown layout, so a layout switch made in Herdr changes it.
    A change of "Look" in the dialog closes it.
  - "LCARS" switches to the layout `space-patrol-lcars`.
    While a copy of it shows, "LCARS" does nothing.
    With no such layout file, "LCARS" is disabled, with the hint "Run install.sh".
  - "Standard" goes back to the last layout without the LCARS look that Space Patrol saw.
    This counts switches made in Herdr too.
    With no such layout, or when it is gone, it switches to `space-patrol`, else `main`.
    Space Patrol keeps that layout across a restart and a mod reload.
  - A change of "Look" copies the right sidebar's panels into the layout that it switches to.
    Their order and the shown one come too, and that layout's own panels go.
    Nothing is copied out of the LCARS look until "Look" has once copied panels into it.
    When the layout that it leaves has only Herdr's Files and Changes, or fewer, a fuller sidebar stays as it is.
    A layout switch made in Herdr moves no panels.
  - "Defaults" does not change the look.
    While the LCARS look shows, it keeps the "Active space color" too.
  - "Active space color" is hidden while the LCARS look shows.
  - A theme that the person picks in Herdr overrides the LCARS colors.
- **Profiles in demo mode**: a click in the profile bar, ⋯ included, does nothing.
  A click in the LCARS profile column, ⋯ included, does nothing.
  A swipe, the profile keys and the "Switch to profile" commands do nothing too.
- **Unfold button**: a click on `»` gives the left sidebar the width from the last button fold, else 268px.
  A drag of the sidebar's edge to a rail saves no width.
  The saved width is one for all layouts.
  `»` is for the mouse only: the keyboard cannot reach it.
- **Profiles on a rail**: the swipe, the profile keys and the palette commands work as on a wider sidebar.
  The profile menu does not open there, so a new profile, Edit, Delete and Move left or right need a wider sidebar.
- **Empty right sidebar**: Space Patrol hides the `sidebar-right` column when its last panel goes.
  The rules for an empty right sidebar hold in any layout that has a `sidebar-right` column.
  It hides the column only if it is shown then.
  In a layout with no saved memory, an empty column that shows counts as just emptied, and hides.
  When a panel comes back, Space Patrol shows the column if it hid it.
  A column that the person hid stays hidden.
  Nothing else hides an empty column, so one that the person shows stays shown.
  A column whose blocks are all `hidden` counts as having no panels.
  Space Patrol remembers, for each layout, that it hid the column.
  That memory clears when the column shows, whoever showed it.
  It also remembers, for each layout, whether the column had no panels at the last tick.
  Both last across a restart and a mod reload.
  For example, a column with only Files and Changes empties when either panel switch is off.
  The two panel switches stay usable while the column is hidden.
- **Right sidebar toggle**: a button in Space Patrol's top bar hides and shows the whole `sidebar-right` column, with all its tabs. **Not built**
  - The button is in the top bar of both looks, and always shows where Space Patrol draws that bar. **Not built**
    A layout with another top bar has no button, and the palette command covers it. **Not built**
  - The palette command "Show or hide the right sidebar" does the same, with no default key. **Not built**
  - Hiding removes the column from view, with no icon rail left in its place. **Not built**
  - The button and the command change only whether the column is hidden, not its width. **Not built**
    So a column that another mod narrowed to a rail comes back as a rail. **Not built**
  - The hidden state is the column's own in the shown layout, so it is the same for all spaces. **Not built**
    Space Patrol adds no store for it. **Not built**
  - Each layout keeps its own hidden state, and a change of "Look" does not copy it. **Not built**
  - A hide from the button or the command is the person's hide, so a returning panel does not show the column. **Not built**
  - A column with no panels shows and hides the same way, and "Empty right sidebar" applies to it. **Not built**
  - In a layout with no `sidebar-right` column, the button and the command do nothing. **Not built**
  - In demo mode, they act on the real column, as the Files and Changes buttons act on the real `panel` column. **Not built**
  - In the top bar, the button comes after the tabs, +, the home tab, Files and Changes, and before the window buttons. **Not built**
  - Its icon is `panel-right`, with the right part solid while the column shows, so shape shows the state. **Not built**
    It is a 15px icon in both looks. **Not built**
  - In the standard look, it is 26 by 26px with a 6px radius, as + is, with a `dim` icon. **Not built**
    Under the pointer, it has a `hover` fill and a `foreground` icon. **Not built**
  - In the LCARS look, it is its own tan `ansi11` pill, 57 by 26px, with an `accent_foreground` icon. **Not built**
    The whole pill is the target, and under the pointer the whole pill has an `accent` fill. **Not built**
    While a tab is dragged, the pill gets no `accent` fill, like + and the Files and Changes buttons. **Not built**
  - Its tooltip is "Hide right sidebar" while the column shows, and "Show right sidebar" while it is hidden. **Not built**
  - A screen reader gets a toggle button named "Show right sidebar", pressed while the column shows. **Not built**
  - With no `sidebar-right` column, the button is disabled, not pressed, with the "hidden" icon and no hover fill. **Not built**
    The whole button, its LCARS pill too, is at 0.45 opacity. **Not built**
    Its tooltip is then "This layout has no right sidebar". **Not built**
  - A column that another mod narrowed to a rail counts as shown. **Not built**
  - The button follows the column's state, whatever changed it, within the bar's 400ms tick. **Not built**
  - The button never closes or opens the Files or Changes column. **Not built**
  - A narrow bar takes its room from the tabs, and the button never shrinks. **Not built**
  - The button is not a Tab stop. **Not built**
  - A click on it gives the keyboard to the focused pane. **Not built**
  - A press dragged off it leaves the keyboard on it, where every key is stopped. **Not built**
    Escape or a click on the button then gives the keyboard to the focused pane. **Not built**
  - Every hide, by the button or the palette command, gives the keyboard to the focused pane. **Not built**
  - A show by the palette command leaves the keyboard where it is. **Not built**
- **Right sidebar tabs**, 34px: one tab per panel, its icon and title, the shown one bold with a 2px `accent` underline.
  When the titles don't fit, the other tabs keep only their icon, with the title as a tooltip.
  In the LCARS look, the shown tab cuts its title off, with the title as a tooltip.
  So every tab stays in view while the other tabs have icons and the column is wide enough.
  A mod the built-in icon table lacks can name its icon with `"icon"` in its own `mod.json`,
  a single-color SVG path relative to its folder.
  The built-in table comes first.
  Drag a tab onto another to move it there.
  A 2px `accent` line shows where it lands, and the dragged tab dims to 0.5 opacity.
  Both show only while the pointer is over another tab.
  In the LCARS look, the cap and each separator between tabs count as part of a tab.
  The line after the last tab does not.
  In the standard look, each gap between tabs does.
  The new order is saved in the layout with `layout.set`, so a shipped layout keeps its order.
  A screen reader gets each one as a tab, named by its title, and learns which one is shown.
- **New space dialog** (`cmd-n`): machine, folder (with Choose…), name, and "Pin" (on by default).
  The new space joins the active profile.
  Spaces made elsewhere on this computer join the active profile too.
  - The "Machine" row shows only when Herdr knows another machine.
    It has a chip for "This computer", then one for each other machine, with the globe icon.
    The picked chip has a `foreground` border, a `selected` background and semibold text, as in Space settings.
  - It starts on the shown space's machine, as Herdr's own new-space keys do.
    If that machine is not ready, it starts on this computer.
  - A machine that is not ready is dimmed to 0.5 and cannot be picked.
    Its tooltip says "Connecting…" while its layout loads, else "Not reachable".
  - For another machine, the folder field has no Choose…, since the picker shows this computer's folders.
    Its hint says "A folder on <machine>. Empty: its home folder."
    Create resolves a leading `~` to that machine's home and checks that the folder exists there.
    While it checks, the Create button reads "Checking…".
  - A missing folder shows "<folder> is not a folder on <machine>." under the field, and the dialog stays.
    A machine that is not ready, or does not answer, shows "<machine> is not reachable."
  - `space.new` always gets `machine`: the machine's name, or "" for this computer.
  - The mod keeps no folder of its own for a space on another machine.
- **Keyboard**: `space-patrol.focusSidebar` or `pane.go` gives the sidebar the keyboard.
  Up/Down or K/J move an outline, Enter opens, Left/Right or H/L fold, T and A open a terminal or an agent, Esc leaves.
  `space-patrol.focusSidebar` from the sidebar gives the right sidebar's tab strip the keyboard, when it shows; from the strip, back to the sidebar.
  The strip shows it with a 2px `accent` frame, an `accent` tint at 15% and a `selected` active tab.
  It checks its focus every 150ms while it has the keyboard, since losing focus redraws nothing.
  `cmd-shift-left`/`right`, Left/Right or H/L switch tabs; Esc goes back to the pane that had focus.
  - E on an outlined tab or pane row opens the editor menu for that row's pane.
    It opens as the same centered dialog as the palette command.
    On a space header, E does nothing.
  - In the editor menu, Up and Down move the outline, Enter opens that row, Esc closes the menu.
- **Space switcher**: the sidebar keeps the last 50 spaces visited, the last first, in memory.
  `space-patrol.spaceBack` (`alt-tab`) shows the next older space with `space.select`, and `space-patrol.spaceForward` (`alt-shift-tab`) the newer one, wrapping.
  The first press gives the sidebar the keyboard, with the outline on the space shown, to see `alt` go up.
  `alt` up ends the switch: the space shown counts as the last visited, and the keyboard goes to it (it stays if the sidebar had it before).
  Spaces passed during a switch don't count as visits; closed spaces are skipped.
  While the switch lasts, the sidebar takes the keyboard back whenever the shown space takes it.
  The switch also ends 3s after the last press when `alt` up was not seen.
- **Inactive spaces filter**: the toggle button in the "Spaces" row hides the inactive spaces from the sidebar's list.
  - A space is inactive when it has no agent and no terminal.
  - A terminal at an idle shell prompt keeps its space visible.
  - A space on another machine that is not ready, such as one loading or unreachable, is not inactive.
    It stays in the list, and the hidden count leaves it out.
  - A home tab is no terminal, so a pinned space with only its home tab is inactive.
  - The shown space always stays in the list, even when inactive, and the hidden count leaves it out.
  - An inactive space hides when the person leaves it.
  - Any other space that becomes inactive hides at once, even under the pointer.
  - In demo mode, the filter works on the demo's spaces.
  - The filter covers the active profile's spaces and "Other spaces".
  - One hidden count covers both, also while "Other spaces" is folded.
  - The filter only changes what the list draws: Herdr's space order stays as it is.
  - `cmd-1..9`, `cmd-alt-[`/`]` and `alt-tab` still reach hidden spaces.
  - The toggle is one global choice, off by default, and kept across restarts.
  - "Defaults" in the Settings dialog does not change it, an exception to that dialog's reset of the settings.
  - The filter applies at every sidebar width.
  - The palette command "Show or hide inactive spaces" turns the filter on and off, for keyboard access.
- **Standard top tab bar**: in the shipped `space-patrol` layout, Space Patrol draws the top bar, in place of Herdr's `tabs` mod.
  - It looks like Herdr's bar, and its tabs, buttons and drags behave as in "LCARS top tab bar".
  - A status mark has the shapes of "Status marks", and a drop line shows just inside a tab's side.
  - + is right after the last tab that is not the home tab.
  - The home tab is at the right end, apart from the other tabs, before the Files, Changes and window buttons.
  - The bar also has the button of "Right sidebar toggle". **Not built**
- **LCARS top tab bar**: in the LCARS look, Space Patrol draws the top bar, in place of Herdr's `tabs` mod.
  - The bar is 4px from the top, level with the right sidebar's tab strip.
  - It shows the shown space's tabs, each with its program icon, the name Herdr's tab bar gives it, and "Z" when zoomed.
  - A tab shows a status mark when working, blocked or done, with the shapes of "Status marks".
  - A click selects a tab, a double-click renames it, and a drag moves it.
    The drag looks and aims as in "Right sidebar tabs", but the home tab cannot be dragged.
  - The active tab has a close button.
  - A right-click on a tab opens Herdr's tab menu.
  - A + button opens Herdr's new menu.
  - + has the tooltip "New tab", and the close button "Close tab".
    These are also the buttons' screen reader names.
  - A screen reader gets each tab as a tab, and its status mark as an image named by the status.
    It learns which tab is shown.
    Files, Changes and the window buttons are buttons.
    The window buttons are named "Minimize", "Maximize" and "Close".
  - The wheel or a swipe switches tabs, and the active tab scrolls into view.
    The home tab is always in view, since it does not scroll.
  - Files and Changes buttons open and close the `panel` column, unless `shared("workspace.panels")` leaves them out.
    Each space keeps its own choice of open panel, as with Herdr's tab bar.
    This choice is apart from the one in Herdr's tab bar.
  - Minimize, maximize and close window buttons show when `window().buttons` is set.
  - The bar also has the button of "Right sidebar toggle". **Not built**
  - The window drags by the bar, and no tab or button sits under the macOS window buttons.
    This holds with the left sidebar hidden too.
- **LCARS status bar**: in an LCARS layout with Space Patrol's status block, Space Patrol draws the status bar, with the items of Herdr's `workspace-status` mod.
  - It shows the shown space's machine, else "This computer", with the server or monitor icon.
  - It shows the shown space's branch with the branch icon, only when the space has one.
  - It shows the count of all agents in every space, as "1 agent" or "N agents".
    While any agent is blocked, a separate item after the count reads "1 needs you" or "N need you".
  - It shows the palette hint: the bound palette key and "commands", or "commands" with no key.
    The hint reads as Herdr's `workspace-status` mod shows the same binding, such as "⇧⌘P" for the key on macOS.
    A click on it opens the command palette.
    Under the pointer, it is `foreground` with a 2px underline, and it gets no fill.
  - In a narrow window, the bar gives way in these steps, each only when the one before is not enough:
    1. The branch truncates, and then the machine.
    2. The branch shows only its icon, and the machine takes back the freed room.
       With still less room, the machine is cut again, and then shows only its icon.
    3. The machine and branch items go together.
    4. The hint shows only the key. With no key, it still reads "commands".
    5. The gap between items goes from 18px to 8px, and the side inset from 6px to 0.
       The 8px clear at the left and right goes to 4px, and the 5px gap in an item to 4px.
    6. The hint goes.
  - A cut machine or branch keeps at least 36px of text, the ellipsis included.
    With less room, it shows only its icon.
    A name of 4 characters or fewer is never cut.
  - The agent count and "N need you" never shrink.
    A bar too narrow for the count and "N need you" cuts "N need you" at its edge.
  - The machine and the branch always have a tooltip with the full name in its own case.
    A whole name has one too, since the bar shows capitals.
  - Screen readers get "Machine: <name>" and "Branch: <name>" for these two items.
    They get the agent count and "N need you" as their text.
    The `blocked` mark is an image named "blocked".
    The hint's name is "<key> commands, command palette", or "commands, command palette" with no key.
    The hint is a button.
  - The status bar keeps no keyboard focus.
    A click on it gives the keyboard back to the focused pane.
  - The standard look keeps Herdr's status bar.
- **LCARS status bar update**: in installed LCARS layouts, Space Patrol puts its status block in place of Herdr's.
  It checks every shown layout with the LCARS marker, copies included, by the layout's name.
  - A check waits until `layout()` and `shared("layout")` have both stayed the same for 2 seconds.
    `shared("layout")` changes after `layout()` does, so an earlier check can take one layout for another.
  - No check runs while a "Look" change waits.
  - It replaces only a block with the id `status`, mod `workspace-status`, no props and a height of 28px.
    It changes only the block's content, and keeps every other key.
  - A name is done when a check finds no block to replace.
    So after a replacement, the name is done once the layout shows the new block.
  - A `layout.set` that is lost or refused leaves the name to do.
    Space Patrol sends it again after that layout's tree changes, or at its next start.
    A switch to another layout and back is not enough, since one copy never sends the same change twice in a row.
  - A done name is never changed, so a Herdr status bar that the person puts back stays.
    A copy has its own name, so it is checked on its own.
  - To put Herdr's status bar back, the person sets the `status` block's `content` to `{ "mod": "workspace-status" }`.
    They do it in the layout's file in Herdr's `layouts/` folder.
    The name must be done, so the layout was shown for a few seconds with the new block.
    Else Space Patrol can replace the hand edit again, after the layout changes or at its next start.
  - To get Space Patrol's status bar where Herdr's stays, the person edits the same block.
    They set its `content` to `{ "mod": "space-patrol", "props": { "part": "status" } }`.
  - Done names are kept in `shared("space-patrol.layout").status`, as `{ <layout name>: true }`.
    A missing `status` or name means not done.
- **LCARS clicks and keys**: clicks, drags and keys work as in the standard look.
  This holds for the sidebar, the profile column, the home tab, the menus, the dialogs and both tab strips.
  The keyboard outline, the drop lines and the tab strip's keyboard frame still show.
- **LCARS pane frame update**: Space Patrol gives an installed LCARS layout the pane frame of "LCARS look".
  It does so for every shown layout with the LCARS marker, copies included.
  It does so only while that layout's whole pane frame still has the old shipped values.
  A changed pane frame stays as it is.
- **LCARS pane header clicks**: a click on the header focuses its pane, and its buttons act on that pane.
- **LCARS pane headers in demo mode**: the headers show the real panes.
- **LCARS demo mode**: demo mode shows its made-up data in the LCARS look.
  This holds for the sidebar, the profile column, the home tab, the top tab bar and the status bar.
  The column shows the demo profiles, and the top bar demo tabs.
  There, the tabs with their close button and menu, the + button, the wheel and a swipe act on no real space or tab.
  The status bar shows the demo's machine, branch and agents.
  The demo's web-app space has the branch `feature/login`, so demo mode shows it.

## Built from

- For the standard look, one block in a layout is enough: `{ "id": "space-patrol", "type": "block", "content": { "mod": "space-patrol" }, "min": 90 }`.
- The official layout ships in this repository as `layouts/space-patrol.json`.
  It has the root `title` "Space Patrol", no `preview` and no `cloned_from`.
  It uses only Space Patrol and Herdr's own mods.
  It carries no saved clicks, keys, profiles or Space Patrol settings.
  - Its tree, as node ids, is below.
    In the tree, "mod `x`" means `content: { mod: "x" }`.
    - `root`, a `row`: `background: "canvas"`, `theme: { light: "paper", dark: "graphite" }`, `terminal_padding: [14, 12]`.
      The root also has `titlebar: "none"`, `traffic_lights: [12, 16]` and a 1px `border` `divider`.
      - `sidebar`, a `column`: 294px, `min` 44, `max` 480, `background: "chrome"`, `resizable: false`.
        `workspace-chrome` resizes this id, and the top bar reads its width.
        - `brand`: mod `workspace-chrome`, 46px, `window_drag: true`.
        - `space-patrol`: mod `space-patrol`, `min` 90.
      - `work`, a `column`: `resizable: false`.
        - `tabs`: mod `space-patrol` with the `part` prop `tabs`, 42px, `window_drag: true`.
        - `work-body`, a `row`: `padding: 8`, `gap: 8`.
          - `main`: `content.tab: "active"`, with these `content.pane` properties.
            `header`: mod `pane`, `height: 30`, `position: "top"`, `reveal: "always"`.
            `background: "background"`, `radius: 10`, `gap: 8`, `lone: true`.
            `border`: 1px `border`.
            `focus`: 1px `accent`.
        - `status`: mod `workspace-status`, 28px.
      - `sidebar-right`, a `column`: 334px, `min` 44, `max` 560, `background: "chrome"`, a 1px `border` `divider`.
        - `sidebar-right-tabs`, a `stack`: `weight` 1, `active: "changes"`.
          Its `header` is mod `space-patrol` with `props: { tabs: "sidebar-right-tabs" }`, `height: 34`.
          - `changes`: mod `changes`.
          - `files`: mod `files`.
  - `changes` and `files` have no `bare` prop, on purpose: they keep Herdr's card look.
    Each of these panels shows as a card with its own header.
- `install.sh` also copies the layout into `layouts/`, in the same Herdr folder as the mod.
  It copies it only when the person has no `space-patrol` layout.
  So an update never replaces a personal file.
  When it keeps their file, it prints that it did so.
  It has no option to replace that file.
- `README.md` "Install" uses the shipped layout.
- `README.md` says that the layout was made with Herdr 0.1.21.
- `mod.json`: `place: "none"`, `focusable: true`, palette entries for its commands.
- `mod.json`: an `icon` that names a new small saucer SVG, drawn to read at 14px.
  The line drawing `saucer.svg`, 960 by 480, stays the home tab's art.
- One `main.js` view with roles chosen by `props()`: the sidebar (none), `home`, `menu`, `add`,
  `profileMenu`, `profileEdit`, `profileDelete`, `newSpace`, `spaceSettings`, `settings`, `tabs`, `editorMenu`, `pane`, `part`.
  Popups hand work that waits (folder checks, the folder picker) to the sidebar through shared state,
  because a popup's code stops when it closes.
  - `spaceTarget` gives a card's parts the click, right-click and drag, in both looks.
  - `cardInk` picks the black or white ink.
  - Hidden copies give the full width of the name, the branch and the path's first part.
    The name's tooltip and the hiding of a stray path start use them.
    The branch's copy sizes the branch item.
- The `editorMenu` role, with `props: { editorMenu: { space, pane, cwd } }`.
  `cwd` is set only from the palette command, from `focused()`.
  When `pane` names a pane, its `cwd` wins; `cwd` serves when `pane` is null, as on a layout terminal block.
  It is a popup from a right-click, and a dialog from the palette command and E.
  It reads the folder, the project files and the installed editors while it shows, as the + menu reads its agents.
  It reads the worktrees with `git worktree list --porcelain`; `worktreeChoices` in `editors.js` parses them.
  `editorGroups` in `editors.js` builds each worktree's rows with `menuRows` and groups them by editor.
  The popup's height is set at open from the built-in and custom editor count, since it cannot grow later.
  The row list is capped to fit that height and scrolls, so more rows never get cut off.
  A click hands the launch to the sidebar with `ask("openEditor", { space, editor, folder, path })`.
  `folder` is the folder the menu found, and `path` is what the editor gets: a project file or that folder.
  The sidebar checks `folder` with `folderExists`, runs the editor, and posts the failure notice with `notify`.
  The palette command reaches the sidebar through `nextCommand()`, which opens the dialog for `focused()`'s pane.
- `mod.json`: a palette entry "Open in editor" for `space-patrol.openInEditor`.
- `mod.json`: a palette entry "Show or hide inactive spaces" for `space-patrol.toggleInactive`.
  The sidebar gets the command through `nextCommand()`.
- `mod.json`: a palette entry "Show or hide the right sidebar" for `space-patrol.toggleRight`. **Not built**
  The sidebar gets the command through `nextCommand()`. **Not built**
- The inactive spaces filter is in `sidebar()` in `main.js`, and filters only what the list draws.
  Sorting, drags and the profile bar see every space.
  A space stays when it is shown, has a tab with a terminal pane, or is on a machine that `machineReady` rejects.
  An agent always has a terminal pane, so it needs no test of its own.
- The `newSpace` role reads `machines()` for its "Machine" row.
  It is a dialog, so it waits for its own remote folder check, `remoteFolder` in `launch.js`, and closes after.
- `store.js`: state in `shared("space-patrol")`:
  `{ active, profiles: [{ id, name, icon, agent: { run, env } }], of: {space: profile}, folded, folders, spaceAgents }`.
  `spaceAgents`: `{space: { main: program | null, run: {program: argv} }}`, keyed by the command's first word.
  An older store without it means no space has its own agents.
  Like `of`, `folded` and `folders`, it loses the spaces that are gone.
  Closed sessions in `shared("space-patrol.closed")`.
  A closed Claude Code session takes its own title from its transcript, read once:
  `custom-title` (the person's rename), else `agent-name`, else `ai-title`.
  A closed Vibe session takes Vibe's session title, else "Vibe session".
  Its entry has `app: "vibe"`; an entry without `app` is Claude Code's.
  On first start it imports `~/.config/herdr-space-folders.json` groups as profiles, read only.
- Settings in `shared("space-patrol.settings")`: `{ highlight, rightTabs, panelsInTabs, autoSort }`.
  `autoSort` is a boolean.
  A store without it counts as off.
- Settings also keep `hideInactive`, the inactive spaces filter, a boolean.
  A store without it counts as off.
  `PREFS_DEFAULT` leaves it out, so "Defaults" keeps it.
- Settings also keep `editor`, the default editor's id, and `editors`, the custom entries: `[{ id, name, command }]`.
  `command` is the command line as typed; the launch splits it with `splitArgs`.
  The built-in ids are `vscode`, `clion`, `qtcreator` and `xcode`.
  `PREFS_DEFAULT` has `editor: "vscode"`, and not `editors`, so "Defaults" keeps the custom entries.
  A store without `editors` has no custom entries; one without `editor` takes `vscode`.
- Built-in editors by macOS bundle ID: VS Code `com.microsoft.VSCode`, CLion `com.jetbrains.CLion`,
  Qt Creator `org.qt-project.qtcreator`, Xcode `com.apple.dt.Xcode`.
  The installed check asks Launch Services, with no Spotlight.
  It is one call per menu open that checks all four bundle IDs, and it does not launch any app.
  It runs as argv through `exec("osascript", ["-l", "JavaScript", "-e", <script>])`.
  The script: `ObjC.import('AppKit'); ['com.microsoft.VSCode','com.jetbrains.CLion','org.qt-project.qtcreator','com.apple.dt.Xcode'].map(function(id){var u=$.NSWorkspace.sharedWorkspace.URLForApplicationWithBundleIdentifier(id); return id+'\t'+(u.isNil()?'':u.path.js);}).join('\n')`.
  It prints one line per ID: `<id>`, a tab, then the app's path, or nothing when the app is not installed.
  An editor counts as installed when its line has a non-empty path.
  An ID whose line has an empty path or is missing means not installed.
  A call that rejects or ends with a nonzero code means none of the four is installed.
- Auto sort:
  - Only the sidebar copy sorts and keeps the groups and waits.
    It reads `autoSort` from the shared settings store.
    A popup's work stops when it closes; see "Watch out".
  - The sort is part of `groupOrder`'s order keeping, on the same local-only list.
    `groupOrder` sorts and indexes local spaces only.
    `order.js` holds the two steps as plain functions, with no Herdr calls:
    `nearestOrder` finds a profile's target order, and `moves` turns an order and a target into the fewest `space.move`s.
    `moves` keeps the longest run of spaces already in target order and moves each other space once.
    It runs on the sidebar's tick, and the 5-second wait is measured on that tick.
  - The existing guard does not resend the same moves within 1.5 seconds.
    It never delays a move that a new status needs.
  - The startup read is the first one once Herdr reports this computer's layout as ready (`machines()`).
    The sidebar uses the same guard.
    The read must have at least one local space.
  - Agent statuses are set at the first ready read.
    So the startup read is the baseline, with no fixed delay.
  - "New" is defined under "Startup".
    The sort does not use the existing `this.known` set, which `tick()` uses for the profile.
  - Groups are dropped by a pass like `prune()`, on the terms under "How it behaves".
  - A new space gets its profile before the order is kept, in the same tick.
    `tick()` assigns the profile first and passes it to `groupOrder`.
    So a new space never sorts as "Other spaces" first.
  - A new space gets its group in that same tick, before the sort runs.
  - The 1.5-second guard is keyed on the current order and the target.
    When an outside move restores an order just seen, the undo can wait up to 1.5 seconds.
- `panels.js`: the sidebar copy compares the shown layout with the settings every tick and sends `layout.set` when they differ.
  Tabs: the column's blocks go in a stack `sidebar-right-tabs` whose header is this mod with `props: {tabs: "sidebar-right-tabs"}`.
  Stacked: the blocks are the column's children, `weight: 1` each.
  Blocks beside the stack join it, so a mod that adds itself to the column becomes a tab.
  Files and Changes in the tabs: the `files` and `changes` blocks move from `panel-body` into the stack,
  and the empty `panel` column goes, kept in `shared("space-patrol.layout")` to put back.
  They join after the other tabs, then keep the place a drag gives them.
  The shipped tab bar's Files and Changes buttons open that column,
  so while it is gone `shared("workspace.panels")` is `[]`; the old value comes back after.
  When Files and Changes leave the tabs and no `panel` column was kept, they go to a new hidden one.
  It is added right after the `main` block.
  It is 368px, `min` 280, `max` 900, with the stack `panel-body`.
  A mod's `run()` refuses a tree nested more than 16 levels, and `layout.set` then does nothing.
  So a column that would nest too deep goes after the nearest row around `main` that has room.
  In the LCARS layout with gitview in place of Changes, it goes beside the work column, at full height.
  The strip reads `<appHome>/mods/<mod>/mod.json` once per tab's mod that `ICONS` lacks, and redraws when an icon comes.
  It looks for new tabs every 2s.
  A missing file, bad JSON or a non-string `icon` gives no icon.
  Under `herdr-app check` it reads nothing.
- `reframe` in `panels.js` updates an installed LCARS layout's pane frame.
  It compares each block's `content.pane` with the old shipped frame by value, not as JSON text.
  The sidebar tick runs it only while the LCARS marker shows.
  Its result goes in the same `layout.set` as the right sidebar's rearrangement, or as a "Look" change's panels.
- `replaceStatus` in `panels.js` puts Space Patrol's status block in an installed LCARS layout.
  It walks the layout's nodes as `reframe` does.
  `syncLayout` runs it on the sidebar tick, and times the 2 seconds there.
  Because of that wait, its result usually goes in its own `layout.set`, after the pane frame and the right sidebar's.
  A change of those that is still to send when the check runs goes in the same set.
  It does not run on the tick that sends a "Look" change's panels, or while that change still waits.
  After its set, the tick holds other `layout.set`s back, as after a "Look" change's panels.
  See "Panels in step".
  The guard against a second send counts the layout's name, so a copy with the same tree gets its own send.
- Unfold button: the sidebar is a rail while the node `sidebar` is narrower than 160px, as `workspace-chrome` counts it.
  The sidebar's root redraws on `on_size_change`, so `»` and the profile bar follow the width at once.
  The 400ms tick also redraws when `widthTier` in `panels.js` changes: under 68px, from 68 to 159px, or wider.
  It redraws at the 226px step of the "Spaces" row too, which `sidebarWidth` in `panels.js` gives.
  A click reads `shared("sidebar.width")` and clears `shared("sidebar.collapsed")`, as unfolding does in `workspace-chrome`.
- Empty right sidebar: both memories go in `shared("space-patrol.layout")`, beside `panels` and `buttons`.
  The new key is `right`: `{ <layout name>: { hid: boolean, empty: boolean } }`.
  `hid` and `empty` hold the two memories of "Empty right sidebar".
  A missing `right`, layout entry or field means false.
  After a `layout.hide` or `layout.show`, it decides nothing until `layout()` shows the change, for 5 ticks at most.
- `launch.js`: new tabs with `tab.new {space, folder, argv}`;
  the profile's environment goes in front through `env K=V …`, since tab commands take no environment.
  The git loom tab starts with `hc run --bg --no-parent --rm --cwd <folder> --label herdr.space=<id> --label herdr.tab=<new id>`,
  so it is a bare program that closes its tab when it ends.
- `git.js`: per space folder, `git rev-parse`, `git --no-optional-locks status --porcelain=v2 --branch`
  and `git remote -v`, at most 6 at once; refreshed on `watchFolder(top)` changes and every 60s while the window is active.
- `agents.js` + `probe.js`: the agent probe from herdr-agents-sidebar,
  run every 10s and within 1s of a status change, once per Claude config folder
  (the default and each profile's `CLAUDE_CONFIG_DIR`); `ps` every 5s for programs in plain terminals.
- Mistral Vibe:
  - `README.md` "Install" documents a `programs.json` entry `vibe`,
    with a name, the glyph as a tinted `icon`, and `run: ["vibe"]`.
  - The glyph is an SVG in `mods/space-patrol`, so `install.sh` copies it with the mod.
  - The Vibe folders are `~/.vibe`, and each profile's `VIBE_HOME`.
    The mod reads only `logs/session` under each.
    With a custom `save_dir` or with session logging off, no session data shows,
    and no closed Vibe session is listed.
  - `logs/session/active/<id>.lock.json` names a live session and the PID of its `vibe-app-server`.
    That process is a child of the pane's `vibe` process.
    The pane's foreground process can be a wrapper that stays in front, such as `uv run vibe`.
    So the mod accepts a server up to 4 levels below that process, only in a pane that runs Vibe.
    A server below `claude` or another `vibe-app-server` is a run that an agent started, and does not count.
    The server with the fewest levels wins.
    When one pane has two locks, the newest `acquired_at` wins among the sessions with no `parent_session_id`.
  - `logs/session/unified/<id>/meta.json` holds `title`, `config.model_name`, `context_tokens`,
    and `parent_session_id`.
    While the session is live, this file is one turn behind.
  - `logs/session/unified/<id>/listing-summary.json` holds `reasoning_effort`, under `entry.metadata`.
    Its `entry.session` has the current `title` and `contextUsage.totalTokens`.
    These come before the values in `meta.json`.
  - The token totals are `token_usage` in `meta.json`, and `entry.session.tokenUsage` in `listing-summary.json`.
    The listing's totals come first.
    Input includes cached input, so cache hits are cached input over input.
  - `logs/session/unified/<id>/CURRENT` is JSON, and its `generation` names the latest checkpoint's folder.
    `generations/<generation>/runtime-state.json` there holds the window size that the mod shows,
    at `core_settings.context.model_facts.compaction_threshold`.
    The `context_window` beside it is the model's own size, which the mod does not use.
    A file with no `compaction_threshold` changes nothing, so the window size read before stays.
    When none was read for the session, there is no window size, and the card shows tokens only.
  - Before the first checkpoint, the threshold can be only in the journal, in a `core_input` record,
    at `payload.checkpoint_settings.context.model_facts.compaction_threshold`.
    The window size in `runtime-state.json` comes before this one.
  - The journal in `logs/session/unified/<id>/journal/` holds the tool calls,
    in `action_intent` records of kind `tool`, at `payload.request.call`.
    A builtin call has `name`, such as `file_system.bash`, and `arguments`.
    A `provided` call has no `name`, but `tool_name`, `group_name` and `arguments`.
  - Journal segments rotate: Vibe drops old ones at a checkpoint, and the newest can be empty.
    The last tool call comes from the newest segment that has one.
    A journal line can be several MB, and `exec` output stops at 8 MiB.
    So a look prints only the last new tool call of a journal.
    It prints at most one line over 100 kB, and leaves any other for the next look.
    A call whose line is over 7 MB shows no tool call.
    The mod keeps the call it read while the session is live.
  - While a lock file is caught mid-write, a pane that showed its session keeps that reading.
    While the window shows, a newer readable lock of a session with no `parent_session_id` still takes over.
  - These files are Vibe's internal format, so a Vibe update can change them.
  - `vibeProbe.js` holds the shell script that reads these files, and its parser, with no Herdr calls.
    The script is for macOS: it uses its `stat` and `plutil`.
    `agents.js` runs it and keeps what it read beside the Claude probe's readings.
    Each of the two probes has its own timing, so a slow one does not hold the other.
    `kinds.js` holds the tests for a Vibe pane and for an agent's pane, which the readers and views share.
    Herdr keeps `app: "vibe"` on a pane after Vibe exits, with no status, so the app name counts only with a status.
    A Vibe pane is not in the Claude probe, so it never shows a `claude` run's reading as its own.
  - The mod reads them every 10s, and within 1s of a status change or of a change in whether the window shows.
    The sidebar finds live sessions from the lock files whether or not the window shows.
    It reads the other files of a live session, such as for its title, only while the window shows.
    While the window is hidden, it reads `meta.json` only to choose between two locks of one pane.
    It reads a file other than a lock file again only when its modification time or size changes.
  - A session that starts while the window is hidden still joins "Recently closed" when its terminal closes.
    A closed session's title is read once, whether or not the window shows.
  - At close, the mod reads a Vibe session's `meta.json` and `listing-summary.json` once.
    The mod counts a session with a readable `meta.json` as resumable, even with no title or token totals.
    With no readable `meta.json`, the mod takes the terminal's last session seen before it that the mod counts as resumable.
    That can be a Claude Code session.
  - When a terminal ran both apps, the mod looks for `"type":"assistant"` in a Claude Code session's transcript.
    The transcript is `projects/*/<id>.jsonl` in the config folder where the session was found.
  - The Vibe resume command runs through `sh`, which adds `--workdir` if the folder exists at that moment.
  - The mod reads a journal segment only from where the last read ended.
    A segment can be several MB.
- `home.js`: the home tab. It reads only while its tab shows, on a 3s timer,
  and redraws when what its cards show changes.
  It uses the sidebar's probe and git readings through `LIVE` in `agents.js`, which the copies share.
  Notes in `shared("space-patrol.notes")`: `{space: text}`, saved on blur.
  The last commit with `git log -1`, and the pull request with `gh pr view`, every 60s.
- `usage.js`, one set of readers for every home tab:
  - Tokens: an `awk` over each Claude session's transcript and its sub-agents' transcripts,
    reading only the whole lines added since the last read, every 10s.
    It counts each `requestId` once, since Claude Code writes a streamed message several times.
    A session whose file in `sessions/` has a `parkedJobId` is read from that job's transcript instead,
    which holds the whole conversation; the last turn there gives the live model and context.
  - Titles: the same `awk` picks the `custom-title`, `agent-name` and `ai-title` records.
    An agent card's title is the pane's name, else that title in the same order, else the terminal title.
    The sidebar's agent rows and unnamed tabs use that title the same way.
    The terminal title can miss a rename: after `claude --resume` it stays the shell's command line.
    The sidebar also runs this reader, for every live Claude session, while the window shows.
  - Task lists: the same `awk` picks the `toolUseResult` of TaskCreate (`{"task":{"id","subject"}}`)
    and TaskUpdate (`{"success":true,"taskId",…,"statusChange":{"from","to"}}`) and replays them.
    Claude Code deletes a finished list from `~/.claude/tasks/<session>/` between turns,
    so the replayed list stays until the next plan: the first task made once all are done.
    A finished list shows only until the person's next prompt: a line with `"origin":{"kind":"human"}`.
    Sub-agents' messages (`"kind":"peer"`) and system reminders don't count.
    A deleted task goes. Sub-agents' lists are left out.
  - Each sub-agent's transcript is also kept on its own, by the id in its file name,
    with its last turn's model and context, for its row in the card.
  - Cost: input, 5-minute and 1-hour cache writes (1.25x and 2x input), cache reads and output,
    at API list prices by model. It is an estimate, labeled "at API price".
  - Claude limits: every 5 minutes per account, `GET https://api.anthropic.com/api/oauth/usage`
    with the account's login (`Authorization: Bearer`, `anthropic-beta: oauth-2025-04-20`).
    The login is the macOS keychain item `Claude Code-credentials`,
    with `-<first 8 hex of sha256(config folder)>` for a `CLAUDE_CONFIG_DIR`, else `<folder>/.credentials.json`.
    An expired login is left to Claude Code to renew.
  - Codex: the newest `token_count` record with `rate_limits` in `~/.codex/sessions`,
    and for each Codex agent, the newest session file started in its folder.
    A window whose reset time has passed shows 0%.
- `look.js`: whether the shown layout has the LCARS marker, and each card's color.
  Its `openOwn` opens Space Patrol's menus and dialogs,
  in LCARS with `frame: "none"` and 24px more height for a popup.
  It keeps the layout that "Standard" goes back to, in `shared("space-patrol.layout").standard`.
  The sidebar and home ticks record the shown layout once it has had the standard look for 2 seconds,
  since `shared("layout")` changes after `layout()` does.
  A click on "LCARS" records it at once.
- Panels in step: `chooseLook` puts the left layout's panels in `shared("space-patrol.layout").carry`.
  The sidebar tick copies them into the shown layout with `layout.set`, within 10 seconds.
  After that set, the tick sends no other `layout.set` while `layout()` and the layout's name stay as they were.
  `shared("layout")` can still give the old name then, so the target's name counts too.
  The hold ends after 2 seconds, so a set that is lost or refused does not block later ones.
  `mirrored`, in the same store, says that the LCARS look has had a copy.
- `lcars.js`: the shapes and type of the LCARS look.
  `cardHead`, `cardBody` and `footBar` draw a space box's shapes.
  `lcarsCard` in `main.js` fills them and adds the handlers.
  `roundEnd`, `separator` and `dropLine` draw the ends and lines of the tan bars.
- `tabDrag` in `panels.js` handles a tab drag, for the right strip and the top bar.
- `frame.js`: the `part` role, which draws the LCARS arms and profile column.
- `statusBar.js`: the LCARS status bar, the `part` role's `status`.
- `focus.js`: how a focusable copy gives the keyboard back, to a named pane or the focused one.
- `status.js`: the status bar's palette hint and agent count texts, sizes and narrow cuts, with no Herdr or gpui imports.
  `statusBar.js` measures the bar and a hidden copy of each text.
  `measuredWidth` in `main.js` divides the widths by the zoom.
  `statusCuts` then says what each item shows.
- `paneHead.js`: the `pane` role, an LCARS pane's header, with Herdr's `pane` props.
  It waits for `"focus"` alone, with `returnFocus` from `focus.js`.
  `on_size_change` gives the widths of the header and the folder box.
  `measuredWidth` in `main.js` divides them by the zoom.
  `headCuts` in `head.js` then says which parts show.
  A hidden full-width copy of the title says when the title is cut.
  The title has a tooltip only then.
- `head.js`: a pane header's title text, sizes, buttons and narrow cuts, with no Herdr or gpui imports.
- `panels.js` reads a mod's `mod.json` once, for its `icon` and its `title`.
- `bar.js`: the top tab bar of both looks, the `part` role's `tabs`.
  It keeps each space's open panel in the mod's `localStorage`, under `bar.panels`.
  Each scroll child is one tab, with the line after it in LCARS, so `scroll_to_item` finds the shown tab.
  In LCARS, the last tab's line is outside the scroll, before +.
  With a home tab, this is the last other tab's line.
  The home tab is not a scroll child.
  The scroll box has no scrollbar, which would cover the tab names.
- `profiles.js`: the profile switch, swipe, counts and visit history that the profile bar and column share.
- `ui.js`: the status marks, program icons and tab names that both looks draw.
- `demo.js`: made-up data drawn while `space-patrol.demo` is on, in the sidebar and in the home tab.
  The profile column, the top tab bar and the status bar draw it too.
  The home tab then shows the demo's web-app space, and its buttons start nothing.
- Commands: `space.new`, `space.select`, `space.move`, `space.rename`, `space.close`,
  `tab.new`, `tab.select`, `tab.close`, `tab.rename`, `tab.move`, `tab.prev`, `tab.next`, `pane.focus`, `pane.go`, `terminal.peek`.
  `layout.resize {id: "sidebar", px}` for `»`.
  `layout.select`, `layout.show` and `layout.hide` for the top bar's panels, and `window.minimize`, `window.maximize` and `window.close`.
  `layout.hide {id: "sidebar-right"}` and `layout.show {id: "sidebar-right"}` for the empty right sidebar.
  The right sidebar toggle uses these two calls as well. **Not built**
  `app.palette` for the status bar's palette hint.
- The right sidebar toggle's button is in `bar.js`, for both looks. **Not built**
  It is `Toggle` from `gpui-base` with `tab_stop(false)`. **Not built**
  Its wrapper is like the filter toggle's: it holds the tooltip and stops the keys. **Not built**
  Its "hidden" icon is `mods/workspace-chrome/panel-right.svg`. **Not built**
  Its "shown" icon, with the solid right part, is a new SVG, `mods/space-patrol/panel-right-on.svg`. **Not built**
- The status bar writes the palette key as `formatShortcut` in Herdr's `workspace-status/main.js` does.
- Art: `mods/workspace-chrome/*.svg`, `mods/pane/*.svg` and `frame/welcome/herdr.png` (shipped),
  plus its own `pull-request.svg`, `issue.svg`, `globe.svg`, `fold-open.svg`, `fold-closed.svg`, `funnel.svg`, `funnel-on.svg`,
  `saucer.svg`, `saucer-icon.svg` and `vibe.svg`.
  - `panel-right-on.svg` is the mod's own too: the right sidebar toggle's "shown" icon. **Not built**
  - The funnel is two SVGs of its own, outlined and solid, since `workspace-chrome` has none.
  - The toggle is `Toggle` from `gpui-base`, for its screen reader name and pressed state.
    A press gives it the keyboard, so its click gives the keyboard to the focused pane.
    While it has the keyboard, its wrapper stops every key, so none reaches the sidebar's keys.
    On Escape, the wrapper gives the keyboard to the focused pane.
- The LCARS look ships as `layouts/space-patrol-lcars.json`, beside the official layout.
  - Its root `title` is "Space Patrol LCARS".
  - Its `theme` is one name, `space-patrol-lcars`, not a light and dark pair.
  - Its root is a `column`: a `top` block, a row, then a `bottom` block.
    The root has `titlebar: "none"`.
    The row holds a `column` block, the sidebar, the work area and `sidebar-right`.
  - `top`, `column` and `bottom` are three more Space Patrol blocks, each with a `part` prop.
    `top` is 29px high, `bottom` is 18px high, and `column` is 72px wide.
  - The arms and the column use `accent`, `ansi4`, `ansi5`, `ansi6`, `ansi9`, `ansi11` and `ansi12`.
  - The `tabs` block is Space Patrol too, with the `part` prop `tabs`, 30px high, in place of Herdr's `tabs` mod.
  - The `status` block is Space Patrol too, with the `part` prop `status`, in place of Herdr's `workspace-status` mod.
    The status bar fits in the block's 28px.
  - Only the sidebar copy checks and updates the status block.
  - `sidebar-right` is 334px wide, as in the official layout.
  - `traffic_lights` is `[14, 6]`, so the macOS window buttons sit on the top elbow.
  - The sidebar has no brand row.
    The `top` arm shows Herdr's logo and "HERDR" at its right end, in Antonio on `background`.
    The top arm is 21px high, as high as the logo and the capitals.
    The "Spaces" header is below the list, 28px high, level with the status bar.
    From 160px, +, the funnel, search and the sidebar button follow the title, with no free space between.
    The paused sort's `clock` icon comes after them, so that no button moves when it shows.
    The list has 4px above the first card, which puts that card level with the top tab bar.
    From 68 to 159px the row holds +, the funnel and the `clock`, and under 68px the title, + and the `clock`.
    On a rail, `»` unfolds.
  - The `top` arm and the top tab bar drag the window.
    The `bottom` arm does not.
  - The pane frame has Space Patrol's pane header, a 2px `ansi5` border and a 2px `accent` focus border.
  - The pane frame has radius 10 and gap 8.
  - The old shipped pane frame is Herdr's `pane` header, 30px, `top` and `always`, on `background`.
    It has radius 10, gap 8, `lone: true`, a 1px `dim` border and a 2px `accent` focus border.
  - Space Patrol's popups and dialogs open with `frame: "none"` in the LCARS look.
  - It uses only Space Patrol and Herdr's own mods, with none of anybody's personal panels.
  - Its left sidebar has the id `sidebar`, and its right column the id `sidebar-right`.
  - Its right column ships Herdr's `changes` and `files`, as in the official layout.
  - The theme file `themes/space-patrol-lcars.json` holds the LCARS palette, for panels and terminals.
    The layout sets no `colors`.
    The palette is:
    - `background`, `canvas`, `chrome`, `surface` `#000000`; `popover` `#121017`; `raised` `#1d1a26`.
    - `hover` `#262133`; `selected` `#2e2842`; `selection` `#4a3208`.
    - `foreground` `#f3e8da`; `muted` `#cfc4ba`; `dim` `#a89fb8`; `border` `#6a6385`; `input` `#8c85a3`.
    - `accent`, `solid` `#ff9c00`; `accent_foreground`, `solid_foreground` `#1a1405`.
    - `working` `#ffcc66`; `blocked` `#ff6a55`; `done` `#99ccff`; `idle` `#a89fb8`; `unknown` `#6a6385`.
    - `ansi0` to `ansi7`: `#2b2b36 #ff6a55 #99dd88 #ffcc66 #9999ff #cc99cc #99ccff #e8dccf`.
    - `ansi8` to `ansi15`: `#8a849c #ff9977 #bbeeaa #ffcc99 #8fa6c4 #ddbbdd #bbddff #ffffff`.
    - `cursor` `#f3e8da`.
  - All the drawing code of the look is in `mods/space-patrol`.
  - A prop on a Space Patrol block in the layout file marks the LCARS look.
    Every view of the mod takes the look from that marker in the shown layout, not from the layout's name.
    So a copy under another name draws the look too.
- Antonio ships in `mods/space-patrol/fonts/`, with its license, the SIL Open Font License.
  `THIRD-PARTY-NOTICES` names it.
- `install.sh` copies `space-patrol-lcars.json` only when the person has no layout of that name, and prints what it did.
  So a person's own panels in that file stay.
  It copies the theme file `themes/space-patrol-lcars.json` the same way.
- `README.md` describes the LCARS look and "Look".
  It says that the look is fan-made, not affiliated with Star Trek's owners.
  It says that a theme picked in Herdr overrides the LCARS colors.

## Watch out

- Herdr's pane frame border paints over the pane header.
- A pane header is clipped to its own row.
- Herdr takes one pane border width, for all four sides.
- With the keyboard in the sidebar, Herdr draws the focused pane's border as unfocused.
  A pane header cannot see this.
- For a mod pane, Herdr's `title` field holds the mod's folder name, which is not a terminal title.
- A space's `folder` from Herdr is where it was made from, often another space's folder.
  Keep a folder per space: the one chosen in the dialog, else the first terminal's folder once,
  and check it exists before using it (a missing folder makes `tab.new` fail with "cannot start /bin/zsh").
- `tab.new` with `argv` starts the program in a login shell that stays when it ends.
  Use `hc run` with Herdr's labels for a tab that closes with its program.
- A popup's async work stops when the popup closes.
- While Claude exits, Herdr shows the terminal's address ("t37") as the pane's title.
  Don't record that as a session's title.
- A mod pane has no `program`, so Herdr's tab bar shows no icon for the home tab: its name is the icon.
- Keys typed in the home tab's notes reach its root's `on_key_down` too: act on T and A only while the root has focus.
- Claude Code's interactive client can park its conversation in a background job.
  The probe then finds the client's session, whose transcript stops at the parking.
- Herdr's tab bar hides `panel` on a space switch when that space had no panel open.
  Giving the right sidebar the ids `panel` and `panel-body` would make its buttons work, but would hide the whole sidebar then.
- The auto sort assumes one sidebar copy.
  Two windows with the sidebar would each keep their own groups and fight over `space.move`.
- A `<mod>.<command>` reaches every copy that waits on `nextCommand()`, so only the sidebar acts on commands.
  The sidebar wakes the strip through a promise in `panels.js`, which the copies share; `focus()` can't run in `render`.
- `focusable` in `mod.json` covers every copy, so `pane.go` can stop on an arm, the profile column or the status bar.
  Each of those copies waits for `"focus"` alone, and gives the keyboard back to the pane with `pane.focus`.
  A pane header copy does the same, for its own pane.
  It guards a click on the header.
  The status bar guards a click on itself the same way.
- `pane.go` does not stop on a pane header: in a stacked or side by side pair, it moves to the other pane.
  Right after a split, the first move up or left can do nothing, with Herdr's own header too.
- In gpui, a number for `line_height` is a multiple of the text size, not pixels.
- A layout that refuses `layout.set` (a shipped one) is asked once per change, not again.
- `git status` without `--no-optional-locks` rewrites the index, which the folder watch sees: a loop.
- A mod reached through a symlink is not reloaded when its files change: copy it in (`install.sh`).
- Resume needs a session that the mod identified.
  A Vibe session must also be one that Vibe saved.
- Agent details, the git line and folder checks are for this computer only.
  The new space dialog is the one exception: it checks a folder on another machine.
- `expand` and the local shell turn `~` into this computer's home.
  Resolve a remote folder's `~` on its own machine, with `exec(…, { on })`.
- Custom editor commands must return once the editor opens, since the sidebar waits on `exec`.
  What `exec` does at its 30s default timeout is unchecked.
- A copy of a layout made while Space Patrol hides its right sidebar has no memory of that.
  The right sidebar of the copy stays hidden until the person shows it.
  A copy made while an empty right sidebar shows has no saved memory either, so it hides that column.
- Space Patrol does not see a show and then a hide between two of its ticks.
  It can still count that column as hidden by itself.
- A layout's `colors` apply in both light and dark mode.
- A theme that the person picks does not override a layout's `colors`.
  So the LCARS palette is a theme file, and the LCARS layout sets no `colors`.
- A popup's content is not clipped to rounded corners.
- A check of a changed font proves nothing in an app that already loaded it: restart the app first.
- A layout's `ui_font` changes all text of all mods, names and paths too.
- `panels.js` keeps its right sidebar memory per layout name, so two layouts never share it.
- Herdr's `tabs` mod keeps each space's open panel in its own `localStorage`, not in shared state.
- A popup keeps the size it opened with.
  So the LCARS frame ends with its content, and the rest of the popup is clear.
- A mod has no call to measure text.
  To tell whether a text is cut, lay out a hidden, absolute `whitespace_nowrap` copy.
  Then compare the widths that `on_size_change` gives.
- A cut text can be narrower than its box.
  `text_right` keeps the blank away from the last "/" of a cut path, so the path's start can indent.
- GPUI limits a corner radius to half the shorter side.
  Cut a thin part from a bigger shape, as `cutFrom` in `lcars.js` does.
- `./install.sh` keeps an installed layout, so a change in a shipped layout does not reach it.
- Antonio has no "⇧", "⌘", "⌃" or "⌥", so a fallback font draws them.
- Herdr's `workspace-status` mod is not part of this repository.
  A change that Herdr makes to its items does not reach Space Patrol's status bar.

## Done when

- Pinning a space and closing all its terminals leaves the space and its frame; "+ Terminal" opens one in its folder.
- After a restart, pinned spaces, profiles, folds and the active profile are as they were.
- `cmd-alt-]` walks the active profile's spaces in sidebar order, then the next profile's, and the selector follows.
- An agent row shows its last tool call, and a running sub-agent shows as a `↳` row.
- With the `programs.json` entry from `README.md`, a Vibe tab shows the mod's glyph, and the + menu starts Vibe.
- After a first prompt, a Vibe agent's sidebar row and home card read Vibe's session title.
- A Vibe agent's home card shows its model, effort, context and tokens, and "no price".
- While a Vibe agent works, a `›` line shows its last tool call, such as "bash · npm test".
- A blocked Vibe agent shows no tool call.
- A closed Vibe session shows under "Recently closed", and a click resumes it in the session's folder.
- A Vibe session of a profile with its own `VIBE_HOME` shows its title, and resumes with that `VIBE_HOME`.
- In a GitHub repo, the git line's icons open its pull requests and issues in the browser.
- A new or dragged tab in a pinned space ends up before its home tab.
- Quitting git loom (`q`) closes its tab.
- "Right sidebar panels in tabs" off stacks the other panels, and Files and Changes go to the `panel` column, as "Built from" says.
  On puts them all back in the tabs.
  A column left with no panels hides: see "Empty right sidebar".
- `cmd-shift-e` goes pane → sidebar → tabs → sidebar, and Esc in the tabs returns to the pane.
- After visits A, B, C: `alt-tab` shows B, and again (after `alt` up) C; holding `alt`, `tab` `tab` shows B then A, and `alt` up leaves A.
- With Files and Changes in the tabs, the tab bar has no Files or Changes button; with it off, they open the panel as before.
- A right sidebar tab dragged onto another, Files and Changes too, stays in its new place after the next tick and a reload.
- With the switch on, a profile with spaces A working, B blocked, C working:
  B is first at once, A and C follow in that order, and only B moves.
- With it on, blocked B above blocked D, and working A turning blocked: A moves to just below D, at once.
  `cmd-alt-]` and `cmd-1..9` follow the new order.
- With it on and working A last in its group above idle spaces, A turning idle moves nothing.
- With it on and working A above working C, A turning idle moves it to the start of the idle group after 5 seconds, not before.
- With it on and space C done, C turning idle moves nothing, at once or later.
- With it on and space A working, a status that returns to working within 5 seconds moves nothing.
- With it on and space A waiting to move, a second status change restarts the 5 seconds.
- With it on and space A in a 5-second wait, A turning blocked moves it at once.
- With it on and spaces D and E turning blocked in the same tick, both move to the end of the blocked group at once, in their current order.
- With it on, a new space goes to the nearest place in its group at once, and empty spaces are last.
- With it on, another mover's `space.move` that breaks the group order is fixed on the sort's next tick, within 1.5 seconds at most.
  A move that keeps the group order stays.
- With it on, "Other spaces" and spaces on other machines keep their order.
- With it on and a space moved into a profile, it takes the nearest place in its group at once.
- With it on, the active space sorts like any other.
- With it on and the pointer over the list, a space turning blocked does not move.
  It moves as soon as the pointer leaves the list.
  Meanwhile the header shows the clock icon in `foreground`, and its tooltip says 1 space moves.
- With it on, demo mode keeps its fixed order.
- After a restart, and after the switch goes off and on, only the spaces that break the group order move, at once.
  Each group keeps its current order, and no space waits.
- The switch is off by default, and a store without `autoSort` counts as off.
- In the Settings dialog, "Defaults" with the switch on turns the sort off, and the spaces stay where they are.
- The switch is never dimmed, with or without a `sidebar-right` column.
- With it on, a header drag onto a space in the same group moves it and it stays; onto another group, nothing moves.
  Turned off, the spaces stay put and drag works across groups.
- With the sort on or off, a header drag of a space on another machine onto a space on the same machine moves it, and it stays.
  Onto a space on another machine or this computer, nothing moves.
- A space whose Space settings have `claude --model sonnet` starts Claude Code with Sonnet from A, the home tab, the chip and both menus.
  Other spaces in the profile still start the profile's command.
- A space with Codex as its default agent starts Codex from A, and Claude Code stays in the + menu.
- "Open in editor" on a terminal in a subfolder of a git repo lists editors for the repo's top level, and VS Code opens that folder.
- In a folder `App` with `App.xcworkspace`, `Other.xcworkspace` and `App.xcodeproj`, Xcode is first in the menu and opens `App.xcworkspace`.
- In a folder with `CMakeLists.txt`, the menu reads CLion, Qt Creator, VS Code when all are installed, and CLion and Qt Creator open `CMakeLists.txt`.
- With Xcode as the default editor and not installed, the menu has no Xcode row.
- "Defaults" in the Settings dialog sets the default editor to VS Code and keeps the custom entries.
- The palette command opens the menu centered in the window.
- After the palette command, the first editor row has the outline; Down then Enter opens the second editor.
- On a pane in a repo with a second worktree, each editor's group has a row per worktree, the pane's own first, with a line between groups; a row opens its own worktree.
- In a folder with `app.pro`, Qt Creator is listed and opens `app.pro`; CLion is not listed unless it is the default editor.
- In a folder with `CMakeLists.txt` and `app.pro`, Qt Creator is listed once and opens `CMakeLists.txt`.
- The palette command on a layout terminal block opens the menu for that block's folder.
- An editor that is not installed is not in the menu.
- Right-click on a pane row of a split tab opens the menu for that pane's folder, not the other pane's.
- On the home tab, the command lists editors for the space's folder.
- A custom entry `subl {path}` opens the folder in Sublime Text, and a path with spaces arrives as one argument.
- A space on another machine has no editor menu on its rows.
- A folder deleted after the menu opened gives the "is not a folder." notice, and nothing starts.
- With only this computer known, the new space dialog shows no "Machine" row.
- With another machine connected, the dialog shows "This computer" and that machine.
  A space made there with folder `~` and Pin on opens a terminal in that machine's home.
  It joins the active profile and gets the home tab.
- On another machine, a folder that does not exist there shows "is not a folder on <machine>.", and no space is made.
- With a remote space shown, the dialog starts on that space's machine.
- After a restart, the default editor and the custom entries are as they were.
- `herdr-app check ~/.config/herdr-app/mods/space-patrol` passes.
- With no `space-patrol` layout, `./install.sh` adds one, and `layout.switch {name: "space-patrol"}` shows it.
- With a `space-patrol` layout already there, `./install.sh` leaves that file as it was and prints that it kept it.
- With the default settings, the official layout shows as "Space Patrol" in Settings, with sidebars of 294px and 334px.
  Its right tabs read Changes, then Files, with Changes shown.
  The header's sidebar button folds the left sidebar to a rail.
  On that rail, `»` shows, and a click on it gives the width from before the fold.
- In the official layout, "Files and Changes in the tabs" off hides the right sidebar, and on shows it with both tabs.
  "Right sidebar panels in tabs" off and on does the same.
- With the right sidebar hidden by the person, "Files and Changes in the tabs" off and then on leaves it hidden.
- `layout.show {id: "sidebar-right"}` on the column that Space Patrol hid as empty leaves it shown after the next tick.
- In the LCARS look, "Files and Changes in the tabs" off moves both into a hidden column, and the top bar's buttons open it.
- With the official layout, turn "Files and Changes in the tabs" off, restart Herdr, and turn it on: the right sidebar shows again.
- In the official layout, turn "Files and Changes in the tabs" off, so Space Patrol hides the right sidebar.
  Show it with `layout.show {id: "sidebar-right"}`, and after the next tick hide it with `layout.hide`.
  Turn the switch on: the right sidebar stays hidden.
- In the official layout, hide the right sidebar, turn "Files and Changes in the tabs" off, and show it with `layout.show`.
  It stays shown after the next tick.
- In the official layout, turn "Files and Changes in the tabs" off, show the empty right sidebar, and restart Herdr.
  The right sidebar stays shown.
- In the official layout, after a drag of the left sidebar's edge to a rail, `»` shows.
  A click on it gives the width from the last button fold, else 268px.
- `»` does not show while the left sidebar is 160px or wider.
- A drag of the left sidebar's edge to a rail hides the profile bar and its ⋯ button, and `»` is the last row.
  The swipe, `ctrl-alt-1` and the palette's "Switch to profile 1" still switch profiles there.
  A drag back to 160px or wider shows the bar, with names or icons as fits that width.
- In the official layout, `layout.hide` on both `changes` and `files` hides the right sidebar.
- In a narrow left sidebar, no icon or button of a space's frame draws over the frame's border.
- "LCARS" under "Look" shows `space-patrol-lcars`, and "Standard" then shows the layout from before, also a person's own with Space Patrol.
- After a switch in Herdr from a person's own layout with Space Patrol to `space-patrol-lcars`, "Standard" shows that layout.
- After a restart with the LCARS look shown, "Standard" shows the layout from before.
- With the layout from before removed, "Standard" shows `space-patrol`, and `main` when that is gone too.
- With no `space-patrol-lcars` layout, "LCARS" is disabled and reads "Run install.sh".
- A copy of `space-patrol-lcars` under another name shows the look in every view, and "Look" reads "LCARS".
- Herdr's Settings list the layout as "Space Patrol LCARS".
- After `layout.switch` in Herdr, "Look" shows the look of the shown layout.
- "Defaults" with the LCARS look on leaves the look on, and the standard look keeps its "Active space color".
- In the LCARS look, demo mode shows demo tabs, and a click, the + button or the wheel on them changes no real tab.
- With the LCARS look on, the Settings dialog has no "Active space color".
- With the LCARS look on, light and dark mode give the same colors, in panels and terminals.
- In the LCARS look, section headers and buttons are in Antonio capitals, and a tab named `web-app` reads `web-app`.
- In the LCARS look, working, blocked and done marks differ by shape in the cards and the top bar.
- In the LCARS top bar, a double-click renames a tab, a drag moves it, and the close button closes the active tab.
  A drag on the home tab moves no tab.
- In the LCARS top bar, a right-click on a tab opens Herdr's tab menu, and + opens its new menu.
- With more tabs than fit, the wheel or a swipe switches tabs, and the active tab stays in view.
- A tab with a zoomed pane reads "Z" after its name.
- With `window().buttons` set, the top bar's minimize, maximize and close window buttons work.
- On macOS, with the left sidebar a rail, no tab or button of the top bar sits under the window buttons.
- A drag on an empty part of the top bar moves the window.
- With "Files and Changes in the tabs" off, the top bar's buttons open and close each panel, and each space keeps its choice.
- In the LCARS look, Herdr's Changes, Files, menus and confirm dialogs have the LCARS colors.
- In the LCARS look, a Herdr status bar that a layout keeps has the LCARS colors.
- With the LCARS look on, a theme picked in Herdr changes its colors.
- With the default settings, the LCARS layout's right tabs read Changes, then Files, and the right sidebar shows.
- In the LCARS look, one arm runs across the top of the window and one across the bottom, each with an elbow.
- A Space Patrol menu or dialog in the LCARS look has an `accent` elbow frame, with no Herdr border or shadow.
- In the LCARS look, a blocked mark is a `blocked` tile with a dark "!".
- In the LCARS look, each pane has a 2px border on all sides, `accent` when focused while a pane has the keyboard, and `ansi5` otherwise.
- In the LCARS look, a pane's header and border have the same color while a pane has the keyboard.
- In the LCARS look, the header's top corners have radius 6, and no dark arc shows at the pane's corners.
- In the LCARS look, stacked panes are 8px apart.
- In the LCARS look, with the keyboard in the sidebar, the focused pane's header stays `accent` and its border is `ansi5`.
  The other panes' headers and borders are `ansi5`.
- In the LCARS look, a tab's only pane and the home tab have the same border and top bar.
- In the LCARS look, a pane named `web-app` has `WEB-APP` in 20px bold Antonio near the right end of its top bar.
- In the LCARS look, the title is on the bar's color, with no black gap and 10px of space after it.
- In the LCARS look, each pane header is Space Patrol's.
- With an installed LCARS layout that has the old pane frame, the new frame shows, although `./install.sh` keeps that file.
- An LCARS layout whose pane frame the person changed keeps that frame.
- A copy of the LCARS layout with the old pane frame gets the new frame when it shows.
- In the LCARS look, the bar reads icon, mark, buttons, folder and title from the left.
- In the LCARS look, the bar's icons and text are dark.
- In the LCARS look, a pane's working, blocked or done mark sits on a black disc in the bar.
- In the LCARS look, a change of status does not move a button or the folder.
- In the LCARS look, the split, zoom and close buttons show only while the pointer is on the header.
- In the LCARS look, a button shows a tooltip, and the program icon's tooltip shows the full folder.
- In the LCARS look, a cut title shows a tooltip.
- In the LCARS look, a mod pane's header shows the icon that its `mod.json` names, else the terminal icon.
- In the LCARS look, the home tab's header shows a small saucer.
- While the home tab has one pane, its top bar tab shows no icon.
  That tab never shows the saucer.
- In a narrow LCARS pane, the folder hides before the title truncates, and the hovered buttons still show.
- In a tiny LCARS pane with the pointer on the header, the buttons stay.
  When the icon, mark and buttons do not fit, the icon goes first, then the mark.
- In the LCARS look, a mod pane with no name shows the `title` of its `mod.json` in capitals.
- In the LCARS look, the home tab's header reads `SPACE PATROL`.
- In the LCARS look, an unnamed mod pane with no `title` in its `mod.json` shows the mod's folder name in capitals.
- In the LCARS look, a terminal pane with no name, terminal title or program name reads `SHELL`.
- In the LCARS look, an idle pane's top bar has no status mark.
- While Claude exits, an LCARS pane title does not read "t37" or another terminal address.
- In demo mode, the LCARS pane headers show the real panes.
- In the LCARS look, an unnamed terminal pane shows its terminal title, and with no terminal title its program name.
- In the LCARS look, a terminal title that starts with `✳` or a spinner glyph shows without it.
- In the LCARS look, a click on a pane header focuses its pane, and its buttons act on that pane.
- In the LCARS look, a mod pane other than the home tab has the same border and top bar.
- In demo mode, the LCARS profile column shows the profiles Work and Personal, and no real profile.
- In demo mode, a click on a block of the LCARS profile column, or on ⋯, does nothing, and the palette opens Settings.
- In demo mode, in the standard look, a click on a profile or on ⋯ does nothing.
- In demo mode, in both looks, a swipe, `ctrl-alt-1` and "Switch to profile 1" do nothing.
- In the LCARS look, the drop line between cards is `foreground`.
- In the LCARS look, the chosen chip is filled `accent` with a check mark in the Settings, new space and Space settings dialogs.
- In the LCARS look, a swipe over the profile column switches profiles.
- In the LCARS look on a rail, an empty space's two buttons are stacked.
- In the LCARS look, a drag on the top arm moves the window, and a drag on the bottom arm does not.
- In the LCARS look, the top arm shows Herdr's logo and "HERDR" at its right end.
- In the LCARS look, the search and sidebar buttons are right of the new space + button.
- In the LCARS look, a rail shows the list and `»`, and the profile column shows plain color blocks.
- In the LCARS look on a rail, each tab and pane row's status mark is visible, and no header shows a pin.
- In the LCARS look on a rail, a folded card of a remote space with a status mark shows the mark and no globe.
- With the left sidebar hidden, the profile column still shows, and no top tab sits under the window buttons.
- With more profiles than the column holds, the column scrolls and ⋯ stays visible.
- An open LCARS card has a left spine and a footer bar, no frame on the right, and its rows on black.
- The open active card's spine is wider than the others'.
- `cmd-shift-e` in the LCARS look shows a ring with a gap around a header.
- "LCARS" under "Look" does nothing on a copy of the LCARS layout.
- With no `space-patrol-lcars` layout, `./install.sh` adds one; with one there, it leaves the file as it was.
- A change of "Look" in the Settings dialog closes it.
- In the LCARS look, one tan bar with rounded ends spans the right tab strip.
- In the LCARS look, the shown right sidebar tab has tan text on black.
- In the LCARS look, the right tab strip's bar starts with a round tan end, also when the first tab is shown.
- In the LCARS look, a right sidebar tab dropped on that round end moves first.
- In the LCARS look, a 2px black line separates right sidebar tabs, and one follows the last tab.
- In the LCARS look, a hovered right sidebar tab that is not shown has an orange fill.
- In the LCARS look, while a right sidebar tab is dragged, no tab under the pointer turns orange.
- In the LCARS look, the right tab strip's drop line is 4px, orange where it touches the shown tab, else black.
- In the LCARS look, the drop line is orange on the shown tab and on a neighbor's edge next to it, separator included.
- In the LCARS look, a home tab's agent card shows a status mark before its status chip.
- In the LCARS look, the home tab's Terminal button is filled `accent`, and its agent button `ansi4`.
- In the LCARS look, a click on a card's fold triangle folds or unfolds it, and its tooltip reads "Fold" or "Unfold".
- In the LCARS look, a click in the 3px strip above the footer bar does nothing.
- In the LCARS look on a 76px rail, a card's footer line shows the last part of its branch or folder.
  Its footer bar has + and ⋯.
  No card has a pin mark or link button, and a folded card has no ⋯.
- In the LCARS look on a 68px rail, the footer line and the + and ⋯ buttons still show.
- In the LCARS look on a 44px rail, a title bar shows the triangle and status mark only.
  An open card has ⋯ and no footer line.
  Its ⋯ menu has New terminal and New <agent>.
- In the LCARS look, the active card is `accent` and every other card is `ansi5`.
  The footer bar's icons are black in the default theme, and the title is `foreground`.
- In the LCARS look, at 160px or wider:
  - A GitHub space's footer bar has pull request, issue, + and ⋯ buttons, each 24 by 18px.
    Each button does its action.
    A Gerrit space has one link button, and a space with no such remote has + and ⋯ only.
  - A click on the footer line, the pin mark or the bar's left segment selects the space.
    A right-click there opens its menu.
    A header dragged from or onto them moves the space, as from or onto the title bar.
  - A long space name ends in an ellipsis, with its full name in a tooltip.
    A name that fits has no tooltip.
  - A long branch keeps at least 96px while the git counts wrap to more lines.
  - A long folder path is cut before its last part, and its tooltip shows the full path.
  - An open card of a working `web-app` space shows the status mark.
    It reads "WEB-APP" at the right of its title bar.
- In the LCARS look, the accents of "É" and "Å" and the tails of "Ç" and "Q" show whole, inside the title bar.
- In the LCARS look, a right-click on each footer button, and on a folded card's ⋯, opens the space menu.
- In the LCARS look on a 76px rail, the pointer on a branch or folder line shows its tooltip.
- In the LCARS look, the top tabs sit on one `ansi11` bar with round ends, as the right tab strip does.
  2px `background` lines separate the tabs.
- In the LCARS look, the shown top tab has `ansi11` text on `background`, with no `accent` fill.
- In the LCARS look, a hovered top tab that is not shown has an `accent` fill, but not while a tab is dragged.
- In the LCARS look, a top tab dropped on the bar's round start moves first.
- In the LCARS look, the top bar's drop line is 4px, `accent` where it touches the shown tab, else `background`.
- In the LCARS look, a working, blocked or done mark on a top tab sits on a `background` disc.
- In the LCARS look, + is on the tabs' `ansi11` bar, and the window buttons are outside it.
- In the LCARS look, + has `accent_foreground` text, and an `accent` fill under the pointer.
- In the LCARS look, a dragged top tab dims to half opacity while the pointer is over another tab.
  It does not dim when it is already last before the home tab and the pointer is over the home tab.
- On both tab strips, the drop line and the dimming go when the pointer is over no tab.
- In the LCARS look, on both tab strips, a release on a separator that follows another tab moves the dragged tab there.
- In the LCARS look, + and the Files and Changes buttons get no `accent` fill while a tab is dragged.
- In the LCARS look, a drag onto the top bar's cap scrolls the tabs to the first one.
- In the standard look, on the right tab strip, a release on the gap after another tab moves the dragged tab there.
- In the LCARS look, on both tab strips, a release on the line after the last tab, before + on the top bar, moves nothing.
  In a pinned space's top bar, this is the line after the last tab that is not the home tab.
- In the LCARS look, a drag on the `ansi11` fill after + moves the window.
- In the LCARS look, the Files and Changes buttons, when shown, sit on a second small `ansi11` bar.
- In the LCARS look, that bar is 26px high with round ends, and a 2px `background` line separates its two buttons.
- In the LCARS look, each Files or Changes segment has 9px side padding, a 13px icon, 5px, then a 14px Antonio label.
- In the LCARS look, with only one of Files and Changes shown and its panel open, round `ansi11` caps show at both ends of the `background` button.
- In the LCARS look, with only one of Files and Changes shown, that bar has one segment.
- In the LCARS look, with Files and Changes in the tabs, the top bar has no second `ansi11` bar.
- In a wide window, in an LCARS layout with Space Patrol's status block, the status bar is colored text on `background`.
  It has no tan bar, caps, round ends or lines, and no item has a background.
  From the left it has machine, branch, agent count and any "N need you", with the palette hint at the right.
- In the LCARS look, Space Patrol's status bar shows the machine, the branch, the agent count and the palette hint.
- In the LCARS look, with a local space shown, Space Patrol's status bar reads "This computer", with the monitor icon.
- In the LCARS look, with a space on another machine shown, Space Patrol's status bar shows that machine's name and the server icon.
- In the LCARS look, with a space that has no branch shown, Space Patrol's status bar has no branch item.
- In the LCARS look, with no palette key bound, the LCARS status bar's hint reads "commands".
- In the LCARS look, on macOS, a palette key bound as `cmd-shift-p` reads "⇧⌘P" in the status bar.
- In the LCARS look, the LCARS status bar's agent count covers the agents of every space, as "1 agent" or "N agents".
- In the LCARS look, a blocked agent shows "1 needs you" after the agent count, and two show "2 need you".
- In the LCARS look, a click on the LCARS status bar's palette hint opens the command palette.
- An installed LCARS layout with a `workspace-status` block of 28px and no props gets Space Patrol's status bar.
  It does so although `./install.sh` keeps that file.
- An LCARS layout whose status block has another mod, any props or another height keeps that block.
- The replaced status block keeps every key but its content.
- A Herdr status bar that stays after a lost `layout.set` gets Space Patrol's at the next start.
- In the LCARS look, the whole of Space Patrol's status bar fits in its 28px block.
- After the update, a Herdr status bar that the person puts back stays, also after a restart.
- A layout whose status block differs at its first check keeps a Herdr status bar that is put in later.
- A copy of the LCARS layout with a `workspace-status` block of 28px and no props gets Space Patrol's status bar.
  This holds also for a copy made after a put-back.
- An LCARS layout with no status block stays without one.
- In the standard look, the status bar is Herdr's.
- In the LCARS look, all top tab names are 12.8px and bold, not only the shown one.
- In the LCARS look, a top tab's close button and "Z" have the tab's text color.
- In the LCARS look, the Claude and Codex icons on a top tab keep their own colors, and tinted icons take the text color.
- In the LCARS look, with few tabs, + is right after the last tab that is not the home tab.
  The `ansi11` fill takes the free width, and a pinned space's home tab follows the fill.
- In the LCARS look, with more tabs than fit, a scroll leaves the cap, + and the bar's round end in place.
  No tab collapses to its icon.
- In the LCARS look, an open Files or Changes button has `ansi11` text and icon on `background`.
  A closed one has `accent_foreground` text and icon on `ansi11`, and an `accent` fill under the pointer.
- In the LCARS look, the status bar's palette hint is `foreground` with a 2px underline under the pointer, with no fill.
- In the LCARS look, as the window narrows, Space Patrol's status bar cuts the branch, then the machine.
  Then the branch shows its icon only, and the machine takes back the freed room before it is cut again.
  Then the machine shows its icon only, and then both items go.
  Then the hint shows the key only.
  Then the gap between items goes from 18px to 8px, and the side inset from 6px to 0.
  The 8px clear at each side and the 5px gap in an item go to 4px.
  Then the hint goes.
- In demo mode, the LCARS status bar shows the demo's machine, branch and agents.
  With the demo's web-app space shown, the branch is `feature/login`.
- In the LCARS look, with no palette key bound, the narrow status bar's hint still reads "commands" until it goes.
- In the LCARS look, a cut branch or machine never has less than 36px of text, and `main` is never cut.
- In the LCARS look, narrow the work column until the machine, branch and hint are gone.
  Both count items still show whole in a column as wide as the two items plus 16px.
- In the LCARS look, in a narrower work column, the status bar cuts "N need you" at its edge.
  The agent count stays whole.
- In a wide window in the LCARS look, the status bar's items are 26px high, with 1px above and below.
  It has 8px clear at each side and no top line.
- In the LCARS look, the status bar's text is 12px bold Antonio in capitals, machine and branch names too.
- In the LCARS look, the machine is `ansi4`, the branch `ansi5`, the agent count `ansi11`, "N need you" `blocked` and the hint `accent`.
- In a wide window in the LCARS look, the status bar has 18px between items.
  Its first item starts 14px from the status block's edge, 6px inside the pane's left edge.
- In the LCARS look, the machine and branch icons are 14px in their item's color, with 5px between an icon or mark and its text.
- In the LCARS look, with a blocked agent, "1 needs you" is its own item, with the `blocked` mark before its text.
  The mark is the 14px `blocked` tile of the LCARS status marks.
- In the LCARS look, the machine and the branch show their full name in its own case in a tooltip, whole names too.
- In the LCARS look, VoiceOver reads the status bar's "Machine: <name>", "Branch: <name>" and "<key> commands, command palette".
  With no key bound, the last one is "commands, command palette".
  It reads the `blocked` mark as an image named "blocked".
  It reads the agent count and any "N need you" as their text.
- In the LCARS look, VoiceOver reads the status bar's palette hint as a button.
- In the LCARS look, after a click on an empty part of the status bar, typing goes to the focused pane.
- In the LCARS look, after `pane.go` moves onto the status bar, typing goes to the focused pane.
- In the LCARS look, after a click on the status bar's palette hint, the command palette keeps the keyboard.
- In the LCARS look, a click up to 11px above, below or beside the center of a tab's close icon closes the tab.
- In the LCARS look, with more tabs than fit, one 2px `background` line stays before + while the tabs scroll.
- In the LCARS look, + shows the tooltip "New tab", and a tab's close button "Close tab".
  VoiceOver reads the same names for the two buttons.
- In the LCARS look, the top bar has 8px at each side, 6px between bars and buttons, and a 30px wide + segment.
  The left inset at the macOS window buttons is the exception.
- In the LCARS look, with no home tab, at least 13px of `ansi11`, with the round end, follows +,
  also with more tabs than fit.
- In the LCARS look, in a pinned space, at least 13px of `ansi11` is between + and the home tab's line,
  also with more tabs than fit.
  The round end follows the home tab.
- In the LCARS look, a pinned space's home tab is at the right end of the tabs' bar, after + and the empty `ansi11`.
- In the LCARS look, the Files, Changes and window buttons that show are right of the home tab.
- In the LCARS look, the home tab is inside the tabs' `ansi11` bar, between a 2px `background` line and the round end.
- In the LCARS look, with more tabs than fit, the other tabs scroll and the home tab stays fixed.
- In the LCARS look, a tab dropped on the home tab lands just before it in tab order.
- In the LCARS look, a tab over the home tab shows the drop line before +, or none if it would not move.
- In the LCARS look, with more tabs than fit, a drag over the home tab scrolls to the end and shows the drop line.
  This is for a dragged tab that would move.
- In the LCARS look, a release on the home tab's line acts as one on the home tab.
- In the LCARS look, a release on the round end after the home tab moves no tab.
- In the LCARS look, the home tab takes a click, right-click and double-click as other tabs do.
- In the LCARS look, the home tab shows its status mark, and its close button when shown, as other tabs do.
- In the LCARS look, a space with only the home tab shows it at the far right.
- With the inactive spaces filter on, a pinned space that has only its home tab leaves the list, and the count includes it.
  This holds while another space is shown.
- With the filter on, a space with one terminal at an idle shell prompt stays in the list.
- With the filter on, the shown space stays when its last terminal closes, and hides when another space is selected.
- With the filter on and "Other spaces" folded, the count includes its inactive spaces.
- With the filter on, `cmd-alt-]` still reaches a hidden space, which then shows in the list.
- After a restart the filter is as it was, and "Defaults" in the Settings dialog does not change it.
- With the filter on and every "Other spaces" space inactive and not shown, there is no "Other spaces" header.
- With the filter on and one hidden space, the last item in the list reads "1 hidden space".
- With the filter on, a space under the pointer that becomes inactive, and is not shown, hides at once.
- In demo mode, the filter hides the demo's `docs` space.
- The filter off shows an outlined funnel, and on shows a solid funnel in a filled square.
- The toggle's tooltip reads "Hide inactive spaces", and "Show inactive spaces" while the filter is on.
- With a terminal focused, a click on the filter toggle leaves typing in that terminal.
- With a terminal focused, after a press dragged off the filter toggle, `t` and `a` open nothing, and Escape leaves typing in that terminal.
- A click on the toggle leaves + at its place, in both looks.
- On a 76px rail, in both looks, the funnel and + show in one line with no "Spaces" title.
- On a 76px rail with the sort paused, the clock, the funnel and + all show whole.
- Under 68px, there is no toggle, and the filter and its count still apply.
- On a rail with 3 hidden spaces, the list ends in "+3", and its tooltip reads "3 hidden spaces".
- At 226px and wider, the LCARS row has a 17px title and 26px buttons; from 160 to 225px it is compact.
- At 160px with the sort paused, every button of the "Spaces" row shows whole, in both looks.
- The palette command "Show or hide inactive spaces" turns the filter on, and a second run turns it off.
- With the filter on, a space on another machine that is loading or unreachable stays in the list, and is not counted.
- In each look, a click on the top bar's right sidebar button hides the `sidebar-right` column, and a second click shows it. **Not built**
- The palette command "Show or hide the right sidebar" hides the column, and a second run shows it. **Not built**
- With the right sidebar hidden by the button or the command, it stays hidden when the column's last panel goes and comes back. **Not built**
- In a layout with no `sidebar-right` column, the button and the command change nothing. **Not built**
- A right sidebar that another mod narrowed to a rail is still a rail after a hide and a show. **Not built**
- In both looks, the right sidebar button is right of Files and Changes and left of any window buttons. **Not built**
- The right sidebar button's icon has a solid right part while the column shows, and an outline only while it is hidden. **Not built**
- The button's tooltip reads "Hide right sidebar" while the column shows, and "Show right sidebar" while it is hidden. **Not built**
- In a layout with no `sidebar-right` column, the button is disabled and its tooltip reads "This layout has no right sidebar". **Not built**
- With a column that another mod narrowed to a rail, the button's icon reads as shown. **Not built**
- A `layout.hide {id: "sidebar-right"}` from outside the mod turns the button to "hidden" within 400ms. **Not built**
- With a terminal focused, a click on the right sidebar button leaves typing in that terminal. **Not built**
- With the right sidebar's tab strip holding the keyboard, a hide by the palette command leaves typing in the focused pane. **Not built**
- With a Files or Changes view holding the keyboard, a hide by the palette command leaves typing in the focused pane. **Not built**
- A screen reader gets a toggle button named "Show right sidebar", pressed while the column shows and not pressed while it is hidden. **Not built**
- With many tabs in a narrow bar, the right sidebar button keeps its size. **Not built**
