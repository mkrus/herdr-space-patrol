// What agents used, for the home tab: each Claude session's tokens and an estimate of
// their cost at API list prices, read from its transcripts; each Claude account's 5-hour
// and 7-day limits, asked of Anthropic with the account's own login; and Codex's
// sessions and limits, read from its session files. All on this computer.
// Copies share this module, so one reading serves every home tab.

import { exec, home } from "herdr";

// $ per million tokens: input, output, cache read. Cache writes are 1.25x input (5 minutes)
// and 2x input (1 hour). First match wins, so a longer id goes before its prefix.
const PRICES = [
  [/fable-5-2|mythos-5-2/, 8, 40, 0.2],
  [/fable-5-1|mythos-5-1/, 10, 50, 0.25],
  [/fable-5|mythos-5/, 10, 50, 1],
  [/opus-5-5/, 4, 20, 0.2],
  [/opus-5|opus-4-[5-8]/, 5, 25, 0.5],
  [/opus-4/, 15, 75, 1.5],
  [/sonnet-5-5/, 2, 10, 0.1],
  [/sonnet-5/, 2, 10, 0.2],
  [/sonnet-4|sonnet-3-7/, 3, 15, 0.3],
  [/haiku-5-5/, 0.1, 0.5, 0.01],
  [/haiku-4-5/, 1, 5, 0.1],
  [/haiku-3-5/, 0.8, 4, 0.08],
];

// Context window by model: 1M for the current models, 200k for older ones.
export function contextWindow(model) {
  return /haiku-4|haiku-3|sonnet-4-5|sonnet-4-0|sonnet-4$|opus-4-[0-5]|opus-4$|sonnet-3/.test(model ?? "") ? 200000 : 1000000;
}

// One model's counts: { input, write5, write1, read, output, turns }.
function costOf(model, c) {
  const p = PRICES.find(([re]) => re.test(model));
  if (!p) return null;
  const [, input, output, read] = p;
  return (c.input * input + c.write5 * input * 1.25 + c.write1 * input * 2 + c.read * read + c.output * output) / 1e6;
}

const SPAN_MS = { claude: 10000, codex: 30000, limits: 300000 };

