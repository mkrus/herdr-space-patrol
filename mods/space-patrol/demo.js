// Made-up spaces, agents and profiles, drawn in place of the live ones while
// demo mode is on ("space-patrol.demo" toggles it): for screenshots that show
// nobody's real setup. Same shapes as Herdr's own data and the mod's readings.

import { MOD } from "./store.js";

const claude = { key: "claude", name: "Claude Code", icon: "icons/claude.svg", tint: false, agent: true, shell: false };
const zsh = { key: "shell", name: "zsh", icon: "icons/shell.svg", tint: true, agent: false, shell: true };
const npm = { key: "npm", name: "npm", icon: "icons/npm.svg", tint: false, agent: false, shell: false };

const tab = (id, index, extra = {}) => ({ id, index, name: String(index), named: false, active: false, status: null, ...extra });
const home = (id, index) => tab(id, index, { name: "⌂", named: true });

const SPACES = [
  { id: "d-web", name: "web-app", folder: "~/code/web-app", machine: null, active: true, status: "working",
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

const pane = (pane, tab, terminal, program, title, status = null, focused = false) =>
  ({ pane, tab, terminal, program, title, status, focused, name: null, cwd: null, branch: null, zoomed: false });

const PANES = [
  pane("dp1", "d-web-1", "dt1", claude, "Add the login form", "working", true),
  pane("dp2", "d-web-1", "dt2", zsh, "~/code/web-app"),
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
  dt1: { model: "claude-opus-5-5", effort: "high", context: 84000, activity: { tool: "Edit", detail: "LoginForm.tsx" },
    subagents: [{ id: "s1", type: "Explore", description: "Find the auth handlers", background: false }],
    shells: [{ text: "npm test -- --watch" }], codex: [] },
  dt4: { model: "claude-opus-5-5", effort: "medium", context: 41000, activity: { tool: "AskUserQuestion", detail: "Keep the old tables?" },
    subagents: [], shells: [], codex: [] },
};

export function demoSource() {
  return {
    spaces: () => SPACES,
    panes: () => PANES,
    terminals: () => [],
    data: () => DATA,
    git: (folder) => GIT[folder] ?? null,
    work: (address) => WORK[address] ?? null,
    command: (address) => (address === "dt3" ? "npm run dev" : null),
  };
}
