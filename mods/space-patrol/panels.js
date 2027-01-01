// The right sidebar (the column `sidebar-right`): its panels stacked, or in tabs
// with this mod as the strip, and Herdr's Files and Changes panels among the tabs
// if wanted. The sidebar copy rearranges the shown layout with layout.set,
// and hides the column while it has no panels.

import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { layout, panes, run, shared, setShared, settings, readTextFile, appHome } from "herdr";
import { MOD } from "./store.js";
import { lcars, KEPT, SETTLED_MS } from "./look.js";
import { label as caps, roundEnd, separator, dropLine } from "./lcars.js";
import { focusTarget, focusPane } from "./focus.js";

export const RIGHT = "sidebar-right";
export const STACK = "sidebar-right-tabs";
const PANEL = "panel", BODY = "panel-body";
// How many ticks to wait for layout() to show our hide or show.
const ASK_TICKS = 5;

const TITLES = { "github-prs": "Pull requests", "herdr-stats": "System", files: "Files", changes: "Changes" };
const ICONS = {
  "github-prs": "mods/github-prs/pr.svg", "herdr-stats": "mods/herdr-stats/activity.svg",
  files: "mods/files/file.svg", changes: "mods/changes/changes.svg",
};

// Icons that mods name in their own mod.json ("icon", relative to the mod's folder), and their
// titles, once read. Copies share this module, so each mod.json is read once.
export const modInfos = new Map();
const reads = new Map();

async function readInfo(mod) {
  let json = null;
  try { json = JSON.parse((await readTextFile(`${appHome()}/mods/${mod}/mod.json`)) ?? "null"); } catch {}
  const text = (v) => (typeof v === "string" && v ? v : null);
  const icon = text(json?.icon);
  modInfos.set(mod, { icon: icon && `mods/${mod}/${icon}`, title: text(json?.title) });
}

const modInfo = (mod) => reads.get(mod) ?? reads.set(mod, readInfo(mod)).get(mod);

// Reads the mod.json of the mods that sit in panes, and redraws each caller when one arrives.
export function readPaneIcons(cx) {
  for (const { mod } of panes()) {
    if (!mod || modInfos.has(mod)) continue;
    cx.spawn(async (cx) => { await modInfo(mod); cx.notify(); });
  }
}

// What a pane's icon shows: its program, or the icon that its mod names.
export const paneProgram = (pane) =>
  pane?.program ?? (modInfos.get(pane?.mod)?.icon ? { icon: modInfos.get(pane.mod).icon, tint: true } : null);

// Reads the mod.json of each tab's mod that ICONS lacks, and returns their icons.
// A view compares them with its last ones: another copy may have read them first.
export async function readIcons(stackId) {
  const mods = (find(layout(), stackId)?.children ?? []).map((c) => c.content?.mod)
    .filter((m) => typeof m === "string" && !ICONS[m]);
  await Promise.all(mods.map(modInfo));
  return JSON.stringify(mods.map((m) => modInfos.get(m)?.icon));
}

export function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

export const sidebarWidth = () => find(layout(), "sidebar")?.size?.px ?? Infinity;

// The sidebar's rail goes by its width: a drag of its edge narrows it too.
// Tier 2 is the full sidebar, 1 a rail from 68px, and 0 a narrower rail.
export const widthTier = () => {
  const px = sidebarWidth();
  return px >= 160 ? 2 : px >= 68 ? 1 : 0;
};
export const onRail = () => widthTier() < 2;

function parentOf(node, test) {
  for (const child of node?.children ?? []) {
    if (test(child)) return node;
    const found = parentOf(child, test);
    if (found) return found;
  }
  return null;
}

// Herdr's Files and Changes slots, also when a mod such as gitview or better-files takes one over.
const SLOTS = ["files", "changes"];
const official = (n) => n?.type === "block" && (SLOTS.includes(n.content?.mod) || SLOTS.includes(n.id));
const copy = (x) => JSON.parse(JSON.stringify(x));

