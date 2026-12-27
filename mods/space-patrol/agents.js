// What Herdr's status can't say about agents and terminals, read on this computer:
// an agent's sub-agents, its last tool call, model and context, the shells it left
// running (probe.js), and the command line of a program in a plain terminal (ps).
// Each profile can point Claude Code at its own config folder, so the probe runs
// once per folder, and the reading that found the agent's session wins.
// A Vibe agent's session is read by vibeProbe.js, at the same intervals and when the window shows or hides.
// Its reading has its own timing.

import { exec, panes, terminals } from "herdr";
import { PROBE, PROBE_MS, STALE_MS, parseProbe, probeArgs, workOf, signature } from "./probe.js";
import { VIBE, vibeArgs, vibeWork } from "./vibeProbe.js";
import { isAgent, isVibe } from "./kinds.js";

// A status change asks again this soon: sub-agents and background shells start and stop then.
const GAP_MS = 1000;
const COMMANDS_MS = 5000;
const ASKS = new Set(["AskUserQuestion", "ExitPlanMode"]);

// "Asks · Which folder?", "Wants Bash · npm test", "Edit · main.js".
export function activityText(activity, status) {
  // Vibe's last call is often not the one it waits to have approved.
  if (!activity?.tool || (activity.vibe && status === "blocked")) return "";
  const what = ASKS.has(activity.tool) ? (activity.tool === "ExitPlanMode" ? "Plan ready" : "Asks")
    : status === "blocked" ? `Wants ${activity.tool}` : activity.tool;
  return [what, activity.detail].filter(Boolean).join(" · ");
}

// The sidebar's readings, for the home tabs: { work: AgentWork, git: Git, demo: demo source or null }.
// Copies share this module; the sidebar copy fills it.
export const LIVE = { work: null, git: null, demo: null };

// Copies that redraw when demo mode goes on or off wait here: the command reaches only the sidebar.
const watching = new Set();
export const demoChanged = () => new Promise((resolve) => watching.add(resolve));
export function tellDemoChanged() {
  const all = [...watching];
  watching.clear();
  for (const resolve of all) resolve();
}

