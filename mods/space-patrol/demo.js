// Made-up spaces, agents and profiles, drawn in place of the live ones while
// demo mode is on ("space-patrol.demo" toggles it): for screenshots that show
// nobody's real setup. Same shapes as Herdr's own data and the mod's readings.

import { MOD } from "./store.js";
import { expand } from "./launch.js";

const claude = { key: "claude", name: "Claude Code", icon: "icons/claude.svg", tint: false, agent: true, shell: false };
const zsh = { key: "shell", name: "zsh", icon: "icons/shell.svg", tint: true, agent: false, shell: true };
const codex = { key: "codex", name: "Codex", icon: "icons/codex.svg", tint: false, agent: true, shell: false };
const npm = { key: "npm", name: "npm", icon: "icons/npm.svg", tint: false, agent: false, shell: false };

const tab = (id, index, extra = {}) => ({ id, index, name: String(index), named: false, active: false, status: null, ...extra });
const home = (id, index) => tab(id, index, { name: "🛸", named: true });

const SPACES = [
  { id: "d-web", name: "web-app", folder: "~/code/web-app", branch: "feature/login", machine: null, active: true, status: "working",
    tabs: [tab("d-web-1", 1, { active: true, status: "working" }), tab("d-web-2", 2), home("d-web-h", 3)] },
  { id: "d-api", name: "api", folder: "~/code/api", machine: null, active: false, status: "blocked",
    tabs: [tab("d-api-1", 1, { status: "blocked" }), home("d-api-h", 2)] },
  { id: "d-infra", name: "infra", folder: "~/code/infra", machine: null, active: false, status: "done",
    tabs: [tab("d-infra-1", 1, { status: "done" }), home("d-infra-h", 2)] },
  { id: "d-docs", name: "docs", folder: "~/code/docs", machine: null, active: false, status: null,
    tabs: [home("d-docs-h", 1)] },
  { id: "d-blog", name: "blog", folder: "~/blog", machine: null, active: false, status: "blocked",
    tabs: [tab("d-blog-1", 1, { status: "blocked" }), home("d-blog-h", 2)] },
];

const pane = (pane, tab, terminal, program, title, status = null, focused = false, cwd = null) =>
  ({ pane, tab, terminal, program, title, status, focused, name: null, cwd, branch: null, zoomed: false });

const PANES = [
  pane("dp1", "d-web-1", "dt1", claude, "Add the login form", "working", true),
  pane("dp2", "d-web-1", "dt2", zsh, "~/code/web-app"),
  pane("dp7", "d-web-1", "dt7", codex, "Write the API tests", "idle", false, "~/code/web-app"),
  pane("dp3", "d-web-2", "dt3", npm, "npm run dev"),
  pane("dp4", "d-api-1", "dt4", claude, "Move to Postgres", "blocked"),
  pane("dp5", "d-infra-1", "dt5", claude, "Tidy the deploy script", "done"),
  pane("dp6", "d-blog-1", "dt6", claude, "Draft the release post", "blocked"),
  ...SPACES.map((s) => ({ pane: `${s.id}-hp`, tab: `${s.id}-h`, terminal: null, mod: MOD, title: "Space Patrol", name: null, focused: false, zoomed: false })),
];

const DATA = {
  active: "work",
  profiles: [
    { id: "work", name: "Work", icon: "💼", agent: { run: ["claude"], env: { CLAUDE_CONFIG_DIR: "~/.claude-work" } } },
    { id: "home", name: "Personal", icon: "🏠", agent: null },
  ],
  of: { "d-web": "work", "d-api": "work", "d-infra": "work", "d-docs": "work", "d-blog": "home" },
  folded: { "d-infra": true },
  folders: {},
};

const github = (repo) => [
  { art: "pull-request", tip: "Pull requests on GitHub", url: `https://github.com/example/${repo}/pulls` },
  { art: "issue", tip: "Issues on GitHub", url: `https://github.com/example/${repo}/issues` },
];
const GIT = {
  "~/code/web-app": { branch: "feature/login", ahead: 2, behind: 0, staged: 1, changed: 2, untracked: 1, conflicts: 0, worktree: false, links: github("web-app") },
  "~/code/api": { branch: "main", ahead: 0, behind: 1, staged: 0, changed: 0, untracked: 0, conflicts: 0, worktree: false, links: github("api") },
  "~/code/infra": { branch: "main", ahead: 0, behind: 0, staged: 0, changed: 0, untracked: 0, conflicts: 0, worktree: false, links: [] },
};