// run() refuses arguments nested deeper than this, so a deeper layout.set does nothing.
const MAX_DEPTH = 16;
const depth = (x) => (x && typeof x === "object" ? 1 + Math.max(0, ...Object.values(x).map(depth)) : 0);

// Puts `panel` right after the main block, or else after the nearest row around it that isn't too deep.
function addPanel(root, panel) {
  const isMain = (c) => c.id === "main" || c.content?.tab === "active";
  const holdsMain = (c) => isMain(c) || (c.children ?? []).some(holdsMain);
  const rows = [];
  for (let node = root; node; node = node.children?.find(holdsMain))
    if (node.type === "row") rows.unshift(node);
  for (const row of rows) {
    const at = row.children.findIndex(holdsMain) + 1;
    row.children.splice(at, 0, panel);
    if (depth({ layout: root }) <= MAX_DEPTH) return true;
    row.children.splice(at, 1);
  }
  return false;
}

// A column left with an empty stack goes; returns it, to put back.
function dropPanel(root) {
  const panel = find(root, PANEL), body = find(root, BODY);
  if (!panel || !body || body.children.length || panel.children?.length !== 1 || panel.children[0] !== body) return null;
  const parent = parentOf(root, (c) => c === panel);
  parent.children = parent.children.filter((c) => c !== panel);
  return panel;
}

// A layout's right sidebar panels, Herdr's Files and Changes column included, and the shown one.
export function panelsOf(root) {
  const right = find(root, RIGHT);
  if (!right) return null;
  const isStack = (c) => c.id === STACK && c.type === "stack";
  const blocks = (right.children ?? []).flatMap((c) => (isStack(c) ? c.children ?? [] : [c]));
  return {
    blocks: [...blocks, ...(find(root, BODY)?.children ?? []).filter(official)],
    active: right.children?.find(isStack)?.active,
  };
}

// Only Herdr's own Files and Changes, or fewer: what a shipped layout has.
const shippedOnly = (blocks) => blocks.every((c) => (c.id === "files" || c.id === "changes") && c.content?.mod === c.id);

// The layout with the panels of the one just left (`from`), or null without a right sidebar.
// A shipped set never replaces a fuller one, so a new layout file can't wipe the person's panels.
export function carryPanels(current, from) {
  const root = copy(current);
  const right = find(root, RIGHT), own = panelsOf(root);
  if (!own || (shippedOnly(from.blocks) && !shippedOnly(own.blocks))) return null;
  const body = find(root, BODY);
  if (body) body.children = (body.children ?? []).filter((c) => !official(c));
  const removed = body ? dropPanel(root) : null;
  const stack = (right.children ?? []).find((c) => c.id === STACK && c.type === "stack");
  const blocks = copy(from.blocks);
  const active = blocks.some((c) => c.id === from.active) ? from.active : blocks[0]?.id;
  right.children = blocks.length
    ? [{ ...(stack ?? {}), id: STACK, type: "stack", active, size: stack?.size ?? { weight: 1 }, children: blocks }]
    : [];
  return { root, removed };
}