// POSIX sh. Arguments: "S <config dir> <session>" for each session, then
// "K <file> <offset> <last request>" for each transcript read before. Reads only the
// bytes added since, and only whole lines. Prints, a line each:
//   Z <session> <file>                         a transcript of that session (its own or a sub-agent's)
//   U <file> <model> <in> <w5> <w1> <read> <out> <turns>   what new turns of that model used
//   C <file> <model> <context>                 its last turn's model and the context it was sent
//   T <file> c <id> <subject>                  a task made with TaskCreate (subject JSON-escaped)
//   T <file> s <id> <status>                   a task's new status, from TaskUpdate
//   P <file>                                   a prompt the person typed
//   N <file> <kind> <title>                    a custom-title, agent-name or ai-title record (JSON-escaped)
//   O <file> <offset> <last request>           where the next read starts
// A session that handed its conversation to a background job (Claude Code's parkedJobId)
// is read from the job's transcript, which holds the whole conversation.
const CLAUDE_TOKENS = `known=$(mktemp) || exit 1
sessions=$(mktemp) || exit 1
trap 'rm -f "$known" "$sessions"' EXIT
tab=$(printf '\\t')
while [ $# -gt 0 ]; do
  case $1 in
    S) printf '%s\\t%s\\n' "$2" "$3" >> "$sessions"; shift 3 ;;
    K) printf '%s\\t%s\\t%s\\n' "$2" "$3" "$4" >> "$known"; shift 4 ;;
    *) shift ;;
  esac
done
while IFS="$tab" read -r dir id; do
  live=$id
  job=$(grep -l "\\"sessionId\\":\\"$id\\"" "$dir"/sessions/*.json 2>/dev/null | head -1)
  [ -z "$job" ] || job=$(grep -o '"parkedJobId":"[^"]*"' "$job" | head -1 | cut -d'"' -f4)
  if [ -n "$job" ]; then
    other=$(grep -l "\\"jobId\\":\\"$job\\"" "$dir"/sessions/*.json 2>/dev/null | head -1)
    [ -z "$other" ] || other=$(grep -o '"sessionId":"[^"]*"' "$other" | head -1 | cut -d'"' -f4)
    [ -z "$other" ] || live=$other
  fi
  for f in "$dir"/projects/*/"$live".jsonl "$dir"/projects/*/"$live"/subagents/*.jsonl; do
    [ -f "$f" ] || continue
    echo "Z $id $f"
    size=$(wc -c < "$f" | tr -d ' ')
    was=$(awk -F"$tab" -v f="$f" '$1 == f { print $2 " " $3; exit }' "$known")
    off=\${was%% *} last=\${was#* }
    [ -n "$was" ] || { off=0; last=-; }
    [ "$size" -ge "$off" ] || { off=0; last=-; }
    [ "$size" -gt "$off" ] || continue
    tail -c +$((off + 1)) "$f" | head -c $((size - off)) | LC_ALL=C awk -v f="$f" -v off="$off" -v total=$((size - off)) -v last="$last" '
      function num(u, key) { return match(u, "\\"" key "\\":[0-9]+") ? substr(u, RSTART + length(key) + 3, RLENGTH - length(key) - 3) + 0 : 0 }
      function task(s,   m) {
        if (match(s, /"toolUseResult":[{]"task":[{]"id":"[0-9]+"/)) {
          id = substr(s, RSTART + 31, RLENGTH - 32); s = substr(s, RSTART + RLENGTH)
          if (match(s, /"subject":"([^"\\\\]|\\\\.)*"/)) print "T", f, "c", id, substr(s, RSTART + 11, RLENGTH - 12)
        } else if (match(s, /"toolUseResult":[{]"success":true,"taskId":"[0-9]+"/)) {
          id = substr(s, RSTART + 42, RLENGTH - 43)
          if (match(s, /"statusChange":[{]"from":"[a-z_]+","to":"[a-z_]+"/)) {
            m = substr(s, RSTART, RLENGTH); sub(/.*"to":"/, "", m); sub(/"$/, "", m)
            print "T", f, "s", id, m
          }
        }
      }
      function title(s,   k) {
        if (!match(s, /^[{]"type":"(custom-title|agent-name|ai-title)"/)) return
        k = substr(s, 10, RLENGTH - 10); s = substr(s, RLENGTH + 1)
        if (match(s, /^,"[A-Za-z]+":"([^"\\\\]|\\\\.)*"/)) { s = substr(s, 1, RLENGTH - 1); sub(/^,"[A-Za-z]+":"/, "", s); print "N", f, k, s }
      }
      function take(s,   u, m, req, w5, w1) {
        if (index(s, "\\"origin\\":{\\"kind\\":\\"human\\"")) print "P", f
        title(s)
        if (index(s, "\\"toolUseResult\\":{\\"")) task(s)
        if (index(s, "\\"usage\\":{") == 0) return
        if (!match(s, /"requestId":"[^"]+"/)) return
        req = substr(s, RSTART + 13, RLENGTH - 14)
        if (req == last || (req in seen)) return
        seen[req] = 1; last = req
        if (!match(s, /"model":"claude-[^"]+"/)) return
        m = substr(s, RSTART + 9, RLENGTH - 10)
        u = substr(s, index(s, "\\"usage\\":{"))
        w5 = num(u, "ephemeral_5m_input_tokens"); w1 = num(u, "ephemeral_1h_input_tokens")
        if (w5 + w1 == 0) w5 = num(u, "cache_creation_input_tokens")
        models[m] = 1
        inp[m] += num(u, "input_tokens"); c5[m] += w5; c1[m] += w1
        rd[m] += num(u, "cache_read_input_tokens"); out[m] += num(u, "output_tokens"); n[m]++
        lastm = m; ctx = num(u, "input_tokens") + w5 + w1 + num(u, "cache_read_input_tokens")
      }
      NR > 1 { take(prev); bytes += length(prev) + 1 }
      { prev = $0 }
      END {
        if (NR > 0 && bytes + length(prev) + 1 == total) { take(prev); bytes += length(prev) + 1 }
        for (m in models) print "U", f, m, inp[m], c5[m], c1[m], rd[m], out[m], n[m]
        if (lastm != "") print "C", f, lastm, ctx
        print "O", f, off + bytes, last
      }'
  done
done < "$sessions"`;

