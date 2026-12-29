// What Herdr doesn't keep about spaces: profiles, which profile each space is in,
// and which spaces are folded. Held in shared state, so every copy of this mod
// (the sidebar, its popups, home tabs) sees a change at once, and it persists.
//
// { active, profiles: [{ id, name, icon, agent: { run: [...], env: {} } | null }],
//   of: { spaceId: profileId }, folded: { spaceId: true }, folders: { spaceId: path },
//   spaceAgents: { spaceId: { main: program | null, run: { program: [...] } } } }

import { shared, setShared, readTextFile, home, spaces, panes } from "herdr";

export const MOD = "space-patrol";
export const KEY = "space-patrol";
// A space being made from this mod: { before: [ids], until, profile, pin, folder }.
export const PENDING = "space-patrol.pending";

// Work a popup hands to the sidebar: a popup's code stops when it closes, so
// anything that waits (a folder check, the folder picker) can't run there.
// { id, kind: "newTab" | "programTab", space, argv?, name? },
// or { id, kind: "openEditor", space, editor, folder, path }.
export const REQUEST = "space-patrol.request";
// Claude and Vibe sessions that ended, newest first, per space: { spaceId: [{ app?, session, title, cwd, dir, at }] }.
export const CLOSED = "space-patrol.closed";
const CLOSED_MAX = 5;
export const closedAll = () => shared(CLOSED) ?? {};
export const closedIn = (spaceId) => closedAll()[spaceId] ?? [];
export function addClosed(spaceId, entry) {
  const all = { ...closedAll() };
  all[spaceId] = [{ ...entry, at: Date.now() }, ...(all[spaceId] ?? []).filter((e) => e.session !== entry.session)].slice(0, CLOSED_MAX);
  setShared(CLOSED, all);
}
export function forgetClosed(spaceId, session) {
  const all = { ...closedAll() };
  all[spaceId] = (all[spaceId] ?? []).filter((e) => e.session !== session);
  setShared(CLOSED, all);
}
export const ask = (kind, args) => setShared(REQUEST, { id: newId("r"), kind, ...args });

// The settings dialog's choices: the active space's color, the right sidebar's
// panels in tabs (else stacked), Herdr's Files and Changes panels among those tabs,
// the automatic sort of spaces, the default editor's id, and the custom editors
// in `editors: [{ id, name, command }]`, which "Defaults" keeps.
// `hideInactive` is the inactive spaces filter, which the dialog does not show.
// "Defaults" keeps it too.
export const PREFS = "space-patrol.settings";
export const PREFS_DEFAULT = { highlight: "#d4a017", rightTabs: true, panelsInTabs: true, autoSort: false, editor: "vscode" };
export const prefs = () => ({ ...PREFS_DEFAULT, ...(shared(PREFS) ?? {}) });
export const savePrefs = (change) => setShared(PREFS, { ...prefs(), ...change });

const FIRST = { id: "default", name: "Default", icon: "◆", agent: null };

export function data() {
  const s = shared(KEY);
  if (s && Array.isArray(s.profiles) && s.profiles.length) return { of: {}, folded: {}, folders: {}, spaceAgents: {}, ...s };
  return { active: FIRST.id, profiles: [FIRST], of: {}, folded: {}, folders: {}, spaceAgents: {} };
}

export function save(change) {
  setShared(KEY, { ...data(), ...change });
}

export const activeProfile = (d = data()) => d.profiles.find((p) => p.id === d.active) ?? d.profiles[0];

// The profile a space is in, or null (it shows under Other).
export function profileOf(spaceId, d = data()) {
  const id = d.of[spaceId];
  return d.profiles.some((p) => p.id === id) ? id : null;
}

// The live folder of a space's first terminal, by tab order.
export function liveFolder(s, ps) {
  for (const tab of [...(s.tabs ?? [])].sort((a, b) => a.index - b.index)) {
    const p = ps.find((x) => x.tab === tab.id && x.terminal && x.cwd);
    if (p) return p.cwd;
  }
  return null;
}

// A space's own folder. Herdr's `folder` is only where the space was made from
// (often another space's folder), so the mod keeps one: chosen when the space
// was made here, else its first terminal's folder, recorded once.
export function folderOf(s, d = data(), ps = panes()) {
  return d.folders[s.id] || liveFolder(s, ps) || s.folder || "";
}

// Herdr's spaces, each with its own folder in `folder`.
export function withFolders(list, d = data(), ps = panes()) {
  return list.map((s) => ({ ...s, folder: folderOf(s, d, ps) }));
}

export const newId = (prefix) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

const ICON_GUESS = [[/home|perso|private/i, "🏠"], [/work|job|office/i, "💼"], [/lab|test|play/i, "🧪"]];
const guessIcon = (name) => ICON_GUESS.find(([re]) => re.test(name))?.[1] ?? ([...name][0]?.toUpperCase() ?? "◆");

// The first time: the groups of the space-folders mod, if it was used, become
// profiles. Its file is only read.
export async function migrate() {
  if (shared(KEY)) return;
  let old = null;
  try { old = JSON.parse(await readTextFile(`${home()}/.config/herdr-space-folders.json`)); } catch {}
  const list = Array.isArray(old?.list) ? old.list : [];
  if (!list.length) { setShared(KEY, data()); return; }
  const profiles = list.map((f) => ({ id: f.id, name: f.name || "Profile", icon: guessIcon(f.name || ""), agent: null }));
  const known = new Set(spaces().map((s) => s.id));
  const of = Object.fromEntries(Object.entries(old.of ?? {})
    .filter(([space, f]) => known.has(space) && profiles.some((p) => p.id === f)));
  setShared(KEY, { active: profiles[0].id, profiles, of, folded: {} });
}