// The layout as the settings want it, or null when it is so already (or has no right sidebar).
// `kept` is the Files and Changes column taken out before, to put back.
export function arrange(current, prefs, kept) {
  const root = copy(current);
  const right = find(root, RIGHT);
  if (!right) return null;
  const stack = (right.children ?? []).find((c) => c.id === STACK && c.type === "stack");
  // A mod that adds itself to the column lands beside the stack: it joins the tabs.
  const blocks = (right.children ?? []).flatMap((c) => (c === stack ? c.children ?? [] : [c]));
  const body = find(root, BODY);
  const panels = [...blocks.filter(official), ...(body?.children ?? []).filter(official)];
  const inTabs = prefs.rightTabs && prefs.panelsInTabs && panels.length > 0;
  // Tabs keep their order, which a drag can change; Files and Changes coming in go last.
  const list = inTabs ? [...blocks, ...(body?.children ?? []).filter(official)] : blocks.filter((c) => !official(c));
  let removed = null;

  if (prefs.rightTabs) {
    const active = list.some((c) => c.id === stack?.active) ? stack.active : list[0]?.id;
    right.children = list.length ? [{
      ...(stack ?? {}), id: STACK, type: "stack",
      header: { content: { mod: MOD, props: { tabs: STACK } }, height: 34 },
      ...(active ? { active } : {}), size: stack?.size ?? { weight: 1 }, children: list,
    }] : [];
  } else right.children = list.map((c) => ({ ...c, size: c.size ?? { weight: 1 } }));

  if (inTabs && body) {
    body.children = body.children.filter((c) => !official(c));
    removed = dropPanel(root);
  } else if (!inTabs && panels.length) {
    let home = find(root, BODY), added = null;
    if (!home) {
      added = kept ? copy(kept)
        : { id: PANEL, type: "column", size: { px: 368 }, min: 280, max: 900, children: [{ id: BODY, type: "stack", children: [] }] };
      added.hidden = true;
      home = find(added, BODY);
      if (!home) return null;
    }
    home.children = [...(home.children ?? []).filter((c) => !official(c)), ...panels];
    if (!home.children.some((c) => c.id === home.active)) home.active = panels[0].id;
    if (added && !addPanel(root, added)) return null;
  }
  return JSON.stringify(root) === JSON.stringify(current) ? null : { root, removed };
}

// Whether to hide or show the right sidebar. `empty`: it has no panels now.
// `memory`: `hid`, this mod hid it; `empty`, it had no panels at the last tick.
export function rightStep(memory, empty, hidden) {
  let hid = Boolean(memory?.hid) && hidden;
  let act = null;
  if (empty && !memory?.empty && !hidden) { act = "hide"; hid = true; }
  else if (!empty && hid) { act = "show"; hid = false; }
  return { memory: { hid, empty }, act };
}

const showsPanel = (n) => !n.hidden && (n.type === "block" || (n.children ?? []).some(showsPanel));

function syncRight(self, current, name) {
  const right = find(current, RIGHT);
  if (!right) return;
  const hidden = Boolean(right.hidden);
  // layout() can lag behind a hide or show. Decide nothing until then, so ours isn't taken for the person's.
  const asked = self.rightAsked;
  if (asked?.name === name && asked.hidden !== hidden && --asked.ticks > 0) return;
  self.rightAsked = null;
  const kept = shared(KEPT) ?? {};
  const was = kept.right?.[name];
  const { memory, act } = rightStep(was, !(right.children ?? []).some(showsPanel), hidden);
  if (memory.hid !== Boolean(was?.hid) || memory.empty !== Boolean(was?.empty))
    setShared(KEPT, { ...kept, right: { ...kept.right, [name]: memory } });
  if (!act) return;
  self.rightAsked = { name, hidden: act === "hide", ticks: ASK_TICKS };
  run(`layout.${act}`, { id: RIGHT });
}

// An installed LCARS layout keeps the pane frame it was made with, so the mod updates it.
// The new one is the frame in layouts/space-patrol-lcars.json.
const paneFrame = (header, border) => ({
  header: { content: { mod: header }, height: 30, position: "top", reveal: "always" },
  background: "background", radius: 10, gap: 8, lone: true,
  border, focus: { width: 2, color: "accent" },
});
const OLD_FRAME = paneFrame("pane", { width: 1, color: "dim" });
const NEW_FRAME = paneFrame(MOD, { width: 2, color: "ansi5" });

// Equal by value: Herdr rewrites a layout file with another key order.
const same = (a, b) => a === b || (typeof a === "object" && typeof b === "object" && Boolean(a) && Boolean(b)
  && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => same(a[k], b[k])));

