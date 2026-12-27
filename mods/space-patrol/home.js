// A pinned space's home tab: the space and its plan usage on the left, a card per agent
// on the right. It keeps the space open: Herdr closes a space with its last tab.

import { div, svg, image } from "gpui-kit";
import { v_flex, h_flex, TextareaState, Textarea } from "gpui-base";
import { spaces as herdrSpaces, agents, panes, focused, run, shared, setShared, exec, checking, window } from "herdr";
import { MOD, closedIn, forgetClosed, data, withFolders } from "./store.js";
import { activityText, tokens, LIVE } from "./agents.js";
import { expand, shortPath, spaceRun, agentArgv, resumeArgv, newTab, homeTab } from "./launch.js";
import { USAGE, contextWindow } from "./usage.js";
import { isVibe } from "./kinds.js";
import { lcars, noteStandard } from "./look.js";
import { label as caps, panel, spineCard } from "./lcars.js";
import { mark } from "./ui.js";

const REPO = "https://github.com/mkrus/herdr-space-patrol";
const NOTES = "space-patrol.notes";
const TICK_MS = 3000;
const GIT_MS = 60000;
// Narrower than this, the two columns stack.
const TWO_COLUMNS = 760;
const WORDS = { working: "Working", blocked: "Needs you", done: "Done", idle: "Idle" };

// Where the view reads what it draws: Herdr and the readings, or demo.js's while demo mode is on.
// Set at the start of each render, which runs to its end without a pause.
const LIVE_SOURCE = {
  spaces: () => withFolders(herdrSpaces()), agents, panes, data, closed: closedIn,
  git: (folder) => LIVE.git?.get(folder) ?? null, gitReady: () => Boolean(LIVE.git),
  work: (address) => LIVE.work?.get(address) ?? null, tokens: (id) => USAGE.claude.of(id),
  limits: (dir) => USAGE.limits.get(dir), codexLimits: () => USAGE.codex.limits,
  codexSession: (cwd) => USAGE.codex.sessions.get(cwd) ?? null,
  piSession: (cwd) => USAGE.pi.sessions.get(cwd) ?? null, piWindow: (model) => USAGE.pi.windowOf(model),
};
let src = LIVE_SOURCE;

const icon = (name, size = 12) => svg(`mods/workspace-chrome/${name}.svg`).size(size).flex_none();

function programIcon(t, p, size = 16) {
  if (!p?.icon) return icon("terminal", size).text_color(t.muted);
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(t.foreground) : image(p.icon).w(size).h(size).flex_none();
}

// "claude-opus-5-5" -> "Opus 5.5"; anything else as it is.
function modelName(model) {
  const m = /(opus|sonnet|haiku|fable|mythos)-(\d+)(?:-(\d+))?/.exec(model ?? "");
  if (!m) return model ?? "";
  return `${m[1][0].toUpperCase()}${m[1].slice(1)} ${m[2]}${m[3] ? `.${m[3]}` : ""}`;
}

