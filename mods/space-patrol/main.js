// Spaces, grouped by profile: each space a framed, foldable box with its tabs,
// panes and agents. A pinned space has a home tab (this mod as a pane), so it
// stays when its last terminal closes. The profile selector is at the bottom.
//
// One file, several roles, chosen by props():
//   (none)        the sidebar
//   home          a pinned space's home tab
//   menu          a space's menu (popup)
//   add           a space's "+" menu (popup)
//   profileMenu   the "⋯" menu beside the profile selector (popup)
//   profileDelete the dialog deleting a profile
//   profileEdit   a profile's dialog
//   newSpace      the new space dialog
//   settings      the settings dialog
//   tabs          the right sidebar's tab strip (a stack's header)
//   editorMenu    the editors for a pane's folder (popup, or dialog from the palette and E)
//   pane          an LCARS pane's header (paneHead.js)
//   part          the LCARS window frame: top, column or bottom (frame.js), its top bar, tabs (bar.js),
//                 and its status bar, status (statusBar.js)

import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, InputState, Input, ScrollHandle, Toggle } from "gpui-base";
import { spaces as herdrSpaces, panes, focused, terminals, machines, run, openOverlay, closeOverlay, props, theme, shared, setShared, nextCommand, agents, pickFolder, exec, knownAgents, layout, checking, window, notify, settings, layouts } from "herdr";
import { MOD, PENDING, REQUEST, CLOSED, closedAll, closedIn, forgetClosed, addClosed, ask, data, save, activeProfile, profileOf, newId, migrate, liveFolder, withFolders, prefs, savePrefs, PREFS_DEFAULT } from "./store.js";
import { nearestOrder, moves } from "./order.js";
import { find, sidebarWidth, widthTier, syncLayout, syncButtons, hasRight, toggleRight, tabsShown, panelsOf, tabStrip, focusAsked, askFocus, readIcons, readPaneIcons, paneProgram } from "./panels.js";
import { Git } from "./git.js";
import { demoSource } from "./demo.js";
import { AgentWork, activityText, tokens, LIVE, tellDemoChanged } from "./agents.js";
import { initHome, homeView } from "./home.js";
import { initPaneHead, paneHeadView } from "./paneHead.js";
import { initPart, partView } from "./frame.js";
import { focusTarget, focusPane } from "./focus.js";
import { RECENT, switchProfile, swipe, openProfileMenu, profileCounts } from "./profiles.js";
import { lcars, cardColor, openOwn, LCARS_LAYOUT, keepStandard, KEPT, standardLayout, noteStandard } from "./look.js";
import { label as caps, cardHead, cardBody, footBar, rings, shell } from "./lcars.js";
import { icon, WORDS, mark, programIcon, clean, leadPane, tabLabel } from "./ui.js";
import { isAgent } from "./kinds.js";
import { USAGE } from "./usage.js";
import { expand, shortPath, splitArgs, joinArgs, parseEnv, formatEnv, agentRun, agentArgv, spaceRun, resumeArgv, closedEntry, newTab, newProgramTab, folderExists, remoteFolder, homeTab, addHome, HOME_NAME, OLD_HOME_NAMES, sessionTitle, openEditor } from "./launch.js";
import { BUILTINS, INSTALLED_SCRIPT, installedIds, projectFiles, menuRows, baseName, customEditors, editorOf, worktreeChoices, editorGroups } from "./editors.js";

const HISTORY_MAX = 50;
const SWITCH_MS = 3000; // a switch ends this long after the last alt-tab, if alt-up is not seen
// Every space in this file carries the mod's own folder for it (see folderOf).
const spaces = () => withFolders(herdrSpaces());
// Done and idle share a group, so viewing a done space moves nothing.
const GROUPS = { blocked: 0, working: 1, done: 2, idle: 2 };
const WAIT_MS = 5000;
const groupOf = (status) => GROUPS[status] ?? 3;
// A machine whose layout Herdr has read; null, this computer, always counts.
const machineReady = (name) => name === null || machines().some((m) => m.name === name && m.layout === "ready");

