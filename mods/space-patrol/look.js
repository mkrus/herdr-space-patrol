// Which look the shown layout asks for: a Space Patrol block with `props.look`
// marks the LCARS look, so a copy of the layout has it too.

import { layout, openOverlay } from "herdr";
import { MOD } from "./store.js";

const marked = (node) => Boolean(node) &&
  ((node.content?.mod === MOD && node.content.props?.look === "lcars") || (node.children ?? []).some(marked));

export const lcars = () => marked(layout());

// Space Patrol's own menus and dialogs. In LCARS they draw their own frame,
// which is 24px taller than Herdr's popup padding.
export const openOwn = (spec) => openOverlay(lcars()
  ? { ...spec, frame: "none", ...(spec.height ? { height: spec.height + 24 } : {}) }
  : spec);

// An inactive card's color comes from its space's id, so a sort does not change it.
const CARD_COLORS = ["ansi4", "ansi5", "ansi6", "ansi11"];
export const cardColor = (t, s) =>
  (s.active ? t.accent : t[CARD_COLORS[[...s.id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % CARD_COLORS.length]]);
