// An LCARS pane's header, in place of Herdr's `pane` mod. While a pane has the keyboard, Herdr's
// frame border has its color, so the two read as one frame with a thick top.
// Props from Herdr: { pane, terminal }.

import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { panes, props, run, settings, checking } from "herdr";
import { mark, programIcon } from "./ui.js";
import { disc, label } from "./lcars.js";
import { readPaneIcons, modInfos, paneProgram } from "./panels.js";
import { shortPath } from "./launch.js";
import { returnFocus } from "./frame.js";
import { paneTitle, headCuts, HEAD } from "./title.js";

export function initPaneHead(view, cx) {
  view.role = "paneHead";
  view.hovered = false;
  view.widths = new Map(); // "head", "folder" and "title" -> measured widths
  if (checking()) return;
  readPaneIcons(cx);
  // The mod is focusable, so a click on a header may give it the keyboard.
  returnFocus(cx, () => ({ pane: props().pane }));
}

// All in the ink, so an SVG icon is tinted also where Herdr draws it in its own colors.
function programArt(t, pane) {
  const art = paneProgram(pane), ink = t.accent_foreground;
  return programIcon({ ...t, foreground: ink, muted: ink }, art && { ...art, tint: art.icon?.endsWith(".svg") }, HEAD.icon);
}

function button(t, pane, art, tip, command, args = {}) {
  return h_flex().id(`ph-${art}-${pane}`).size(HEAD.button).flex_none().items_center().justify_center().rounded(5)
    .role("button").accessibility_label(tip).tooltip(tip)
    .hover((s) => s.bg(t.accent_foreground + "2e"))
    .on_click((_e, cx) => { cx.stop_propagation(); run(command, { ...args, pane }); })
    .child(svg(`mods/pane/${art}.svg`).size(14).text_color(t.accent_foreground));
}

// The title on one line, with a tooltip when it is cut.
// A hidden copy gives its full width.
function headTitle(view, text) {
  const { shown, full } = view.widths.get("title") ?? {};
  // The padding below keeps the accents of the capitals inside the header.
  const title = () => label(text, 20).pb(4);
  return div().id("ph-title").relative().min_w(0).overflow_hidden()
    .when(full > shown + 0.5, (el) => el.tooltip(text))
    .child(title().id("ph-title-shown").truncate().on_size_change(view.keepWidth(view.widths, "title", "shown")))
    .child(title().id("ph-title-full").absolute().top(0).left(0).opacity(0).whitespace_nowrap().on_size_change(view.keepWidth(view.widths, "title", "full")));
}

export function paneHeadView(view, t) {
  const p = panes().find((x) => x.pane === props().pane);
  if (!p) return div();
  const pane = p.pane;
  const folder = shortPath(p.cwd);
  const status = ["working", "blocked", "done"].includes(p.status)
    ? disc(t, mark(t, p.status, `head-${pane}`)).id(`ph-status-${pane}`).role("image").accessibility_label(p.status).h(20).rounded(10)
    : null;
  const zoom = settings().zoom || 1;
  const width = (key) => { const w = view.widths.get(key)?.width; return w === undefined ? w : w / zoom; };
  const cuts = headCuts(width("head"), width("folder"), view.hovered);
  const icon = div().id(`ph-icon-${pane}`).flex_none().child(programArt(t, p));
  if (folder) icon.tooltip(folder);
  // Top radius 6: the border paints over the header, and 8 or 10 leaves a dark arc there.
  return h_flex().id(`pane-head-${pane}`).size_full().px(HEAD.padding).gap(HEAD.gap).items_center().overflow_hidden()
    .bg(p.focused ? t.accent : t.ansi5).text_color(t.accent_foreground).rounded_tl(6).rounded_tr(6)
    .on_hover((hovered, cx) => { view.hovered = hovered; cx.notify(); })
    .on_click(() => run("pane.focus", { pane }))
    .on_size_change(view.keepWidth(view.widths, "head", "width"))
    .when(cuts.icon, (el) => el.child(icon))
    .when(cuts.mark, (el) => el.child(h_flex().w(HEAD.mark).flex_none().justify_center().children(status ? [status] : [])))
    .when(view.hovered, (el) => el.child(h_flex().flex_none().gap(HEAD.buttonGap)
      .child(button(t, pane, "split-right", "Split right", "pane.split", { direction: "right" }))
      .child(button(t, pane, "split-down", "Split down", "pane.split", { direction: "down" }))
      .child(button(t, pane, p.zoomed ? "unzoom" : "zoom", p.zoomed ? "Unzoom" : "Zoom", "pane.zoom"))
      .child(button(t, pane, "close", "Close", "pane.close"))))
    // A box with no text still takes the free width, which keeps the title at the right.
    .child(div().id("ph-folder").flex_1().min_w(0).overflow_hidden().whitespace_nowrap().text_ellipsis_start().text_size(12.5)
      .on_size_change(view.keepWidth(view.widths, "folder", "width"))
      .when(cuts.folder, (el) => el.child(folder)))
    .when(cuts.title, (el) => el.child(headTitle(view, paneTitle(p, modInfos.get(p.mod)))));
}
