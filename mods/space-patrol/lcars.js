// The LCARS look's shapes and type. Colors are theme() names; main.js adds the handlers.

import { div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";

export const label = (text, size) =>
  div().font_family("Antonio").font_bold().text_size(size).child(String(text).toUpperCase());

// The keyboard outline on a header: two rings with no id, so the pointer goes through.
function rings(t, round) {
  return [[0, t.foreground], [2, t.background]].map(([inset, color]) =>
    round(div().absolute().top(inset).left(inset).right(inset).bottom(inset).border_2().border_color(color), inset));
}

// GPUI limits a corner radius to half the shorter side, so a thin part is cut from a bigger shape.
const cutFrom = (box, shape) => box.relative().overflow_hidden().child(shape.absolute().right(0).bottom(0));

// A card's header: the top of an elbow, or a pill when folded.
// The active card has a detached end cap.
// `rows` are passed in, since an element takes no more children once it has a parent.
export function cardHead(t, { id, color, folded, active, outlined, rows }) {
  const round = (el, inset = 0) => {
    if (folded) return active ? el.rounded_l(15 - inset).rounded_r(Math.max(0, 4 - inset)) : el.rounded(15 - inset);
    return el.rounded_tl(18 - inset).rounded_tr(Math.max(0, (active ? 4 : 13) - inset));
  };
  // The ring goes on last, over the rows.
  const content = round(v_flex().relative().flex_1().min_w(0).overflow_hidden().bg(color).pl(4))
    .children([...rows.filter(Boolean), ...(outlined ? rings(t, round) : [])]);
  return h_flex().id(`head-${id}`).items_stretch().gap(4)
    .child(content)
    .when(active, (el) => el.child(cutFrom(div().w(12).flex_none(), div().top(0).w(24).bg(color)
      .when(folded, (cap) => cap.rounded_r(12)).when(!folded, (cap) => cap.rounded_tr(12)))));
}

// An open card's rows on the background, inside the elbow's spine and short foot.
export function cardBody(t, { color, active, rows }) {
  return v_flex()
    .child(h_flex().items_stretch().bg(color)
      .child(div().w(active ? 10 : 5).flex_none())
      .child(v_flex().flex_1().min_w(0).pl(3).py(3).rounded_l(12).overflow_hidden().bg(t.background).children(rows)))
    .child(cutFrom(div().h(6).mr(40), div().left(0).h(12).bg(color).rounded_bl(6).rounded_br(1)));
}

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

// The black disc under a folded card's status mark.
export const disc = (t, mark) => h_flex().w(20).h(18).flex_none().items_center().justify_center().rounded(9).bg(t.background).child(mark);
