// The text rules of tab names and pane titles, with no Herdr or gpui imports.

// Leading status glyphs: all but letters, digits and opening brackets.
const GLYPHS = /^[^\p{L}\p{N}\p{Ps}\p{Pi}]+/u;
// The same, up to where a path starts: "~", "/", "./" or "../".
const GLYPHS_BEFORE_PATH = /^(?:(?!~|\.{0,2}\/)[^\p{L}\p{N}\p{Ps}\p{Pi}])+/u;
const unmarked = (text, glyphs) => (text ?? "").replace(glyphs, "").replace(/^\[ [!.] \] /, "").trim();

export const clean = (text) => unmarked(text, GLYPHS);

// A title that is a path, brackets before it included, without its status glyphs, else null.
export function pathOf(title) {
  const rest = unmarked(title, GLYPHS_BEFORE_PATH);
  return /^[\p{Ps}\p{Pi}]*(~|\.{0,2}\/|[A-Za-z]:\\)/u.test(rest) ? rest : null;
}

// A terminal's title for its pane header: a path keeps its start, such as "~" or "./",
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