const dollars = (n) => (n >= 100 ? `$${Math.round(n)}` : n >= 0.01 ? `$${n.toFixed(2)}` : n > 0 ? "<$0.01" : "$0");
const percent = (n) => `${Math.round(n)}%`;
const pad = (n) => String(n).padStart(2, "0");
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
// "14:00" within a day, else "Mon 09:00".
function when(at) {
  if (!at) return "";
  const d = new Date(at), hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return at - Date.now() < 86400000 ? hm : `${DAYS[d.getDay()]} ${hm}`;
}
function ago(at) {
  const m = Math.floor(Math.max(0, Date.now() - at) / 60000);
  return m < 1 ? "<1m" : m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h` : `${Math.floor(m / 1440)}d`;
}

const isCodex = (a) => a.app === "codex" || a.program?.key === "codex";
const isPi = (a) => a.app === "pi" || a.program?.key === "pi";

// Claude accounts: the default config folder and each profile's CLAUDE_CONFIG_DIR,
// with the profiles that use each.
function claudeAccounts(d = data()) {
  const byDir = new Map();
  for (const p of d.profiles) {
    if (p.agent?.run?.length && !/claude/.test(p.agent.run[0])) continue;
    const dir = expand(p.agent?.env?.CLAUDE_CONFIG_DIR ?? "") || expand("~/.claude");
    byDir.set(dir, [...(byDir.get(dir) ?? []), p.name]);
  }
  return [...byDir].map(([dir, names]) => ({ dir, names }));
}

export function initHome(view, p, cx) {
  view.role = "home";
  view.spaceId = p.home;
  view.handle = cx.focus_handle();
  view.width = 0;
  view.extra = null; // { commit, pr } for the space's repo
  view.extraAt = 0;
  view.seen = "";
  view.stepsOpen = new Map(); // agent address -> folded or not, once clicked
  view.notes = TextareaState.new({ value: (shared(NOTES) ?? {})[p.home] ?? "", placeholder: "Notes for this space" });
  view.notes.set_auto_grow(3, 10);
  view.notesDirty = false;
  const saveNotes = () => {
    if (!view.notesDirty) return;
    view.notesDirty = false;
    setShared(NOTES, { ...(shared(NOTES) ?? {}), [view.spaceId]: view.notes.value() });
  };
  view.notes.on("change", () => { view.notesDirty = true; });
  view.notes.on("blur", saveNotes);
  view.saveNotes = saveNotes;
  if (checking()) return;
  cx.timer.every(TICK_MS, (cx) => homeTick(view, cx));
  homeTick(view, cx);
}

// Reads what the shown home tab draws. A hidden one reads nothing.
function homeTick(view, cx) {
  view.saveNotes();
  const s = herdrSpaces().find((x) => x.id === view.spaceId);
  if (!s || focused()?.tab !== homeTab(s)?.id || window()?.visible === false) return;
  noteStandard(view);
  const mine = spaceAgents(s);
  const sessions = mine.map((a) => LIVE.work?.get(a.address)).filter((w) => w?.id && w.app !== "vibe").map((w) => ({ dir: w.dir || "", id: w.id }));
  const codexFolders = mine.filter(isCodex).map((a) => expand(panes().find((p) => p.pane === a.pane)?.cwd)).filter(Boolean);
  cx.spawn(async (cx) => { if (await USAGE.claude.refresh(sessions)) cx.notify(); });
  cx.spawn(async (cx) => { if (await USAGE.codex.refresh(codexFolders)) cx.notify(); });
  const piFolders = mine.filter(isPi).map((a) => expand(panes().find((p) => p.pane === a.pane)?.cwd)).filter(Boolean);
  if (piFolders.length) cx.spawn(async (cx) => { if (await USAGE.pi.refresh(piFolders)) cx.notify(); });
  cx.spawn(async (cx) => { if (await USAGE.limits.refresh(claudeAccounts().map((a) => a.dir))) cx.notify(); });
  const folder = withFolders([s])[0]?.folder;
  if (!s.machine && folder && Date.now() - view.extraAt >= GIT_MS) {
    view.extraAt = Date.now();
    cx.spawn(async (cx) => { view.extra = await repoExtra(folder); cx.notify(); });
  }
  // The sidebar's probe updates what an agent is doing: redraw when the cards would change.
  const seen = JSON.stringify([Boolean(LIVE.demo), lcars(), mine.map((a) => [a.address, a.status, LIVE.work?.get(a.address)])]);
  if (seen !== view.seen) { view.seen = seen; cx.notify(); }
}

// The last commit, and the branch's pull request (through gh, when it's there).
async function repoExtra(folder) {
  const extra = { commit: null, pr: null };
  const log = await exec("git", ["log", "-1", "--format=%s%x1f%ct"], { cwd: folder }).catch(() => null);
  if (log?.code === 0 && log.stdout.trim()) {
    const [subject, at] = log.stdout.trim().split("\x1f");
    extra.commit = { subject, at: Number(at) * 1000 };
  }
  const pr = await exec("gh", ["pr", "view", "--json", "number,title,url,state,statusCheckRollup"], { cwd: folder, timeout: 15000 }).catch(() => null);
  if (pr?.code === 0) {
    try {
      const j = JSON.parse(pr.stdout);
      const checks = j.statusCheckRollup ?? [];
      const verdict = (c) => String(c.conclusion || c.state || c.status || "").toUpperCase();
      const failing = checks.some((c) => ["FAILURE", "ERROR", "CANCELLED", "TIMED_OUT"].includes(verdict(c)));
      const running = checks.some((c) => ["PENDING", "IN_PROGRESS", "QUEUED", "EXPECTED"].includes(verdict(c)));
      extra.pr = { number: j.number, title: j.title, url: j.url, state: j.state,
        checks: !checks.length ? null : failing ? "failing" : running ? "running" : "passing" };
    } catch {}
  }
  return extra;
}

const spaceAgents = (s, from = LIVE_SOURCE) => from.agents().filter((a) => a.space === s.id && a.pane);

export function homeView(view, t) {
  const demo = LIVE.demo?.home ?? null;
  src = demo ?? LIVE_SOURCE;
  const s = src.spaces().find((x) => x.id === (demo ? demo.spaceId : view.spaceId));
  if (!s) return div();
  const d = src.data();
  // Demo mode draws only: its buttons start nothing.
  const act = (fn) => () => { if (!demo) fn(); };
  const profile = d.profiles.find((p) => p.id === d.of[s.id]) ?? d.profiles.find((p) => p.id === d.active) ?? d.profiles[0];
  const agentCmd = spaceRun(profile, d.spaceAgents?.[s.id]);
  const agentName = agentCmd[0];
  const wide = view.width === 0 || view.width >= TWO_COLUMNS;
  const look = lcars();
  const gap = look ? 10 : 14;

  const left = v_flex().gap(gap).when(wide, (el) => el.w(300).flex_none()).when(!wide, (el) => el.w_full())
    .child(v_flex().gap(4)
      .child(div().text_size(22).font_semibold().child(s.name))
      .child(div().text_size(12.5).text_color(t.muted).child(`${profile.icon || ""} ${profile.name}`.trim()))
      .child(div().text_size(12).text_color(t.dim).truncate().child(shortPath(s.folder) || "~")))
    .child(v_flex().gap(look ? 10 : 8)
      .child(bigButton(t, "home-term", "Terminal", "T", act(() => newTab(s))))
      .child(bigButton(t, "home-agent", agentName, "A", act(() => newTab(s, agentArgv(profile, agentCmd))), true)))
    .child(usageCard(t))
    .when(!s.machine, (el) => el.child(gitCard(t, s, demo ? demo.extra : view.extra)))
    .child(card(t, "home-notes", "Notes",
      [demo ? div().text_size(12.5).child(demo.notes) : Textarea.new(view.notes).w_full().text_size(12.5)]));

  const right = v_flex().gap(gap).flex_1().min_w(0).when(!wide, (el) => el.w_full())
    .child(agentsSection(t, s, view))
    .when(src.closed(s.id).length > 0, (el) => el.child(closedCard(t, s, profile, act)));

  return v_flex().id("home").track_focus(view.handle).relative().overflow_hidden().size_full().bg(t.background).text_color(t.foreground)
    .on_size_change((size, cx) => { view.width = size.width; cx.notify(); })
    .on_key_down((e, cx) => {
      // Keys typed in the notes stay there.
      if (!view.handle.is_focused() || demo) return;
      if (e.key === "enter" || e.key === "t") { newTab(s); cx.stop_propagation(); }
      else if (e.key === "a") { newTab(s, agentArgv(profile, agentCmd)); cx.stop_propagation(); }
    })
    // First, so the cards paint over it.
    .child(svg(`mods/${MOD}/saucer.svg`).absolute().right(24).bottom(64).w(480).h(240).text_color(t.dim).opacity(0.25))
    .child(div().id("home-scroll").flex_1().min_h(0).overflow_y_scrollbar()
      .child(v_flex().min_h_full().justify_between().p(24).gap(20)
        .child((wide ? h_flex().items_start() : v_flex()).gap(20).child(left).child(right))
        .child(v_flex().w_full().gap(4).items_center().text_size(11.5).text_color(t.dim)
          .child(div().text_center().child("This tab keeps the space open while it is pinned. Unpin it from the space menu."))
          .child(h_flex().gap(5).child("Space Patrol").child("·")
            .child(div().id("home-repo").cursor_pointer().text_color(t.accent).hover((st) => st.text_color(t.foreground))
              .tooltip(REPO).on_click(act(() => exec("open", [REPO]).catch(() => null))).child("GitHub"))))));
}

const label = (t, text) => div().text_size(11).font_medium().text_color(t.dim).child(text.toUpperCase());

function card(t, id, title, rows) {
  if (lcars()) return panel(t, { id, title, rows });
  return v_flex().id(id).p(14).gap(10).rounded(10).border_1().border_color(t.border).bg(t.surface)
    .when(Boolean(title), (el) => el.child(label(t, title)))
    .children(rows);
}

// `agent`: the text is a command, which keeps its case in LCARS.
function bigButton(t, id, text, key, action, agent = false) {
  if (lcars()) {
    const ink = t.accent_foreground;
    return h_flex().id(id).h(36).px(14).gap(8).items_center().rounded(18).bg(agent ? t.ansi4 : t.accent).text_color(ink)
      .cursor_pointer().hover((st) => st.opacity(0.88)).on_click(() => action())
      .child(icon("plus", 13).text_color(ink))
      .child(div().flex_1().min_w(0).truncate().font_semibold().child(agent ? text : caps(text, 16)))
      .child(div().px(6).rounded(4).border_1().border_color(ink).text_size(11).child(key));
  }
  return h_flex().id(id).h(40).px(14).gap(8).items_center().rounded(9).border_1().border_color(t.border).bg(t.surface)
    .cursor_pointer().hover((st) => st.bg(t.hover)).on_click(() => action())
    .child(icon("plus", 13)).child(div().flex_1().min_w(0).truncate().font_medium().child(text))
    .child(div().px(5).rounded(4).border_1().border_color(t.border).text_size(11).text_color(t.dim).child(key));
}

function bar(t, used, h = 5) {
  const color = used >= 80 ? t.blocked : used >= 50 ? t.working : t.accent;
  return div().relative().w_full().h(h).rounded(3).bg(t.border)
    .child(div().h(h).rounded(3).bg(color).w(`${Math.max(0, Math.min(100, used))}%`));
}

// A window whose reset time has passed is empty, whatever was read before.
const fresh = (w) => (w?.resets && w.resets < Date.now() ? { used: 0, resets: null } : w);

// One account's two windows: "5h ▬▬▬ 6%".
function limitRows(t, key, fiveRead, weekRead) {
  const five = fresh(fiveRead), week = fresh(weekRead);
  const row = (name, w) => h_flex().gap(8).items_center().text_size(12)
    .child(div().w(22).flex_none().text_color(t.dim).child(name))
    .child(div().flex_1().child(bar(t, w?.used ?? 0)))
    .child(div().w(36).flex_none().text_right().child(w ? percent(w.used) : "–"));
  const resets = [five?.resets ? `resets ${when(five.resets)}` : "", week?.resets ? `week ${when(week.resets)}` : ""].filter(Boolean).join(" · ");
  return v_flex().id(key).gap(5).child(row("5h", five)).child(row("7d", week))
    .when(Boolean(resets), (el) => el.child(div().text_size(11).text_color(t.dim).child(resets)));
}

function usageCard(t) {
  const rows = [];
  const accounts = claudeAccounts(src.data());
  const head = (name, note) => h_flex().gap(8).text_size(12.5)
    .child(div().flex_1().min_w(0).truncate().font_medium().child(name))
    .when(Boolean(note), (el) => el.child(div().text_color(t.dim).child(note)));
  accounts.forEach((a, i) => {
    const info = src.limits(a.dir);
    const name = accounts.length > 1 ? `Claude · ${a.names.join(", ")}` : "Claude";
    rows.push(v_flex().gap(6).child(head(name, info?.plan))
      .child(!info ? div().text_size(11.5).text_color(t.dim).child("Reading…")
        : info.error && !info.five ? div().text_size(11.5).text_color(t.dim).child(info.error)
        : limitRows(t, `lim-claude-${i}`, info.five, info.week)));
  });
  const codex = src.codexLimits();
  if (codex) {
    rows.push(v_flex().gap(6).child(head("Codex", codex.plan)).child(limitRows(t, "lim-codex", codex.five, codex.week))
      .child(div().text_size(11).text_color(t.dim).child(`as of its last turn, ${ago(codex.at)} ago`)));
  }
  return card(t, "home-usage", "Plan usage", rows);
}

function gitCard(t, s, extra) {
  const g = src.git(s.folder);
  const wrap = (rows) => card(t, "home-git", "Git", rows);
  if (!g) return wrap([div().text_size(12).text_color(t.dim).child(src.gitReady() ? "Not a git repository" : "Reading…")]);
  const row = (key, a, b) => h_flex().id(key).gap(8).text_size(12.5).child(div().flex_none().text_color(t.dim).child(a)).child(div().flex_1().min_w(0).text_right().truncate().child(b));
  const edits = g.staged + g.changed;
  const changes = [edits ? `${edits} changed` : "", g.untracked ? `${g.untracked} untracked` : "", g.conflicts ? `${g.conflicts} conflicts` : ""].filter(Boolean).join(" · ") || "clean";
  const rows = [h_flex().gap(8).items_center().text_size(12.5)
      .child(icon(g.worktree ? "branch" : "git-branch", 12).text_color(t.dim))
      .child(div().flex_1().min_w(0).truncate().child(g.branch ?? "detached"))
      .when(g.ahead > 0, (el) => el.child(div().text_color(t.done).child(`↑${g.ahead}`)))
      .when(g.behind > 0, (el) => el.child(div().text_color(t.working).child(`↓${g.behind}`))),
    row("git-changes", "Changes", changes)];
  if (extra?.commit) rows.push(row("git-commit", "Last commit", `${extra.commit.subject} · ${ago(extra.commit.at)}`));
  if (extra?.pr) {
    const pr = extra.pr;
    const checks = pr.checks ? ` · checks ${pr.checks}` : "";
    rows.push(h_flex().id("git-pr").gap(8).text_size(12.5).cursor_pointer()
      .on_click(() => exec("open", [pr.url]).catch(() => null))
      .child(div().flex_none().text_color(t.dim).child("Pull request"))
      .child(div().flex_1().min_w(0).text_right().truncate().text_color(pr.checks === "failing" ? t.blocked : t.accent)
        .hover((st) => st.text_color(t.foreground)).child(`#${pr.number} ${pr.state === "OPEN" ? "" : pr.state.toLowerCase() + " "}${checks}`.replace(/\s+·/, " ·"))));
  }
  return wrap(rows);
}

