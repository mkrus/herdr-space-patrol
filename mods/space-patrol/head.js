// An LCARS pane header's title, sizes, buttons and narrow cuts, with no Herdr or gpui imports.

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

// The header's sizes at zoom 1, which paneHead.js draws with.
export const HEAD = { padding: 10, icon: 14, mark: 20, button: 24, buttonGap: 2, gap: 8 };

// The header's buttons, in order. A zoomed pane shows the `zoomed` art and tip.
export const BUTTONS = [
  { art: "split-right", tip: "Split right", command: "pane.split", args: { direction: "right" } },
  { art: "split-down", tip: "Split down", command: "pane.split", args: { direction: "down" } },
  { art: "zoom", tip: "Zoom", command: "pane.zoom", zoomed: { art: "unzoom", tip: "Unzoom" } },
  { art: "close", tip: "Close", command: "pane.close" },
];

// Which parts show, by the header's width and the folder box's width, both at zoom 1.
// A width not measured yet cuts nothing.
export function headCuts(width = Infinity, folderBox = Infinity, hovered = false) {
  const { padding, gap } = HEAD;
  // Each part with the gap after it.
  const iconPart = HEAD.icon + gap, markPart = HEAD.mark + gap;
  const buttons = hovered ? BUTTONS.length * (HEAD.button + HEAD.buttonGap) - HEAD.buttonGap + gap : 0;
  // `end` is the right edge of the buttons, with the icon and the mark before them.
  const end = padding + iconPart + markPart + buttons - gap;
  const icon = !hovered || width >= end;
  const mark = !hovered || width >= end - iconPart;
  const left = padding + (icon ? iconPart : 0) + (mark ? markPart : 0) + buttons;
  // The title's room leaves out the gap before it and the padding after it.
  return { icon, mark, folder: folderBox >= 56, title: width - left - gap - padding >= 40 };
}
