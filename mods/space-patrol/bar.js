// The top bar of both looks, in place of Herdr's `tabs` mod and with its behavior:
// the shown space's tabs, +, the Files and Changes buttons,
// the right sidebar's button and the window buttons.
// A pinned space's home tab stands apart, after +.

import { div, svg } from "gpui-kit";
import { h_flex, ScrollHandle, Toggle } from "gpui-base";
import { spaces, panes, run, openOverlay, window, shared, layout, settings } from "herdr";
import { LIVE } from "./agents.js";
import { RIGHT, find, readPaneIcons, paneProgram, tabDrag, toggleRight } from "./panels.js";
import { focusTarget, focusPane } from "./focus.js";
import { homeTab } from "./launch.js";
import { icon, mark, programIcon, leadPane, tabLabel } from "./ui.js";
import { label as caps, disc, roundEnd, separator, dropLine } from "./lcars.js";
import { MOD } from "./store.js";
import { lcars } from "./look.js";

// Which panel each space has open, apart from the choice in Herdr's `tabs` mod.
const CHOICES = "bar.panels";
const PANELS = [["files", "Files", "mods/files/file.svg"], ["changes", "Changes", "mods/changes/changes.svg"]];

export function initBar(view, cx) {
  view.pressed = null; // the id of the tab held down (a drag)
  view.over = null; // the id of the tab it is over, or "cap"
  view.dragged = false; // it has been over another tab
  view.scroll = ScrollHandle.new();
  view.wheel = { acc: 0, steps: 0, at: 0, last: 0 };
  try { view.choices = JSON.parse(localStorage.getItem(CHOICES) ?? "{}") ?? {}; } catch { view.choices = {}; }
  // A change of the layout or of the panel buttons redraws nothing by itself.
  cx.timer.every(400, (cx) => {
    readPaneIcons(cx);
    if (JSON.stringify(around()) !== view.around) cx.notify();
  });
}

// What the bar draws from the layout and the shared settings.
function around() {
  const root = layout(), panel = find(root, "panel");
  const open = panel && !panel.hidden ? find(root, "panel-body")?.active ?? null : null;
  const side = find(root, RIGHT);
  // Whether the right sidebar shows, or null without one.
  const right = side ? !side.hidden : null;
  return { left: leftPadding(root), right, panel: Boolean(panel), open, enabled: shared("workspace.panels") ?? ["files", "changes"] };
}

// Room for the macOS window buttons, which don't scale with the zoom.
// The profile column and the sidebar are left of the bar.
function leftPadding(root) {
  const w = window();
  if (w?.platform !== "macos" || w.titlebar !== "none" || w.fullscreen || !root?.traffic_lights) return 8;
  const width = (id) => { const node = find(root, id); return node?.hidden ? 0 : node?.size?.px ?? 0; };
  return Math.max(8, (root.traffic_lights[0] + 64) / settings().zoom - width("column") - width("sidebar"));
}

function showPanel(id) {
  if (!id) return run("layout.hide", { id: "panel" });
  run("layout.select", { stack: "panel-body", child: id });
  run("layout.show", { id: "panel" });
}

// A switch of space shows that space's panel, and opening or closing one records it.
function keepPanel(view, space, { open, enabled }) {
  if (space !== view.space) {
    const known = view.space !== undefined || space in view.choices;
    view.space = space;
    view.wanted = null;
    const want = enabled.includes(view.choices[space]) ? view.choices[space] : null;
    if (known && want !== open) {
      view.wanted = { open: want, until: Date.now() + 1000 };
      return showPanel(want);
    }
  }
  // Until the layout shows the panel asked for, what is open is not a choice.
  if (view.wanted) {
    if (view.wanted.open !== open && Date.now() < view.wanted.until) return;
    view.wanted = null;
  }
  if (view.choices[space] === open) return;
  view.choices[space] = open;
  localStorage.setItem(CHOICES, JSON.stringify(view.choices));
}

