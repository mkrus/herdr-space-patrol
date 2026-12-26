// The LCARS look's shapes and type. Colors are theme() names; main.js adds the handlers.

import { div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";

export const label = (text, size) =>
  div().font_family("Antonio").font_bold().text_size(size).child(String(text).toUpperCase());

// The keyboard outline on a title bar: two rings with no id, so the pointer goes through.
// An open bar's ring reaches 4px below it, so the card adds the rings after its body.
// A rail's bar ends square, so their right corners are square there too.
export function rings(t, folded, rail) {
  return [[0, t.foreground], [2, t.background]].map(([inset, color]) => {
    const ring = div().absolute().left(inset).right(inset).top(inset).h((folded ? 24 : 28) - 2 * inset).border_2().border_color(color);
    const round = (folded ? 12 : 14) - inset, end = rail ? 0 : round;
    ring.rounded_tl(round).rounded_tr(end);
    return folded ? ring.rounded_bl(round).rounded_br(end) : ring;
  });
}

// GPUI limits a corner radius to half the shorter side, so a thin part is cut from a bigger shape.
export const cutFrom = (box, shape) => box.relative().overflow_hidden().child(shape.absolute().right(0).bottom(0));

// The 13px round end of a tan segmented bar, cut from `box`.
// `side` is "left" or "right".
export function roundEnd(t, side, box = div()) {
  const shape = div().w(26).h(26).bg(t.ansi11);
  return cutFrom(box.w(13).h(26).flex_none(), side === "left" ? shape.left(0).rounded_l(13) : shape.rounded_r(13));
}

// The 2px line between two segments of a tan bar.
export const separator = (t) => div().w(2).h(26).flex_none().bg(t.background);

// Where a tab dragged over the tan tab at `i` would land.
// `shown` is the shown tab's index.
// The line is accent only where it touches the shown tab.
export function dropLine(t, left, i, shown) {
  const touches = shown >= 0 && (i === shown || i === shown + (left ? 1 : -1));
  const line = div().absolute().top(2).bottom(2).w(4).bg(touches ? t.accent : t.background);
  return left ? line.left(0) : line.right(0);
}

// A card's title bar: `fold` in its left part, `title` in the gap, then `cap` or a rounded end.
// An open card's left part starts the elbow.
// On a rail, `narrow` is the left part's least width, and the bar has no end.
export function cardHead(t, { id, color, folded, active, fold, title, cap, narrow }) {
  const items = title.filter(Boolean);
  if (narrow) {
    // The shape is at least 28px wide, so a narrow part keeps its radius.
    const shape = div().top(0).left(0).min_w(28).bg(color);
    return h_flex().id(`head-${id}`).relative().h(24)
      .child(cutFrom(div().flex_1().min_w(narrow).h(24), folded ? shape.h(24).rounded_l(12) : shape.h(28).rounded_tl(14)))
      .when(items.length > 0, (el) => el.child(h_flex().min_w(0).h(24).pl(2).gap(2).bg(t.background).children(items)))
      // Last, so its 24px area takes the pointer over a narrower part's gap.
      .child(div().absolute().top(0).left(0).child(fold));
  }
  const part = () => div().flex_1().min_w(28).h(24);
  const left = folded ? part().bg(color).rounded_l(12)
    : cutFrom(part(), div().top(0).left(0).h(28).bg(color).rounded_tl(14));
  return h_flex().id(`head-${id}`).relative().h(24)
    .child(left.child(div().absolute().top(0).left(active && !folded ? 4 : 2).child(fold)))
    .child(h_flex().min_w(0).h(24).px(4).gap(5).bg(t.background).children(items))
    .child(cap ?? cutFrom(div().w(14).h(24).flex_none(), div().top(0).w(28).bg(color).rounded_r(12)));
}

// An open card's rows on the background, inside the elbow's spine, then its footer bar.
// The rows' bottom padding is the clear strip above the bar.
export function cardBody(t, { color, active, rows, bar }) {
  return v_flex()
    .child(h_flex().items_stretch().bg(color)
      .child(div().w(active ? 10 : 5).flex_none())
      .child(v_flex().flex_1().min_w(0).pl(3).pt(7).pb(3).rounded_l(8).overflow_hidden().bg(t.background).children(rows)))
    .child(bar);
}

// The footer bar: a left segment with `pin` takes the free width, then the `keys`.
// On a rail, the segment has no pin and can be narrower than its corner.
export const footBar = (color, { id, pin, keys, rail }) => h_flex().id(`bar-${id}`).h(18).gap(3)
  .child(rail
    ? cutFrom(div().flex_1().min_w(0).h(18), div().left(0).min_w(18).h(18).bg(color).rounded_bl(9))
    : h_flex().flex_1().min_w(10).h(18).justify_end().pr(4).bg(color).rounded_bl(9).children(pin ? [pin] : []))
  .children(keys);

// A menu's or dialog's frame: an elbow around `body`.
// `title` fills the top bar: strings are labels, a `{ name }` keeps its case.
export function shell(t, body, title = null) {
  const part = (p) => (typeof p === "string" ? label(p, 17).flex_none() : div().min_w(0).truncate().text_size(14).font_bold().child(p.name));
  return v_flex().w_full().max_h_full().pl(10).pb(8).bg(t.accent).rounded_tl(26).rounded_tr(8).rounded_br(8).rounded_bl(22)
    .child(title
      ? h_flex().h(32).flex_none().px(12).gap(5).items_baseline().pt(3).text_color(t.accent_foreground).children(title.map(part))
      : div().h(14).flex_none())
    .child(body);
}

// A home tab card: an elbow with `title` in its bar, around `rows`.
export function panel(t, { id, title, rows }) {
  return v_flex().id(id).bg(t.ansi5).pl(8).rounded_tl(18).rounded_tr(6).rounded_bl(14)
    .child(title
      ? h_flex().h(24).flex_none().pl(6).items_center().text_color(t.accent_foreground).child(label(title, 15))
      : div().h(8).flex_none())
    .child(v_flex().px(12).pt(8).pb(10).gap(10).rounded_l(12).bg(t.background)
      .border_t_1().border_r_1().border_b_1().border_color(t.border).children(rows));
}

// A home tab's agent card, with a spine in `color`.
// The spine lies under the body, so no color bleeds through the right corners.
export function spineCard(t, { id, color, rows }) {
  return v_flex().id(id).relative()
    .child(div().absolute().top(0).bottom(0).left(0).w(30).rounded_l(14).bg(color))
    .child(v_flex().id(`${id}-body`).relative().ml(8).px(12).py(10).gap(10).rounded_r(14).rounded_l(9).bg(t.surface)
      .border_t_1().border_r_1().border_b_1().border_color(t.border).hover((st) => st.border_color(t.input))
      .children(rows));
}

// A black disc under a status mark on a colored fill.
export const disc = (t, mark) => h_flex().w(20).h(18).flex_none().items_center().justify_center().rounded(9).bg(t.background).child(mark);
