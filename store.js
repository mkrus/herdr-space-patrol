// What Herdr doesn't keep about spaces: profiles, which profile each space is in,
// and which spaces are folded. Held in shared state, so every copy of this mod
// (the sidebar, its popups, home tabs) sees a change at once, and it persists.
//
// { active, profiles: [{ id, name, icon, agent: { run: [...], env: {} } | null }],
//   of: { spaceId: profileId }, folded: { spaceId: true } }

import { shared, setShared, readTextFile, home, spaces } from "herdr";

export const MOD = "spaces-plus";
export const KEY = "spaces-plus";
// A space being made from this mod: { before: [ids], until, profile, pin }.
export const PENDING = "spaces-plus.pending";

const FIRST = { id: "default", name: "Default", icon: "◆", agent: null };

export function data() {
  const s = shared(KEY);
  if (s && Array.isArray(s.profiles) && s.profiles.length) return { of: {}, folded: {}, ...s };
  return { active: FIRST.id, profiles: [FIRST], of: {}, folded: {} };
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
