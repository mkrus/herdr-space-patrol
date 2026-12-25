// An LCARS pane header's title, with no Herdr or gpui imports.

// Status glyphs: a run of signs that a space follows, so ".zshrc" and "#123" keep theirs.
const GLYPHS = /^(?:[^\p{L}\p{N}\p{Ps}\p{Pi}\s]+\s+)+/u;

// The terminal's own address is no title.
function terminalTitle({ title, terminal }) {
  const text = (title ?? "").replace(GLYPHS, "").replace(/^\[ [!.] \] /, "").trim();
  return text === terminal || text === terminal?.split("/").pop() ? "" : text;
}

// `mod` is the mod.json reading of a mod pane, undefined until it arrives.
// Herdr's own title for such a pane is the mod's folder name.
export function paneTitle(pane, mod) {
  if (pane.name) return pane.name;
  if (pane.mod) return mod ? mod.title ?? pane.title : "";
  return terminalTitle(pane) || pane.program?.name || "SHELL";
}