// Each agent's card, and what they all used together.
function agentsSection(t, s, view) {
  const list = spaceAgents(s, src);
  const ps = src.panes();
  const rows = list.map((a) => {
    const p = ps.find((x) => x.pane === a.pane);
    if (isCodex(a)) {
      const u = p?.cwd ? src.codexSession(expand(p.cwd)) : null;
      return { a, p, w: null, model: u?.model ?? null, effort: null, context: null, window: null,
        use: u ? { input: u.input, read: u.read, output: u.output, cost: null } : null };
    }
    if (isPi(a)) {
      const u = p?.cwd ? src.piSession?.(expand(p.cwd)) : null;
      return { a, p, w: null, model: u?.model ?? null, provider: u?.provider ?? null, effort: null, context: u?.context || null,
        window: u ? src.piWindow?.(u.model) ?? null : null, speed: u?.speed ?? null,
        use: u ? { input: u.input, read: u.read, output: u.output, cost: u.cost > 0 ? u.cost : null } : null };
    }
    const w = src.work(a.address);
    if (isVibe(a)) {
      return { a, p, w, model: w?.model ?? null, title: w?.title ?? null, effort: w?.effort ?? null, context: w?.context ?? null,
        window: w?.window ?? null, use: w?.use ? { ...w.use, cost: null } : null };
    }
    const used = w?.id ? src.tokens(w.id) : null;
    // The transcript's last turn wins: it follows a conversation moved to a background job.
    const model = used?.model ?? w?.model ?? null;
    return { a, p, w, model, title: used?.title ?? null, effort: w?.effort ?? null, context: used?.context ?? w?.context ?? null,
      window: model ? contextWindow(model) : null, tasks: used?.tasks ?? [], subUse: used?.subagents ?? {},
      use: used ? { input: used.input, read: used.read, output: used.output, cost: used.priced ? used.cost : null, partial: !used.priced ? used.cost : 0 } : null };
  });
  const sum = rows.reduce((acc, r) => {
    if (!r.use) return acc;
    acc.input += r.use.input; acc.output += r.use.output;
    if (r.use.cost !== null) acc.cost += r.use.cost; else if (r.use.input || r.use.output) acc.unpriced = true;
    return acc;
  }, { input: 0, output: 0, cost: 0, unpriced: false });
  const totals = sum.input ? `${sum.cost > 0 ? `≈ ${dollars(sum.cost)}${sum.unpriced ? "+" : ""} · ` : ""}${tokens(sum.input)} in · ${tokens(sum.output) || "0"} out` : "";
  const look = lcars();
  const title = `Agents · ${list.length}`;
  const section = v_flex().gap(look ? 10 : 14)
    .child(h_flex().gap(8).items_center()
      .child(div().flex_1().child(look ? caps(title, 18).text_color(t.accent) : label(t, title)))
      .when(Boolean(totals), (el) => el.child(div().text_size(12).text_color(t.dim).tooltip("Cost at API list prices: what these tokens would cost on the API, not what a plan charges").child(totals))));
  if (!list.length) {
    return section.child(card(t, "no-agents", null, [div().text_size(12.5).text_color(t.dim).child("No agents in this space. Press A to start one.")]));
  }
  return section.children(rows.map((r) => agentCard(t, s, r, view)));
}