// One tab per wheel notch. A touchpad sends many small events per gesture:
// a short swipe switches one tab, a longer one a tab per 60px, at most one each 100ms.
function wheel(view, e) {
  if (LIVE.demo) return;
  if (e.delta_lines) {
    if (e.delta_lines.y) run(e.delta_lines.y > 0 ? "tab.prev" : "tab.next");
    return;
  }
  const s = view.wheel, now = Date.now();
  // A pause or a turn starts a new gesture: not every device reports its phases.
  if (e.touch_phase === "started" || now - s.at > 250 || e.delta.y * s.acc < 0) Object.assign(s, { acc: 0, steps: 0 });
  s.at = now;
  s.acc += e.delta.y;
  const need = s.steps ? 60 : 20;
  if (Math.abs(s.acc) < need || now - s.last < 100) return;
  s.acc -= Math.sign(s.acc) * need;
  s.steps++;
  s.last = now;
  run(e.delta.y > 0 ? "tab.prev" : "tab.next");
}

// The right sidebar's button, for both looks. `shown` is null without a right sidebar.
function rightToggle(t, shown, look, dragging) {
  const off = shown === null, on = shown === true;
  const button = Toggle.new("right-toggle").h(26).flex_none().flex().items_center().justify_center()
    .pressed(on).disabled(off).accessibility_label("Show right sidebar").tab_stop(false)
    // A click gives the keyboard to the focused pane. A hide does that itself.
    .on_change((_on, cx) => { if (!toggleRight()) focusPane(focusTarget()); cx.notify(); })
    .child(svg(on ? `mods/${MOD}/panel-right-on.svg` : "mods/workspace-chrome/panel-right.svg").size(15).flex_none());
  if (look) button.w(57).rounded(13).bg(t.ansi11).text_color(t.accent_foreground)
    .when(!off && !dragging, (el) => el.hover((s) => s.bg(t.accent)));
  else button.w(26).rounded(6).text_color(t.dim)
    .when(!off, (el) => el.hover((s) => s.bg(t.hover).text_color(t.foreground)));
  // The tooltip sits on a wrapper, since a Toggle takes none.
  return div().id("right-toggle-tip").flex_none()
    .tooltip(off ? "This layout has no right sidebar" : on ? "Hide right sidebar" : "Show right sidebar")
    .when(off, (el) => el.opacity(0.45))
    // A press here does not drag the window.
    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    // A press dragged off leaves the keyboard on the Toggle: its keys stop here.
    .on_key_down((e, cx) => { if (e.key === "escape") focusPane(focusTarget()); cx.stop_propagation(); })
    .child(button);
}

