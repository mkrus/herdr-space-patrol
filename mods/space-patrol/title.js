// An LCARS pane header's title and narrow cuts, with no Herdr or gpui imports.

// Status glyphs: a run of signs that a space follows, so ".zshrc" and "#123" keep theirs.
const GLYPHS = /^(?:[^\p{L}\p{N}\p{Ps}\p{Pi}\s]+\s+)+/u;
// A title of spinner or asterisk glyphs only, with no space to follow them.
const SPINNER_ONLY = /^[\s*·∗✢-❋⠀-⣿\uFE0E\uFE0F]+$/u;

// The terminal's own address is no title.
function terminalTitle({ title, terminal }) {
  const text = (title ?? "").replace(GLYPHS, "").replace(/^\[ [!.] \] /, "").replace(SPINNER_ONLY, "").trim();
  return text === terminal || text === terminal?.split("/").pop() ? "" : text;
}

// `mod` is the mod.json reading of a mod pane, undefined until it arrives.
// Herdr's own title for such a pane is the mod's folder name.
export function paneTitle(pane, mod) {
  if (pane.name) return pane.name;
  if (pane.mod) return mod ? mod.title ?? pane.title : "";
  return terminalTitle(pane) || pane.program?.name || "SHELL";
}

// Which parts show, by the header's width and the folder box's width, both at zoom 1.
// A width not measured yet cuts nothing.
export function headCuts(width = Infinity, folderBox = Infinity, hovered = false) {
  // `end` is the right edge of the buttons, after the padding, the icon and the mark.
  // Each part has an 8px gap after it.
  // Icon 14 + 8 = 22, mark 20 + 8 = 28, buttons 4×24 + 3×2 + 8 = 110, as paneHead.js draws them.
  const buttons = hovered ? 110 : 0, end = 10 + 22 + 28 + buttons - 8;
  const icon = !hovered || width >= end;
  const mark = !hovered || width >= end - 22;
  const left = 10 + (icon ? 22 : 0) + (mark ? 28 : 0) + buttons;
  // The title's room leaves out the gap before it and the 10px after it.
  return { icon, mark, folder: folderBox >= 56, title: width - left - 18 >= 40 };
}