function agentCard(t, s, r, view) {
  const { a, p, w } = r;
  const color = t[a.status] ?? t.idle;
  // Claude Code keeps a rename in the transcript: the terminal title can miss it, as after --resume.
  const title = a.pane_name || r.title || (a.title || "").replace(/^[^\p{L}\p{N}]+/u, "") || a.program?.name || a.address;
  const what = [a.program?.name, r.provider, modelName(r.model), r.effort].filter(Boolean).join(" · ");
  const doing = w ? activityText(w.activity, a.status) : "";
  const extras = w?.shells?.length ? `${w.shells.length} shell${w.shells.length > 1 ? "s" : ""}` : "";
  const open = () => { if (LIVE.demo) return; run("tab.select", { id: a.tab }); run("pane.focus", { pane: a.pane }); };
  const stat = (key, value, name, tip = null) => v_flex().id(key).flex_1().min_w(0).gap(2)
    .when(Boolean(tip), (el) => el.tooltip(tip))
    .child(div().text_size(15).font_medium().truncate().child(value || "–"))
    .child(div().text_size(11).text_color(t.dim).child(name));
  const u = r.use;
  const ctxText = r.context ? `${tokens(r.context)}${r.window ? ` / ${tokens(r.window)}` : ""}` : "–";
  const cost = !u ? "" : u.cost !== null ? `≈ ${dollars(u.cost)}` : u.partial ? `≈ ${dollars(u.partial)}+` : "";
  const look = lcars();
  const chip = div().px(8).py(1).rounded(10).border_1().border_color(color).text_size(11).text_color(color).child(WORDS[a.status] ?? "Idle");
  const rows = [
    h_flex().gap(10).items_center()
      .child(programIcon(t, a.program))
      .child(div().flex_1().min_w(0).truncate().text_size(15).font_medium().child(title))
      .child(div().text_size(12).text_color(t.dim).truncate().child(what))
      .child(look ? h_flex().gap(5).items_center().child(mark(t, WORDS[a.status] ? a.status : "idle", `home-${a.address}`)).child(chip) : chip),
    h_flex().gap(12).items_end()
      .child(v_flex().w(200).flex_none().mr(12).gap(6)
        .child(h_flex().text_size(11).child(div().flex_1().text_color(t.dim).child("Context")).child(div().child(ctxText)))
        .when(!(isVibe(a) && !r.window), (el) => el.child(bar(t, r.context && r.window ? (100 * r.context) / r.window : 0))))
      .child(stat(`in-${a.address}`, u ? tokens(u.input) : "", "tokens in", "Input tokens, cache reads and writes included"))
      .child(stat(`out-${a.address}`, u ? tokens(u.output) || "0" : "", "tokens out"))
      .child(stat(`hit-${a.address}`, u && u.input ? percent((100 * u.read) / u.input) : "", "cache hits", "Share of input read from the prompt cache"))
      .when(isPi(a), (el) => el.child(stat(`speed-${a.address}`, r.speed ? `${r.speed.toFixed(r.speed < 10 ? 1 : 0)}/s` : "", "last reply", "Output tokens a second in the last reply")))
      .child(stat(`cost-${a.address}`, cost, isCodex(a) || isVibe(a) ? "no price" : isPi(a) ? "cost" : "at API price", isPi(a) ? "What the provider charged" : "What these tokens would cost on the API, at list prices")),
    r.tasks?.length > 0 && steps(t, view, a.address, r.tasks),
    w?.subagents?.length > 0 && subagents(t, a.address, w.subagents, r.subUse ?? {}),
    h_flex().gap(12).pt(10).border_t_1().border_color(t.border).text_size(12)
      .child(div().flex_1().min_w(0).truncate().text_color(a.status === "blocked" ? t.foreground : t.muted).child(doing || WORDS[a.status] || ""))
      .when(Boolean(extras), (el) => el.child(div().flex_none().text_color(t.dim).child(extras)))
      .child(div().flex_none().text_color(t.dim).child(`tab ${a.tab_index}`)),
  ].filter(Boolean);
  const id = `agent-${a.address}`;
  if (look) return spineCard(t, { id, color, rows }).cursor_pointer().on_click(() => open());
  return v_flex().id(id).p(16).gap(14).rounded(10).border_1().border_color(t.border).bg(t.surface)
    .cursor_pointer().hover((st) => st.border_color(t.input)).on_click(() => open())
    .children(rows);
}