// A task list replayed from the transcript. Claude Code clears a finished list from disk,
// so the list stays here until the next plan: the first task made once all are done.
// The home tab shows a finished list only until the person's next prompt.
function applyTask(tasks, op, id, rest) {
  if (op === "c") {
    if (tasks.has(id)) return;
    if ([...tasks.values()].every((x) => x.status === "completed")) tasks.clear();
    let subject = rest;
    try { subject = JSON.parse(`"${rest}"`); } catch {}
    tasks.set(id, { subject, status: "pending" });
  } else if (op === "s") {
    if (rest === "deleted") tasks.delete(id);
    else if (tasks.has(id)) tasks.get(id).status = rest;
  }
}

// Each Claude session's tokens, from its transcript and its sub-agents' transcripts.
export class ClaudeTokens {
  constructor() {
    this.files = new Map(); // file -> { session, offset, last, models: { model: counts } }
    this.asked = 0;
    this.busy = false;
  }

  // `sessions`: [{ dir, id }], `dir` the Claude config folder ("" for the default).
  async refresh(sessions) {
    if (this.busy || !sessions.length || Date.now() - this.asked < SPAN_MS.claude) return false;
    this.busy = true;
    this.asked = Date.now();
    try {
      const args = [];
      for (const s of sessions) args.push("S", s.dir || `${home()}/.claude`, s.id);
      for (const [file, f] of this.files) args.push("K", file, String(f.offset), f.last);
      const r = await exec("sh", ["-c", CLAUDE_TOKENS, "sh", ...args], { timeout: 60000 }).catch(() => null);
      if (!r || r.code !== 0) return false;
      const listed = new Set();
      for (const line of r.stdout.split("\n")) {
        const [kind, ...rest] = line.split(" ");
        if (kind === "Z") {
          const [session, ...path] = rest, file = path.join(" ");
          listed.add(file);
          // `sub`: the sub-agent's id, as the probe names it, for a sub-agent's transcript.
          const sub = /\/subagents\/agent-([^/]+)\.jsonl$/.exec(file)?.[1] ?? null;
          if (!this.files.has(file)) this.files.set(file, { session, sub, offset: 0, last: "-", models: {}, model: null, context: null, tasks: new Map(), titles: {} });
        } else if (kind === "T") {
          const m = /^T (.+?\.jsonl) ([cs]) (\d+) (.*)$/.exec(line);
          const f = m && !m[1].includes("/subagents/") ? this.files.get(m[1]) : null;
          if (f) { applyTask(f.tasks, m[2], m[3], m[4]); f.promptSince = false; }
        } else if (kind === "P") {
          const f = this.files.get(line.slice(2));
          if (f) f.promptSince = true;
        } else if (kind === "N") {
          const m = /^N (.+?\.jsonl) (custom-title|agent-name|ai-title) (.*)$/.exec(line);
          const f = m && !m[1].includes("/subagents/") ? this.files.get(m[1]) : null;
          if (f) { try { f.titles[m[2]] = JSON.parse(`"${m[3]}"`); } catch {} }
        } else if (kind === "C") {
          const context = Number(rest[rest.length - 1]), model = rest[rest.length - 2], file = rest.slice(0, -2).join(" ");
          const f = this.files.get(file);
          if (f) Object.assign(f, { model, context });
        } else if (kind === "U") {
          const nums = rest.slice(-6).map(Number), model = rest[rest.length - 7], file = rest.slice(0, -7).join(" ");
          const f = this.files.get(file);
          if (!f) continue;
          const c = f.models[model] ?? (f.models[model] = { input: 0, write5: 0, write1: 0, read: 0, output: 0, turns: 0 });
          ["input", "write5", "write1", "read", "output", "turns"].forEach((k, i) => { c[k] += nums[i] || 0; });
        } else if (kind === "O") {
          const last = rest[rest.length - 1], offset = Number(rest[rest.length - 2]), file = rest.slice(0, -2).join(" ");
          const f = this.files.get(file);
          if (f && Number.isFinite(offset)) Object.assign(f, { offset, last });
        }
      }
      // A transcript no longer listed for its session (it moved to a background job) stops counting.
      const asked = new Set(sessions.map((s) => s.id));
      for (const [file, f] of this.files) if (asked.has(f.session) && !listed.has(file)) this.files.delete(file);
      return true;
    } finally {
      this.busy = false;
    }
  }

