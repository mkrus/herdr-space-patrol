// Marks, icons and names that both looks draw.

import { div, svg, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { lcars } from "./look.js";
import { isAgent } from "./kinds.js";

export const icon = (name, size = 12) => svg(`mods/workspace-chrome/${name}.svg`).size(size).flex_none();

export const WORDS = { working: "Working", blocked: "Needs you", done: "Done", idle: "Idle" };

// "#rrggbb" darkened to `f` of its brightness; anything else as it is.
function shade(hex, f) {
  const m = /^#([0-9a-f]{6})/i.exec(hex ?? "");
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return "#" + [16, 8, 0].map((s) => Math.round(((n >> s) & 255) * f).toString(16).padStart(2, "0")).join("");
}

// Status as a shape, never only a color.
export function mark(t, status, key) {
  const box = h_flex().id(`mark-${key}`).w(14).flex_none().items_center().justify_center();
  if (status === "working") return box.tooltip(WORDS.working).child(icon("spinner", 12).text_color(t.working).spin(900));
  if (status === "blocked") {
    const [fill, ink] = lcars() ? [t.blocked, t.accent_foreground] : [shade(t.blocked, 0.72), "#ffffff"];
    return box.tooltip(WORDS.blocked).child(div().size(14).rounded(4).bg(fill)
      .text_size(10).font_bold().text_color(ink).flex().items_center().justify_center().child("!"));
  }
  if (status === "done") return box.tooltip(WORDS.done).child(icon("check", 12).text_color(t.done));
  if (status === "idle") return box.tooltip(WORDS.idle).child(div().size(7).rounded(4).border(1.5).border_color(t.idle ?? t.dim));
  return box;
}

export function programIcon(t, p, size = 14) {
  if (!p?.icon) return icon("terminal", size).text_color(t.muted);
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(t.foreground) : image(p.icon).w(size).h(size).flex_none();
}

// A tab's name as Herdr's tab bar shows it (from the shipped tabs mod): a name
// the person gave, else its lead pane's live agent title, else its program.
export const clean = (text) => (text ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}]+/u, "").replace(/^\[ [!.] \] /, "").trim();
export const leadPane = (mine) => mine.find(isAgent) ?? mine[0];
export function tabLabel(tab, lead, own = null) {
  const prog = lead?.program?.name;
  const base = tab.named ? tab.name : prog ?? "Terminal";
  if (!isAgent(lead)) return base;
  if (own && (tab.name === prog || !tab.named)) return own;
  const live = clean(lead.title);
  const path = /^[~/]|^[A-Za-z]:\\/.test((lead.title ?? "").replace(/^[^\p{L}\p{N}~/]+/u, ""));
  const telling = live && live !== lead.terminal && live !== prog && !path && !live.includes("@") && live.toLowerCase() !== lead.program.key;
  return (tab.name === prog || !tab.named) && telling ? live : base;
}