// A copy of the layout with `change` run on each node, or null when no run returns true.
function rewrite(current, change) {
  const root = copy(current);
  let changed = false;
  const walk = (node) => {
    if (change(node)) changed = true;
    node.children?.forEach(walk);
  };
  walk(root);
  return changed ? root : null;
}

// The layout with each old shipped pane frame replaced, or null when it has none.
export const reframe = (current) => rewrite(current, (node) => {
  if (!same(node.content?.pane, OLD_FRAME)) return false;
  node.content.pane = copy(NEW_FRAME);
  return true;
});

// The layout with Herdr's shipped status block showing our status bar, or null when it has no such block.
const replaceStatus = (current) => rewrite(current, (node) => {
  const { id, content, size } = node;
  if (id !== "status" || content?.mod !== "workspace-status" || size?.px !== 28
      || Object.keys(content.props ?? {}).length > 0) return false;
  node.content = { ...content, mod: MOD, props: { part: "status" } };
  return true;
});

// How long a "Look" change waits for its layout to show.
const CARRY_MS = 10000;
// layout() can still give the tree that a carry or a status change was sent from.
// A set made from it would undo that change, so others wait while the tree stays.
// The wait ends, since a send can be lost or refused.
const HOLD_MS = 2000;
// `names` are those that the tree can have, since shared("layout") can lag.
const hold = (self, tree, ...names) => {
  self.hold = { seen: names.map((name) => JSON.stringify([name, tree])), at: Date.now() };
};

// Puts the panels of the layout that "Look" left into the one it shows. True when it sent the layout.
function syncCarry(self, current, prefs, name) {
  const kept = shared(KEPT) ?? {};
  const carry = kept.carry;
  if (!carry) return false;
  const late = Date.now() - carry.at > CARRY_MS;
  if (!late && lcars() !== carry.lcars) return false;
  // Until LCARS has had a copy, its panels aren't the person's: none come out of it.
  const next = late || (!carry.lcars && !kept.mirrored) ? null : carryPanels(current, carry);
  if (!next) {
    setShared(KEPT, { ...kept, carry: null });
    return false;
  }
  const column = next.removed ?? kept.panels?.[name];
  const arranged = arrange(next.root, prefs, column);
  const root = arranged?.root ?? next.root;
  const gone = arranged?.removed ?? next.removed;
  setShared(KEPT, { ...kept, carry: null, mirrored: kept.mirrored || carry.lcars,
    ...(gone ? { panels: { ...kept.panels, [name]: gone } } : {}) });
  const sent = (lcars() && reframe(root)) || root;
  const from = JSON.stringify(current);
  if (JSON.stringify(sent) === from) return false;
  hold(self, current, shared("layout") ?? "", name);
  run("layout.set", { layout: sent });
  return true;
}

// Run by the sidebar copy on its tick. The same change isn't sent twice,
// so a layout that refuses it (a shipped one) isn't asked again and again.
export function syncLayout(self, prefs) {
  const current = layout();
  if (!current) return;
  const name = shared("layout") ?? "";
  const seen = JSON.stringify([name, current]);
  if (self.statusSeen?.key !== seen) self.statusSeen = { key: seen, at: Date.now() };
  // shared("layout") can lag, so a "Look" change names the layout itself.
  if (syncCarry(self, current, prefs, shared(KEPT)?.carry?.to ?? name)) return;
  const kept = shared(KEPT) ?? {};
  const next = arrange(current, prefs, kept.panels?.[name]);
  // One layout.set for all, so that none puts back what another changed.
  const framed = (lcars() && reframe(next?.root ?? current)) || next?.root;
  // An installed layout's status block is checked until done, and not while a "Look" change waits.
  const due = Boolean(name) && lcars() && !kept.status?.[name] && !kept.carry
    && Date.now() - self.statusSeen.at >= SETTLED_MS;
  const barred = due ? replaceStatus(framed ?? current) : null;
  const sent = barred ?? framed;
  // The name is part of a status change's key: a copy of a layout can have the same tree.
  const key = sent && JSON.stringify([current, sent, barred && name]);
  const held = self.hold?.seen.includes(seen) && Date.now() - self.hold.at < HOLD_MS;
  const send = Boolean(sent) && !held && key !== self.layoutSent;
  const marks = {};
  if (send && next?.removed) marks.panels = { ...kept.panels, [name]: next.removed };
  // Done only when layout() shows nothing to replace: a set can be lost.
  if (due && !barred) marks.status = { ...kept.status, [name]: true };
  if (Object.keys(marks).length) setShared(KEPT, { ...kept, ...marks });
  if (send) {
    self.layoutSent = key;
    if (barred) hold(self, current, name);
    run("layout.set", { layout: sent });
    return;
  }
  syncButtons(current);
  syncRight(self, current, name);
}