  // { input, output, read, cost, priced, turns, model, context, tasks, subagents } for a
  // session, or null before its first read. `model` and `context`: its last turn's.
  // `tasks`: its current task list, [{ id, subject, status }] in order.
  // `title`: Claude Code's own title: the person's rename, else the agent's name, else Claude's.
  // `subagents`: sub-agent id -> { input, output, read, cost, priced, turns, model, context },
  // each a share of the session's totals.
  of(session) {
    let found = false;
    const t = { ...used(), tasks: [], subagents: {} };
    for (const f of this.files.values()) {
      if (f.session !== session) continue;
      found = true;
      add(t, f.models);
      if (f.sub) {
        t.subagents[f.sub] = add({ ...used(), model: f.model, context: f.context }, f.models);
        continue;
      }
      if (f.context) Object.assign(t, { model: f.model, context: f.context });
      const n = f.titles ?? {};
      t.title = n["custom-title"] || n["agent-name"] || n["ai-title"] || t.title;
      // A finished list goes once the person has sent a prompt after it.
      const finished = [...(f.tasks?.values() ?? [])].every((x) => x.status === "completed");
      if (f.tasks?.size && !(finished && f.promptSince)) t.tasks = [...f.tasks].map(([id, task]) => ({ id, ...task })).sort((a, b) => Number(a.id) - Number(b.id));
    }
    return found ? t : null;
  }
}

const used = () => ({ input: 0, output: 0, read: 0, cost: 0, priced: true, turns: 0, model: null, context: null, title: null });

// Adds one transcript's counts by model to `t`.
function add(t, models) {
  for (const [model, c] of Object.entries(models)) {
    t.input += c.input + c.write5 + c.write1 + c.read;
    t.read += c.read;
    t.output += c.output;
    t.turns += c.turns;
    const cost = costOf(model, c);
    if (cost === null) t.priced = false;
    else t.cost += cost;
  }
  return t;
}

// POSIX sh. Argument: the Claude config folder. Prints the account's stored login, as
// Claude Code keeps it: the macOS keychain, else .credentials.json in the folder.
const CLAUDE_LOGIN = `dir=$1
if [ "$(uname)" = Darwin ]; then
  svc="Claude Code-credentials"
  if [ "$dir" != "$HOME/.claude" ]; then svc="$svc-$(printf %s "$dir" | shasum -a 256 | cut -c1-8)"; fi
  security find-generic-password -s "$svc" -w 2>/dev/null && exit 0
fi
[ -f "$dir/.credentials.json" ] && cat "$dir/.credentials.json"`;

const PLAN_NAMES = { max: "Max", pro: "Pro", team: "Team", enterprise: "Enterprise" };

// The 5-hour and 7-day limits of each Claude account, as Claude Code's /usage shows them.
// The login token stays in memory for the call; expired logins are left to Claude Code,
// which refreshes them, since refreshing here would sign Claude Code out.
export class ClaudeLimits {
  constructor() {
    this.accounts = new Map(); // config folder -> { plan, five, week, error, at }
    this.asked = new Map();
    this.busy = false;
  }

  get(dir) {
    return this.accounts.get(dir) ?? null;
  }

  async refresh(dirs, force = false) {
    if (this.busy) return false;
    const due = dirs.filter((d) => force || Date.now() - (this.asked.get(d) ?? 0) >= SPAN_MS.limits);
    if (!due.length) return false;
    this.busy = true;
    try {
      for (const dir of due) {
        this.asked.set(dir, Date.now());
        this.accounts.set(dir, { ...(this.accounts.get(dir) ?? {}), ...(await this.ask(dir)), at: Date.now() });
      }
      return true;
    } finally {
      this.busy = false;
    }
  }

