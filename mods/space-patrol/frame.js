// The LCARS window frame: the arms across the top and bottom, the profile
// column, and the sidebar's brand row. Each is a block of the layout, with `props.part`, as is the top bar (bar.js).

import { div, image, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { spaces, focused, run, layout, checking, nextCommand, window, shared, setShared } from "herdr";
import { data } from "./store.js";
import { LIVE, demoChanged } from "./agents.js";
import { find, onRail } from "./panels.js";
import { switchProfile, swipe, openProfileMenu, profileCounts } from "./profiles.js";
import { initBar, barView } from "./bar.js";
import { label } from "./lcars.js";

// The column's blocks are plain while the shown sidebar is a rail.
const plain = () => onRail() && !find(layout(), "sidebar")?.hidden;

export function initPart(view, part, cx) {
  view.role = "part";
  view.part = part;
  if (checking()) return;
  // pane.go can stop on a focusable block of this mod: the keyboard goes back to the pane.
  cx.spawn(async () => {
    for (;;) {
      if (String(await nextCommand()).split(".").pop() !== "focus") continue;
      const f = focused();
      if (f?.pane) run("pane.focus", { pane: f.pane });
      else if (f?.terminal) run("pane.focus", { terminal: f.terminal });
    }
  });
  if (part === "brand") {
    cx.timer.every(400, (cx) => { if (onRail() !== view.rail) cx.notify(); });
    return;
  }
  if (part !== "column" && part !== "tabs") return;
  cx.spawn(async (cx) => {
    for (;;) {
      await demoChanged();
      cx.notify();
    }
  });
  if (part === "tabs") return initBar(view, cx);
  cx.timer.every(400, (cx) => { if (plain() !== view.plain) cx.notify(); });
}

const PARTS = { top: (_view, t) => top(t), bottom: (_view, t) => bottom(t), column, brand, tabs: barView };
export const partView = (view, t) => PARTS[view.part](view, t);

// The elbows' outer corners are square: the window rounds them.
// GPUI limits a corner radius to half the shorter side, so each inner corner is cut from a taller shape.
const elbow = (h) => div().absolute().left(0).w(150).h(h).overflow_hidden();
const bar = (h) => h_flex().absolute().left(154).right(0).h(h).items_stretch().gap(4);
const seg = (color) => div().flex_none().bg(color);

function top(t) {
  return div().relative().size_full().bg(t.background)
    .child(elbow(34).top(0)
      .child(div().size_full().bg(t.accent))
      .child(div().absolute().left(72).top(14).w(78).h(40).bg(t.background).rounded_tl(20)))
    .child(bar(14).top(0)
      .child(seg(t.accent).w("34%"))
      .child(seg(t.ansi5).w(110))
      .child(div().flex_1().bg(t.ansi11))
      .child(seg(t.ansi6).w(60).rounded_r(7)));
}

function bottom(t) {
  return div().relative().size_full().bg(t.background)
    .child(elbow(26).bottom(0)
      .child(div().size_full().bg(t.ansi4))
      .child(div().absolute().left(72).bottom(12).w(78).h(28).bg(t.background).rounded_bl(14)))
    .child(bar(12).bottom(0)
      .child(seg(t.ansi4).w(120))
      .child(div().flex_1().bg(t.ansi12))
      .child(seg(t.ansi9).w(110))
      .child(seg(t.accent).w(60).rounded_r(6)));
}

// To the rail and back, as Herdr's own brand row does it.
function toggleSidebar() {
  if (!onRail()) setShared("sidebar.width", find(layout(), "sidebar")?.size?.px);
  // Mods edited before the rail went by width still read the flag.
  setShared("sidebar.collapsed", !onRail());
  run("layout.resize", { id: "sidebar", px: onRail() ? (shared("sidebar.width") ?? 268) : window()?.platform === "macos" ? 76 : 44 });
}

// Herdr's brand row without its room for the macOS window buttons, which this layout has in the corner.
function brand(view, t) {
  view.rail = onRail();
  const button = (id, art, tip, action) => div().id(id).size(26).flex_none().flex().items_center().justify_center().rounded(6)
    .text_color(t.muted).hover((s) => s.bg(t.hover).text_color(t.foreground)).tooltip(tip)
    .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(action)
    .child(svg(`mods/workspace-chrome/${art}.svg`).size(15));
  return h_flex().size_full().bg(t.chrome).gap(4).items_center().text_size(13.5)
    .when(view.rail, (el) => el.justify_center())
    .when(!view.rail, (el) => el.pl(14).pr(10)
      .child(h_flex().flex_1().gap(8).items_center().child(image("frame/welcome/herdr.png").size(20).rounded(5))
        .child(div().font_semibold().text_color(t.foreground).child("Herdr")))
      .child(button("search", "search", "Search", () => run("mod.open", { name: "picker" }))))
    .child(button("sidebar-toggle", "sidebar", "Toggle sidebar", toggleSidebar));
}

const block = (color, h) => div().h(h).flex_none().bg(color);

// One block per profile, and ⋯ in the colored block at the foot. In demo mode they show the demo's profiles and do nothing.
function column(view, t) {
  view.plain = plain();
  const demo = LIVE.demo;
  const d = demo ? demo.data() : data();
  const sp = demo ? demo.spaces() : spaces();
  const count = (text, color) => h_flex().h(15).flex_none().px(4).items_center().rounded(8).bg(t.chrome).text_color(color)
    .text_size(10.5).font_bold().child(text);
  const profile = (p) => {
    const on = p.id === d.active;
    const { blocked, finished } = profileCounts(p, sp, d);
    return v_flex().id(`profile-${p.id}`).h(40).w_full().flex_none().items_center().justify_center().gap(2)
      .bg(on ? t.background : t.ansi4).text_color(on ? t.accent : t.accent_foreground).cursor_pointer().hover((s) => s.opacity(0.88))
      .tooltip(on ? p.name : `Switch to ${p.name}`)
      .on_click(() => { if (!LIVE.demo) switchProfile(p.id); })
      .child(label(p.name, 17).line_height(1.2).max_w(66).truncate())
      .child(h_flex().gap(3)
        .when(blocked > 0, (el) => el.child(count(`!${blocked}`, t.blocked)))
        .when(finished > 0, (el) => el.child(count(`✓${finished}`, t.done))));
  };
  // The profiles scroll when they don't fit.
  const profiles = view.plain ? [block(t.accent, 40), block(t.ansi4, 40)] : [
    v_flex().id("profiles").min_h(0).gap(4).overflow_y_scroll().children(d.profiles.map(profile)),
  ];
  const more = view.plain ? block(t.ansi9, 60) : h_flex().id("column-more").h(60).flex_none().items_center().justify_center()
    .bg(t.ansi9).text_color(t.accent_foreground).text_size(20).font_bold().cursor_pointer().hover((s) => s.opacity(0.88))
    .tooltip("Profile menu")
    .on_click(() => { if (!LIVE.demo) openProfileMenu(); })
    .child("⋯");
  return v_flex().id("column").size_full().gap(4).bg(t.background)
    .on_scroll_wheel((e) => swipe(e))
    // The top elbow runs on into the column.
    .child(block(t.accent, 8))
    .children(profiles)
    .child(div().flex_1().min_h(0).bg(t.ansi5))
    .child(more)
    .child(block(t.ansi4, 20));
}
