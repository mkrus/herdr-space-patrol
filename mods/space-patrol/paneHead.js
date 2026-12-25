// An LCARS pane's header, in place of Herdr's `pane` mod. While a pane has the keyboard, Herdr's
// frame border has its color, so the two read as one frame with a thick top.
// Props from Herdr: { pane, terminal }.

import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { panes, props, run, checking } from "herdr";
import { mark, programIcon } from "./ui.js";
import { disc, label } from "./lcars.js";
import { readPaneIcons, modInfos, paneProgram } from "./panels.js";
import { shortPath } from "./launch.js";
import { returnFocus } from "./frame.js";
import { paneTitle } from "./title.js";

export function initPaneHead(view, cx) {
  view.role = "paneHead";
  view.hovered = false;
  if (checking()) return;
  readPaneIcons(cx);
  // The mod is focusable, so a click on a header may give it the keyboard.
  returnFocus(cx, () => ({ pane: props().pane }));
}

// All in the ink, so an SVG icon is tinted also where Herdr draws it in its own colors.
function programArt(t, pane) {
  const art = paneProgram(pane), ink = t.accent_foreground;
  return programIcon({ ...t, foreground: ink, muted: ink }, art && { ...art, tint: art.icon?.endsWith(".svg") });
}

function button(t, pane, art, tip, command, args = {}) {
  return h_flex().id(`ph-${art}-${pane}`).size(24).flex_none().items_center().justify_center().rounded(5)
    .role("button").accessibility_label(tip).tooltip(tip)
    .hover((s) => s.bg(t.accent_foreground + "2e"))
    .on_click((_e, cx) => { cx.stop_propagation(); run(command, { ...args, pane }); })
    .child(svg(`mods/pane/${art}.svg`).size(14).text_color(t.accent_foreground));
}

export function paneHeadView(view, t) {
  const p = panes().find((x) => x.pane === props().pane);
  if (!p) return div();
  const pane = p.pane;
  const folder = shortPath(p.cwd);
  const status = ["working", "blocked", "done"].includes(p.status)
    ? disc(t, mark(t, p.status, `head-${pane}`)).id(`ph-status-${pane}`).role("image").accessibility_label(p.status).h(20).rounded(10)
    : null;
  const icon = div().id(`ph-icon-${pane}`).flex_none().child(programArt(t, p));
  if (folder) icon.tooltip(folder);
  // Top radius 6: the border paints over the header, and 8 or 10 leaves a dark arc there.
  return h_flex().id(`pane-head-${pane}`).size_full().px(10).gap(8).items_center().overflow_hidden()
    .bg(p.focused ? t.accent : t.ansi5).text_color(t.accent_foreground).rounded_tl(6).rounded_tr(6)
    .on_hover((hovered, cx) => { view.hovered = hovered; cx.notify(); })
    .on_click(() => run("pane.focus", { pane }))
    .child(icon)
    .child(h_flex().w(20).flex_none().justify_center().children(status ? [status] : []))
    .when(view.hovered, (el) => el.child(h_flex().flex_none().gap(2)
      .child(button(t, pane, "split-right", "Split right", "pane.split", { direction: "right" }))
      .child(button(t, pane, "split-down", "Split down", "pane.split", { direction: "down" }))
      .child(button(t, pane, p.zoomed ? "unzoom" : "zoom", p.zoomed ? "Unzoom" : "Zoom", "pane.zoom"))
      .child(button(t, pane, "close", "Close", "pane.close"))))
    .child(div().flex_1().min_w(0).overflow_hidden().whitespace_nowrap().text_ellipsis_start().text_size(12.5).child(folder))
    // The padding below keeps the accents of the capitals inside the header.
    .child(label(paneTitle(p, modInfos.get(p.mod)), 20).min_w(0).pb(4).truncate());
}