  async ask(dir) {
    const r = await exec("sh", ["-c", CLAUDE_LOGIN, "sh", dir]).catch(() => null);
    let login = null;
    try { login = JSON.parse(r?.stdout ?? "")?.claudeAiOauth ?? null; } catch {}
    if (!login?.accessToken) return { error: "No Claude login found" };
    const plan = PLAN_NAMES[login.subscriptionType] ?? null;
    if (login.expiresAt && login.expiresAt < Date.now()) return { plan, error: "Login expired: start Claude to renew it" };
    try {
      const res = await fetch("https://api.anthropic.com/api/oauth/usage", {
        headers: { Authorization: `Bearer ${login.accessToken}`, "anthropic-beta": "oauth-2025-04-20", "Content-Type": "application/json" },
      });
      if (res.status === 401) return { plan, error: "Login refused: sign in to Claude again" };
      if (!res.ok) return { plan, error: `Usage unavailable (${res.status})` };
      const u = await res.json();
      const window = (w) => (w && Number.isFinite(Number(w.utilization)) ? { used: Number(w.utilization), resets: w.resets_at ? Date.parse(w.resets_at) : null } : null);
      return { plan, five: window(u?.five_hour), week: window(u?.seven_day), error: null };
    } catch {
      return { plan, error: "Usage unavailable (offline?)" };
    }
  }
}

// POSIX sh. Arguments: folders of Codex agents. Looks at the newest session files.
// Prints, a line each:
//   L <token_count record>            the newest one that carries the account's limits
//   C <folder> <token_count record>   the newest session started in that folder: its totals
//   M <folder> <model>                and the model it last ran
const CODEX = `base=\${CODEX_HOME:-$HOME/.codex}
files=$(ls -t "$base"/sessions/*/*/*/*.jsonl 2>/dev/null | head -20)
[ -n "$files" ] || exit 0
for f in $files; do
  line=$(tail -c 2000000 "$f" | grep '"type":"token_count"' | grep '"rate_limits":{' | tail -1)
  if [ -n "$line" ]; then printf 'L %s\\n' "$line"; break; fi
done
for cwd; do
  for f in $files; do
    head -c 4000 "$f" | grep -qF "\\"cwd\\":\\"$cwd\\"" || continue
    line=$(tail -c 2000000 "$f" | grep '"type":"token_count"' | tail -1)
    [ -n "$line" ] || continue
    printf 'C %s\\t%s\\n' "$cwd" "$line"
    model=$(tail -c 2000000 "$f" | grep '"type":"turn_context"' | tail -1 | grep -o '"model":"[^"]*"' | head -1 | cut -d'"' -f4)
    [ -n "$model" ] && printf 'M %s\\t%s\\n' "$cwd" "$model"
    break
  done
done`;

// Codex's account limits and each Codex agent's session totals, by its folder.
export class Codex {
  constructor() {
    this.limits = null; // { plan, five, week, at }
    this.sessions = new Map(); // folder -> { input, read, output, model }
    this.asked = 0;
    this.busy = false;
  }

  async refresh(folders, force = false) {
    if (this.busy || (!force && Date.now() - this.asked < SPAN_MS.codex)) return false;
    this.busy = true;
    this.asked = Date.now();
    try {
      const r = await exec("sh", ["-c", CODEX, "sh", ...folders], { timeout: 20000 }).catch(() => null);
      if (!r || r.code !== 0) return false;
      const sessions = new Map();
      for (const line of r.stdout.split("\n")) {
        if (line.startsWith("L ")) this.limits = limitsOf(parse(line.slice(2)));
        else if (line.startsWith("C ") || line.startsWith("M ")) {
          const at = line.indexOf("\t"), folder = line.slice(2, at), rest = line.slice(at + 1);
          const s = sessions.get(folder) ?? {};
          if (line[0] === "M") s.model = rest;
          else {
            const u = parse(rest)?.payload?.info?.total_token_usage;
            if (u) Object.assign(s, { input: u.input_tokens ?? 0, read: u.cached_input_tokens ?? 0, output: u.output_tokens ?? 0 });
          }
          sessions.set(folder, s);
        }
      }
      this.sessions = sessions;
      return true;
    } finally {
      this.busy = false;
    }
  }
}