export function barView(view, t) {
  const demo = LIVE.demo;
  const space = (demo ? demo.spaces() : spaces()).find((s) => s.active);
  const tabs = space?.tabs ?? [];
  const ps = demo ? demo.panes() : panes();
  const pinned = homeTab(space, ps);
  // The tabs that scroll.
  const rest = tabs.filter((tab) => tab.id !== pinned?.id);
  const active = rest.findIndex((tab) => tab.active);
  const reveal = () => { if (active >= 0) view.scroll.scroll_to_item(active); };
  const shown = `${rest[active]?.id} ${active}`;
  if (shown !== view.shown) { view.shown = shown; reveal(); }

  const state = around();
  view.around = JSON.stringify(state);
  const front = spaces().find((s) => s.active)?.id;
  if (front && state.panel) keepPanel(view, front, state);

  // A press on a control does not drag the window. In demo mode, tabs act on nothing.
  const stop = (_e, cx) => cx.stop_propagation();
  const act = (fn) => (_e, cx) => { cx.stop_propagation(); if (!LIVE.demo) fn(); };

  const ids = tabs.map((tab) => tab.id);
  // A drop on the home tab lands just before it, so it aims at the last other tab.
  const last = rest[rest.length - 1]?.id;
  const drag = tabDrag(view, ids, (from, to) => { if (!LIVE.demo) run("tab.move", { id: from, index: ids.indexOf(to) + 1 }); },
    last);

  // What a tab shows and does, in both looks.
  const describe = (tab) => {
    const lead = leadPane(ps.filter((p) => p.tab === tab.id));
    // The home tab's saucer is for its pane header only.
    const program = lead?.mod === MOD ? null : paneProgram(lead);
    const name = tabLabel(tab, lead);
    const status = ["working", "blocked", "done"].includes(tab.status) ? mark(t, tab.status, `tab-${tab.id}`) : null;
    return { program, name, status, shownName: tab.zoomed ? `${name} Z` : name };
  };
  const wire = (el, tab, i, shownName) => el
    .role("tab").accessibility_label(shownName).aria_selected(tab.active)
    // A rename or a mark on this or an earlier tab can push the active one out.
    .when(i <= active, (el) => el.on_size_change((_size, cx) => { reveal(); cx.notify(); }))
    .when(drag.dims(tab.id), (el) => el.opacity(0.5))
    .on_mouse_down("left", (e, cx) => {
      cx.stop_propagation();
      if (tab.id !== pinned?.id) drag.press(tab.id);
      if (e.click_count === 2 && !LIVE.demo) run("tab.rename", { id: tab.id });
    })
    .on_mouse_up("left", (_e, cx) => {
      // Another tab's drag ends on this one's slot.
      if (view.pressed !== null && view.pressed !== tab.id) return;
      drag.end(cx);
      if (!LIVE.demo) run("tab.select", { id: tab.id });
    })
    .on_mouse_down("right", act(() => openOverlay({ mod: "menu", kind: "popup", width: 200, props: { tab: "tab", target: { id: tab.id, space: space.id } } })));
  const closeButton = (tab, color) => h_flex().id(`close-${tab.id}`).size(24).mx(-4).flex_none().items_center().justify_center()
    .role("button").accessibility_label("Close tab").tooltip("Close tab")
    .on_mouse_down("left", stop)
    .on_click(act(() => run("tab.close", { id: tab.id })))
    .child(svg("mods/pane/close.svg").size(12).text_color(color));
  // Show where the tab will land, if it would move.
  const aimHome = () => { if (last && view.pressed !== last) view.scroll.scroll_to_item(rest.length - 1); };
  const newMenu = () => openOverlay({ mod: "new-menu", kind: "popup", width: 250, height: 512 });
  if (!lcars()) return standardBar(view, t, { tabs, rest, pinned, active, reveal, state, drag, stop, act, describe, wire, closeButton, aimHome, newMenu });

  // `i` is the tab's index in `rest`, or `rest.length` for the home tab.
  const tabElement = (tab, i) => {
    const fixed = tab.id === pinned?.id;
    const { program, status, shownName } = describe(tab);
    const on = tab.active;
    const ink = on ? t.ansi11 : t.accent_foreground;
    // Dragged over: a line where it would land, on the left when it moves left.
    const aim = drag.aim(tab.id);
    const el = h_flex().id(`tab-${tab.id}`).relative().h(26).px(12).gap(6).flex_none().items_center()
      .text_size(12.8).font_bold()
      .bg(on ? t.background : t.ansi11).text_color(ink)
      .when(!on && !drag.dragging, (el) => el.hover((s) => s.bg(t.accent)))
      .when(Boolean(aim), (el) => el.child(dropLine(t, aim === "left", i, active)));
    return wire(el, tab, i, shownName)
      .when(Boolean(program?.icon), (el) => el.child(programIcon({ ...t, foreground: ink }, program, 14)))
      .child(div().max_w(170).truncate().child(shownName))
      .when(Boolean(status), (el) => el.child(disc(t, status).id(`tab-status-${tab.id}`).role("image").accessibility_label(tab.status)))
      // A 24px hit area that takes the room of 16px.
      .when(on, (el) => el.child(closeButton(tab, ink)));
  };
  // One scroll child per tab, for scroll_to_item.
  // The last scrolling tab's line is outside the scroll.
  // The slot is the drag target, so the line after a tab counts as that tab.
  const item = (tab, i) => drag.target(h_flex().id(`slot-${tab.id}`).flex_none(), tab.id)
    .child(tabElement(tab, i)).when(i < rest.length - 1, (row) => row.child(separator(t)));
  const homeSlot = () => drag.target(h_flex().id(`slot-${pinned.id}`).flex_none(), "home", aimHome)
    .child(separator(t)).child(tabElement(pinned, rest.length));

  const tabBar = h_flex().flex_1().min_w(0).h(26)
    // A drag onto the cap shows the first tab, where the drop goes.
    .child(roundEnd(t, "left", drag.target(div().id("tab-cap"), "cap", () => view.scroll.scroll_to_item(0))))
    // As wide as its tabs, and narrower when they don't fit.
    // A scrollbar would cover the names.
    .child(h_flex().id("tab-scroll").min_w(0).h(26).overflow_x_scroll().track_scroll(view.scroll)
      .on_size_change((_size, cx) => { reveal(); cx.notify(); })
      .children(rest.map(item)))
    .when(rest.length > 0, (el) => el.child(separator(t)))
    .child(h_flex().id("tab-new").w(30).h(26).flex_none().items_center().justify_center()
      .bg(t.ansi11).when(!drag.dragging, (el) => el.hover((s) => s.bg(t.accent)))
      .role("button").accessibility_label("New tab").tooltip("New tab")
      .on_mouse_down("left", stop)
      .on_click(act(newMenu))
      .child(icon("plus", 13).text_color(t.accent_foreground)))
    // The tan after +, which drags the window.
    .child(div().flex_1().h(26).bg(t.ansi11).when(Boolean(pinned), (el) => el.min_w(13)))
    .when(Boolean(pinned), (el) => el.child(homeSlot()))
    .child(roundEnd(t, "right"));

  const panelButton = ([id, title, art]) => {
    const on = state.open === id;
    return h_flex().id(`panel-${id}`).h(26).px(9).gap(5).flex_none().items_center()
      .bg(on ? t.background : t.ansi11).text_color(on ? t.ansi11 : t.accent_foreground)
      .role("button").accessibility_label(title)
      .when(!on && !drag.dragging, (el) => el.hover((s) => s.bg(t.accent)))
      .on_mouse_down("left", stop)
      .on_click(() => showPanel(on ? null : id))
      .child(svg(art).size(13).flex_none())
      .child(caps(title, 14));
  };
  const panelButtons = PANELS.filter(([id]) => state.enabled.includes(id));
  const panelBar = () => h_flex().flex_none().h(26)
    .child(roundEnd(t, "left"))
    .children(panelButtons.flatMap((b, i) => (i ? [separator(t), panelButton(b)] : [panelButton(b)])))
    .child(roundEnd(t, "right"));

  const w = window(), windows = w?.platform === "windows";
  const windowButton = (id, name, art, text, command) => h_flex().id(id).size(26).flex_none().items_center().justify_center().rounded(13)
    .text_color(t.dim).hover((s) => s.bg(t.hover).text_color(t.foreground))
    .on_mouse_down("left", stop).on_click(() => run(command))
    .role("button").accessibility_label(name)
    .child(windows ? svg(`mods/tabs/${art}.svg`).size(16) : text);

  // 4px from the top, level with the right sidebar's tab strip.
  return drag.root(h_flex().size_full().min_w(0).px(8).pl(state.left).pt(4).gap(6).items_start().bg(t.chrome))
    .on_scroll_wheel((e) => wheel(view, e))
    .child(tabBar)
    .when(panelButtons.length > 0, (el) => el.child(panelBar()))
    .child(rightToggle(t, state.right, true, drag.dragging))
    .when(Boolean(w?.buttons), (el) => el
      .child(windowButton("minimize", "Minimize", "win-min", "−", "window.minimize"))
      .child(windowButton("maximize", "Maximize", w.maximized ? "win-restore" : "win-max", "□", "window.maximize"))
      .child(windowButton("close-window", "Close", "win-close", svg("mods/pane/close.svg").size(13), "window.close")));
}