// "159k", "1.2M": tokens of context.
export const tokens = (n) => !Number.isFinite(n) || n <= 0 ? "" : n >= 999500 ? `${(n / 1e6).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n);

// What a Vibe reading says, without its time.
const vibeSignature = (work) => JSON.stringify([...work].map(([address, info]) => [address, { ...info, at: 0 }]));

// "/usr/local/bin/node server.js --port 3000" -> "node server.js --port 3000"
const shortCommand = (args) => args.trim().replace(/^\S*\//, "").replace(/\s+/g, " ").slice(0, 120);

export class AgentWork {
  constructor() {
    this.work = new Map(); // address -> what the probe read (probe.js workOf)
    this.read = new Map(); // config folder -> what earlier probes read there
    this.vibe = new Map(); // address -> what Vibe's session files say (vibeProbe.js vibeWork)
    this.vibeRead = new Map(); // what earlier readings kept of those files
    this.commands = new Map(); // address -> the command line of the program in front
    // Each probe on its own timing, so a slow one does not hold the other.
    this.claudeLook = { at: 0, seen: "", busy: false };
    this.vibeLook = { at: 0, seen: "", busy: false };
    this.commandsAsked = 0;
  }

  get(address) {
    const fresh = (w) => (w && Date.now() - w.at <= STALE_MS ? w : null);
    return fresh(this.vibe.get(address)) ?? fresh(this.work.get(address));
  }

  command(address) {
    return this.commands.get(address) ?? null;
  }

  // `dirs`: Claude config folders to look in; "" is Claude Code's default.
  // `visible` is false while the window is hidden.
  tick(cx, dirs, vibeDirs, visible) {
    const ps = panes(), byAddress = new Map(terminals().map((t) => [t.address, t]));
    const agents = [], programs = [];
    // A Vibe reading is its process's: when Vibe leaves the foreground, the reading goes,
    // so that no other program in the terminal takes its session.
    for (const [address, w] of this.vibe) {
      if (String(byAddress.get(address)?.foreground?.pid ?? "") !== w.pid) this.vibe.delete(address);
    }
    for (const p of ps) {
      // Remote terminals have a machine/ prefix; only this computer is probed.
      if (!p.terminal || p.terminal.includes("/")) continue;
      const pid = byAddress.get(p.terminal)?.foreground?.pid;
      if (!/^\d+$/.test(String(pid ?? ""))) continue;
      const target = { address: p.terminal, pid: String(pid), status: p.status, vibe: isVibe(p) };
      if (p.status || isAgent(p)) agents.push(target);
      else if (!p.program?.shell) programs.push(target);
    }
    // Claude's reading is not for a Vibe pane: a claude run under Vibe would show as the pane's.
    for (const a of agents) if (a.vibe) this.work.delete(a.address);
    const claude = agents.filter((a) => !a.vibe);
    if (claude.length) this.look(cx, this.claudeLook, claude, () => this.probe(claude, dirs));
    const vibe = agents.filter((a) => a.vibe);
    const full = visible !== false;
    if (vibe.length) this.look(cx, this.vibeLook, vibe, () => this.probeVibe(vibe, vibeDirs, full), full);
    else {
      this.vibe.clear();
      this.vibeRead.clear();
    }
    const now = Date.now();
    if (now - this.commandsAsked >= COMMANDS_MS) {
      this.commandsAsked = now;
      cx.spawn(async (cx) => {
        if (await this.readCommands(programs)) cx.notify();
      });
    }
  }

  // Runs `read` when `state` is due for these targets, and redraws if it changed something.
  // A change of `full`, which says how much to read, makes it due too.
  look(cx, state, targets, read, full = true) {
    const now = Date.now();
    const seen = `${full} ${targets.map((t) => `${t.address}:${t.pid}:${t.status}`).join(" ")}`;
    const due = now - state.at >= PROBE_MS || (seen !== state.seen && now - state.at >= GAP_MS);
    if (!due || state.busy) return;
    Object.assign(state, { at: now, seen, busy: true });
    cx.spawn(async (cx) => {
      const changed = await read().catch(() => false);
      state.busy = false;
      if (changed) cx.notify();
    });
  }

  async probe(targets, dirs) {
    const merged = new Map();
    for (const dir of dirs) {
      const known = this.read.get(dir);
      const script = ["-c", PROBE, "sh", ...probeArgs(targets, known)];
      const r = await exec(dir ? "env" : "sh", dir ? [`CLAUDE_CONFIG_DIR=${dir}`, "sh", ...script] : script, { timeout: 15000 }).catch(() => null);
      if (!r || r.code !== 0) continue;
      const probe = parseProbe(r.stdout, Date.now(), known);
      this.read.set(dir, probe.read);
      for (const [address, info] of workOf(targets, probe)) {
        const before = merged.get(address);
        // `dir`: the config folder its session was found in, to resume it from there.
        if (!before || (!before.id && info.id)) merged.set(address, { ...info, dir });
      }
    }
    if (!merged.size) return false;
    const before = signature(this.work);
    this.work = merged;
    return signature(this.work) !== before;
  }

  async probeVibe(targets, dirs, full) {
    const args = vibeArgs(targets, dirs, this.vibeRead, full);
    const r = await exec("sh", ["-c", VIBE, "sh", ...args], { timeout: 15000 }).catch(() => null);
    if (!r || r.code !== 0) return false;
    const { work, read } = vibeWork(r.stdout, targets, dirs, this.vibeRead, full, this.vibe);
    const before = vibeSignature(this.vibe);
    this.vibe = work;
    this.vibeRead = read;
    return vibeSignature(work) !== before;
  }

  async readCommands(targets) {
    const next = new Map();
    if (targets.length) {
      const r = await exec("ps", ["-o", "pid=,args=", "-p", targets.map((t) => t.pid).join(",")]).catch(() => null);
      const args = new Map();
      for (const line of (r?.stdout ?? "").split("\n")) {
        const m = /^\s*(\d+)\s+(.*)$/.exec(line);
        if (m) args.set(m[1], shortCommand(m[2]));
      }
      for (const t of targets) if (args.get(t.pid)) next.set(t.address, args.get(t.pid));
    }
    const changed = JSON.stringify([...next]) !== JSON.stringify([...this.commands]);
    this.commands = next;
    return changed;
  }
}