// POSIX sh. Arguments: folders of Pi agents. Prints, a line each:
//   M <models.json, as one line>
//   P <folder> <tab> <fields>   the folder's newest session: sums over its replies, then the last reply
const PI = `base=\${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}
printf 'M '; tr -d '\\n' < "$base/models.json" 2>/dev/null; printf '\\n'
for cwd; do
  dir="$base/sessions/--$(printf %s "\${cwd#/}" | tr / -)--"
  f=$(ls -t "$dir"/*.jsonl 2>/dev/null | head -1)
  [ -n "$f" ] || continue
  grep '"role":"assistant"' "$f" | awk -v cwd="$cwd" '
    function num(s, key,   t) { t = "\\"" key "\\":"; return match(s, t "[0-9.]+") ? substr(s, RSTART + length(t), RLENGTH - length(t)) + 0 : 0 }
    function str(s, key,   t) { t = "\\"" key "\\":\\""; return match(s, t "[^\\"]*") ? substr(s, RSTART + length(t), RLENGTH - length(t)) : "" }
    { u = substr($0, index($0, "\\"usage\\":{"))
      i += num(u, "input"); o += num(u, "output"); r += num(u, "cacheRead"); w += num(u, "cacheWrite")
      c = substr(u, index(u, "\\"cost\\":{")); cost += num(c, "total")
      lo = num(u, "output"); ctx = num(u, "totalTokens"); start = num($0, "timestamp")
      at = str($0, "timestamp"); model = str($0, "model"); prov = str($0, "provider"); n++ }
    END { if (!n) exit
      printf "P %s\\t%d %d %d %d %.6f %d %d %d %s %s %s\\n", cwd, i, o, r, w, cost, ctx, lo, start, at, model, prov }'
done`;

// Pi agents' session totals by folder: { input, read, output, cost, context, window, model, speed }.
// `speed` is the last reply's output tokens a second, when its length is known.
export class Pi {
  constructor() {
    this.sessions = new Map();
    this.models = null;
    this.asked = 0;
    this.busy = false;
  }

  // The context window models.json gives a model, if it lists one.
  windowOf(model) {
    for (const p of Object.values(this.models?.providers ?? {})) {
      const m = p.models?.find((x) => x.id === model);
      if (m?.contextWindow) return m.contextWindow;
    }
    return null;
  }

  async refresh(folders, force = false) {
    if (this.busy || (!force && Date.now() - this.asked < SPAN_MS.codex)) return false;
    this.busy = true;
    this.asked = Date.now();
    try {
      const r = await exec("sh", ["-c", PI, "sh", ...folders], { timeout: 20000 }).catch(() => null);
      if (!r || r.code !== 0) return false;
      let models = null;
      const sessions = new Map();
      for (const line of r.stdout.split("\n")) {
        if (line.startsWith("M ")) models = parse(line.slice(2));
        else if (line.startsWith("P ")) {
          const tab = line.indexOf("\t"), folder = line.slice(2, tab);
          const [i, o, read, write, cost, ctx, last, start, at, model, provider] = line.slice(tab + 1).split(" ");
          sessions.set(folder, { input: Number(i) + Number(read) + Number(write), read: Number(read), output: Number(o),
            cost: Number(cost), context: Number(ctx), model, provider, speed: speedOf(Number(last), Number(start), Date.parse(at)) });
        }
      }
      this.sessions = sessions;
      this.models = models;
      return true;
    } finally {
      this.busy = false;
    }
  }
}

function speedOf(tokens, start, end) {
  const s = (end - start) / 1000;
  return tokens > 0 && s > 0.5 ? tokens / s : null;
}

function parse(text) {
  try { return JSON.parse(text); } catch { return null; }
}

function limitsOf(record) {
  const rl = record?.payload?.rate_limits;
  if (!rl) return null;
  const window = (w) => (w && Number.isFinite(w.used_percent) ? { used: w.used_percent, resets: w.resets_at ? w.resets_at * 1000 : null } : null);
  const plan = typeof rl.plan_type === "string" ? rl.plan_type[0].toUpperCase() + rl.plan_type.slice(1) : null;
  return { plan, five: window(rl.primary), week: window(rl.secondary), at: Date.parse(record.timestamp) || Date.now() };
}

// One set of readers for every home tab.
export const USAGE = { claude: new ClaudeTokens(), limits: new ClaudeLimits(), codex: new Codex(), pi: new Pi() };
