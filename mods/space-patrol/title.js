// The text rules of tab names and pane titles, with no Herdr or gpui imports.

// Drops leading status glyphs: all but letters, digits, opening brackets and `keep`.
const unmarked = (text, keep) => (text ?? "")
  .replace(new RegExp(`^[^\\p{L}\\p{N}\\p{Ps}\\p{Pi}${keep}]+`, "u"), "")
  .replace(/^\[ [!.] \] /, "").trim();

export const clean = (text) => unmarked(text, "");

// A title that is a path, brackets before it included, without its status glyphs, else null.
export function pathOf(title) {
  const rest = unmarked(title, "~/");
  return /^[\p{Ps}\p{Pi}]*([~/]|[A-Za-z]:\\)/u.test(rest) ? rest : null;
}

// A terminal's title for its pane header: a path keeps its "~" or "/",
// and the terminal's own address is no title.
function terminalTitle({ title, terminal }) {
  const text = pathOf(title) ?? clean(title);
  return text === terminal || text === terminal?.split("/").pop() ? "" : text;
}

// `mod` is the mod.json reading of a mod pane, undefined until it arrives.
// Herdr's own title for such a pane is the mod's folder name.
export function paneTitle(pane, mod) {
  if (pane.name) return pane.name;
  if (pane.mod) return mod ? mod.title ?? pane.title : "";
  return terminalTitle(pane) || pane.program?.name || "SHELL";
}