// The tab bar's Files and Changes buttons open the column taken out:
// while the panels are tabs, they are hidden (shared "workspace.panels"), and come back after.
export function syncButtons(current, out = false) {
  const kept = shared(KEPT) ?? {};
  const moved = !out && (find(current, RIGHT)?.children ?? []).some((c) => official(c) || (c.children ?? []).some(official));
  const buttons = shared("workspace.panels") ?? ["files", "changes"];
  if (moved && buttons.length) {
    setShared(KEPT, { ...kept, buttons });
    setShared("workspace.panels", []);
  } else if (!moved && kept.buttons) {
    setShared("workspace.panels", kept.buttons);
    setShared(KEPT, { ...kept, buttons: null });
  }
}

export const hasRight = () => Boolean(find(layout(), RIGHT));

// Hides or shows the right sidebar for the person.
// A hide gives the keyboard to the focused pane, and returns true.
export function toggleRight() {
  const right = find(layout(), RIGHT);
  if (!right) return false;
  const hide = !right.hidden;
  run(hide ? "layout.hide" : "layout.show", { id: RIGHT });
  if (hide) focusPane(focusTarget());
  return hide;
}

// Tab strips waiting for the keyboard. Copies share this module, so the sidebar
// wakes them here: a mod command reaches only one copy, and focus() can't run in render.
const waiting = new Set();
export const focusAsked = () => new Promise((resolve) => waiting.add(resolve));
export function askFocus() {
  const all = [...waiting];
  waiting.clear();
  for (const resolve of all) resolve();
  return all.length > 0;
}

// Whether the tab strip shows, so it can take the keyboard.
export function tabsShown() {
  const root = layout(), stack = find(root, STACK);
  return !find(root, RIGHT)?.hidden && stack?.header?.content?.mod === MOD && (stack.children ?? []).some((c) => !c.hidden);
}

// Puts the stack's child `from` where `to` is, and sends the layout.
function moveTab(stackId, from, to) {
  const root = copy(layout());
  const stack = find(root, stackId);
  const kids = stack?.children ?? [];
  const i = kids.findIndex((c) => c.id === from), j = kids.findIndex((c) => c.id === to);
  if (i < 0 || j < 0 || i === j) return;
  kids.splice(j, 0, ...kids.splice(i, 1));
  run("layout.set", { layout: root });
}

