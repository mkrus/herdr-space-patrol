// Opening terminals, agents and home tabs in a space, and folders in editors.

import { home, run, panes, exec, hc, notify } from "herdr";
import { MOD, prefs } from "./store.js";
import { BUILTINS, customEditors, customArgv } from "./editors.js";

export const expand = (p) => (typeof p === "string" && p.startsWith("~") ? home() + p.slice(1) : p);
export const shortPath = (p) => {
  const h = home();
  return p && p.startsWith(h) && /^([\\/]|$)/.test(p.slice(h.length)) ? `~${p.slice(h.length)}` : p ?? "";
};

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

// The command for `program` in a space: the space's own, else the profile's for its program,
// else `fallback`. A null `program` is the space's default agent, else the profile's.
// `cfg` is the space's entry in data().spaceAgents.
export function spaceRun(profile, cfg, program = null, fallback = null) {
  const def = agentRun(profile);
  const name = program ?? cfg?.main ?? def[0];
  return cfg?.run?.[name] ?? (name === def[0] ? def : fallback ?? [name]);
}

// Tab commands take no env, so the profile's env goes in front through env(1).
export function agentArgv(profile, run = agentRun(profile)) {
  const env = Object.entries(profile?.agent?.env ?? {}).filter(([k]) => k).map(([k, v]) => `${k}=${expand(v)}`);
  return env.length ? ["env", ...env, ...run] : run;
}

export const folderExists = (path) => exec("test", ["-d", path]).then((r) => r.code === 0, () => false);

// A folder on machine `on`, a leading ~ being that machine's home: its full path when it is a folder there,
// "" when it is not, null when the machine does not answer.
export function remoteFolder(on, path) {
  const script = 'p=$1; case $p in "~") p=$HOME;; "~/"*) p=$HOME/${p#"~/"};; esac; [ -d "$p" ] && printf %s "$p"';
  return exec("sh", ["-c", script, "sh", path], { on, timeout: 10000 })
    .then((r) => (r.code === 0 ? r.stdout : ""), () => null);
}

// The editor menu's choice, from the sidebar: the menu found `folder`, and `path` is a project file in it or the folder.
// A built-in editor opens with `open -b`; a custom one runs its argv, never through a shell.
export async function openEditor(editorId, folder, path) {
  const editor = BUILTINS.find((e) => e.id === editorId) ?? customEditors(prefs().editors).find((e) => e.id === editorId);
  if (!editor) return;
  if (!(await folderExists(folder))) {
    notify({ title: `Can't open in ${editor.name}`, body: `${shortPath(folder)} is not a folder.`, level: "error" });
    return;
  }
  const argv = editor.custom ? customArgv(splitArgs(editor.command), path) : ["open", "-b", editor.bundle, path];
  argv[0] = expand(argv[0]);
  const r = await exec(argv[0], argv.slice(1)).catch((e) => ({ code: -1, stderr: String(e?.message ?? e) }));
  if (r.code === 0) return;
  const body = (r.stderr ?? "").trim().split("\n")[0];
  notify({ title: `${editor.name} did not start`, ...(body ? { body } : {}), level: "error" });
}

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
    notify({ title: "Folder not found", body: `${shortPath(space.folder)} is gone. Change it in Space settings… in the space menu.`, level: "warning" });
    return;
  }
  run("tab.new", { space: space.id, ...(space.folder ? { folder: space.folder } : {}), ...(argv ? { argv } : {}), ...(name ? { name } : {}) });
}

// A program in a tab of its own that closes when the program ends. Herdr's
// tab.new starts programs in a login shell that stays when they end; herdr-core's
// `hc run` starts it bare, and labels naming a tab id Herdr doesn't know yet
// make Herdr show it as a new tab in that space. Returns that tab's id, or null.
export async function newProgramTab(space, argv) {
  if (!space || space.machine) return null;
  if (space.folder && !(await folderExists(space.folder))) {
    notify({ title: "Folder not found", body: `${shortPath(space.folder)} is gone. Change it in Space settings… in the space menu.`, level: "warning" });
    return null;
  }
  // herdr-core may not have the login PATH: the program is found first.
  const found = await exec("sh", ["-c", 'command -v "$1"', "sh", argv[0]]).catch(() => null);
  const program = found?.code === 0 ? found.stdout.trim() : null;
  if (!program) { notify({ title: `${argv[0]} not found`, level: "warning" }); return null; }
  const tab = `tb${Array.from({ length: 32 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("")}`;
  const r = await hc(["run", "--bg", "--no-parent", "--rm", ...(space.folder ? ["--cwd", space.folder] : []),
    "--label", `herdr.space=${space.id}`, "--label", `herdr.tab=${tab}`, "--", program, ...argv.slice(1)]).catch(() => null);
  if (r?.code !== 0) { notify({ title: `Couldn't start ${argv[0]}`, body: r?.stderr?.trim() || "", level: "error" }); return null; }
  return tab;
}

// Claude Code's own title for a session, from its transcript: the person's rename,
// else the agent's name, else the title Claude made. Null when none is found.
const TITLES = `for f in "$1"/projects/*/"$2".jsonl; do
  [ -f "$f" ] && grep -E '"type":"(custom-title|agent-name|ai-title)"' "$f" | tail -20
  break
done`;
export async function sessionTitle(dir, id) {
  const r = await exec("sh", ["-c", TITLES, "sh", dir || expand("~/.claude"), id]).catch(() => null);
  const found = {};
  for (const line of (r?.stdout ?? "").split("\n")) {
    try {
      const j = JSON.parse(line);
      found[j.type] = j.customTitle ?? j.agentName ?? j.aiTitle ?? found[j.type];
    } catch {}
  }
  return found["custom-title"] || found["agent-name"] || found["ai-title"] || null;
}

// The tab that keeps a space open: one pane, this mod, never a terminal.
export const HOME_NAME = "🛸";
// Names home tabs had before.
export const OLD_HOME_NAMES = ["⌂", "📌"];
export function homeTab(space, ps = panes()) {
  const ids = new Set(ps.filter((p) => p.mod === MOD && !p.terminal).map((p) => p.tab));
  return (space?.tabs ?? []).find((t) => ids.has(t.id)) ?? null;
}
export function addHome(spaceId) {
  run("tab.new", { space: spaceId, mod: MOD, props: { home: spaceId }, name: HOME_NAME, focus: false });
}
