// Which look the shown layout asks for: a Space Patrol block with `props.look`
// marks the LCARS look, so a copy of the layout has it too.

import { layout, layouts, openOverlay, shared, setShared } from "herdr";
import { MOD } from "./store.js";

const marked = (node) => Boolean(node) &&
  ((node.content?.mod === MOD && node.content.props?.look === "lcars") || (node.children ?? []).some(marked));

export const lcars = () => marked(layout());

export const LCARS_LAYOUT = "space-patrol-lcars";
// One object for the standard layout's name, what layout.set takes away and puts back
// ({ panels: { layoutName: node }, buttons: [...] | null }),
// the empty right sidebar's memory ({ right: { layoutName: { hid, empty } } }),
// and the layouts whose status block is checked ({ status: { layoutName: true } }).
export const KEPT = "space-patrol.layout";
// shared("layout") changes up to a second after layout() does.
export const SETTLED_MS = 2000;

export const keepStandard = (name) => {
  const kept = shared(KEPT) ?? {};
  if (name && kept.standard !== name) setShared(KEPT, { ...kept, standard: name });
};

// The layout that "Standard" goes back to.
export function standardLayout() {
  const all = layouts();
  return [shared(KEPT)?.standard, "space-patrol", "main"].find((name) => name && all.includes(name));
}

// On a view's tick: keeps the shown layout's name once it has had the standard look for a while.
export function noteStandard(view) {
  const name = shared("layout");
  if (!name || !layout() || lcars()) view.standardSeen = null;
  else if (view.standardSeen?.name !== name) view.standardSeen = { name, at: Date.now() };
  else if (Date.now() - view.standardSeen.at >= SETTLED_MS) keepStandard(name);
}

// Space Patrol's own menus and dialogs. In LCARS they draw their own frame,
// which is 24px taller than Herdr's popup padding.
export const openOwn = (spec) => openOverlay(lcars()
  ? { ...spec, frame: "none", ...(spec.height ? { height: spec.height + 24 } : {}) }
  : spec);

export const cardColor = (t, s) => (s.active ? t.accent : t.ansi5);