// The standard look, drawn as Herdr's `tabs` mod draws its bar.
function standardBar(view, t, { tabs, rest, pinned, active, reveal, state, drag, stop, act, describe, wire, closeButton, aimHome, newMenu }) {
  const tabElement = (tab, i) => {
    const { program, status, shownName } = describe(tab);
    const on = tab.active;
    const aim = drag.aim(tab.id);
    const el = h_flex().id(`tab-${tab.id}`).relative().h(29).px(10).gap(7).rounded(7).flex_none().items_center().text_size(12.8)
      .border(1).border_color(on ? t.border : t.chrome).bg(on ? t.raised : t.chrome).text_color(on ? t.foreground : t.muted)
      .when(!drag.dragging, (el) => el.hover((s) => s.bg(t.hover)))
      // The scroll box would clip a drop line outside the tab.
      .when(Boolean(aim), (el) => el.child(div().absolute().top(4).bottom(4).w(2).bg(t.accent)
        .when(aim === "left", (el) => el.left(0)).when(aim !== "left", (el) => el.right(0))));
    return wire(el, tab, i, shownName)
      .when(Boolean(program?.icon), (el) => el.child(programIcon({ ...t, foreground: t.muted }, program, 14)))
      .child(div().max_w(170).truncate().child(shownName))
      .when(Boolean(status), (el) => el.child(status.id(`tab-status-${tab.id}`).role("image").accessibility_label(tab.status)))
      .when(on, (el) => el.child(closeButton(tab, t.dim)));
  };
  const slot = (tab, i, key, aimed) => drag.target(h_flex().id(`slot-${tab.id}`).flex_none(), key, aimed)
    .child(tabElement(tab, i));
  const button = (id, name, art, action) => h_flex().id(id).size(26).flex_none().items_center().justify_center().rounded(6)
    .text_color(t.dim).hover((s) => s.bg(t.hover).text_color(t.foreground))
    .on_mouse_down("left", stop).on_click(action)
    .role("button").accessibility_label(name)
    .child(art);
  const panelButton = ([id, title, art]) => {
    const on = state.open === id;
    return h_flex().id(`panel-${id}`).h(26).px(8).gap(5).flex_none().items_center().rounded(6).text_size(12)
      .bg(on ? t.selected : t.chrome).text_color(on ? t.foreground : t.muted)
      .role("button").accessibility_label(title)
      .hover((s) => s.bg(t.hover))
      .on_mouse_down("left", stop)
      .on_click(() => showPanel(on ? null : id))
      .child(svg(art).size(14).flex_none())
      .child(title);
  };
  const w = window(), windows = w?.platform === "windows";
  const windowButton = (id, name, art, text, command) =>
    button(id, name, windows ? svg(`mods/tabs/${art}.svg`).size(16) : text, () => run(command));

  return drag.root(h_flex().size_full().min_w(0).px(10).pl(Math.max(10, state.left)).gap(3).items_center()
    .bg(t.chrome).border_b(1).border_color(t.border))
    .on_scroll_wheel((e) => wheel(view, e))
    // As wide as its tabs, and narrower when they don't fit.
    .child(h_flex().id("tab-scroll").min_w(0).h_full().items_center().gap(3).overflow_x_scroll().track_scroll(view.scroll)
      .on_size_change((_size, cx) => { reveal(); cx.notify(); })
      .children(rest.map((tab, i) => slot(tab, i, tab.id))))
    .child(button("tab-new", "New tab", "+", act(newMenu)).tooltip("New tab"))
    // The room after +, which drags the window.
    .child(div().flex_1().min_w(13).h_full())
    .when(Boolean(pinned), (el) => el.child(slot(pinned, rest.length, "home", aimHome)))
    .children(PANELS.filter(([id]) => state.enabled.includes(id)).map(panelButton))
    .child(rightToggle(t, state.right, false))
    .when(Boolean(w?.buttons), (el) => el
      .child(windowButton("minimize", "Minimize", "win-min", "−", "window.minimize"))
      .child(windowButton("maximize", "Maximize", w.maximized ? "win-restore" : "win-max", "□", "window.maximize"))
      .child(windowButton("close-window", "Close", "win-close", svg("mods/pane/close.svg").size(13), "window.close")));
}
