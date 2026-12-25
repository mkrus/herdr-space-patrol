// The LCARS window frame: the arms across the top and bottom, and the profile
// column. Each is a block of the layout, with `props.part`, as is the top bar (bar.js).

import { div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { spaces, focused, run, layout, checking, nextCommand } from "herdr";
import { data } from "./store.js";
import { LIVE, demoChanged } from "./agents.js";
import { find, onRail } from "./panels.js";
import { switchProfile, swipe, openProfileMenu, profileCounts } from "./profiles.js";
import { initBar, barView } from "./bar.js";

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

const PARTS = { top: (_view, t) => top(t), bottom: (_view, t) => bottom(t), column, tabs: barView };
export const partView = (view, t) => PARTS[view.part](view, t);

// GPUI limits a corner radius to half the shorter side, so each elbow is cut from taller shapes.
const elbow = (h) => div().absolute().left(0).w(150).h(h).overflow_hidden();
const bar = (h) => h_flex().absolute().left(154).right(0).h(h).items_stretch().gap(4);
const seg = (color) => div().flex_none().bg(color);

function top(t) {
  return div().relative().size_full().bg(t.background)
    .child(elbow(34).top(0)
      .child(div().absolute().left(0).top(0).w(150).h(60).bg(t.accent).rounded_tl(30))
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
      .child(div().absolute().left(0).bottom(0).w(150).h(48).bg(t.ansi4).rounded_bl(24))
      .child(div().absolute().left(72).bottom(12).w(78).h(28).bg(t.background).rounded_bl(14)))
    .child(bar(12).bottom(0)
      .child(seg(t.ansi4).w(120))
      .child(div().flex_1().bg(t.ansi12))
      .child(seg(t.ansi9).w(110))
      .child(seg(t.accent).w(60).rounded_r(6)));
}

const block = (color, h) => div().h(h).flex_none().bg(color);

// One block per profile, then ⋯. In demo mode they show the demo's profiles and do nothing.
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
    return v_flex().id(`profile-${p.id}`).h(66).w(on ? 72 : 62).flex_none().items_center().justify_center().gap(2)
      .bg(on ? t.accent : t.ansi4).text_color(t.accent_foreground).cursor_pointer().hover((s) => s.opacity(0.88))
      .tooltip(on ? p.name : `Switch to ${p.name}`)
      .on_click(() => { if (!LIVE.demo) switchProfile(p.id); })
      .child(div().text_size(15).child(p.icon || "◆"))
      .child(div().max_w(62).truncate().text_size(11.5).font_semibold().child(p.name))
      .child(h_flex().gap(3)
        .when(blocked > 0, (el) => el.child(count(`!${blocked}`, t.blocked)))
        .when(finished > 0, (el) => el.child(count(`✓${finished}`, t.done))));
  };
  const profiles = view.plain ? [block(t.accent, 66), block(t.ansi4, 66), block(t.ansi11, 30)] : [
    // The profiles scroll when they don't fit, and ⋯ stays in view.
    v_flex().id("profiles").min_h(0).gap(4).overflow_y_scroll().children(d.profiles.map(profile)),
    h_flex().id("column-more").h(30).flex_none().items_center().justify_center().bg(t.ansi11)
      .text_color(t.accent_foreground).text_size(13).font_bold().cursor_pointer().hover((s) => s.opacity(0.88))
      .tooltip("Profile menu")
      .on_click(() => { if (!LIVE.demo) openProfileMenu(); })
      .child("⋯"),
  ];
  return v_flex().id("column").size_full().gap(4).bg(t.background)
    .on_scroll_wheel((e) => swipe(e))
    .children(profiles)
    .child(div().flex_1().min_h(0).bg(t.ansi5))
    .child(block(t.ansi9, 60))
    .child(block(t.ansi4, 20));
}