// The active space's header and frame: one color in light and dark themes alike
// (burnt yellow unless the settings say otherwise), with dark or white text,
// whichever reads better on it.
function inkOn(hex) {
  const lin = (i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const base = 0.2126 * lin(1) + 0.7152 * lin(3) + 0.0722 * lin(5) > 0.18 ? "#1a1405" : "#ffffff";
  return { fg: base, dim: `${base}bb`, hover: `${base}2e` };
}
// Black or white on an LCARS card color.
// Black too for a color that inkOn cannot read.
function cardInk(color) {
  const hex = color.replace(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i, "#$1$1$2$2$3$3");
  return /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(hex) && inkOn(hex).fg === "#ffffff" ? "#ffffff" : "#000000";
}
const HEX = /^#[0-9a-fA-F]{6}$/;
const highlight = () => (HEX.test(prefs().highlight) ? prefs().highlight : PREFS_DEFAULT.highlight);
const SWATCHES = ["#d4a017", "#e07b39", "#d9534f", "#d6589b", "#8e6bd8", "#4a7fd6", "#1f9e9e", "#4a9e52"];
const ICONS = ["💼", "🏠", "🧪", "🛠", "📚", "🎮", "⭐", "🌐", "🚀", "🎨"];
// "<1m", "4m", "2h", "3d".
function ago(at) {
  const m = Math.floor(Math.max(0, Date.now() - at) / 60000);
  return m < 1 ? "<1m" : m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h` : `${Math.floor(m / 1440)}d`;
}

// The git line's tooltip: the folder, then the worktree and the counts in words.
const gitTip = (s, g) => [shortPath(s.folder), g.worktree ? "worktree" : "",
  g.conflicts ? `${g.conflicts} with conflicts` : "", g.staged ? `${g.staged} staged` : "", g.changed ? `${g.changed} modified` : "",
  g.untracked ? `${g.untracked} untracked` : "", g.ahead ? `${g.ahead} to push` : "", g.behind ? `${g.behind} to pull` : ""].filter(Boolean).join(" · ");

// Background shells listed under an agent; the rest fold into one line.
const SHELLS_SHOWN = 2;
const PINNED_TIP = "Pinned: stays when its terminals close";
// "Working for 3m", "Done 3m ago": an agent's status with how long it has held it.
function statusTip(status, since) {
  return status === "done" ? `${WORDS.done} ${ago(since)} ago` : `${WORDS[status]} for ${ago(since)}`;
}

// What a pane shows: its given name, an agent's title, or the program and what it set.
// `own`: the title in an agent's transcript, which the terminal title can miss.
function paneLabel(p, own = null) {
  if (p.name) return p.name;
  const prog = p.program?.name ?? "";
  if (isAgent(p)) return own || p.title || prog;
  return p.title && p.title !== prog ? `${prog} · ${p.title}` : prog || p.title || "terminal";
}

// The parts of the menus and dialogs, in both looks.
function button(t, id, label, primary, action) {
  const el = h_flex().id(id).h(30).flex_none().items_center().border_1().cursor_pointer().hover((s) => s.opacity(0.88)).on_click(action);
  if (lcars()) return el.px(18).rounded(15).border_color(primary ? t.accent : t.input)
    .when(primary, (el) => el.bg(t.accent))
    .text_color(primary ? t.accent_foreground : t.foreground).child(caps(label, 15));
  return el.px(12).rounded(8).border_color(primary ? t.solid : t.input).bg(primary ? t.solid : t.raised)
    .text_color(primary ? t.solid_foreground : t.foreground).text_size(12.5).font_medium().child(label);
}

// A section label; `named` when the text is a name, which keeps its case.
function fieldLabel(t, text, named = false) {
  if (lcars() && !named) return caps(text, 14).text_color(t.muted);
  return div().text_size(12).font_medium().text_color(t.muted).child(text);
}

function field(t, label, input, { hint = null, extra = null, named = false } = {}) {
  return v_flex().gap(6)
    .child(fieldLabel(t, label, named))
    .child(h_flex().gap(8)
      .child(div().flex_1().min_w(0).h(34).px(10).flex().items_center().rounded(8).border_1().border_color(t.input).bg(t.background)
        .child(Input.new(input).w_full().text_size(13).text_color(t.foreground)))
      .when(Boolean(extra), (el) => el.child(extra)))
    .when(Boolean(hint), (el) => el.child(div().text_size(11.5).text_color(t.dim).child(hint)));
}

// A choice in a dialog. LCARS fills the chosen one and checks it.
function choiceChip(t, id, on, enabled = true) {
  const look = lcars();
  const el = h_flex().id(id).h(26).gap(5).items_center();
  if (look) el.px(11).rounded(13).bg(on ? t.accent : t.raised).text_color(on ? t.accent_foreground : t.foreground);
  else el.px(8).rounded(6).border_1().border_color(on ? t.foreground : t.border);
  if (on) {
    if (look) el.font_bold().child(icon("check", 11).text_color(t.accent_foreground));
    else el.bg(t.selected).font_semibold();
  }
  if (enabled) {
    el.cursor_pointer();
    if (!look || !on) el.hover((st) => st.bg(t.hover));
  }
  return el;
}

// `named`: the label holds a name or a command, which keeps its case in LCARS.
function popupItem(t, overlay, key, label, action, { right = null, danger = false, outlined = false, named = false } = {}) {
  const look = lcars();
  return h_flex().id(key).h(28).px(10).gap(8).items_center().rounded(look ? 14 : 6).cursor_pointer()
    .when(look, (el) => el.flex_none())
    .text_color(danger ? t.blocked : t.foreground).hover((s) => s.bg(t.hover))
    .when(outlined, (el) => el.border_1().border_color(t.foreground))
    .on_click(() => { closeOverlay(overlay); action(); })
    .child(div().flex_1().min_w(0).truncate().child(look && !named ? caps(label, 15) : label))
    .when(Boolean(right), (el) => el.child(right));
}
const separator = (t) => (lcars() ? div().h(3).flex_none().mx(6).my(4).rounded(2).bg(t.ansi5) : div().h(1).mx(6).my(4).bg(t.border));
const rule = (t) => div().h(1).flex_none().bg(lcars() ? t.ansi5 : t.border);
const section = (t, text) => div().px(10).pt(6).pb(3).text_size(11).text_color(t.dim)
  .when(lcars(), (el) => el.flex_none()).child(lcars() ? caps(text, 13) : text);

// The content of a menu or dialog. In LCARS, `framed` puts the elbow around it.
function content(t, id, dialog = false) {
  const el = v_flex().id(id);
  if (lcars()) {
    el.min_h(0).overflow_y_scroll().bg(t.popover).rounded_l(14).text_color(t.foreground);
    return dialog ? el.pl(18).pr(20).py(16).gap(13) : el.pl(4).pr(6).py(6).gap(1).text_size(12.5);
  }
  if (dialog) return el.w_full().p(20).gap(14).bg(t.popover).text_color(t.foreground);
  return el.size_full().p(5).gap(1).bg(t.popover).text_size(12.5);
}

// `title` is for the LCARS frame's top bar; the standard look draws its own heading.
// A popup is as tall as it was opened, so its frame sits at the top and ends with its content.
function framed(t, body, { title = null, dialog = false } = {}) {
  if (!lcars()) return body;
  const frame = shell(t, body, title);
  return dialog ? frame : v_flex().size_full().child(frame);
}
// What a menu or dialog shows once its space or profile is gone.
function gone(t, text, dialog = false) {
  if (!lcars()) return v_flex().p(dialog ? 20 : 10).bg(t.popover).child(text);
  return framed(t, content(t, "gone", dialog).child(text), { dialog });
}
const heading = (text) => div().text_size(15).font_semibold().child(text);

// Focuses the agent that most recently began to wait for input, other than the focused one.
function toWaiting() {
  const [a] = agents().filter((x) => x.status === "blocked" && !x.focused).sort((x, y) => y.seq - x.seq);
  if (a) run("agent.focus", { terminal: a.address });
}

// Profiles in this order come first in Herdr's space order too (see groupOrder).
function moveProfile(id, by) {
  const profiles = [...data().profiles];
  const i = profiles.findIndex((p) => p.id === id), j = i + by;
  if (i < 0 || j < 0 || j >= profiles.length) return;
  profiles.splice(j, 0, profiles.splice(i, 1)[0]);
  save({ profiles });
}

const openSettings = () => openOwn({ mod: MOD, kind: "dialog", width: 460, props: { settings: true } });
const openSpaceSettings = (id) => openOwn({ mod: MOD, kind: "dialog", width: 480, props: { spaceSettings: id } });

// `kind`: "popup" at the pointer, or a centered "dialog". `cwd` serves only when `pane` is null.
// Tall enough for the header and every editor it may list; a longer list scrolls.
function openEditorOverlay(kind, space, pane, cwd = null) {
  const rows = BUILTINS.length + customEditors(prefs().editors).length;
  const size = kind === "popup" ? { width: 300, height: Math.min(40 + 29 * rows, 420) } : { width: 320 };
  openOwn({ mod: MOD, kind, ...size, props: { editorMenu: { space, pane, cwd } } });
}

function selectTab(space, tab) {
  if (!space.active) run("space.select", { id: space.id });
  run("tab.select", { id: tab.id });
}

function unfoldSidebar() {
  setShared("sidebar.collapsed", false);
  run("layout.resize", { id: "sidebar", px: shared("sidebar.width") ?? 268 });
}

// To the rail, as Herdr's own brand row does it.
function foldSidebar() {
  setShared("sidebar.width", find(layout(), "sidebar")?.size?.px);
  // Mods edited before the rail went by width still read the flag.
  setShared("sidebar.collapsed", true);
  run("layout.resize", { id: "sidebar", px: window()?.platform === "macos" ? 76 : 44 });
}

// From this width, the LCARS "Spaces" row has its full sizes.
const wideHead = () => sidebarWidth() >= 226;

export default class SpacesPlus extends View {
  init(_props, cx) {
    const p = props() ?? {};
    this.overlay = p.overlay;
    if (p.part) return initPart(this, p.part, cx);
    if (p.home) return this.initHome(p, cx);
    if (p.menu) { this.role = "menu"; this.target = p.menu; return; }
    if (p.add) return this.initAdd(p, cx);
    if (p.profileMenu) { this.role = "profileMenu"; return; }
    if (p.profileDelete) return this.initProfileDelete(p);
    if (p.profileEdit) return this.initProfileEdit(p, cx);
    if (p.newSpace) return this.initNewSpace(p, cx);
    if (p.spaceSettings) return this.initSpaceSettings(p, cx);
    if (p.settings) return this.initSettings(cx);
    if (p.tabs) return this.initTabs(p, cx);
    if (p.editorMenu) return this.initEditorMenu(p, cx);
    if (p.pane) return initPaneHead(this, cx);
    this.initSidebar(cx);
  }

  // ---- sidebar ----

  initSidebar(cx) {
    this.role = "sidebar";
    this.barWidth = 0;
    this.nameWidths = new Map(); // space id -> { shown, full } widths of an LCARS card's name
    this.branchWidths = new Map(); // space id -> { full } width of an LCARS card's branch
    this.headWidths = new Map(); // space id -> { shown, full } widths of an LCARS card's folder head
    this.known = new Set(herdrSpaces().map((s) => s.id));
    // Auto sort, in memory: entries { profile, group, fresh, wait } by space id,
    // whether the startup read happened, the last tick's switch, and whether the sort is live.
    this.sort = { e: new Map(), started: false, was: undefined, live: false };
    this.git = new Git();
    this.recording = new Set();
    this.agents = new AgentWork();
    LIVE.work = this.agents;
    LIVE.git = this.git;
    this.handle = cx.focus_handle();
    this.nav = [];
    this.cursor = null;
    this.back = null; // where Esc returns: { pane, terminal } from focused()
    // address -> the terminal's sessions, in the order they were last seen: { app?, session, space, title?, cwd, dir }.
    // A Claude entry has a title and no app.
    // A Vibe entry has app and no title.
    // A session moves to the end each time it is seen.
    this.sessions = new Map();
    this.pruned = 0;
    this.switching = null; // while alt is held: { list, at, stay, last }
    this.pressed = null; // a space whose header is held down (a drag)
    this.over = null;
    try { this.otherFolded = localStorage.getItem("other.folded") === "1"; } catch { this.otherFolded = false; }
    // Where the sidebar reads what it draws: Herdr and the mod's readings, or the demo's.
    this.live = { spaces, panes, terminals, agents, data, git: (f) => this.git.get(f), work: (a) => this.agents.get(a), command: (a) => this.agents.command(a),
      title: (a) => { const w = this.agents.get(a); return w?.app === "vibe" ? w.title : w?.id ? USAGE.claude.of(w.id)?.title ?? null : null; } };
    this.demo = LIVE.demo;
    this.src = this.demo ?? this.live;
    if (checking()) return;
    cx.spawn(async (cx) => { await migrate(); cx.notify(); });
    cx.timer.every(400, (cx) => this.tick(cx));
    cx.spawn(async (cx) => {
      for (;;) {
        const c = String(await nextCommand()).split(".").pop();
        const front = spaces().find((s) => s.active);
        if (c === "newTab") newTab(front);
        else if (c === "newAgent") newTab(front, this.argvIn(front));
        else if (c === "newSpace") this.openNewSpace();
        else if (c === "focus") this.takeFocus();
        else if (c === "focusSidebar") this.cycleFocus();
        else if (c === "back") { this.inTabs = null; this.goBack(); }
        else if (c === "spaceBack") this.step(1, cx);
        else if (c === "spaceForward") this.step(-1, cx);
        else if (c === "settings") openSettings();
        else if (c === "toggleInactive") savePrefs({ hideInactive: !prefs().hideInactive });
        else if (c === "toggleRight") toggleRight();
        else if (c === "spaceSettings" && front) openSpaceSettings(front.id);
        else if (c === "openInEditor") this.editorForFocused();
        else if (/^profile[1-9]$/.test(c)) this.toProfile(Number(c.slice(7)));
        else if (c === "waiting") toWaiting();
        else if (c === "demo") { LIVE.demo = this.demo = this.demo ? null : demoSource(); tellDemoChanged(); }
        cx.notify();
      }
    });
  }

  // A space with no folder of its own yet takes its first terminal's, once.
  handleRequest(cx) {
    const r = shared(REQUEST);
    if (!r || r.id === this.lastRequest) return;
    this.lastRequest = r.id;
    setShared(REQUEST, null);
    const s = spaces().find((x) => x.id === r.space);
    if (!s) return;
    if (r.kind === "newTab") cx.spawn(async () => { await newTab(s, r.argv ?? null, r.name ?? null); });
    else if (r.kind === "programTab") cx.spawn(async (cx) => {
      const tab = await newProgramTab(s, r.argv);
      if (!tab) return;
      // Shown and named once Herdr has made the tab (a moment).
      for (let i = 0; i < 20 && !herdrSpaces().some((x) => x.tabs.some((t) => t.id === tab)); i++) await cx.sleep(100);
      run("space.select", { id: s.id });
      run("tab.select", { id: tab });
      if (r.name) run("tab.rename", { id: tab, name: r.name });
    });
    else if (r.kind === "openEditor") cx.spawn(async () => { await openEditor(r.editor, r.folder, r.path); });
  }

  // Live Claude sessions' own titles, through the home tab's transcript reader.
  readTitles(cx) {
    if (window()?.visible === false) return;
    const sessions = panes().filter((p) => p.terminal && p.program?.key === "claude")
      .map((p) => this.agents.get(p.terminal)).filter((w) => w?.id).map((w) => ({ dir: w.dir || "", id: w.id }));
    if (sessions.length) cx.spawn(async (cx) => { if (await USAGE.claude.refresh(sessions)) cx.notify(); });
    const pi = panes().filter((p) => p.terminal && !p.terminal.includes("/") && p.program?.key === "pi" && p.cwd).map((p) => expand(p.cwd));
    if (pi.length) cx.spawn(async (cx) => { if (await USAGE.pi.refresh(pi)) cx.notify(); });
  }

  // Sessions of closed terminals go to their space's "Recently closed", to resume.
  trackSessions(cx) {
    if (!machines().some((m) => m.name === null && m.layout === "ready")) return;
    const sp = herdrSpaces(), spaceOfTab = new Map(sp.flatMap((s) => s.tabs.map((tab) => [tab.id, s.id])));
    for (const p of panes()) {
      if (!p.terminal || p.terminal.includes("/")) continue;
      const w = this.agents.get(p.terminal);
      const vibe = w?.app === "vibe";
      if (!w?.id || !(vibe || p.program?.key === "claude")) continue;
      const seen = this.sessions.get(p.terminal) ?? [];
      const entry = { session: w.id, space: spaceOfTab.get(p.tab), cwd: p.cwd, dir: w.dir ?? "" };
      if (vibe) entry.app = "vibe";
      else {
        // While Claude exits, the pane's title is the terminal's address: keep the last real one.
        const title = clean(p.title), before = seen.at(-1);
        entry.title = title && title !== p.terminal ? title : before?.session === w.id ? before.title : "Claude session";
      }
      // The ones before stay: closedEntry picks among them.
      this.sessions.set(p.terminal, [...seen.filter((e) => e.session !== w.id), entry]);
    }
    const live = new Set(terminals().filter((t) => t.state === "live").map((t) => t.address));
    for (const [address, seen] of this.sessions) {
      if (live.has(address)) continue;
      this.sessions.delete(address);
      const { space } = seen.at(-1);
      if (!space || !sp.some((s) => s.id === space)) continue;
      cx.spawn(async () => {
        const entry = await closedEntry(seen);
        if (entry) addClosed(space, entry);
      });
    }
  }

  // Closed Claude sessions take Claude Code's own title, read once from each transcript.
  titleClosed(cx) {
    if (this.titling) return;
    const todo = Object.values(closedAll()).flat().filter((e) => !e.titled);
    if (!todo.length) return;
    this.titling = true;
    cx.spawn(async (cx) => {
      const titles = new Map();
      for (const e of todo) titles.set(e.session, await sessionTitle(e.dir, e.session));
      const named = (e) => (titles.has(e.session) ? { ...e, title: titles.get(e.session) || e.title, titled: true } : e);
      setShared(CLOSED, Object.fromEntries(Object.entries(closedAll()).map(([space, list]) => [space, list.map(named)])));
      this.titling = false;
      cx.notify();
    });
  }

  // What the mod keeps about spaces that are gone, now and then. Only spaces of
  // this computer, once its layout is read: remote ones may not be loaded yet.
  prune() {
    const now = Date.now();
    if (now - this.pruned < 30000) return;
    this.pruned = now;
    if (!machines().some((m) => m.name === null && m.layout === "ready")) return;
    const ids = new Set(herdrSpaces().map((s) => s.id));
    if (!ids.size) return;
    for (const id of this.sort.e.keys()) if (!ids.has(id)) this.sort.e.delete(id);
    const keep = (map) => Object.fromEntries(Object.entries(map ?? {}).filter(([id]) => id.includes("/") || ids.has(id)));
    const d = data();
    const next = { of: keep(d.of), folded: keep(d.folded), folders: keep(d.folders), spaceAgents: keep(d.spaceAgents) };
    if (["of", "folded", "folders", "spaceAgents"].some((k) => Object.keys(next[k]).length !== Object.keys(d[k]).length)) save(next);
    const closed = closedAll();
    if (Object.keys(keep(closed)).length !== Object.keys(closed).length) setShared(CLOSED, keep(closed));
  }

  // Claude config folders to probe: the default, and each profile's CLAUDE_CONFIG_DIR.
  configDirs() {
    const dirs = new Set([""]);
    for (const p of data().profiles) {
      const dir = expand(p.agent?.env?.CLAUDE_CONFIG_DIR ?? "");
      if (dir && dir.replace(/\/+$/, "") !== expand("~/.claude")) dirs.add(dir);
    }
    return [...dirs];
  }

  // Vibe's folders: the default, and each profile's VIBE_HOME.
  vibeDirs() {
    const dirs = [expand("~/.vibe"), ...data().profiles.map((p) => expand(p.agent?.env?.VIBE_HOME ?? ""))];
    return [...new Set(dirs.map((dir) => dir.replace(/\/+$/, "")).filter(Boolean))];
  }

  // A terminal can sit in a folder that was removed since, so it must exist.
  recordFolders(cx) {
    const d = data(), ps = panes();
    for (const s of herdrSpaces()) {
      if (d.folders[s.id] || s.machine || this.recording.has(s.id)) continue;
      const live = liveFolder(s, ps);
      if (!live) continue;
      this.recording.add(s.id);
      cx.spawn(async () => {
        if (await folderExists(live) && !data().folders[s.id]) save({ folders: { ...data().folders, [s.id]: live } });
        this.recording.delete(s.id);
      });
    }
  }

  // The shown space changed (Herdr's keys, the picker, a click): show its profile.
  // Only on a change, so picking a profile with no spaces doesn't jump back.
  followFront(sp) {
    const front = sp.find((s) => s.active)?.id ?? null;
    if (front === this.front) return false;
    this.front = front;
    this.visit(front);
    const d = data(), id = profileOf(front, d);
    if (!id || id === d.active) return false;
    save({ active: id });
    return true;
  }

  // The profile at `n` (from 1) in the selector.
  toProfile(n) {
    const p = data().profiles[n - 1];
    if (p && !this.demo) switchProfile(p.id, RECENT.ids);
  }

  // Spaces visited, the last first. Spaces passed while alt is held don't count.
  visit(id) {
    if (!id || this.switching) return;
    RECENT.ids = [id, ...RECENT.ids.filter((x) => x !== id)].slice(0, HISTORY_MAX);
  }

  // alt-tab: a step `by` down (1) or up (-1) the recent spaces, as an app switcher.
  // The sidebar holds the keyboard to see alt go up, which ends the switch:
  // a shown space can take it, so the sidebar takes it back until then.
  step(by, cx) {
    let w = this.switching;
    if (!w) {
      const sp = herdrSpaces(), ids = new Set(sp.map((s) => s.id)), front = sp.find((s) => s.active)?.id;
      const list = [front, ...RECENT.ids.filter((x) => x !== front)].filter((x) => x && ids.has(x));
      if (list.length < 2) return;
      w = this.switching = { list, at: 0, stay: this.handle.is_focused() };
      this.takeFocus();
      cx.spawn(async (cx) => {
        while (this.switching === w) {
          if (!this.handle.is_focused()) this.handle.focus();
          await cx.sleep(20);
        }
      });
    }
    w.at = (w.at + by + w.list.length) % w.list.length;
    w.last = Date.now();
    this.cursor = `s:${w.list[w.at]}`;
    run("space.select", { id: w.list[w.at] });
  }

  // `refocus`: give the keyboard to the space switched to, unless the sidebar had it before.
  endSwitch(refocus) {
    const w = this.switching;
    if (!w) return;
    this.switching = null;
    this.visit(w.list[w.at]);
    if (refocus && !w.stay && this.handle.is_focused()) { this.back = null; this.goBack(); }
  }

  // Herdr's own order (space.next, cmd-1..9) grouped by profile, in the order of
  // the profile list, then spaces in none. Inside a group the order stays, or with
  // the auto sort, follows `nearestOrder`. The same moves aren't sent again until
  // Herdr had a moment to apply them. Returns whether the paused count changed.
  groupOrder(sp, d) {
    const rank = (id) => {
      const i = d.profiles.findIndex((p) => p.id === profileOf(id, d));
      return i < 0 ? d.profiles.length : i;
    };
    const local = sp.filter((s) => !s.machine);
    const order = local.map((s) => s.id);
    const sorting = this.sort.live && !this.demo;
    const ranked = local.map((s, i) => ({ id: s.id, i, r: rank(s.id) }))
      .sort((a, b) => a.r - b.r || a.i - b.i);
    // Inside a profile: keepGroups gave each space an entry.
    const targetOf = (byStatus) => {
      const target = [];
      for (let r = 0; r <= d.profiles.length; r++) {
        const ids = ranked.filter((x) => x.r === r).map((x) => x.id);
        if (!byStatus || r === d.profiles.length) { target.push(...ids); continue; }
        target.push(...nearestOrder(ids.map((id) => ({ id, ...this.sort.e.get(id) }))));
      }
      return target;
    };
    // While the pointer is over the list, the status sort waits, so no space moves under a click.
    // `held` counts the spaces it will move when the pointer leaves.
    const paused = sorting && this.hovering;
    const target = targetOf(sorting && !paused);
    const held = paused ? moves(target, targetOf(true)).length : 0;
    const changed = held !== this.held;
    this.held = held;
    if (order.every((id, i) => id === target[i])) {
      this.ordering = null;
      if (!paused) for (const e of this.sort.e.values()) e.fresh = false;
      return changed;
    }
    const key = JSON.stringify([order, target]);
    if (this.ordering?.key === key && Date.now() - this.ordering.at < 1500) return changed;
    this.ordering = { key, at: Date.now() };
    for (const m of moves(order, target)) run("space.move", { id: m.id, index: m.index + 1 });
    return changed;
  }

  // Auto sort entries for local spaces in a profile: the group a space is in, and whether
  // it joined it since the order was last right (fresh: it moves before others on a tie).
  // Each tick, only while the switch is on and the startup read happened: drop the entries that
  // no longer fit, then find the joins. A new space and a space that turns blocked join at once.
  // Any other group change joins after WAIT_MS on its new status; the entry keeps the old group
  // until then, and a return to the old group drops the wait.
  // A space absent from the read keeps its group but loses its wait, until `prune()` drops it.
  keepGroups(sp, d) {
    const st = this.sort, on = Boolean(prefs().autoSort), now = Date.now();
    const local = sp.filter((s) => !s.machine);
    const startup = !st.started && local.length > 0 && machines().some((m) => m.name === null && m.layout === "ready");
    const switchedOn = on && st.was === false;
    st.was = on;
    if (startup) st.started = true;
    st.live = on && st.started;
    if (!on) { st.e.clear(); return; }
    if (!st.started) return;
    const baseline = startup || switchedOn;
    if (baseline) st.e.clear();
    const joins = [];
    for (const s of sp) {
      let e = st.e.get(s.id);
      const profile = s.machine ? null : profileOf(s.id, d), group = groupOf(s.status);
      if (e && e.profile !== profile) { st.e.delete(s.id); e = undefined; }
      if (!profile) continue;
      if (!e || (group === 0 && e.group !== 0)) joins.push({ id: s.id, profile, group });
      else if (group === e.group) e.wait = null;
      else if (e.wait?.group !== group) e.wait = { group, since: now };
      else if (now - e.wait.since >= WAIT_MS) joins.push({ id: s.id, profile, group });
    }
    const seen = new Set(sp.map((s) => s.id));
    for (const [id, e] of st.e) if (!seen.has(id)) e.wait = null;
    for (const j of joins) st.e.set(j.id, { profile: j.profile, group: j.group, fresh: !baseline, wait: null });
  }

  // Home tabs made before the pin got their name.
  renameHomes(sp) {
    for (const s of sp) {
      const home = homeTab(s);
      if (OLD_HOME_NAMES.includes(home?.name)) run("tab.rename", { id: home.id, name: HOME_NAME });
    }
  }

  // A home tab goes after the space's other tabs, wherever a new or dragged tab lands.
  // A move is asked at most once a second per tab, while Herdr's tab list catches up.
  homesLast(sp) {
    this.homeMoves ??= new Map();
    for (const s of sp) {
      const home = homeTab(s);
      if (!home || home.index === s.tabs.length) continue;
      if (Date.now() - (this.homeMoves.get(home.id) ?? 0) < 1000) continue;
      this.homeMoves.set(home.id, Date.now());
      run("tab.move", { id: home.id, index: s.tabs.length });
    }
  }

  // New spaces: one made here gets its profile and home tab; one made elsewhere
  // (Herdr's own keys, the picker) joins the active profile.
  tick(cx) {
    // A switch with no alt-up seen: alt went up while the sidebar did not have the keyboard.
    const w = this.switching;
    if (w && Date.now() - w.last > SWITCH_MS) { this.endSwitch(true); cx.notify(); }
    this.handleRequest(cx);
    syncLayout(this, prefs());
    noteStandard(this);
    readPaneIcons(cx);
    // In case the sidebar's size changes before layout() has the new width.
    if (widthTier() !== this.tier || wideHead() !== this.wideHead) cx.notify();
    this.recordFolders(cx);
    this.agents.tick(cx, this.configDirs(), this.vibeDirs(), window()?.visible);
    this.readTitles(cx);
    this.trackSessions(cx);
    this.titleClosed(cx);
    this.prune();
    const sp = spaces();
    this.renameHomes(sp);
    this.homesLast(sp);
    this.unfoldOnNewTab(sp);
    this.git.tick(sp.filter((s) => !s.machine).map((s) => s.folder), cx);
    if (this.followFront(sp)) cx.notify();
    const of = this.adoptNew(sp);
    const d = of ? { ...data(), of } : data();
    this.keepGroups(sp, d);
    const held = this.groupOrder(sp, d);
    if (of || held) cx.notify();
    else {
      const want = shared(PENDING);
      if (want && Date.now() > want.until) setShared(PENDING, null);
    }
  }

  // Gives each new space its profile, and a made one its folder and home tab.
  // Returns the profile map it saved, or null when no space is new.
  adoptNew(sp) {
    const fresh = sp.filter((s) => !this.known.has(s.id));
    if (!fresh.length) return null;
    for (const s of fresh) this.known.add(s.id);
    const d = data(), of = { ...d.of }, change = { of };
    const want = shared(PENDING);
    let made = null;
    if (want) {
      const before = new Set(want.before);
      made = fresh.find((s) => !before.has(s.id)) ?? null;
      if (made) {
        setShared(PENDING, null);
        if (d.profiles.some((p) => p.id === want.profile)) of[made.id] = want.profile;
        if (want.folder) change.folders = { ...d.folders, [made.id]: want.folder };
        if (want.pin) addHome(made.id);
      }
    }
    for (const s of fresh) if (s !== made && !(s.id in of) && !s.machine) of[s.id] = d.active;
    save(change);
    return of;
  }

  profileFor(space, d = data()) {
    return d.profiles.find((p) => p.id === profileOf(space?.id, d)) ?? activeProfile(d);
  }

  // What a space starts for `program` (null: its default agent), and that with the profile's environment.
  runIn(space, d = data(), program = null, fallback = null) {
    return spaceRun(this.profileFor(space, d), d.spaceAgents?.[space?.id], program, fallback);
  }
  argvIn(space, d = data(), program = null, fallback = null) {
    return agentArgv(this.profileFor(space, d), this.runIn(space, d, program, fallback));
  }

  openNewSpace() {
    openOwn({ mod: MOD, kind: "dialog", width: 460, props: { newSpace: true } });
  }

  // A folded space opens when it gets a new tab, from any source.
  unfoldOnNewTab(sp) {
    const seen = this.tabsSeen ??= new Map(), folded = data().folded, open = [], ps = panes();
    for (const s of sp) {
      const home = homeTab(s, ps)?.id;
      const ids = new Set(s.tabs.map((t) => t.id).filter((id) => id !== home)), was = seen.get(s.id);
      seen.set(s.id, ids);
      if (was && folded[s.id] && [...ids].some((id) => !was.has(id))) open.push(s.id);
    }
    for (const id of seen.keys()) if (!sp.some((s) => s.id === id)) seen.delete(id);
    if (!open.length) return;
    const next = { ...folded };
    for (const id of open) delete next[id];
    save({ folded: next });
  }

  toggleFold(id) {
    const folded = { ...data().folded };
    if (folded[id]) delete folded[id]; else folded[id] = true;
    save({ folded });
  }

  // ---- order and drag ----

  indexOf(id) {
    return herdrSpaces().findIndex((x) => x.id === id);
  }

  // Dragging stays inside a profile (or inside Other): the order there is Herdr's.
  // It stays on one machine too, since Herdr keeps each machine's spaces together.
  // With the auto sort on, a profile's local space stays inside its status group too.
  sameGroup(a, b) {
    const d = data(), profile = profileOf(a, d);
    if (profile !== profileOf(b, d)) return false;
    const machineOf = (id) => herdrSpaces().find((x) => x.id === id)?.machine ?? null;
    const machine = machineOf(a);
    if (machine !== machineOf(b)) return false;
    if (!prefs().autoSort) return true;
    if (this.demo) return false;
    if (!profile || machine) return true;
    const x = this.sort.e.get(a), y = this.sort.e.get(b);
    return Boolean(x && y && x.group === y.group);
  }

  // Herdr's index is where the space ends up, from 1, among all spaces.
  moveSpace(from, to) {
    const index = this.indexOf(to);
    if (index >= 0) run("space.move", { id: from, index: index + 1 });
  }

  // ---- keyboard ----
  // Up/Down (or K/J) move, Enter opens, Left/Right (H/L) fold, T and A open a
  // terminal or an agent in the space, E opens the editor menu for a tab or pane row,
  // Esc goes back to the pane that had focus.

  cursorOn(key) {
    return this.cursor === key && Boolean(this.handle?.is_focused());
  }

  // cmd-shift-e: to the sidebar, then to the right sidebar's tabs (when they show), and back.
  cycleFocus() {
    if (!this.handle.is_focused() || !tabsShown()) return this.takeFocus();
    // What focused() says while the tabs have the keyboard: it changes if the person goes elsewhere.
    const f = focused();
    this.inTabs = { pane: f?.pane ?? null, terminal: f?.terminal ?? null };
    if (!askFocus()) this.inTabs = null;
  }

  takeFocus() {
    const f = focused();
    const fromTabs = this.inTabs && this.inTabs.pane === (f?.pane ?? null) && this.inTabs.terminal === (f?.terminal ?? null);
    this.inTabs = null;
    if (!this.handle.is_focused() && !fromTabs) {
      const own = f?.pane && panes().find((p) => p.pane === f.pane)?.mod === MOD;
      this.back = f && !own ? { pane: f.pane, terminal: f.terminal } : null;
    }
    this.handle.focus();
    if (!this.nav.some((n) => n.key === this.cursor)) {
      const front = herdrSpaces().find((x) => x.active);
      this.cursor = front ? `s:${front.id}` : this.nav[0]?.key ?? null;
    }
  }

  goBack() {
    const b = this.back;
    this.back = null;
    if (b?.pane && panes().some((p) => p.pane === b.pane)) run("pane.focus", { pane: b.pane });
    else if (b?.terminal && terminals().some((t) => t.address === b.terminal)) run("pane.focus", { terminal: b.terminal });
    else run("pane.go", { direction: "right" });
  }

  navKey(e, cx) {
    if (this.switching && !e.modifiers.alt) this.endSwitch(false);
    const key = e.key;
    const at = this.nav.findIndex((n) => n.key === this.cursor);
    const item = this.nav[at];
    const go = (i) => { const n = this.nav[Math.max(0, Math.min(this.nav.length - 1, i))]; if (n) this.cursor = n.key; };
    const done = () => { cx.stop_propagation(); cx.notify(); };
    if (key === "down" || key === "j") { go(at < 0 ? 0 : at + 1); return done(); }
    if (key === "up" || key === "k") { go(at < 0 ? 0 : at - 1); return done(); }
    if (key === "escape") { this.goBack(); return done(); }
    if (!item) return;
    if (key === "enter") {
      if (item.pane) { selectTab(item.space, item.tab); run("pane.focus", { pane: item.pane.pane }); }
      else if (item.tab) selectTab(item.space, item.tab);
      else run("space.select", { id: item.space.id });
      return done();
    }
    if (key === "right" || key === "l") {
      if (!item.tab && item.folded) this.toggleFold(item.space.id); else go(at + 1);
      return done();
    }
    if (key === "left" || key === "h") {
      if (item.tab) this.cursor = `s:${item.space.id}`;
      else if (!item.folded) this.toggleFold(item.space.id);
      return done();
    }
    if (key === "e" && !Object.values(e.modifiers).some(Boolean)) {
      if (item.tab) this.openEditorMenu(item.space, item.target, "dialog");
      return done();
    }
    if (key === "t") { newTab(item.space); return done(); }
    if (key === "a") { newTab(item.space, this.argvIn(item.space)); return done(); }
  }

  frame(t, s, ps, d) {
    const home = homeTab(s, ps);
    const folded = Boolean(d.folded[s.id]);
    const tabs = s.tabs.filter((tab) => tab.id !== home?.id);
    const look = this.look;
    this.nav.push({ key: `s:${s.id}`, space: s, folded });
    const rows = folded ? [] : tabs.length ? tabs.flatMap((tab) => this.tabRows(t, s, tab, ps)) : [this.emptyRow(t, s)];
    const [header, body, outline = []] = look ? this.lcarsCard(t, s, home, folded, rows) : this.standardCard(t, s, home, folded, rows);
    // Dragged over: a line where it would land, above when it moves up.
    const locked = this.dragLocked();
    const aimed = !locked && this.pressed && this.pressed !== s.id && this.over === s.id;
    const up = aimed && this.indexOf(this.pressed) > this.indexOf(s.id);
    // The header and the body clip, not the frame: the drop line is drawn outside it.
    const box = v_flex().id(`frame-${s.id}`).relative().flex_none().mb(8)
      .when(!look, (el) => el.rounded(9).border_1().border_color(s.active ? highlight() : t.border).bg(t.surface))
      .when(!locked && this.pressed === s.id && this.over !== s.id, (el) => el.opacity(0.5))
      .when(Boolean(aimed), (el) => el.child(div().absolute().left(0).right(0).h(2).bg(look ? t.foreground : t.accent)
        .when(up, (line) => line.top(-5)).when(!up, (line) => line.bottom(-5))))
      .child(header);
    return box.children([body, ...outline].filter(Boolean));
  }

  // In demo mode with the auto sort on, a drag does nothing.
  dragLocked() {
    return prefs().autoSort && Boolean(this.demo);
  }

  // The parts of a card that stand for its space: a click selects it, a right-click opens its menu, a drag moves it.
  spaceTarget(el, s) {
    const locked = this.dragLocked();
    return el.cursor_pointer()
      .on_click(() => run("space.select", { id: s.id }))
      .on_mouse_down("right", () => this.openMenu(s.id))
      .on_mouse_down("left", () => { if (!locked) { this.pressed = s.id; this.over = s.id; } })
      .on_mouse_move((_e, cx) => {
        if (!locked && this.pressed && this.over !== s.id && this.sameGroup(this.pressed, s.id)) { this.over = s.id; cx.notify(); }
      })
      .on_mouse_up("left", (_e, cx) => {
        const from = this.pressed;
        this.pressed = null; this.over = null;
        if (!locked && from && from !== s.id && this.sameGroup(from, s.id)) this.moveSpace(from, s.id);
        cx.notify();
      });
  }

  // The standard look's header, flush with the frame, and its rows: [header, body or null].
  standardCard(t, s, home, folded, rows) {
    const color = highlight();
    // Text on the header block: the ink for the active space's color, the theme's elsewhere.
    const ink = s.active ? inkOn(color) : { fg: t.foreground, dim: t.dim, hover: t.hover };
    const tool = (key, tip, action, child) => div().id(key).size(20).flex_none().flex().items_center().justify_center().rounded(4)
      .text_color(ink.dim).hover((st) => st.bg(ink.hover).text_color(ink.fg)).tooltip(tip)
      .on_click((_e, cx) => { cx.stop_propagation(); action(); })
      .child(child);
    const status = folded && s.status && s.status !== "idle" ? mark(t, s.status, `fold-${s.id}`) : null;
    const row = h_flex().h(30).px(6).gap(6).items_center()
      .child(div().id(`fold-${s.id}`).size(18).flex_none().flex().items_center().justify_center().rounded(4)
        .text_color(ink.dim).hover((st) => st.bg(ink.hover).text_color(ink.fg))
        .on_click((_e, cx) => { cx.stop_propagation(); this.toggleFold(s.id); })
        .child(icon(folded ? "chevron-right" : "chevron-down", 11)))
      .child(div().flex_1().min_w(0).truncate().text_color(ink.fg).font_medium().child(s.name))
      .when(Boolean(s.machine), (el) => el.child(div().id(`machine-${s.id}`).flex_none().text_color(ink.dim).tooltip(`On ${s.machine}`).child(svg(`mods/${MOD}/globe.svg`).size(11).flex_none())))
      .when(Boolean(home) && !folded, (el) => el.child(div().id(`pinned-${s.id}`).flex_none().text_color(ink.dim).tooltip(PINNED_TIP).child(icon("pin", 11))))
      .when(Boolean(status), (el) => el.child(status))
      .when(!folded, (el) => el.child(tool(`add-${s.id}`, "New tab", () => this.openAdd(s.id), icon("plus", 12))))
      .child(tool(`more-${s.id}`, "Space menu", () => this.openMenu(s.id), "⋯"));
    const g = s.machine ? null : this.src.git(s.folder);
    const path = folded ? null : g ? this.gitLine(t, s, g, ink)
      : s.folder ? div().pl(30).pr(8).pb(4).text_size(11).text_color(ink.dim).truncate().child(shortPath(s.folder)) : null;
    const outlined = this.cursorOn(`s:${s.id}`);
    // The header row and its git or folder line, on one background: rounded only on top, inside the frame's border (folded: nothing is below).
    const header = this.spaceTarget(v_flex().id(`head-${s.id}`).overflow_hidden().rounded_t(8).when(folded, (el) => el.rounded_b(8))
      .bg(s.active ? color : t.selected)
      .when(!s.active, (el) => el.hover((st) => st.bg(t.hover)))
      .when(outlined, (el) => el.border_1().border_color(t.foreground)), s)
      .child(row).when(Boolean(path), (el) => el.child(path));
    return [header, rows.length ? v_flex().p(3).overflow_hidden().rounded_b(8).children(rows) : null];
  }

  // The LCARS look's title bar, then the rows, the git or folder line and the footer bar:
  // [header, body or null, the keyboard outline to draw over both].
  lcarsCard(t, s, home, folded, rows) {
    const rail = this.rail, thin = this.tier === 0;
    const color = cardColor(t, s), ink = cardInk(color);
    const stop = (_e, cx) => cx.stop_propagation();
    // A button on the card's color.
    // The hover tint lies over the color below it.
    const button = (key, tip, action, child) => div().id(key).size_full().flex().items_center().justify_center()
      .text_color(ink).hover((st) => st.bg(`${ink}2e`)).tooltip(tip).role("button").accessibility_label(tip)
      .on_mouse_down("left", stop)
      .on_click((_e, cx) => { cx.stop_propagation(); action(); })
      .child(child);
    const more = (key, size) => button(key, "Space menu", () => this.openMenu(s.id), div().text_size(size).font_bold().child("⋯"));
    const fold = div().id(`fold-${s.id}`).size(24).flex_none().flex().items_center().justify_center().rounded(4)
      .when(thin, (el) => el.pr(4)).text_color(ink).hover((st) => st.bg(`${ink}2e`)).tooltip(folded ? "Unfold" : "Fold").role("button").accessibility_label(folded ? "Unfold" : "Fold")
      .on_click((_e, cx) => { cx.stop_propagation(); this.toggleFold(s.id); })
      .child(svg(`mods/${MOD}/fold-${folded ? "closed" : "open"}.svg`).size(11).flex_none());
    const status = s.status && s.status !== "idle" ? mark(t, s.status, `space-${s.id}`) : null;
    // A folded card on a rail with a status mark drops its globe, so the mark fits.
    // The narrowest rail has no room for a globe or a name.
    const globe = s.machine && !thin && !(rail && folded && status)
      ? div().id(`machine-${s.id}`).flex_none().when(rail, (el) => el.mr(3)).text_color(t.foreground).tooltip(`On ${s.machine}`).child(svg(`mods/${MOD}/globe.svg`).size(12).flex_none())
      : null;
    const cap = folded && !rail ? div().w(30).h(26).flex_none().bg(color).rounded_r(12).child(more(`more-${s.id}`, 15).rounded_r(12)) : null;
    const outline = this.cursorOn(`s:${s.id}`) ? rings(t, folded, rail) : [];
    const header = this.spaceTarget(cardHead(t, { id: s.id, color, folded, active: s.active, fold, cap,
      title: [status, globe, thin ? null : this.cardName(t, s)], narrow: rail ? (thin ? 20 : 24) : null }), s);
    if (folded) return [header, null, outline];

    const g = s.machine ? null : this.src.git(s.folder);
    const line = thin ? null : g ? this.footGit(t, s, g) : s.folder ? this.footPath(t, s) : null;
    const key = (child) => div().w(24).h(18).flex_none().bg(color).child(child);
    const keys = [
      ...(rail ? [] : g?.links ?? []).map((l, i) => [`web-${s.id}-${i}`, l.tip, () => this.openUrl(l.url), svg(`mods/${MOD}/${l.art}.svg`).size(11)]),
      ...(thin ? [] : [[`add-${s.id}`, "New tab", () => this.openAdd(s.id), icon("plus", 12)]]),
    ].map((k) => key(button(...k)));
    keys.push(key(more(`more-${s.id}`, 14).rounded_r(9)).rounded_r(9));
    const pin = home && !rail
      ? div().id(`pinned-${s.id}`).flex_none().text_color(ink).tooltip(PINNED_TIP).child(icon("pin", 11))
      : null;
    const foot = line ? this.spaceTarget(div().id(`foot-${s.id}`), s).child(line) : null;
    const bar = this.spaceTarget(footBar(color, { id: s.id, pin, keys, rail }), s);
    return [header, cardBody(t, { color, active: s.active, bar, rows: foot ? [...rows, foot] : rows }), outline];
  }

  // An on_size_change handler that keeps the width as `key` of `id`'s entry in `widths`, and redraws on a change.
  keepWidth(widths, id, key) {
    return (size, cx) => {
      const entry = widths.get(id);
      if (entry?.[key] !== size.width) { widths.set(id, { ...entry, [key]: size.width }); cx.notify(); }
    };
  }

  // A width that `keepWidth` kept, in the units of a style, or undefined before the first one.
  measuredWidth(widths, id) {
    const width = widths.get(id)?.width;
    return width === undefined ? width : width / (settings().zoom || 1);
  }

  // The name in an LCARS title bar, on one line, with a tooltip when it is cut.
  // A hidden copy gives its full width.
  // At 16.4px, Antonio's accents, cedillas and tails span the bar's 24px.
  // The 21px line and the 3px below it put the baseline 19px down the bar.
  cardName(t, s) {
    const width = this.nameWidths.get(s.id) ?? {};
    const name = () => caps(s.name, 16.4).line_height(21 / 16.4).pb(3);
    return div().id(`title-${s.id}`).relative().min_w(0).overflow_hidden()
      .when(width.full > width.shown + 0.5, (el) => el.tooltip(s.name))
      // A rail cuts the name at the card's edge, with no ellipsis.
      .child(name().id(`name-${s.id}`).overflow_hidden().whitespace_nowrap().when(!this.rail, (el) => el.truncate()).text_color(t.foreground).on_size_change(this.keepWidth(this.nameWidths, s.id, "shown")))
      .child(name().id(`full-${s.id}`).absolute().top(0).left(0).opacity(0).whitespace_nowrap().on_size_change(this.keepWidth(this.nameWidths, s.id, "full")));
  }

  // An LCARS card's git line.
  // The branch keeps 96px, or its full width when shorter, and the counts wrap.
  // A hidden copy gives the branch's full width.
  // A rail shows the branch's last part and the merge mark only.
  footGit(t, s, g) {
    const branch = g.branch ?? "detached";
    const line = h_flex().id(`git-${s.id}`).gap_x(5).min_h(20).py(1.5).px(4).text_size(11.5).line_height(1.5)
      .text_color(t.dim).tooltip(`${branch} · ${gitTip(s, g)}`);
    const art = () => div().flex_none().child(icon(g.worktree ? "branch" : "git-branch", 11));
    const count = (text) => div().h(17).flex_none().font_bold().text_color(t.foreground).child(text);
    if (this.rail) return line.child(art())
      .child(div().min_w(0).truncate().child(branch.split("/").pop()))
      .when(g.conflicts > 0, (el) => el.child(count("⚠")));
    const width = this.branchWidths.get(s.id)?.full;
    const full = width && Math.ceil(width);
    const edits = g.staged + g.changed;
    const text = div().relative().flex_1().min_w(0).overflow_hidden()
      .child(div().truncate().child(branch))
      .child(div().id(`branch-${s.id}`).absolute().top(0).left(0).opacity(0).whitespace_nowrap().on_size_change(this.keepWidth(this.branchWidths, s.id, "full")).child(branch));
    // The icon and its gap take 16px, so the branch's item is that much wider than its text.
    const name = h_flex().h(17).gap(5).flex_basis(16 + Math.min(96, full ?? 96)).flex_grow(1).min_w(0)
      .when(Boolean(full), (el) => el.max_w(16 + full))
      .child(art())
      .child(text);
    return line.flex_wrap()
      .child(name)
      .when(g.conflicts > 0, (el) => el.child(count("⚠ merge")))
      .when(edits > 0, (el) => el.child(count(`~${edits}`)))
      .when(g.untracked > 0, (el) => el.child(count(`?${g.untracked}`)))
      .when(g.ahead > 0, (el) => el.child(count(`↑${g.ahead}`)))
      .when(g.behind > 0, (el) => el.child(count(`↓${g.behind}`)));
  }

  // An LCARS card's folder line, cut before the last part, which stays whole.
  footPath(t, s) {
    const path = shortPath(s.folder);
    const line = h_flex().id(`path-${s.id}`).min_h(20).px(4).text_size(11.5).text_color(t.dim).tooltip(path);
    // A rail shows the folder's own name.
    if (this.rail) return line.child(div().min_w(0).truncate().child(path.replace(/(?<=.)\/$/, "").split("/").pop() || path));
    const [, head, tail] = path.match(/^(.+)(\/[^/]+\/?)$/) ?? [null, null, path];
    // With less room than an ellipsis or its own width needs, a cut head draws as a stray dot, so it hides.
    const width = this.headWidths.get(s.id) ?? {};
    const stray = width.shown < Math.min(12, width.full) - 0.5;
    return line
      .when(Boolean(head), (el) => el.child(div().id(`head-path-${s.id}`).relative().min_w(0).overflow_hidden()
        .opacity(stray ? 0 : 1).on_size_change(this.keepWidth(this.headWidths, s.id, "shown"))
        .child(div().truncate().text_right().child(head))
        .child(div().id(`full-path-${s.id}`).absolute().top(0).left(0).opacity(0).whitespace_nowrap().on_size_change(this.keepWidth(this.headWidths, s.id, "full")).child(head))))
      .child(div().flex_none().max_w_full().truncate().child(tail));
  }

  // "⑂ main  ~3 ?1 ↑2 ↓1": shapes and words, not colors. The folder is in its tooltip.
  gitLine(t, s, g, ink) {
    const edits = g.staged + g.changed;
    const part = (text, color = ink.dim) => div().flex_none().text_color(color).child(text);
    return h_flex().id(`git-${s.id}`).pl(30).pr(8).pb(4).gap(6).items_center().text_size(11).text_color(ink.dim).tooltip(gitTip(s, g))
      .child(icon(g.worktree ? "branch" : "git-branch", 11))
      .child(div().min_w(0).truncate().child(g.branch ?? "detached"))
      .when(g.conflicts > 0, (el) => el.child(part("⚠ merge", ink.fg).font_bold()))
      .when(edits > 0, (el) => el.child(part(`~${edits}`, ink.fg)))
      .when(g.untracked > 0, (el) => el.child(part(`?${g.untracked}`)))
      .when(g.ahead > 0, (el) => el.child(part(`↑${g.ahead}`, ink.fg)))
      .when(g.behind > 0, (el) => el.child(part(`↓${g.behind}`, ink.fg)))
      .when(g.links?.length > 0, (el) => el.child(div().flex_1())
        .children(g.links.map((l, i) => this.webLink(`web-${s.id}-${i}`, l.art, l.tip, l.url, ink))));
  }

  openUrl(url) {
    exec("open", [url]).catch(() => null);
  }

  // Opens a page in the default browser; the click doesn't select the space.
  webLink(key, art, tip, url, ink) {
    return div().id(key).size(18).flex_none().flex().items_center().justify_center().rounded(4)
      .text_color(ink.dim).hover((st) => st.bg(ink.hover).text_color(ink.fg)).tooltip(tip)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => { cx.stop_propagation(); this.openUrl(url); })
      .child(svg(`mods/${MOD}/${art}.svg`).size(12));
  }

  // A pane's label: an agent's title, the command line of a program, or the shell and its title.
  label(p) {
    if (!p.name && !isAgent(p) && !p.program?.shell && p.terminal) return this.src.command(p.terminal) ?? paneLabel(p);
    return paneLabel(p, p.terminal ? this.src.title(p.terminal) : null);
  }

  // Model (and a Pi agent's provider), effort, context and status time of an agent, for its row's tooltip.
  agentTip(p, w) {
    const since = this.since.get(p.terminal);
    const status = p.status && since ? statusTip(p.status, since) : "";
    if (p.program?.key === "pi") {
      const u = p.cwd ? USAGE.pi.sessions.get(expand(p.cwd)) : null;
      return [p.program.name, u?.provider, u?.model, u?.context ? `${tokens(u.context)} context` : "", status].filter(Boolean).join(" · ");
    }
    if (!w) return [p.program?.name, status].filter(Boolean).join(" · ");
    return [p.program?.name, w.model, w.effort, w.context ? `${tokens(w.context)} context` : "", status].filter(Boolean).join(" · ");
  }

  // Under an agent: what it is doing, its running sub-agents, and the shells it left running.
  details(t, s, tab, p, pad) {
    if (!p.terminal || !(p.status || isAgent(p))) return [];
    const w = this.src.work(p.terminal);
    // Terminals it started that have no pane (hc run): peeked at on a click.
    const kids = this.terms.filter((k) => k.parent === p.terminal && k.state === "live" && !this.inPane.has(k.address));
    if (!w && !kids.length) return [];
    const open = () => { selectTab(s, tab); run("pane.focus", { pane: p.pane }); };
    const line = (key, lead, text, end = null, color = t.dim, click = open) => h_flex().id(key).h(22).pl(pad).pr(6).gap(6).items_center().rounded(6)
      .cursor_pointer().hover((st) => st.bg(t.hover)).on_click(() => click())
      .on_mouse_down("right", () => this.openEditorMenu(s, p))
      .child(div().flex_none().text_color(t.dim).child(lead))
      .child(div().flex_1().min_w(0).truncate().text_size(11.5).text_color(color).child(text))
      .when(Boolean(end), (el) => el.child(end));
    const rows = [];
    for (const k of kids) {
      const title = k.name || clean(k.report?.title ?? k.title) || k.program?.name || k.address;
      rows.push(line(`kid-${k.address}`, "↳", title, mark(t, k.status, `kid-${k.address}`), t.muted, () => run("terminal.peek", { terminal: k.address })));
    }
    if (!w) return rows;
    const doing = activityText(w.activity, p.status);
    if (doing && p.status !== "idle") rows.push(line(`act-${p.pane}`, "›", doing, null, p.status === "blocked" ? t.foreground : t.dim));
    for (const sub of w.subagents ?? []) {
      rows.push(line(`sub-${p.pane}-${sub.id}`, "↳", [sub.type, sub.description].filter(Boolean).join(" · ") || "Sub-agent",
        h_flex().gap(4).items_center()
          .when(sub.background, (el) => el.child(div().text_size(10).text_color(t.dim).child("bg")))
          .child(mark(t, "working", `sub-${p.pane}-${sub.id}`)), t.muted));
    }
    for (const job of w.codex ?? []) rows.push(line(`codex-${p.pane}-${job.id}`, "↳", job.title, mark(t, "working", `codex-${p.pane}-${job.id}`), t.muted));
    const shells = w.shells ?? [];
    shells.slice(0, SHELLS_SHOWN).forEach((sh, i) => rows.push(line(`sh-${p.pane}-${i}`, "$", sh.text)));
    if (shells.length > SHELLS_SHOWN) {
      rows.push(line(`sh-${p.pane}-more`, "$", `+${shells.length - SHELLS_SHOWN} more shells`)
        .tooltip(shells.slice(SHELLS_SHOWN).map((sh) => sh.text).join("\n")));
    }
    return rows;
  }

  tabRows(t, s, tab, ps) {
    const mine = ps.filter((p) => p.tab === tab.id);
    const first = mine[0];
    const single = mine.length < 2;
    // A split tab's row shows the tab as the tab bar does; its panes have rows below.
    const lead = leadPane(mine);
    const label = tab.named ? tab.name : !single ? tabLabel(tab, lead, lead?.terminal ? this.src.title(lead.terminal) : null) : first ? this.label(first) : tab.name;
    const on = s.active && tab.active;
    // On an LCARS rail the right end is cut, so a row's mark comes first.
    const look = this.look, tight = look && this.rail;
    this.nav.push({ key: `t:${tab.id}`, space: s, tab, pane: single ? first : null, target: single ? first : lead });
    const state = mark(t, single ? first?.status ?? tab.status : tab.status, `tab-${tab.id}`);
    const row = h_flex().id(`tab-${tab.id}`).h(26).pl(tight ? 4 : 10).pr(6).gap(tight ? 3 : 7).items_center().rounded(6).cursor_pointer()
      .when(on, (el) => el.bg(t.selected))
      .when(on && look, (el) => el.font_semibold())
      .when(!on, (el) => el.hover((st) => st.bg(t.hover)))
      .when(this.cursorOn(`t:${tab.id}`), (el) => el.border_1().border_color(t.foreground))
      .when(single && Boolean(first?.terminal), (el) => el.tooltip(this.agentTip(first, this.src.work(first.terminal))))
      .on_click(() => selectTab(s, tab))
      .on_mouse_down("right", () => this.openEditorMenu(s, single ? first : lead))
      .child(div().w(12).flex_none().text_size(11).text_color(t.dim).child(String(tab.index)))
      .when(tight, (el) => el.child(state))
      .child(single ? programIcon(t, paneProgram(first)) : svg("mods/pane/split-right.svg").size(14).flex_none().text_color(t.muted))
      .child(div().flex_1().min_w(0).truncate().text_color(on ? t.foreground : t.muted).child(label))
      .when(!tight, (el) => el.child(state));
    if (single) return [row, ...(first ? this.details(t, s, tab, first, 29) : [])];
    return [row, ...mine.flatMap((p, i) => {
      this.nav.push({ key: `p:${p.pane}`, space: s, tab, pane: p, target: p });
      const state = mark(t, p.status, `pane-${p.pane}`);
      const pane = h_flex().id(`pane-${p.pane}`).h(24).pl(tight ? 4 : 29).pr(6).gap(tight ? 3 : 7).items_center().rounded(6).cursor_pointer()
        .hover((st) => st.bg(t.hover))
        .when(this.cursorOn(`p:${p.pane}`), (el) => el.border_1().border_color(t.foreground))
        .when(Boolean(p.terminal), (el) => el.tooltip(this.agentTip(p, this.src.work(p.terminal))))
        .on_click(() => { selectTab(s, tab); run("pane.focus", { pane: p.pane }); })
        .on_mouse_down("right", () => this.openEditorMenu(s, p))
        .child(div().text_color(t.dim).child(i === mine.length - 1 ? "└" : "├"))
        .when(tight, (el) => el.child(state))
        .child(programIcon(t, paneProgram(p), 13))
        .child(div().flex_1().min_w(0).truncate().text_size(12).text_color(p.focused ? t.foreground : t.muted).child(this.label(p)))
        .when(!tight, (el) => el.child(state));
      return [pane, ...this.details(t, s, tab, p, 46)];
    })];
  }

  emptyRow(t, s) {
    const d = this.src.data(), look = this.look;
    const chip = (key, text, action) => h_flex().id(key).h(24).px(8).gap(5).items_center().rounded(look ? 12 : 6).border_1().border_color(t.border)
      .text_size(12).text_color(t.muted).cursor_pointer().hover((st) => st.bg(t.hover).text_color(t.foreground))
      .on_click(action).child(icon("plus", 10)).child(text);
    const stacked = look && this.rail;
    return (stacked ? v_flex().px(2).py(4).gap(4) : h_flex().px(look ? 8 : 10).py(4).gap(6))
      .child(chip(`empty-term-${s.id}`, look ? caps("Terminal", 13) : "Terminal", () => newTab(s)))
      .child(chip(`empty-agent-${s.id}`, this.runIn(s, d)[0], () => newTab(s, this.argvIn(s, d))));
  }

  openMenu(id) {
    openOwn({ mod: MOD, kind: "popup", width: 230, height: 360, props: { menu: id } });
  }
  openAdd(id) {
    openOwn({ mod: MOD, kind: "popup", width: 240, height: 320, props: { add: id } });
  }
  // From a row: `p` is the pane whose folder it opens, or null. Not for another machine's panes,
  // nor the demo's made-up folders, nor a pane with no folder to fall back on.
  openEditorMenu(s, p, kind = "popup") {
    if (this.demo || s.machine || p?.terminal?.includes("/") || !(p?.cwd || s.folder)) return;
    openEditorOverlay(kind, s.id, p?.pane ?? null);
  }

  // The palette command: the real focused pane, in demo mode too.
  // A layout terminal block has no pane, so its own terminal and cwd count.
  editorForFocused() {
    const f = focused();
    const s = f && spaces().find((x) => x.id === f.space);
    if (!s) return;
    const p = f.pane ? panes().find((x) => x.pane === f.pane) : null;
    const terminal = f.pane ? p?.terminal : f.terminal, cwd = f.pane ? p?.cwd : f.cwd;
    if (s.machine || terminal?.includes("/")) return notify({ title: "Open in editor works for spaces on this computer only.", level: "warning" });
    if (!cwd && !s.folder) return notify({ title: "This pane has no folder.", level: "warning" });
    openEditorOverlay("dialog", s.id, f.pane ?? null, f.pane ? null : f.cwd);
  }

  sidebar(t) {
    this.nav = [];
    const src = this.src = this.demo ?? this.live;
    const d = src.data(), sp = src.spaces(), ps = src.panes();
    this.terms = src.terminals();
    this.since = new Map(src.agents().map((a) => [a.address, a.since]));
    this.inPane = new Set(ps.map((p) => p.terminal).filter(Boolean));
    const active = activeProfile(d);
    for (const widths of [this.nameWidths, this.branchWidths, this.headWidths]) {
      for (const id of widths.keys()) if (!sp.some((s) => s.id === id)) widths.delete(id);
    }
    const mine = sp.filter((s) => profileOf(s.id, d) === active.id);
    const other = sp.filter((s) => !profileOf(s.id, d));
    // The inactive spaces filter changes only what the list draws: sorting, drags and the profile bar see every space.
    const hiding = Boolean(prefs().hideInactive);
    // An agent always has a terminal pane, so the terminal test covers agents too.
    const terminalTabs = new Set(ps.filter((p) => p.terminal).map((p) => p.tab));
    const visible = (s) => !hiding || s.active || s.tabs.some((tab) => terminalTabs.has(tab.id)) || !machineReady(s.machine);
    const shownMine = mine.filter(visible), shownOther = other.filter(visible);
    const hidden = mine.length + other.length - shownMine.length - shownOther.length;
    const look = this.look = lcars();
    this.tier = widthTier();
    this.rail = this.tier < 2;
    const tight = look && this.rail;
    // The "Spaces" row by width: two buttons alone from 68 to 159px, a smaller LCARS row from 160 to 225px.
    this.wideHead = wideHead();
    const bare = this.tier === 1;
    const compact = look && !this.rail && !this.wideHead;
    const buttonSize = bare || tight ? 20 : compact ? 22 : 26;
    const small = bare || compact;
    const headButton = (id, art, size, tip, action) => div().id(id).size(buttonSize).flex_none().flex().items_center().justify_center().rounded(6)
      .hover((st) => st.bg(t.hover).text_color(t.foreground)).tooltip(tip)
      .on_click(action).child(icon(art, size));
    const otherHead = h_flex().id("other-head").h(26).px(8).mt(4).gap(6).items_center().rounded(6).cursor_pointer()
      .text_size(look ? 12 : 11.5).text_color(t.dim).hover((st) => st.bg(t.hover))
      .on_click((_e, cx) => {
        this.otherFolded = !this.otherFolded;
        try { localStorage.setItem("other.folded", this.otherFolded ? "1" : "0"); } catch {}
        cx.notify();
      })
      .child(icon(this.otherFolded ? "chevron-right" : "chevron-down", 11))
      .child(look ? caps("Other spaces", 13).flex_1() : div().flex_1().child("Other spaces"))
      .child(div().child(String(shownOther.length)));
    const hiddenWords = `${hidden} hidden ${hidden === 1 ? "space" : "spaces"}`;
    const hiddenCount = div().id("hidden-count").flex_none().py(4).text_color(t.dim)
      .when(this.rail, (el) => el.text_center().text_size(11.5).tooltip(hiddenWords).role("label").accessibility_label(hiddenWords).child(`+${hidden}`))
      .when(!this.rail, (el) => el.px(10).text_size(12).child(hiddenWords));
    const list = [
      ...shownMine.map((s) => this.frame(t, s, ps, d)),
      ...(mine.length ? [] : [div().px(10).py(12).text_size(12).text_color(t.dim).child(`No spaces in ${active.name} yet.`)]),
      ...(shownOther.length ? [otherHead, ...(this.otherFolded ? [] : shownOther.map((s) => this.frame(t, s, ps, d)))] : []),
      ...(hidden ? [hiddenCount] : []),
    ];
    const paused = this.hovering && this.sort?.live && !this.demo;
    // The tooltip sits on a wrapper, since a Toggle takes none.
    const funnel = div().id("hide-inactive-tip").flex_none().tooltip(hiding ? "Show inactive spaces" : "Hide inactive spaces")
      // A press dragged off leaves the keyboard on the Toggle: its keys stop here, short of navKey.
      .on_key_down((e, cx) => { if (e.key === "escape") focusPane(focusTarget()); cx.stop_propagation(); })
      .child(Toggle.new("hide-inactive").size(buttonSize).flex_none().flex().items_center().justify_center().rounded(6)
        .pressed(hiding).accessibility_label("Hide inactive spaces").tab_stop(false)
        .when(hiding, (el) => el.bg(look ? t.accent : t.selected).text_color(look ? t.accent_foreground : t.foreground))
        .when(!hiding, (el) => el.hover((st) => st.bg(t.hover).text_color(t.foreground)))
        .on_change((on, cx) => { savePrefs({ hideInactive: on }); focusPane(focusTarget()); cx.notify(); })
        .child(svg(`mods/${MOD}/funnel${hiding ? "-on" : ""}.svg`).size(small ? 13 : 15).flex_none()));
    const add = headButton("space-new", "plus", small ? 13 : 14, "New space", () => this.openNewSpace());
    const head = h_flex().h(look ? 28 : 31)
        .pl(bare || tight ? 4 : compact ? 8 : 16).pr(bare || tight || compact ? 4 : 10)
        .gap(bare ? 4 : compact || tight ? 2 : 8).flex_none().items_center().text_size(11.5).text_color(t.dim)
        .when(!bare, (el) => el.child(look ? caps("Spaces", compact || tight ? 13 : 17).text_color(t.accent) : "Spaces"))
        // With no title, a spacer would cost a gap that 68px lacks.
        .when(!look && bare, (el) => el.justify_end())
        .when(!look, (el) => el
          .when(paused, (el) => el.child(this.pausedMark(t)))
          .when(!bare, (el) => el.child(div().flex_1()))
          .when(this.tier > 0, (el) => el.child(funnel))
          .child(add))
        .when(Boolean(look), (el) => el
          .child(add)
          .when(this.tier > 0, (el) => el.child(funnel))
          // The LCARS layout has no brand row to hold these.
          .when(!this.rail, (el) => el
            .child(headButton("search", "search", small ? 13 : 15, "Search", () => run("mod.open", { name: "picker" })))
            .child(headButton("sidebar-toggle", "sidebar", small ? 13 : 15, "Toggle sidebar", foldSidebar)))
          // Last in the LCARS footer, so that no button moves when the clock shows.
          .when(paused, (el) => el.child(this.pausedMark(t))));
    return v_flex().id("sidebar").track_focus(this.handle).on_key_down((e, cx) => this.navKey(e, cx))
      .on_modifiers_changed((e, cx) => { if (this.switching && !e.modifiers.alt) { this.endSwitch(true); cx.notify(); } })
      .on_scroll_wheel((e) => swipe(e))
      .on_size_change((_size, cx) => cx.notify())
      .size_full().min_h(0).bg(t.chrome).text_size(13)
      .when(!look, (el) => el.child(head))
      .child(v_flex().id("list").flex_1().min_h(0).px(tight ? 4 : 8).pt(look ? 4 : 2).pb(8).overflow_y_scrollbar()
        .on_hover((hovered, cx) => { this.hovering = hovered; cx.notify(); })
        .on_mouse_up("left", (_e, cx) => { if (this.pressed) { this.pressed = null; this.over = null; cx.notify(); } })
        .children(list))
      .when(look, (el) => el.child(head))
      .when(this.rail, (el) => el.child(h_flex().h(28).flex_none().items_center().justify_center()
        .child(div().id("unfold").text_size(13).text_color(t.dim).hover((st) => st.text_color(t.foreground))
          .on_click(unfoldSidebar).child("»"))))
      .when(!this.rail && !look, (el) => el.child(this.profileBar(t, d, sp)));
  }

  // In the "Spaces" row while the pointer pauses the auto sort: a clock, brighter when spaces wait to move.
  pausedMark(t) {
    const n = this.held ?? 0;
    const tip = n ? `Sort paused while the pointer is here: ${n} ${n === 1 ? "space moves" : "spaces move"} when it leaves`
      : "Sort paused while the pointer is here";
    return div().id("sort-paused").flex().items_center().tooltip(tip)
      .when(n > 0, (el) => el.text_color(t.foreground))
      .child(icon("clock", 11));
  }

  // Profiles as a segmented control: one segment each, the active one filled.
  // A segment says when a space in it needs you ("!2") or finished ("✓1").
  // When a name would not fit in an equal share, only the active segment shows its name.
  profileBar(t, d, sp) {
    const counts = (p) => profileCounts(p, sp, d);
    const badges = ({ blocked, finished }) => (blocked ? 5 + 7 * (String(blocked).length + 1) : 0) + (finished ? 5 + 7 * (String(finished).length + 1) : 0);
    const need = (p) => 16 + 15 + 5 + p.name.length * 7 + badges(counts(p));
    const share = this.barWidth / Math.max(1, d.profiles.length);
    const compact = this.barWidth > 0 && d.profiles.some((p) => need(p) > share);
    const segment = (p, i) => {
      const on = p.id === d.active;
      const { blocked, finished } = counts(p);
      const named = on || !compact;
      return h_flex().id(`seg-${p.id}`).min_w(0).h_full().px(8).gap(5).items_center().justify_center().cursor_pointer()
        .when(named, (el) => el.flex_1()).when(!named, (el) => el.flex_none())
        .when(i > 0, (el) => el.border_l_1().border_color(t.border))
        .when(on, (el) => el.bg(t.selected).text_color(t.foreground).font_semibold())
        .when(!on, (el) => el.text_color(t.muted).hover((st) => st.bg(t.hover)))
        .tooltip(on ? p.name : `Switch to ${p.name}`)
        .on_click(() => { if (!this.demo) switchProfile(p.id); })
        .child(div().flex_none().text_size(13).child(p.icon || "◆"))
        .when(named, (el) => el.child(div().min_w(0).truncate().text_size(12).child(p.name)))
        .when(blocked > 0, (el) => el.child(div().flex_none().text_size(11).font_bold().text_color(t.blocked).child(`!${blocked}`)))
        .when(finished > 0, (el) => el.child(div().flex_none().text_size(11).text_color(t.done).child(`✓${finished}`)));
    };
    return h_flex().h(40).flex_none().px(8).gap(4).items_center().border_t_1().border_color(t.border)
      .child(h_flex().id("profile-bar").flex_1().min_w(0).h(28).rounded(8).border_1().border_color(t.border).overflow_hidden()
        .on_size_change((size, cx) => { this.barWidth = size.width / (settings().zoom || 1); cx.notify(); })
        .children(d.profiles.map(segment)))
      .child(div().id("profile-more").size(24).flex_none().flex().items_center().justify_center().rounded(6)
        .text_color(t.dim).hover((st) => st.bg(t.hover).text_color(t.foreground)).tooltip("Profile menu")
        .on_click(() => { if (!this.demo) openProfileMenu(); })
        .child("⋯"));
  }

  // ---- space menu ----

  menuView(t) {
    const s = spaces().find((x) => x.id === this.target);
    const o = this.overlay;
    if (!s) return gone(t, "Space closed");
    const d = data(), home = homeTab(s);
    const mine = profileOf(s.id, d);
    const close = () => openOverlay({ mod: "confirm", kind: "dialog", width: 400,
      props: { title: `Delete ${s.name}?`, detail: "Its terminals and agents stop.", command: { name: "space.close", args: { id: s.id, confirmed: true } } } });
    const unpin = () => {
      if (s.tabs.length > 1) run("tab.close", { id: home.id, confirmed: true });
      else openOverlay({ mod: "confirm", kind: "dialog", width: 400,
        props: { title: `Unpin ${s.name}?`, detail: "It has no other tab, so the space closes.", command: { name: "space.close", args: { id: s.id, confirmed: true } } } });
    };
    return framed(t, content(t, "menu")
      .child(popupItem(t, o, "m-term", "New terminal", () => ask("newTab", { space: s.id })))
      .child(popupItem(t, o, "m-agent", `New ${this.runIn(s, d)[0]}`, () => ask("newTab", { space: s.id, argv: this.argvIn(s, d) }), { named: true }))
      .child(separator(t))
      .child(home ? popupItem(t, o, "m-unpin", "Unpin", unpin) : popupItem(t, o, "m-pin", "Pin (keep when empty)", () => addHome(s.id)))
      .child(popupItem(t, o, "m-settings", "Space settings…", () => openSpaceSettings(s.id)))
      .when(Boolean(s.folder) && !s.machine, (el) => el.child(popupItem(t, o, "m-finder", "Open in Finder", () => exec("open", [s.folder]).catch(() => null))))
      .child(separator(t))
      .child(section(t, "Profile"))
      .children(d.profiles.map((p) => popupItem(t, o, `m-prof-${p.id}`, `${p.icon || "◆"}  ${p.name}`,
        () => save({ of: { ...data().of, [s.id]: p.id } }), { right: p.id === mine ? icon("check", 12) : null, named: true })))
      .child(popupItem(t, o, "m-prof-none", "None (Other)", () => {
        const of = { ...data().of }; of[s.id] = ""; save({ of });
      }, { right: !mine ? icon("check", 12) : null }))
      .child(separator(t))
      .child(popupItem(t, o, "m-delete", "Delete space…", close, { danger: true })));
  }

  // ---- "+" menu ----

  initAdd(p, cx) {
    this.role = "add";
    this.target = p.add;
    this.agents = null;
    this.repo = false;
    cx.spawn(async (cx) => {
      try { this.agents = (await knownAgents()).filter((a) => a.installed); } catch { this.agents = []; }
      cx.notify();
    });
    // git loom is offered in a git repo, when it is installed.
    const s = spaces().find((x) => x.id === this.target);
    if (s?.folder && !s.machine) cx.spawn(async (cx) => {
      const [inside, loom] = await Promise.all([
        exec("git", ["rev-parse", "--is-inside-work-tree"], { cwd: s.folder }).catch(() => null),
        exec("sh", ["-c", "command -v git-loom"]).catch(() => null),
      ]);
      this.repo = inside?.code === 0 && inside.stdout.trim() === "true" && loom?.code === 0;
      cx.notify();
    });
  }

  addView(t) {
    const s = spaces().find((x) => x.id === this.target);
    const o = this.overlay;
    if (!s) return gone(t, "Space closed");
    const d = data(), profile = this.profileFor(s, d);
    const def = this.runIn(s, d);
    const others = (this.agents ?? []).filter((a) => a.run[0] !== def[0]);
    return framed(t, content(t, "add")
      .child(popupItem(t, o, "a-term", "Terminal", () => ask("newTab", { space: s.id }), { right: div().text_size(11).text_color(t.dim).child("⌘T") }))
      .when(this.repo, (el) => el.child(popupItem(t, o, "a-loom", "git loom", () => ask("programTab", { space: s.id, argv: ["git-loom", "tui"], name: "git loom" }),
        { right: icon("git-branch", 12).text_color(t.dim), named: true })))
      .child(popupItem(t, o, "a-default", `${joinArgs(def)}`, () => ask("newTab", { space: s.id, argv: this.argvIn(s, d) }),
        { right: div().text_size(11).text_color(t.dim).child(d.spaceAgents?.[s.id]?.main || d.spaceAgents?.[s.id]?.run?.[def[0]] ? "Space" : profile.name), named: true }))
      .when(others.length > 0, (el) => el.child(separator(t)).child(section(t, "Other agents"))
        .children(others.map((a) => popupItem(t, o, `a-${a.key}`, a.name, () => ask("newTab", { space: s.id, argv: this.argvIn(s, d, a.run[0], a.run) }), { named: true }))))
      .when(closedIn(s.id).length > 0, (el) => el.child(separator(t)).child(section(t, "Resume"))
        .children(closedIn(s.id).map((e) => popupItem(t, o, `a-resume-${e.session}`, e.title, () => {
          forgetClosed(s.id, e.session);
          ask("newTab", { space: s.id, argv: resumeArgv(profile, e) });
        }, { right: div().text_size(11).text_color(t.dim).child(ago(e.at)), named: true }))))
      .when(this.agents === null, (el) => el.child(section(t, "Looking for agents…"))));
  }

  // ---- editor menu ----
  // It finds the folder, its worktrees, their project files and the installed editors while it shows.
  // The rows come grouped by editor, one per worktree the editor fits.

  initEditorMenu(p, cx) {
    this.role = "editorMenu";
    this.target = p.editorMenu;
    this.folder = null;
    this.groups = null;
    this.rows = null; // the groups' rows, in order
    this.multi = false;
    this.sel = 0;
    this.scroll = ScrollHandle.new();
    this.handle = cx.focus_handle();
    this.handle.focus();
    cx.timer.after(300, () => this.handle.focus());
    cx.spawn(async (cx) => {
      const installed = exec("osascript", ["-l", "JavaScript", "-e", INSTALLED_SCRIPT]).catch(() => null);
      const s = spaces().find((x) => x.id === this.target.space);
      const pane = this.target.pane ? panes().find((x) => x.pane === this.target.pane) : null;
      const cwd = this.target.pane ? pane?.cwd : this.target.cwd;
      let folder = s?.folder || "", git = false;
      if (cwd) {
        const top = await exec("git", ["rev-parse", "--show-toplevel"], { cwd }).catch(() => null);
        git = top?.code === 0 && Boolean(top.stdout.trim());
        folder = git ? top.stdout.trim() : cwd;
      }
      if (!folder) { this.groups = []; this.rows = []; cx.notify(); return; }
      this.folder = folder;
      cx.notify();
      let trees = [];
      if (git) {
        const list = await exec("git", ["worktree", "list", "--porcelain"], { cwd: folder }).catch(() => null);
        if (list?.code === 0) trees = worktreeChoices(list.stdout, folder);
      }
      if (trees.length < 2) trees = [{ path: folder, branch: null }];
      const names = await Promise.all(trees.map((w) => exec("ls", ["-1A", w.path])
        .then((r) => (r.code === 0 ? r.stdout.split("\n").filter(Boolean) : []), () => [])));
      this.groups = editorGroups(trees, installedIds(await installed), names.map((n, i) => projectFiles(trees[i].path, n)),
        prefs().editor, customEditors(prefs().editors));
      this.rows = this.groups.flat();
      this.multi = trees.length > 1;
      cx.notify();
    });
  }

  // Up and Down move the outline, stopping at the ends; Enter opens the outlined row.
  editorMenuKey(e, cx) {
    const rows = this.rows ?? [];
    if (e.key === "escape") closeOverlay(this.overlay);
    else if (e.key === "down" || e.key === "up") {
      this.sel = Math.max(0, Math.min(rows.length - 1, this.sel + (e.key === "down" ? 1 : -1)));
      // The list's children are the rows plus a line before each group but the first.
      const lines = this.multi ? this.groups.findIndex((g) => g.includes(rows[this.sel])) : 0;
      this.scroll.scroll_to_item(this.sel + Math.max(0, lines));
    }
    else if (e.key === "enter") {
      const r = rows[this.sel];
      if (!r) return;
      closeOverlay(this.overlay);
      this.openRow(r);
    } else return;
    cx.stop_propagation();
    cx.notify();
  }

  openRow(r) {
    ask("openEditor", { space: this.target.space, editor: r.id, folder: r.tree.path, path: r.path });
  }

  editorMenuView(t) {
    const o = this.overlay;
    const note = (key, text) => h_flex().id(key).h(28).px(10).items_center().text_color(t.dim).child(text);
    const dimRight = (text) => div().max_w(130).truncate().text_size(11).text_color(t.dim).child(text);
    // As tall as the popup's height allows (see openEditorOverlay); a longer list scrolls.
    const tall = Math.min(29 * (BUILTINS.length + customEditors(prefs().editors).length), 360);
    const rows = this.rows ?? [];
    const item = (r) => {
      const i = rows.indexOf(r);
      return this.multi
        ? popupItem(t, o, `e-${r.id}-${i}`, `${r.name} · ${baseName(r.tree.path)}`, () => this.openRow(r), { right: dimRight(r.tree.branch), outlined: i === this.sel, named: true })
        : popupItem(t, o, `e-${r.id}`, r.name, () => this.openRow(r), { right: r.file ? dimRight(r.file) : null, outlined: i === this.sel, named: true });
    };
    // Several worktrees: a line between editors.
    const items = (this.groups ?? []).flatMap((g, gi) => [
      ...(this.multi && gi > 0 ? [div().h(1).mx(6).my(2).bg(lcars() ? t.ansi5 : t.border)] : []),
      ...g.map(item),
    ]);
    const title = this.folder ? ["Open", { name: baseName(this.folder) }, "in"] : ["Open in"];
    const body = content(t, "editor-menu").track_focus(this.handle).on_key_down((e, cx) => this.editorMenuKey(e, cx))
      .when(Boolean(this.folder) && !lcars(), (el) => el.child(section(t, `Open ${baseName(this.folder)} in`)))
      .when(this.rows === null, (el) => el.child(note("e-looking", "Looking…")))
      .when(this.rows?.length === 0, (el) => el.child(note("e-none", "No editor found")))
      .child(v_flex().id("editor-rows").max_h(tall).gap(1).overflow_y_scrollbar().track_scroll(this.scroll).children(items));
    return framed(t, body, { title });
  }

  // ---- profile menu (the "⋯" beside the selector) ----

  profileMenuView(t) {
    const d = data(), o = this.overlay, p = activeProfile(d);
    const i = d.profiles.findIndex((x) => x.id === p.id);
    const edit = (id, fresh = false) => openOwn({ mod: MOD, kind: "dialog", width: 480, props: { profileEdit: id, fresh } });
    const off = (key, label) => h_flex().id(key).h(28).flex_none().px(10).items_center().text_color(t.border).child(lcars() ? caps(label, 15) : label);
    return framed(t, content(t, "profile-menu")
      .child(popupItem(t, o, "pm-edit", `Edit “${p.name}”…`, () => edit(p.id), { named: true }))
      .child(popupItem(t, o, "pm-new", "New profile…", () => edit(newId("p"), true)))
      .child(i > 0 ? popupItem(t, o, "pm-left", "Move left", () => moveProfile(p.id, -1)) : off("pm-left", "Move left"))
      .child(i < d.profiles.length - 1 ? popupItem(t, o, "pm-right", "Move right", () => moveProfile(p.id, 1)) : off("pm-right", "Move right"))
      .child(separator(t))
      .child(d.profiles.length > 1
        ? popupItem(t, o, "pm-delete", `Delete “${p.name}”…`, () => openOwn({ mod: MOD, kind: "dialog", width: 440, props: { profileDelete: p.id } }), { danger: true, named: true })
        : off("pm-delete", "Delete (the last profile stays)"))
      .child(separator(t))
      .child(popupItem(t, o, "pm-settings", "Settings…", openSettings)));
  }

  // ---- delete profile dialog ----

  initProfileDelete(p) {
    this.role = "profileDelete";
    this.deleteId = p.profileDelete;
    this.choice = "move";
    this.target = data().profiles.find((x) => x.id !== this.deleteId)?.id ?? null;
  }

  // Its spaces go to another profile, to Other, or are closed; then it goes.
  confirmDelete() {
    const d = data(), id = this.deleteId;
    const rest = d.profiles.filter((p) => p.id !== id);
    if (!rest.length) return;
    const of = { ...d.of };
    for (const s of herdrSpaces()) {
      if (profileOf(s.id, d) !== id) continue;
      if (this.choice === "move") of[s.id] = this.target;
      else if (this.choice === "other") of[s.id] = "";
      else { delete of[s.id]; run("space.close", { id: s.id, confirmed: true }); }
    }
    const active = d.active !== id ? d.active : this.choice === "move" ? this.target : rest[0].id;
    save({ profiles: rest, of, active });
    closeOverlay(this.overlay);
  }

  profileDeleteView(t) {
    const d = data(), o = this.overlay;
    const p = d.profiles.find((x) => x.id === this.deleteId);
    if (!p) return gone(t, "Profile deleted", true);
    const mine = herdrSpaces().filter((s) => profileOf(s.id, d) === p.id);
    const radio = (key, label, extra = null) => v_flex().gap(6)
      .child(h_flex().id(`pd-${key}`).gap(8).items_center().cursor_pointer()
        .on_click((_e, cx) => { this.choice = key; cx.notify(); })
        .child(div().size(14).flex_none().rounded(7).border_1().border_color(this.choice === key ? t.foreground : t.input)
          .flex().items_center().justify_center()
          .when(this.choice === key, (el) => el.child(div().size(6).rounded(3).bg(t.foreground))))
        .child(div().text_size(12.5).child(label)))
      .when(Boolean(extra) && this.choice === key, (el) => el.child(extra));
    const targets = h_flex().pl(22).gap(6).flex_wrap().children(d.profiles.filter((x) => x.id !== p.id).map((x) =>
      choiceChip(t, `pd-to-${x.id}`, x.id === this.target)
        .on_click((_e, cx) => { this.target = x.id; cx.notify(); })
        .child(div().child(x.icon || "◆")).child(div().text_size(12).child(x.name))));
    const body = content(t, "profile-delete", true)
      .on_key_down((e, cx) => { if (e.key === "escape") { closeOverlay(o); cx.stop_propagation(); } })
      .when(!lcars(), (el) => el.child(heading(`Delete profile “${p.name}”?`)))
      .when(!mine.length, (el) => el.child(div().text_size(12.5).text_color(t.muted).child("It has no spaces.")))
      .when(mine.length > 0, (el) => el
        .child(div().text_size(12.5).text_color(t.muted).child(`It has ${mine.length} space${mine.length > 1 ? "s" : ""}: ${mine.map((s) => s.name).join(", ")}.`))
        .child(radio("move", "Move them to another profile", targets))
        .child(radio("other", "Move them to Other"))
        .child(radio("close", "Close them (their terminals and agents stop)"))
        .child(div().text_size(11.5).text_color(t.dim).child("Moved spaces start new tabs with their new profile's agent. Running agents keep theirs.")))
      .child(h_flex().pt(4).gap(8).justify_end()
        .child(button(t, "pd-cancel", "Cancel", false, () => closeOverlay(o)))
        .child(button(t, "pd-delete", "Delete profile", true, () => this.confirmDelete())));
    return framed(t, body, { title: ["Delete profile", { name: `${p.name}?` }], dialog: true });
  }

  // ---- profile dialog ----

  initProfileEdit(p, cx) {
    this.role = "profileEdit";
    this.editId = p.profileEdit;
    this.fresh = Boolean(p.fresh);
    const prof = data().profiles.find((x) => x.id === this.editId) ?? { name: "", icon: "◆", agent: null };
    this.icon = prof.icon || "◆";
    this.name = InputState.new({ value: prof.name, placeholder: "e.g. Work" });
    this.iconInput = InputState.new({ value: this.icon, placeholder: "An emoji or a letter" });
    this.iconInput.on("change", (_e, cx) => { this.icon = this.iconInput.value(); cx.notify(); });
    this.agentCmd = InputState.new({ value: joinArgs(prof.agent?.run ?? []), placeholder: "claude" });
    this.env = InputState.new({ value: formatEnv(prof.agent?.env), placeholder: "e.g. CLAUDE_CONFIG_DIR=~/.claude-work" });
    for (const input of [this.name, this.iconInput, this.agentCmd, this.env]) input.on("submit", () => this.saveProfile());
    this.name.focus();
    cx.timer.after(300, () => this.name.focus());
  }

  saveProfile() {
    const d = data();
    const run = splitArgs(this.agentCmd.value());
    const env = parseEnv(this.env.value());
    const next = {
      id: this.editId,
      name: this.name.value().trim() || "Profile",
      icon: this.icon.trim() || "◆",
      agent: run.length || Object.keys(env).length ? { run, env } : null,
    };
    const has = d.profiles.some((p) => p.id === this.editId);
    const profiles = has ? d.profiles.map((p) => (p.id === this.editId ? next : p)) : [...d.profiles, next];
    // A profile made from the switcher is the one wanted now.
    save({ profiles, ...(has ? {} : { active: next.id }) });
    closeOverlay(this.overlay);
  }

  profileEditView(t) {
    const o = this.overlay;
    const look = lcars();
    const tile = (e) => {
      const el = div().id(`icon-${e}`).size(28).flex().items_center().justify_center().text_size(15).cursor_pointer()
        .on_click((_e, cx) => { this.icon = e; this.iconInput.set_value(e); cx.notify(); })
        .child(e);
      if (look) return el.rounded(14).bg(e === this.icon ? t.accent : t.raised)
        .when(e !== this.icon, (el) => el.hover((st) => st.bg(t.hover)));
      return el.rounded(6).border_1().border_color(e === this.icon ? t.foreground : t.border).hover((st) => st.bg(t.hover));
    };
    const pick = h_flex().gap(4).flex_wrap().children(ICONS.map(tile));
    const title = this.fresh ? "New profile" : "Edit profile";
    const body = content(t, "profile-edit", true)
      .on_key_down((e, cx) => { if (e.key === "escape") { closeOverlay(o); cx.stop_propagation(); } })
      .when(!look, (el) => el.child(heading(title)))
      .child(field(t, "Name", this.name))
      .child(v_flex().gap(6).child(field(t, "Icon", this.iconInput)).child(pick))
      .child(field(t, "Default agent", this.agentCmd, { hint: "The command for new agent tabs, with its arguments. Empty: claude." }))
      .child(field(t, "Agent environment", this.env, { hint: "KEY=value pairs, space-separated. CLAUDE_CONFIG_DIR picks a Claude account." }))
      .child(h_flex().pt(4).gap(8)
        .child(div().flex_1())
        .child(button(t, "pe-cancel", "Cancel", false, () => closeOverlay(o)))
        .child(button(t, "pe-save", "Save", true, () => this.saveProfile())));
    return framed(t, body, { title: [title], dialog: true });
  }

  // ---- space settings dialog ----
  // Its name, its folder, its default agent, and the command each agent starts with in it.

  initSpaceSettings(p, cx) {
    this.role = "spaceSettings";
    this.target = p.spaceSettings;
    const d = data(), cfg = d.spaceAgents?.[this.target] ?? {};
    const s = spaces().find((x) => x.id === this.target);
    this.name = InputState.new({ value: s?.name ?? "", placeholder: "Its folder's name if empty" });
    this.folder = InputState.new({ value: shortPath(s?.folder ?? ""), placeholder: "e.g. ~/dev/my-app" });
    this.folderError = null;
    this.base = agentRun(this.profileFor(s, d));
    this.main = cfg.main ?? null;
    this.loaded = false;
    this.rows = []; // { program, name, input, run }
    const add = (program, name, run) => {
      const input = InputState.new({ value: joinArgs(cfg.run?.[program] ?? []), placeholder: joinArgs(run) });
      input.on("submit", (_e, cx) => this.saveSpaceSettings(cx));
      this.rows.push({ program, name, input, run });
    };
    for (const input of [this.name, this.folder]) input.on("submit", (_e, cx) => this.saveSpaceSettings(cx));
    add(this.base[0], this.base[0], this.base);
    for (const program of Object.keys(cfg.run ?? {})) if (program !== this.base[0]) add(program, program, [program]);
    // The installed agents, named as Herdr names them.
    cx.spawn(async (cx) => {
      let known = [];
      try { known = (await knownAgents()).filter((a) => a.installed); } catch {}
      for (const a of known) {
        const row = this.rows.find((r) => r.program === a.run[0]);
        if (!row) add(a.run[0], a.name, a.run);
        else { row.name = a.name; if (row.program !== this.base[0]) row.run = a.run; }
      }
      this.loaded = true;
      cx.notify();
    });
    cx.timer.after(300, () => this.name.focus());
  }

  // A typed folder must exist; nothing is saved until it does.
  saveSpaceSettings(cx) {
    const s = spaces().find((x) => x.id === this.target);
    if (!s) return closeOverlay(this.overlay);
    const typed = this.folder.value().trim();
    const folder = typed && expand(typed);
    const moved = !s.machine && folder !== (s.folder ?? "");
    cx.spawn(async (cx) => {
      if (moved && folder && !(await folderExists(folder))) {
        this.folderError = `${typed} is not a folder.`;
        cx.notify();
        return;
      }
      const name = this.name.value().trim();
      if (name !== s.name) run("space.rename", { id: s.id, name });
      const d = data();
      const folders = { ...d.folders };
      if (moved) { if (folder) folders[s.id] = folder; else delete folders[s.id]; }
      const runs = {};
      for (const r of this.rows) {
        const argv = splitArgs(r.input.value());
        if (argv.length) runs[r.program] = argv;
      }
      // A default agent with an empty field starts as Herdr starts it.
      const main = this.rows.find((r) => r.program === this.main);
      if (main && !runs[main.program] && main.program !== this.base[0]) runs[main.program] = main.run;
      const all = { ...d.spaceAgents };
      if (this.main || Object.keys(runs).length) all[s.id] = { main: this.main, run: runs };
      else delete all[s.id];
      save({ folders, spaceAgents: all });
      closeOverlay(this.overlay);
    });
  }

  spaceSettingsView(t) {
    const o = this.overlay;
    const s = spaces().find((x) => x.id === this.target);
    if (!s) return gone(t, "Space closed", true);
    const hint = (text) => div().text_size(11.5).text_color(t.dim).child(text);
    const choice = (program, label) => {
      const on = program === this.main;
      return choiceChip(t, `ss-main-${program ?? "profile"}`, on)
        .on_click((_e, cx) => { this.main = program; cx.notify(); })
        .child(div().text_size(12).child(label));
    };
    const body = content(t, "space-settings", true)
      .on_key_down((e, cx) => { if (e.key === "escape") { closeOverlay(o); cx.stop_propagation(); } })
      .when(!lcars(), (el) => el.child(heading(`Space settings: ${s.name}`)))
      .child(field(t, "Name", this.name))
      .when(!s.machine, (el) => el.child(v_flex().gap(6)
        .child(field(t, "Folder", this.folder, { extra: button(t, "ss-choose", "Choose…", false, (_e, cx) => this.choose(cx)),
          hint: "Where its new terminals and agents start." }))
        .when(Boolean(this.folderError), (col) => col.child(div().text_size(11.5).text_color(t.blocked).child(this.folderError)))))
      .child(v_flex().gap(6)
        .child(fieldLabel(t, "Default agent"))
        .child(h_flex().gap(6).flex_wrap()
          .child(choice(null, `Profile's (${this.base[0]})`))
          .children(this.rows.map((r) => choice(r.program, r.name))))
        .child(hint("What A, the home tab's button and New <agent> start in this space.")))
      .children(this.rows.map((r) => field(t, r.name, r.input, { named: true })))
      .child(hint("Each agent's command and arguments in this space, such as claude --model sonnet. Empty: as the profile starts it."))
      .when(!this.loaded, (el) => el.child(hint("Looking for agents…")))
      .child(h_flex().pt(4).gap(8)
        .child(div().flex_1())
        .child(button(t, "ss-cancel", "Cancel", false, () => closeOverlay(o)))
        .child(button(t, "ss-save", "Save", true, (_e, cx) => this.saveSpaceSettings(cx))));
    return framed(t, body, { title: ["Space settings:", { name: s.name }], dialog: true });
  }

  // ---- new space dialog ----

  initNewSpace(_p, cx) {
    this.role = "newSpace";
    this.pin = true;
    this.folderError = null;
    this.busy = false;
    // As Herdr's own new-space keys: the shown space's machine (null: this computer).
    const shown = herdrSpaces().find((s) => s.active)?.machine ?? null;
    this.machine = machineReady(shown) ? shown : null;
    this.name = InputState.new({ value: "", placeholder: "Its folder's name if empty" });
    this.folder = InputState.new({ value: "", placeholder: "e.g. ~/dev/my-app" });
    for (const input of [this.name, this.folder]) input.on("submit", (_e, cx) => this.makeSpace(cx));
    this.folder.focus();
    cx.timer.after(300, () => this.folder.focus());
  }

  choose(cx) {
    cx.spawn(async (cx) => {
      const picked = await pickFolder({ prompt: "Use folder" });
      if (picked) { this.folder.set_value(shortPath(picked)); this.folderError = null; cx.notify(); }
    });
  }

  // On another machine, the folder is resolved and checked there first; the dialog stays open meanwhile.
  makeSpace(cx) {
    if (this.busy) return;
    const on = this.machine, typed = this.folder.value().trim();
    if (!on) return this.spawnSpace(null, expand(typed) || null);
    if (!machineReady(on)) { this.folderError = `${on} is not reachable.`; return cx.notify(); }
    if (!typed) return this.spawnSpace(on, null);
    this.busy = true;
    this.folderError = null;
    cx.notify();
    cx.spawn(async (cx) => {
      const folder = await remoteFolder(on, typed);
      this.busy = false;
      if (folder) return this.spawnSpace(on, folder);
      this.folderError = folder === null ? `${on} is not reachable.` : `${typed} is not a folder on ${on}.`;
      cx.notify();
    });
  }

  spawnSpace(machine, folder) {
    const name = this.name.value().trim();
    setShared(PENDING, { before: herdrSpaces().map((s) => s.id), until: Date.now() + 10000, profile: data().active, pin: this.pin, folder: machine ? null : folder });
    run("space.new", { machine: machine ?? "", ...(name ? { name } : {}), ...(folder ? { folder } : {}) });
    closeOverlay(this.overlay);
  }

  newSpaceView(t) {
    const o = this.overlay;
    const profile = activeProfile();
    const on = this.machine;
    const others = machines().filter((m) => m.name !== null);
    const chip = (name, state) => {
      const picked = name === on, ok = name === null || state === "ready";
      return choiceChip(t, `ns-machine-${name ?? "local"}`, picked, ok)
        .when(ok, (el) => el.on_click((_e, cx) => { this.machine = name; this.folderError = null; cx.notify(); }))
        .when(!ok, (el) => el.opacity(0.5).tooltip(state === "loading" ? "Connecting…" : "Not reachable"))
        .when(name !== null, (el) => el.child(svg(`mods/${MOD}/globe.svg`).size(11).flex_none()))
        .child(div().text_size(12).child(name ?? "This computer"));
    };
    const where = `${profile.icon || ""} ${profile.name}`;
    const body = content(t, "new-space", true)
      .on_key_down((e, cx) => { if (e.key === "escape") { closeOverlay(o); cx.stop_propagation(); } })
      .when(!lcars(), (el) => el.child(heading(`New space in ${where}`)))
      .when(others.length > 0, (el) => el.child(v_flex().gap(6)
        .child(fieldLabel(t, "Machine"))
        .child(h_flex().gap(6).flex_wrap()
          .child(chip(null, "ready"))
          .children(others.map((m) => chip(m.name, m.layout))))))
      .child(v_flex().gap(6)
        .child(field(t, "Folder", this.folder, on
          ? { hint: `A folder on ${on}. Empty: its home folder.` }
          : { extra: button(t, "ns-choose", "Choose…", false, (_e, cx) => this.choose(cx)) }))
        .when(Boolean(this.folderError), (col) => col.child(div().text_size(11.5).text_color(t.blocked).child(this.folderError))))
      .child(field(t, "Name", this.name))
      .child(h_flex().id("ns-pin").gap(8).items_center().cursor_pointer()
        .on_click((_e, cx) => { this.pin = !this.pin; cx.notify(); })
        .child(div().size(16).rounded(4).border_1().border_color(t.input).bg(this.pin ? t.solid : t.background)
          .flex().items_center().justify_center()
          .when(this.pin, (el) => el.child(icon("check", 11).text_color(t.solid_foreground))))
        .child(div().text_size(12.5).child("Pin: keep it when its last terminal closes")))
      .child(h_flex().pt(4).gap(8).justify_end()
        .child(button(t, "ns-cancel", "Cancel", false, () => closeOverlay(o)))
        .child(button(t, "ns-make", this.busy ? "Checking…" : "Create", true, (_e, cx) => this.makeSpace(cx))));
    return framed(t, body, { title: ["New space in", { name: where.trim() }], dialog: true });
  }

  // ---- right sidebar tab strip ----

  initTabs(p, cx) {
    this.role = "tabs";
    this.stack = p.tabs;
    this.width = 0;
    this.pressed = null; // a tab held down (a drag)
    this.over = null;
    this.dragged = false; // the drag has entered another tab
    this.handle = cx.focus_handle();
    if (checking()) return;
    // A tab added later gets its mod's icon too.
    cx.spawn(async (cx) => {
      for (;;) {
        const icons = await readIcons(this.stack);
        if (icons !== this.icons) { this.icons = icons; cx.notify(); }
        await cx.sleep(2000);
      }
    });
    cx.spawn(async (cx) => {
      for (;;) {
        await focusAsked();
        this.handle.focus();
        // focus() lands a frame later, and losing it redraws nothing: watch while it lasts.
        let was = false;
        for (let i = 0; ; i++) {
          await cx.sleep(150);
          const now = this.handle.is_focused();
          if (now !== was) { was = now; cx.notify(); }
          if (!now && i > 3) break;
        }
      }
    });
  }

  // ---- settings dialog ----
  // Changes apply at once; the sidebar rearranges the layout on its next tick.

  initSettings(cx) {
    this.role = "settings";
    this.color = InputState.new({ value: highlight(), placeholder: PREFS_DEFAULT.highlight });
    this.color.on("change", (_e, cx) => {
      const v = this.color.value().trim();
      const hex = /^[0-9a-fA-F]{6}$/.test(v) ? `#${v}` : v;
      if (HEX.test(hex)) { savePrefs({ highlight: hex.toLowerCase() }); cx.notify(); }
    });
    this.color.on("submit", () => closeOverlay(this.overlay));
    this.editorRows = (prefs().editors ?? []).map((e) => this.editorRow(e));
    if (checking()) return;
    // Herdr can switch the layout while the dialog is open.
    cx.timer.every(400, (cx) => { if (lcars() !== this.look) cx.notify(); });
  }

  // "Look": switches the layout, and closes the dialog, since its frame is the old look's.
  chooseLook(toLcars) {
    if (toLcars === lcars()) return;
    if (toLcars) {
      if (!layouts().includes(LCARS_LAYOUT)) return;
      keepStandard(shared("layout"));
    }
    const name = toLcars ? LCARS_LAYOUT : standardLayout();
    // The sidebar puts these panels into that layout once it shows.
    const panels = panelsOf(layout());
    if (panels) setShared(KEPT, { ...shared(KEPT), carry: { ...panels, to: name, lcars: toLcars, at: Date.now() } });
    run("layout.switch", { name });
    closeOverlay(this.overlay);
  }

  lookSection(t) {
    const look = lcars(), installed = layouts().includes(LCARS_LAYOUT);
    const chip = (toLcars, text, enabled = true) => choiceChip(t, `set-look-${text.toLowerCase()}`, toLcars === look, enabled)
      .when(enabled, (el) => el.on_click(() => this.chooseLook(toLcars)))
      .when(!enabled, (el) => el.opacity(0.5))
      .child(div().text_size(12).child(text));
    return v_flex().gap(8)
      .child(fieldLabel(t, "Look"))
      .child(h_flex().gap(6).child(chip(false, "Standard")).child(chip(true, "LCARS", installed)))
      .when(!installed, (el) => el.child(div().text_size(11.5).text_color(t.dim).child("Run install.sh")));
  }

  // A custom editor's fields, saved as typed on each change.
  editorRow(e) {
    const name = InputState.new({ value: e.name ?? "", placeholder: "Name" });
    const command = InputState.new({ value: e.command ?? "", placeholder: "code --new-window {path}" });
    for (const input of [name, command]) {
      input.on("change", (_e, cx) => { this.saveEditors(); cx.notify(); });
      input.on("submit", () => closeOverlay(this.overlay));
    }
    return { id: e.id, name, command };
  }

  saveEditors() {
    savePrefs({ editors: this.editorRows.map((r) => ({ id: r.id, name: r.name.value(), command: r.command.value() })) });
  }

  // Default editor chips, one row per custom entry, and "+ Add editor".
  editorSection(t, p) {
    const custom = customEditors(p.editors);
    const chosen = editorOf(p.editor, custom).id;
    const chip = (e) => choiceChip(t, `set-ed-${e.id}`, e.id === chosen)
      .on_click((_e, cx) => { savePrefs({ editor: e.id }); cx.notify(); })
      .child(div().text_size(12).child(e.name));
    const box = (input) => div().flex_1().min_w(0).h(30).px(10).flex().items_center().rounded(8).border_1().border_color(t.input).bg(t.background)
      .child(Input.new(input).w_full().text_size(12.5).text_color(t.foreground));
    const row = (r) => h_flex().gap(6).items_center()
      .child(div().w(110).flex_none().child(box(r.name)))
      .child(box(r.command))
      .child(div().id(`set-ed-rm-${r.id}`).size(26).flex_none().flex().items_center().justify_center().rounded(6).cursor_pointer()
        .text_color(t.dim).hover((st) => st.bg(t.hover).text_color(t.foreground)).tooltip("Remove")
        .on_click((_e, cx) => { this.editorRows = this.editorRows.filter((x) => x !== r); this.saveEditors(); cx.notify(); })
        .child(icon("x", 12)));
    return v_flex().gap(8)
      .child(fieldLabel(t, "Default editor"))
      .child(h_flex().gap(6).flex_wrap().children([...BUILTINS, ...custom].map(chip)))
      .child(div().text_size(11.5).text_color(t.dim).child("First in the editor menu after the project's own editors."))
      .children(this.editorRows.map(row))
      .child(h_flex().child(h_flex().id("set-ed-add").h(26).px(8).gap(5).items_center().rounded(6).cursor_pointer()
        .text_size(12).text_color(t.muted).hover((st) => st.bg(t.hover).text_color(t.foreground))
        .on_click((_e, cx) => { this.editorRows = [...this.editorRows, this.editorRow({ id: newId("e"), name: "", command: "" })]; this.saveEditors(); cx.notify(); })
        .child(icon("plus", 10)).child(lcars() ? caps("Add editor", 13) : "Add editor")))
      .when(this.editorRows.length > 0, (el) => el.child(div().text_size(11.5).text_color(t.dim)
        .child("{path} becomes the folder. Without it, the folder comes last. The command must return once the editor opens, like code or open -a.")));
  }

  settingsView(t) {
    const o = this.overlay, p = prefs(), now = highlight(), right = hasRight();
    // A color set elsewhere (the palette's Defaults, another copy) shows in the field too.
    if (now !== this.seen) {
      this.seen = now;
      if (this.color.value().toLowerCase() !== now) this.color.set_value(now);
    }
    const swatch = (c) => div().id(`sw-${c}`).size(24).flex_none().rounded(6).bg(c).cursor_pointer()
      .border_2().border_color(c === now ? t.foreground : t.popover)
      .on_click((_e, cx) => { savePrefs({ highlight: c }); this.color.set_value(c); cx.notify(); });
    const ink = inkOn(now);
    const sample = h_flex().h(30).px(10).gap(6).items_center().rounded(8).bg(now).border_1().border_color(now)
      .child(icon("chevron-down", 11).text_color(ink.dim))
      .child(div().flex_1().font_medium().text_color(ink.fg).child("Active space"))
      .child(div().text_color(ink.dim).child("⋯"));
    // The LCARS switch outlines its off state.
    const look = this.look = lcars();
    const track = (on) => {
      const el = div().w(32).h(18).flex_none().rounded(9).flex().items_center();
      if (on) return el.p(2).bg(look ? t.accent : t.solid).justify_end();
      return look ? el.p(1).bg(t.selected).border_1().border_color(t.input) : el.p(2).bg(t.input);
    };
    const knob = (on) => (on ? (look ? t.accent_foreground : t.solid_foreground) : look ? t.foreground : t.background);
    const toggle = (key, label, hint, on, enabled, action) => h_flex().id(key).gap(12).items_center()
      .when(enabled, (el) => el.cursor_pointer().on_click((_e, cx) => { action(); cx.notify(); }))
      .when(!enabled, (el) => el.opacity(0.45))
      .child(v_flex().flex_1().min_w(0).gap(2)
        .child(div().text_size(12.5).child(label))
        .child(div().text_size(11.5).text_color(t.dim).child(hint)))
      .child(track(on).child(div().size(14).rounded(7).bg(knob(on))));
    const body = content(t, "settings", true)
      .when(!look, (el) => el.gap(16))
      .on_key_down((e, cx) => { if (e.key === "escape") { closeOverlay(o); cx.stop_propagation(); } })
      .when(!look, (el) => el.child(heading("Space Patrol settings")))
      .child(this.lookSection(t))
      .child(rule(t))
      // The LCARS look takes its colors from its theme.
      .when(!look, (el) => el.child(v_flex().gap(8)
        .child(fieldLabel(t, "Active space color"))
        .child(h_flex().gap(6).flex_wrap().children(SWATCHES.map(swatch)))
        .child(h_flex().gap(8).items_center()
          .child(div().w(110).h(30).px(10).flex().items_center().rounded(8).border_1().border_color(t.input).bg(t.background)
            .child(Input.new(this.color).w_full().text_size(12.5).text_color(t.foreground)))
          .child(div().flex_1().min_w(0).child(sample))))
        .child(rule(t)))
      .child(toggle("set-tabs", "Right sidebar panels in tabs", "Off: the panels are stacked, one above the other.",
        p.rightTabs, right, () => savePrefs({ rightTabs: !p.rightTabs })))
      .child(toggle("set-official", "Files and Changes in the tabs",
        "They leave the tab bar's buttons and become tabs in the right sidebar.",
        p.rightTabs && p.panelsInTabs, right && p.rightTabs, () => savePrefs({ panelsInTabs: !p.panelsInTabs })))
      .when(!right, (el) => el.child(div().text_size(11.5).text_color(t.dim)
        .child("This layout has no right sidebar: a column with the id “sidebar-right”.")))
      .child(toggle("set-sort", "Sort spaces automatically", "Sorts each profile's spaces by agent status.",
        p.autoSort, true, () => savePrefs({ autoSort: !p.autoSort })))
      .child(rule(t))
      .child(this.editorSection(t, p))
      .child(h_flex().pt(4).gap(8).justify_end()
        .child(button(t, "set-reset", "Defaults", false, (_e, cx) => {
          savePrefs(look ? { ...PREFS_DEFAULT, highlight: p.highlight } : PREFS_DEFAULT);
          this.color.set_value(highlight()); cx.notify();
        }))
        .child(button(t, "set-done", "Done", true, () => closeOverlay(o))));
    return framed(t, body, { title: ["Space Patrol settings"], dialog: true });
  }

  // ---- home tab (home.js) ----

  initHome(p, cx) {
    initHome(this, p, cx);
  }

  // Another layout (or quitting): the tab bar gets its Files and Changes buttons back.
  async close() {
    if (this.role === "sidebar" && !checking()) syncButtons(null, true);
  }

  render() {
    const t = theme();
    switch (this.role) {
      case "home": return homeView(this, t);
      case "menu": return this.menuView(t);
      case "add": return this.addView(t);
      case "profileMenu": return this.profileMenuView(t);
      case "profileDelete": return this.profileDeleteView(t);
      case "profileEdit": return this.profileEditView(t);
      case "newSpace": return this.newSpaceView(t);
      case "spaceSettings": return this.spaceSettingsView(t);
      case "settings": return this.settingsView(t);
      case "tabs": return tabStrip(t, this);
      case "part": return partView(this, t);
      case "editorMenu": return this.editorMenuView(t);
      case "paneHead": return paneHeadView(this, t);
      default: return this.sidebar(t);
    }
  }
}
