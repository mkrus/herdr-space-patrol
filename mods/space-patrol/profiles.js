// The profile selector's actions and counts, for the sidebar's bar and the LCARS column.

import { spaces, run } from "herdr";
import { MOD, data, save, activeProfile, profileOf } from "./store.js";
import { LIVE } from "./agents.js";
import { openOwn } from "./look.js";

// Spaces visited, the last first. Copies share this module: the sidebar fills it.
export const RECENT = { ids: [] };

// Selects the first space of the profile in `recent` (space ids, the last visited first), else its first space.
export function switchProfile(id, recent = []) {
  const d = { ...data(), active: id };
  save({ active: id });
  const sp = spaces();
  const front = sp.find((s) => s.active);
  if (front && profileOf(front.id, d) === id) return;
  const mine = sp.filter((s) => profileOf(s.id, d) === id);
  const last = recent.find((x) => mine.some((s) => s.id === x));
  const target = last ?? mine[0]?.id;
  if (target) run("space.select", { id: target });
}

let swiping = null;

// A two-finger horizontal swipe: one profile per gesture, fingers right for the previous one.
// It returns to the space last visited in that profile.
// After a switch, the rest of the gesture and its momentum do nothing.
export function swipe(e) {
  if (LIVE.demo) return;
  const now = Date.now();
  if (!swiping || e.touch_phase === "started" || now - swiping.at > 300) swiping = { x: 0, done: false, at: now };
  const s = swiping;
  s.at = now;
  if (s.done || Math.abs(e.delta.x) <= Math.abs(e.delta.y)) return;
  s.x += e.delta.x;
  if (Math.abs(s.x) < 80) return;
  s.done = true;
  const d = data();
  const i = d.profiles.findIndex((p) => p.id === activeProfile(d).id);
  const next = d.profiles[i + (s.x > 0 ? -1 : 1)];
  if (i >= 0 && next) switchProfile(next.id, RECENT.ids);
}

export const openProfileMenu = () => openOwn({ mod: MOD, kind: "popup", width: 220, height: 250, props: { profileMenu: true } });

// The profile's spaces in `sp` that need the person, and those that finished.
export function profileCounts(p, sp, d) {
  const mine = sp.filter((s) => profileOf(s.id, d) === p.id);
  return { blocked: mine.filter((s) => s.status === "blocked").length, finished: mine.filter((s) => s.status === "done").length };
}