// The agent's task list (TaskCreate), folded to one line on a click.
// It starts open while a step is left, and folded once all are done.
function steps(t, view, key, tasks) {
  const done = tasks.filter((x) => x.status === "completed").length;
  const open = view.stepsOpen.get(key) ?? done < tasks.length;
  const current = tasks.find((x) => x.status === "in_progress");
  const stop = (_e, cx) => cx.stop_propagation();
  const progress = div().relative().w(64).h(4).flex_none().rounded(2).bg(t.border)
    .child(div().h(4).rounded(2).bg(t.done).w(`${(100 * done) / tasks.length}%`));
  const head = h_flex().id(`steps-${key}`).gap(8).items_center().text_size(12).cursor_pointer()
    .on_mouse_down("left", stop)
    .on_click((_e, cx) => { cx.stop_propagation(); view.stepsOpen.set(key, !open); cx.notify(); })
    .child(icon(open ? "chevron-down" : "chevron-right", 11).text_color(t.dim))
    .child(lcars() ? caps("Steps", 14).flex_none() : div().flex_none().text_color(t.dim).child("Steps"))
    .child(div().flex_none().child(`${done} of ${tasks.length} done`))
    .child(progress)
    .when(!open && Boolean(current), (el) => el.child(div().flex_1().min_w(0).truncate().text_color(t.muted).child(current.subject)));
  const mark = (status) => status === "completed" ? icon("check", 12).text_color(t.done)
    : status === "in_progress" ? div().size(9).rounded(2).bg(t.working)
    : div().size(9).rounded(2).border_1().border_color(t.dim);
  const row = (x) => h_flex().id(`step-${key}-${x.id}`).gap(8).items_center().text_size(12.5).pl(19)
    .child(h_flex().w(12).flex_none().justify_center().child(mark(x.status)))
    .child(div().flex_1().min_w(0).truncate()
      .text_color(x.status === "completed" ? t.dim : x.status === "in_progress" ? t.foreground : t.muted).child(x.subject));
  return v_flex().gap(6).pt(10).border_t_1().border_color(t.border).child(head).when(open, (el) => el.children(tasks.map(row)));
}

