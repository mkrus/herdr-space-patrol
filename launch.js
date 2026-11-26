// Opening terminals, agents and home tabs in a space.

import { home, run, panes, exec, notify } from "herdr";
import { MOD } from "./store.js";

export const expand = (p) => (typeof p === "string" && p.startsWith("~") ? home() + p.slice(1) : p);
export const shortPath = (p) => (p && p.startsWith(home()) ? `~${p.slice(home().length)}` : p ?? "");

// "claude --model opus" -> ["claude", "--model", "opus"]; quotes keep spaces.
export function splitArgs(text) {
  const out = [];
  for (const m of String(text ?? "").matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)) out.push(m[1] ?? m[2] ?? m[3]);
  return out;
}
export const joinArgs = (argv) => (argv ?? []).map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(" ");

// "KEY=value OTHER=x" <-> { KEY: "value", OTHER: "x" }
export function parseEnv(text) {
  const env = {};
  for (const pair of splitArgs(text)) {
    const at = pair.indexOf("=");
    if (at > 0) env[pair.slice(0, at)] = pair.slice(at + 1);
  }
  return env;
}
export const formatEnv = (env) => joinArgs(Object.entries(env ?? {}).map(([k, v]) => `${k}=${v}`));

export const agentRun = (profile) => (profile?.agent?.run?.length ? profile.agent.run : ["claude"]);

// Tab commands take no env, so the profile's env goes in front through env(1).
export function agentArgv(profile, run = agentRun(profile)) {
  const env = Object.entries(profile?.agent?.env ?? {}).filter(([k]) => k).map(([k, v]) => `${k}=${expand(v)}`);
  return env.length ? ["env", ...env, ...run] : run;
}

export const folderExists = (path) => exec("test", ["-d", path]).then((r) => r.code === 0, () => false);

// A missing folder makes Herdr fail with a confusing "cannot start /bin/zsh",
// so it is checked first.
// Claude resumes a session by its id, from the config folder it was found in,
// with the rest of the profile's environment.
export function resumeArgv(profile, entry) {
  const env = { ...(profile?.agent?.env ?? {}) };
  if (entry.dir) env.CLAUDE_CONFIG_DIR = entry.dir; else delete env.CLAUDE_CONFIG_DIR;
  return agentArgv({ agent: { env } }, ["claude", "--resume", entry.session]);
}

export async function newTab(space, argv = null, name = null) {
  if (!space) return;
  if (space.folder && !space.machine && !(await folderExists(space.folder))) {
    notify({ title: "Folder not found", body: `${shortPath(space.folder)} is gone. Use Change folder… in the space menu.`, level: "warning" });
    return;
  }
  run("tab.new", { space: space.id, ...(space.folder ? { folder: space.folder } : {}), ...(argv ? { argv } : {}), ...(name ? { name } : {}) });
}

// The tab that keeps a space open: one pane, this mod, never a terminal.
export const HOME_NAME = "⌂";
export function homeTab(space, ps = panes()) {
  const ids = new Set(ps.filter((p) => p.mod === MOD && !p.terminal).map((p) => p.tab));
  return (space?.tabs ?? []).find((t) => ids.has(t.id)) ?? null;
}
export function addHome(spaceId) {
  run("tab.new", { space: spaceId, mod: MOD, props: { home: spaceId }, name: HOME_NAME, focus: false });
}
