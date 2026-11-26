// Git state of each space's folder: branch, changed files, ahead/behind, conflicts.
// Asked on start, when files under the repo change, and on a slow fallback.

import { exec, watchFolder, window } from "herdr";

const FALLBACK = 60000;
// After a change, wait this long for more before asking git again.
const SETTLE = 1500;
// git runs at once; many more run out of open files.
const AT_ONCE = 6;

// `git status --porcelain=v2 --branch` -> { branch, ahead, behind, staged, changed, untracked, conflicts }
export function parseStatus(text) {
  const g = { branch: null, ahead: 0, behind: 0, staged: 0, changed: 0, untracked: 0, conflicts: 0 };
  for (const line of text.split("\n")) {
    if (line.startsWith("# branch.head ")) g.branch = line.slice(14);
    else if (line.startsWith("# branch.ab ")) {
      const [a, b] = line.slice(12).split(" ");
      g.ahead = Math.abs(Number(a)) || 0;
      g.behind = Math.abs(Number(b)) || 0;
    } else if (line.startsWith("1 ") || line.startsWith("2 ")) {
      const xy = line.slice(2, 4);
      if (xy[0] !== ".") g.staged++;
      if (xy[1] !== ".") g.changed++;
    } else if (line.startsWith("u ")) g.conflicts++;
    else if (line.startsWith("? ")) g.untracked++;
  }
  if (g.branch === "(detached)") g.branch = null;
  return g;
}

// Web pages for a repo, from `git remote -v` (origin first), as [{ art, tip, url }]:
// GitHub's pull requests and issues, or a Gerrit server's open changes. Gerrit is
// told by its SSH port (29418) or an /a/ path, and serves its web pages on https.
export function webLinks(remotes) {
  for (const { url } of fetchUrls(remotes)) {
    const github = githubUrl(url);
    if (github) return [
      { art: "pull-request", tip: "Pull requests on GitHub", url: `${github}/pulls` },
      { art: "issue", tip: "Issues on GitHub", url: `${github}/issues` },
    ];
    const gerrit = gerritUrl(url);
    if (gerrit) return [
      { art: "pull-request", tip: `Open changes on ${gerrit.host}`, url: `https://${gerrit.host}/q/project:${gerrit.project}+status:open` },
    ];
  }
  return [];
}

function fetchUrls(remotes) {
  const urls = [];
  for (const line of remotes.split("\n")) {
    const m = /^(\S+)\s+(\S+)\s+\(fetch\)$/.exec(line);
    if (m) urls.push({ name: m[1], url: m[2] });
  }
  return urls.sort((a, b) => (b.name === "origin") - (a.name === "origin"));
}

// ssh://user@host:29418/a/b, https://host/a/a/b -> { host, project: "a/b" }
function gerritUrl(url) {
  const m = /^ssh:\/\/(?:[^@/]+@)?([\w.-]+):29418\/(.+?)(?:\.git)?\/?$/.exec(url)
    ?? /^https?:\/\/(?:[^@/]+@)?([\w.-]+)\/a\/(.+?)(?:\.git)?\/?$/.exec(url);
  return m ? { host: m[1], project: m[2] } : null;
}

// git@github.com:o/r.git, ssh://git@github.com/o/r or https -> https://github.com/o/r
function githubUrl(url) {
  const m = /github\.com[:/]([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(url);
  return m ? `https://github.com/${m[1]}/${m[2]}` : null;
}

export class Git {
  constructor() {
    this.info = new Map(); // folder -> info, or null: not a repo
    this.checked = new Map(); // folder -> when
    this.dirty = new Map(); // folder -> when a change was seen
    this.watching = new Map(); // repo top -> pending watch
    this.busy = false;
  }

  get(folder) {
    return this.info.get(folder) ?? null;
  }

  // Called often (a timer): asks git for the folders that are due.
  tick(folders, cx) {
    const now = Date.now();
    const want = new Set(folders.filter(Boolean));
    for (const f of [...this.info.keys()]) if (!want.has(f)) { this.info.delete(f); this.checked.delete(f); }
    for (const [top, w] of this.watching) if (![...this.info.values()].some((g) => g?.top === top)) { w.cancel(); this.watching.delete(top); }
    const due = [...want].filter((f) => {
      if (!this.checked.has(f)) return true;
      const changed = this.dirty.get(f);
      if (changed && now - changed > SETTLE) return true;
      return window()?.active && this.info.get(f) && now - this.checked.get(f) > FALLBACK;
    });
    if (due.length && !this.busy) this.run(due, cx);
  }

  run(folders, cx) {
    this.busy = true;
    cx.spawn(async (cx) => {
      let next = 0;
      await Promise.all(Array.from({ length: Math.min(AT_ONCE, folders.length) }, async () => {
        while (next < folders.length) await this.check(folders[next++], cx);
      }));
      this.busy = false;
      cx.notify();
    });
  }

  async check(folder, cx) {
    this.checked.set(folder, Date.now());
    this.dirty.delete(folder);
    try {
      const [paths, status, remotes] = await Promise.all([
        exec("git", ["rev-parse", "--path-format=absolute", "--show-toplevel", "--git-dir", "--git-common-dir"], { cwd: folder }),
        // No optional locks: status then doesn't rewrite the index, which the watch would see.
        exec("git", ["--no-optional-locks", "status", "--porcelain=v2", "--branch"], { cwd: folder }),
        exec("git", ["remote", "-v"], { cwd: folder }),
      ]);
      if (paths.code !== 0 || status.code !== 0) { this.info.set(folder, null); return; }
      const [top, gitDir, common] = paths.stdout.split("\n");
      const links = remotes.code === 0 ? webLinks(remotes.stdout) : [];
      this.info.set(folder, { ...parseStatus(status.stdout), top, worktree: gitDir !== common, links });
      this.watch(top, cx);
    } catch {
      // The folder is gone or git is missing: keep what was shown.
    }
  }

  watch(top, cx) {
    if (this.watching.has(top)) return;
    const pending = watchFolder(top);
    this.watching.set(top, pending);
    cx.spawn(async () => {
      let current = pending;
      try {
        for (;;) {
          await current;
          if (this.watching.get(top) !== current) return;
          const now = Date.now();
          for (const [f, g] of this.info) if (g?.top === top) this.dirty.set(f, now);
          current = watchFolder(top);
          this.watching.set(top, current);
        }
      } catch {}
      if (this.watching.get(top) === current) this.watching.delete(top);
    });
  }
}