const WORK = {
  dt1: { id: "demo-s1", model: "claude-opus-5-5", effort: "high", context: 84000, activity: { tool: "Edit", detail: "LoginForm.tsx" },
    subagents: [{ id: "s1", type: "Explore", description: "Find the auth handlers", background: false, started: Date.now() - 4 * 60000 }],
    shells: [{ text: "npm test -- --watch" }], codex: [] },
  dt4: { model: "claude-opus-5-5", effort: "medium", context: 41000, activity: { tool: "AskUserQuestion", detail: "Keep the old tables?" },
    subagents: [], shells: [], codex: [] },
};

// The home tab's own readings, for the web-app space.
const now = Date.now(), HOUR = 3600000;
const HOME = {
  spaceId: "d-web",
  notes: "Ship the login form before Friday's demo. Ask the team about SSO.",
  extra: {
    commit: { subject: "Add the login form skeleton", at: now - 0.7 * HOUR },
    pr: { number: 42, title: "Add the login form", url: "https://github.com/example/web-app/pull/42", state: "OPEN", checks: "passing" },
  },
  tokens: (id) => id !== "demo-s1" ? null : {
    input: 4_210_000, read: 3_950_000, output: 61_000, cost: 3.84, priced: true, turns: 58,
    model: "claude-opus-5-5", context: 84000,
    tasks: [
      { id: "1", subject: "Build the login form component", status: "completed" },
      { id: "2", subject: "Wire it to the auth API", status: "completed" },
      { id: "3", subject: "Show errors under each field", status: "in_progress" },
      { id: "4", subject: "Add the browser test", status: "pending" },
    ],
    subagents: { s1: { input: 182_000, read: 151_000, output: 4_300, cost: 0.03, priced: true, turns: 9, model: "claude-haiku-5-5", context: 31000 } },
  },
  limits: (dir) => dir.endsWith("-work")
    ? { plan: "Max", five: { used: 42, resets: now + 2 * HOUR }, week: { used: 18, resets: now + 70 * HOUR }, error: null }
    : { plan: "Pro", five: { used: 8, resets: now + 4 * HOUR }, week: { used: 31, resets: now + 110 * HOUR }, error: null },
  codexLimits: () => ({ plan: "Plus", five: { used: 12, resets: now + 3 * HOUR }, week: { used: 46, resets: now + 90 * HOUR }, at: now - 0.3 * HOUR }),
  codexSession: (cwd) => cwd === expand("~/code/web-app") ? { input: 310_000, read: 236_000, output: 9_400, model: null } : null,
  closed: (id) => id !== "d-web" ? [] : [
    { session: "demo-c1", title: "Fix the session timeout", at: now - 3 * HOUR },
    { session: "demo-c2", title: "Bump the test runner", at: now - 26 * HOUR },
  ],
};

// Herdr's agents() from the demo panes.
function agents() {
  return PANES.filter((p) => p.terminal && p.program?.agent).map((p) => {
    const s = SPACES.find((x) => x.tabs.some((t) => t.id === p.tab));
    const t = s.tabs.find((x) => x.id === p.tab);
    return { address: p.terminal, pane: p.pane, space: s.id, space_name: s.name, tab: t.id, tab_index: t.index, tab_name: t.name,
      status: p.status ?? "idle", app: p.program.key === "codex" ? "codex" : "claude-code", program: p.program,
      title: p.title, pane_name: null, seq: 0, pinned: false, focused: p.focused, since: Date.now() - 3 * 60000 };
  });
}

export function demoSource() {
  return {
    spaces: () => SPACES,
    panes: () => PANES,
    terminals: () => [],
    agents,
    data: () => DATA,
    git: (folder) => GIT[folder] ?? null,
    work: (address) => WORK[address] ?? null,
    command: (address) => (address === "dt3" ? "npm run dev" : null),
    title: () => null,
    home: {
      ...HOME, spaces: () => SPACES, agents, panes: () => PANES, data: () => DATA,
      git: (folder) => GIT[folder] ?? null, gitReady: () => true, work: (address) => WORK[address] ?? null,
    },
  };
}