// A tab drag, for both tab strips.
// `ids` are the tabs in order, and `move(from, to)` puts one in another's place.
// A drag target is a tab id, "cap" for the first tab, or "home" for `beforeHome`,
// the tab that a drop on the home tab aims at.
export function tabDrag(view, ids, move, beforeHome) {
  const idOf = (key) => (key === "cap" ? ids[0] : key === "home" ? beforeHome : key);
  const end = (cx) => {
    if (view.pressed === null) return;
    view.pressed = null;
    view.over = null;
    cx.notify();
  };
  // `aimed` runs when the aim comes to this target.
  const enter = (key, aimed) => (e, cx) => {
    if (view.pressed === null) return;
    // Released outside the strip: the drag is over.
    if (e.pressed_button !== "left") return end(cx);
    if (view.over === key) return;
    view.over = key;
    view.dragged ||= idOf(key) !== view.pressed;
    aimed?.();
    cx.notify();
  };
  // Clear the aim only if it still names the tab the pointer left.
  // The next tab's move can come first.
  const leave = (key) => (hovered, cx) => {
    if (hovered || view.pressed === null || view.over !== key) return;
    view.over = null;
    cx.notify();
  };
  const drop = (key) => (_e, cx) => {
    const from = view.pressed, to = idOf(key);
    end(cx);
    if (from !== to && ids.includes(from) && ids.includes(to)) move(from, to);
  };
  const over = idOf(view.over);
  return {
    // The side of tab `id` where the dragged tab would land, or null when the aim is elsewhere.
    aim: (id) => {
      const from = ids.indexOf(view.pressed);
      if (from < 0 || over !== id || view.pressed === id) return null;
      return from > ids.indexOf(id) ? "left" : "right";
    },
    // A drag is on once the aim has left the pressed tab's own place.
    dragging: view.pressed !== null && (view.dragged || view.over !== view.pressed),
    // The dragged tab dims while the pointer is over another one.
    dims: (id) => view.pressed === id && Boolean(over) && over !== id,
    end,
    press: (id) => { view.pressed = id; view.over = id; view.dragged = false; },
    // The whole strip: a release anywhere on it, or one missed outside, ends the drag.
    root: (el) => el.on_mouse_move((e, cx) => { if (e.pressed_button !== "left") end(cx); }).on_mouse_up("left", (_e, cx) => end(cx)),
    target: (el, key, aimed) => el.on_mouse_move(enter(key, aimed)).on_hover(leave(key)).on_mouse_up("left", drop(key)),
  };
}

