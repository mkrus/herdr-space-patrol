// The LCARS window frame: the arms across the top and bottom, and the profile
// column. Each is a block of the layout, with `props.part`, as are the top bar (bar.js)
// and the status bar (statusBar.js).

import { div, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { spaces, layout, checking, window } from "herdr";
import { data } from "./store.js";
import { LIVE, demoChanged } from "./agents.js";
import { find, onRail } from "./panels.js";
import { switchProfile, swipe, openProfileMenu, profileCounts } from "./profiles.js";
import { initBar, barView } from "./bar.js";
import { statusView } from "./statusBar.js";
import { focusTarget, returnFocus } from "./focus.js";
import { label } from "./lcars.js";

// The column's blocks are plain while the shown sidebar is a rail.
const plain = () => onRail() && !find(layout(), "sidebar")?.hidden;
const fullscreen = () => Boolean(window()?.fullscreen);

export function initPart(view, part, cx) {
  view.role = "part";
  view.part = part;
  if (part === "status") view.widths = new Map(); // "bar" and each text -> { width }
  if (checking()) return;
  returnFocus(cx, focusTarget);
  // Entering or leaving full screen redraws nothing by itself.
  if (part === "top" || part === "bottom") cx.timer.every(400, (cx) => { if (fullscreen() !== view.full) cx.notify(); });
  if (!["column", "tabs", "status"].includes(part)) return;
  cx.spawn(async (cx) => {
    for (;;) {
      await demoChanged();
      cx.notify();
    }
  });
  if (part === "tabs") return initBar(view, cx);
  if (part === "column") cx.timer.every(400, (cx) => { if (plain() !== view.plain) cx.notify(); });
}

const PARTS = { top, bottom, column, tabs: barView, status: statusView };
export const partView = (view, t) => PARTS[view.part]?.(view, t) ?? div();

// A window rounds its own corners, so the arms run square into them.
// A full screen has square corners: there the arms draw their own.
// GPUI limits a corner radius to half the shorter side, so each inner corner is cut from a taller shape.
const elbow = (h) => div().absolute().left(0).w(150).h(h).overflow_hidden();
const bar = (h) => h_flex().absolute().left(154).right(0).h(h).gap(4);
const seg = (color) => div().h_full().flex_none().bg(color);

function top(view, t) {
  const full = view.full = fullscreen();
  return div().relative().size_full().bg(t.background)
    .child(elbow(29).top(0)
      .child(div().size_full().bg(t.accent).when(full, (el) => el.rounded_tl(14)))
      .child(div().absolute().left(72).top(21).w(78).h(40).bg(t.background).rounded_tl(8)))
    .child(bar(21).top(0).items_start()
      .child(seg(t.accent).w("34%"))
      .child(seg(t.ansi5).w(110))
      .child(div().h_full().flex_1().bg(t.ansi11))
      .child(title(t))
      .child(seg(t.ansi6).w(60).when(full, (el) => el.rounded_r(10))));
}

// The logo and name, in a black gap of the top arm.
// Antonio's capitals are 0.86 of the size: 24 fills the arm's 21px, moved up by the space over them.
function title(t) {
  return h_flex().h(21).flex_none().px(6).gap(7).items_start().bg(t.background).text_color(t.accent)
    .child(image("frame/welcome/herdr.png").size(21).rounded(5))
    .child(label("Herdr", 24).line_height(1).relative().top(-3.5));
}

function bottom(view, t) {
  const full = view.full = fullscreen();
  return div().relative().size_full().bg(t.background)
    .child(elbow(18).bottom(0)
      .child(div().size_full().bg(t.ansi4).when(full, (el) => el.rounded_bl(9)))
      .child(div().absolute().left(72).bottom(12).w(78).h(28).bg(t.background).rounded_bl(6)))
    .child(bar(12).bottom(0)
      .child(seg(t.ansi4).w(120))
      .child(div().h_full().flex_1().bg(t.ansi12))
      .child(seg(t.ansi9).w(110))
      .child(seg(t.accent).w(60).when(full, (el) => el.rounded_r(6))));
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
    .child(block(t.accent, 20))
    .children(profiles)
    .child(div().flex_1().min_h(0).bg(t.ansi5))
    .child(more)
    .child(block(t.ansi4, 20));
}