// The agent's running sub-agents: what each does, its model, tokens and cost, and how long it runs.
// Their tokens are in the agent's totals too.
function subagents(t, key, list, used) {
  const row = (sub) => {
    const u = used[sub.id];
    const cost = !u || !u.input ? "" : u.priced ? `≈ ${dollars(u.cost)}` : u.cost ? `≈ ${dollars(u.cost)}+` : "";
    const use = [modelName(u?.model), u?.input ? `${tokens(u.input)} in · ${tokens(u.output) || "0"} out` : "", cost].filter(Boolean).join(" · ");
    return h_flex().id(`sub-${key}-${sub.id}`).gap(8).items_center().text_size(12.5).pl(19)
      .child(h_flex().w(12).flex_none().justify_center().child(div().size(7).rounded_full().bg(t.working)))
      .when(Boolean(sub.type), (el) => el.child(div().flex_none().font_medium().child(sub.type)))
      .child(div().flex_1().min_w(0).truncate().text_color(t.muted).child(sub.description || (sub.type ? "" : "Sub-agent")))
      .when(sub.background, (el) => el.child(div().flex_none().text_size(10).text_color(t.dim).child("bg")))
      .when(Boolean(use), (el) => el.child(div().flex_none().text_size(12).text_color(t.dim).child(use)))
      .child(div().w(30).flex_none().text_right().text_size(12).text_color(t.dim).child(ago(sub.started)));
  };
  return v_flex().gap(6).pt(10).border_t_1().border_color(t.border)
    .child(h_flex().gap(8).items_center().text_size(12)
      .child(lcars() ? caps("Sub-agents", 14).flex_none() : div().flex_none().text_color(t.dim).child("Sub-agents"))
      .child(div().flex_none().child(`${list.length} running`)))
    .children(list.map(row));
}

function closedCard(t, s, profile, act) {
  return card(t, "home-closed", "Recently closed", src.closed(s.id).map((e) =>
    h_flex().id(`home-resume-${e.session}`).h(28).px(6).gap(8).items_center().rounded(7)
      .cursor_pointer().hover((st) => st.bg(t.hover))
      .on_click(act(() => { forgetClosed(s.id, e.session); newTab(s, resumeArgv(profile, e)); }))
      .child(div().flex_1().min_w(0).truncate().text_size(12.5).child(e.title))
      .child(div().text_size(11.5).text_color(t.accent).child(`Resume · ${ago(e.at)}`))));
}