// The stack's header: each panel's icon and title.
// In the LCARS look, the tabs are segments of one tan bar with round ends.
// When the titles don't fit, the tabs not shown keep only their icon.
// A tab dragged onto another takes its place.
// With the keyboard (cmd-shift-e from the sidebar), cmd-shift-left/right or the arrows
// switch tabs, and Esc goes back to the pane that had focus.
export function tabStrip(t, view) {
  const stackId = view.stack;
  const stack = find(layout(), stackId);
  const children = (stack?.children ?? []).filter((c) => !c.hidden);
  const active = stack?.active ?? children[0]?.id;
  const keyed = view.handle.is_focused();
  const look = lcars();
  const step = (by) => {
    const i = children.findIndex((c) => c.id === active);
    const next = children[(i + by + children.length) % children.length];
    if (next && next.id !== active) run("layout.select", { stack: stackId, child: next.id });
  };
  const title = (c) => c.title ?? TITLES[c.content?.mod] ?? TITLES[c.id] ?? c.content?.mod ?? c.id;
  const icon = (c) => ICONS[c.content?.mod] ?? ICONS[c.id] ?? modInfos.get(c.content?.mod)?.icon;
  // An LCARS tab has wider padding, and the bar adds 13px before the tabs and 26px after.
  const need = children.reduce((sum, c) => sum + (look ? 30 : 22) + (icon(c) ? 20 : 0) + title(c).length * 7.2, look ? 51 : 8);
  const compact = view.width > 0 && need > view.width;
  const at = (id) => children.findIndex((c) => c.id === id);
  const drag = tabDrag(view, children.map((c) => c.id), (from, to) => moveTab(stackId, from, to));
  const tab = (c) => {
    const on = c.id === active, art = icon(c);
    const short = compact && !on && Boolean(art);
    // Dragged over: a line where it would land, on the left when it moves left.
    const aim = drag.aim(c.id), left = aim === "left";
    const el = h_flex().id(`tab-${c.id}`).relative().gap(6).items_center().flex_none()
      .role("tab").accessibility_label(title(c)).aria_selected(c.id === active);
    if (look) el.h(26).px(short ? 6 : 12).bg(on ? t.background : t.ansi11)
      .text_color(on ? t.ansi11 : t.accent_foreground)
      .when(!on && !drag.dragging, (el) => el.hover((s) => s.bg(t.accent)));
    else el.h_full().px(10).text_size(12.5)
      .border_b(2).border_color(on ? t.accent : "#00000000")
      .when(on && keyed, (el) => el.bg(t.selected))
      .text_color(on ? t.foreground : t.muted).when(on, (el) => el.font_semibold())
      .hover((s) => s.text_color(t.foreground));
    const squeezed = look && compact && on;
    return el
      // The shown LCARS tab gives way, so that every other tab stays in view.
      .when(squeezed, (el) => el.flex_shrink(1).min_w(0))
      .when(short || squeezed, (el) => el.tooltip(title(c)))
      .when(drag.dims(c.id), (el) => el.opacity(0.5))
      // The drop line sits in the gap beside the tab, or just inside an LCARS tab.
      .when(Boolean(aim), (el) => el.child(look ? dropLine(t, left, at(c.id), at(active))
        : div().absolute().top(6).bottom(6).w(2).bg(t.accent).when(left, (el) => el.left(-2)).when(!left, (el) => el.right(-2))))
      .on_mouse_down("left", (_e, cx) => { cx.stop_propagation(); drag.press(c.id); })
      .on_click(() => { if (!on) run("layout.select", { stack: stackId, child: c.id }); })
      .when(Boolean(art), (el) => el.child(svg(art).size(14).flex_none()))
      .when(!short, (el) => el.child(look ? div().min_w(0).truncate().child(caps(title(c), 16)) : div().truncate().child(title(c))));
  };
  // A tab's drag target covers the line or gap after it, except after the last tab.
  const slot = (c, i) => {
    if (i === children.length - 1) return look ? [drag.target(tab(c), c.id), separator(t)] : [drag.target(tab(c), c.id)];
    const el = drag.target(h_flex().id(`slot-${c.id}`).flex_none(), c.id).child(tab(c));
    if (!look) return [el.h_full().pr(2)];
    // It gives way with the shown tab.
    if (compact && c.id === active) el.flex_shrink(1).min_w(0);
    return [el.child(separator(t))];
  };
  const strip = h_flex().id("tab-strip").track_focus(view.handle).size_full().min_w(0).overflow_hidden();
  // The LCARS padding gives way to the keyboard frame, so the tabs don't move.
  if (look) strip.pl(keyed ? 2 : 4).pr(keyed ? 6 : 8).items_center();
  else strip.px(4).items_end();
  drag.root(strip);
  // The bar's round left end.
  const cap = look && roundEnd(t, "left", drag.target(div().id("tab-cap"), "cap"));
  return strip
    .when(!keyed, (el) => el.bg(t.chrome).when(!look, (el) => el.border_b(1).border_color(t.border)))
    // With the keyboard: framed and tinted in the accent color.
    .when(keyed, (el) => el.bg(`${t.accent}26`).border_2().border_color(t.accent))
    .on_key_down((e, cx) => {
      const k = e.keystroke;
      if (k === "cmd-shift-left" || k === "left" || k === "h") step(-1);
      else if (k === "cmd-shift-right" || k === "right" || k === "l") step(1);
      else if (k === "escape") run(`${MOD}.back`);
      else return;
      cx.stop_propagation();
    })
    .on_size_change((size, cx) => { view.width = size.width / (settings().zoom || 1); cx.notify(); })
    // The LCARS bar: a round cap, each tab with a separator after it, then the rest.
    .when(look, (el) => el.child(cap))
    .children(children.flatMap(slot))
    .when(look, (el) => el.child(div().flex_1().min_w(26).h(26).rounded_r(13).bg(t.ansi11)));
}
