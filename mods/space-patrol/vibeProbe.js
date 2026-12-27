// Mistral Vibe's live sessions on this computer, read from its session files in each
// Vibe folder (~/.vibe, and each profile's VIBE_HOME), only under logs/session.
// Pure, as probe.js: agents.js runs VIBE through Herdr's exec.
// These files are Vibe's internal format, so a Vibe update can change them.
// macOS only: the script uses its stat and plutil.

// The arguments of this POSIX sh script are these.
// The first is 1 to read the sessions' files, or 0 to find the sessions only.
// The second lists the Vibe panes' foreground process IDs, with spaces between.
// The third is what was read before, a "<folder #> <session> <file> <stamp>" line each.
// The rest are the Vibe folders.
// A lock is a pane's when its process is a vibe-app-server at most 4 levels below one of
// those IDs: a wrapper such as "uv run vibe" can stay in front.
// A server below claude or another vibe-app-server is a run of an agent's own, not the pane's.
// Prints, a line each:
//   L <folder #> <session> <pane's pid> <levels below it> <lock json>
//   F <folder #> <session> <file> <stamp> <json|->   "-": unchanged since it was read
//   W <folder #> <session> <the compaction threshold in the journal>
//   J <folder #> <session> <segment>:<offset> <the journal's last new tool call|null|->
//   H <folder #> <session>
// An H line is a lock caught mid-write: its text is not whole, or has no process ID.
// For the "state" file, the json is its compaction threshold alone, or null.
// A J line says how far the journal is read: "-" is no new call, null one too large to print.
// When only finding sessions, meta.json is read only to tell apart two locks of one pane.
export const VIBE = `full=$1 roots=" $2 " nl='
'
known=$nl$3$nl
shift 3
found=
for dir; do
  for f in "$dir"/logs/session/active/*.lock.json; do [ -f "$f" ] && found=1; done
done
[ -n "$found" ] || exit 0
procs=$(ps -A -o pid= -o ppid= -o comm=) || exit 1
servers=$(printf '%s\\n' "$procs" | awk -v roots="$roots" '
  { name = $0; sub(/^ *[0-9]+ +[0-9]+ +/, "", name); sub(/.*\\//, "", name); up[$1] = $2; cmd[$1] = name }
  END {
    for (pid in cmd) {
      if (cmd[pid] != "vibe-app-server") continue
      p = up[pid]
      for (d = 1; d <= 4 && p in cmd; d++) {
        if (cmd[p] == "vibe-app-server" || cmd[p] == "claude") break
        if (index(roots, " " p " ")) { printf " %s:%s:%s ", pid, p, d; break }
        p = up[p]
      }
    }
  }')
[ -n "$servers" ] || exit 0

matched= panes= big= i=0
for dir; do
  for f in "$dir"/logs/session/active/*.lock.json; do
    [ -f "$f" ] || continue
    id=\${f##*/} id=\${id%.lock.json}
    case $id in ''|*[!0-9A-Za-z-]*) continue ;; esac
    lock=$(tr -d '\\n\\r' < "$f" 2>/dev/null)
    pid=\${lock#*'"process_id"'} pid=\${pid#*:} pid=\${pid# } pid=\${pid%%[!0-9]*}
    # A cut lock can end inside the ID's digits, so only a whole one is trusted.
    case $lock in *'}') ;; *) pid= ;; esac
    [ -n "$pid" ] || { printf 'H %s %s\\n' "$i" "$id"; continue; }
    case $servers in *" $pid:"*) ;; *) continue ;; esac
    at=\${servers#*" $pid:"} at=\${at%% *} root=\${at%:*}
    printf 'L %s %s %s %s %s\\n' "$i" "$id" "$root" "\${at#*:}" "$lock"
    matched="$matched $i:$id:$root" panes="$panes $root "
  done
  i=$((i + 1))
done

# The modification time to the nanosecond, and the size.
# stat is named by its path, since a GNU stat can come first on PATH.
stamp() { /usr/bin/stat -f '%Fm:%z' "$1" 2>/dev/null; }
# runtime-state.json holds the whole system prompt, so only its one number is printed.
# plutil writes its errors to stdout, so its output counts only when it succeeds.
threshold() {
  n=$(/usr/bin/plutil -extract core_settings.context.model_facts.compaction_threshold raw -expect integer -o - "$1" 2>/dev/null) || n=null
  printf %s "$n"
}
whole() { tr -d '\\n\\r' < "$1" 2>/dev/null; }
# <key> <path> [<stamp prefix> [<reader>]]
emit() {
  [ -f "$2" ] || return 0
  s=$(stamp "$2")
  [ -n "$s" ] || return 0
  s=$3$s
  case $known in
    *"$nl$1 $s$nl"*) printf 'F %s %s -\\n' "$1" "$s" ;;
    *) printf 'F %s %s %s\\n' "$1" "$s" "$(\${4:-whole} "$2")" ;;
  esac
}

# <folder #> <session> <session folder>
# The journal is read on from the mark, the newest segment read and the bytes of it.
# Its segments are numbered in order, so the last match is the newest.
# Its lines hold the person's words, so only a tool call's line and a threshold are printed.
# Only one line over 100 kB is printed each time, to stay under exec's 8 MiB.
journal() {
  who="$1 $2" mark= newest= total=0 size=0 cut=
  case $known in
    *"$nl$who journal "*) mark=\${known#*"$nl$who journal "} mark=\${mark%%"$nl"*} ;;
  esac
  was=\${mark%:*} off=\${mark##*:} dir=$3/journal
  set --
  for f in "$dir"/*.jsonl; do
    [ -f "$f" ] || continue
    n=\${f##*/} n=\${n%.jsonl}
    case $n in ''|*[!0-9]*) continue ;; esac
    [ -z "$was" ] || [ "$n" -ge "$was" ] || continue
    size=$(/usr/bin/stat -f %z "$f" 2>/dev/null) || return 0
    # A segment cut mid-line gets a newline, so the next one's first line stays its own.
    [ -z "$cut" ] || { set -- "$@" - 0 0; total=$((total + 1)) cut=; }
    from=0
    [ "$n" = "$was" ] && [ "$off" -le "$size" ] && from=$off
    newest=$n total=$((total + size - from))
    [ "$size" -le "$from" ] || {
      set -- "$@" "$f" "$from" "$((size - from))"
      [ -z "$(tail -c 1 "$f")" ] || cut=1
    }
  done
  [ $# -gt 0 ] || return 0
  while [ $# -gt 0 ]; do
    if [ "$1" = - ]; then echo; else tail -c +$(($2 + 1)) "$1" | head -c "$3"; fi
    shift 3
  done | LC_ALL=C awk -v who="$who" -v seg="$newest" -v end="$size" -v total="$total" -v big="$big" '
    function ends(s, t) { return substr(s, length(s) - length(t) + 1) == t }
    function take(s) {
      if (ends(s, "\\"type\\":\\"action_intent\\"}")) {
        if (s ~ /^[{]"payload":[{]"action_id":"[^"]*","kind":"tool",/) call = s
      } else if (ends(s, "\\"type\\":\\"core_input\\"}") && index(s, "\\"compaction_threshold\\":")) input = s
    }
    NR > 1 { take(prev); bytes += length(prev) + 1 }
    { prev = $0 }
    END {
      if (NR > 0 && bytes + length(prev) + 1 == total) { take(prev); bytes += length(prev) + 1 }
      if (input != "") {
        cmd = "n=$(/usr/bin/plutil -extract payload.checkpoint_settings.context.model_facts.compaction_threshold raw -expect integer -o - -) && printf \\"W %s %s\\\\n\\" \\"" who "\\" \\"$n\\""
        print input | cmd
        close(cmd)
      }
      off = end - (total - bytes)
      if (off < 0) off = 0
      n = length(call)
      if (n > 7000000) call = "null"
      else if (n > 100000) { if (big) exit 0; code = 3 }
      print "J", who, seg ":" off, (call == "" ? "-" : call)
      exit code
    }'
  [ $? -ne 3 ] || big=1
}

for m in $matched; do
  i=\${m%%:*} rest=\${m#*:}
  id=\${rest%:*} root=\${rest#*:}
  eval "dir=\\\${$((i + 1))}"
  base=$dir/logs/session/unified/$id
  if [ "$full" != 1 ]; then
    case $panes in *" $root "*" $root "*) emit "$i $id meta" "$base/meta.json" ;; esac
    continue
  fi
  emit "$i $id meta" "$base/meta.json"
  emit "$i $id listing" "$base/listing-summary.json"
  journal "$i" "$id" "$base"
  # CURRENT names the latest checkpoint, so its stamp carries that name.
  [ -f "$base/CURRENT" ] || continue
  s=$(stamp "$base/CURRENT") gen=
  case $known in
    *"$nl$i $id current $s@"*)
      gen=\${known#*"$nl$i $id current $s@"} gen=\${gen%%"$nl"*}
      printf 'F %s %s current %s@%s -\\n' "$i" "$id" "$s" "$gen" ;;
    *)
      json=$(tr -d '\\n\\r' < "$base/CURRENT" 2>/dev/null)
      gen=$(printf '%s' "$json" | sed -n 's/.*"generation" *: *"\\([0-9A-Za-z-]*\\)".*/\\1/p')
      printf 'F %s %s current %s@%s %s\\n' "$i" "$id" "$s" "$gen" "$json" ;;
  esac
  [ -z "$gen" ] || emit "$i $id state" "$base/generations/$gen/runtime-state.json" "$gen:" threshold
done
exit 0
`;

// The arguments of this POSIX sh script are a Vibe folder and a session.
// Prints the session's meta.json, then its listing-summary.json, a line each.
export const VIBE_CLOSED = `for f in meta listing-summary; do
  tr -d '\\n\\r' 2>/dev/null < "$1/logs/session/unified/$2/$f.json"
  echo
done`;

const text = (value) => (typeof value === "string" && value.replace(/\s+/g, " ").trim().slice(0, 200)) || null;
const count = (value) => (Number.isFinite(value) && value > 0 ? value : 0);

// Input includes what came from the cache.
const useOf = (input, read, output) => (Number.isFinite(input) ? { input: count(input), read: count(read), output: count(output) } : null);

// A tool call of the journal as { tool, detail }, or null.
function toolCall(call) {
  const tool = text(call?.name?.split(".").pop() ?? call?.tool_name);
  if (!tool) return null;
  const { command, path, file_path, query } = call.arguments ?? {};
  // The name is taken from the whole path, since text() cuts a long string.
  const file = (value) => (typeof value === "string" ? text(value.split("/").filter(Boolean).pop()) : null);
  return { tool, detail: text(command) ?? file(path) ?? file(file_path) ?? text(query) ?? "" };
}

// What is kept of each file: never its whole text, which holds the person's words.
const KEEP = {
  meta: (d) => ({
    parent: d.parent_session_id ?? null,
    title: text(d.title),
    model: text(d.config?.model_name),
    context: count(d.context_tokens) || null,
    use: useOf(d.token_usage?.input_tokens, d.token_usage?.cached_input_tokens, d.token_usage?.output_tokens),
  }),
  // While the session is live, meta.json is a turn behind this file.
  listing: (d) => {
    const s = d.entry?.session;
    return {
      effort: text(d.entry?.metadata?.reasoning_effort),
      title: text(s?.title),
      context: count(s?.contextUsage?.totalTokens) || null,
      use: useOf(s?.tokenUsage?.inputTokens, s?.tokenUsage?.cachedInputTokens, s?.tokenUsage?.outputTokens),
    };
  },
  current: () => ({}),
  // The window Vibe's footer shows: where it compacts, not the model's own context_window.
  // With no number, this throws, so the window read before stays.
  state: (threshold) => {
    if (!count(threshold)) throw new Error("no threshold");
    return { window: threshold };
  },
};

// VIBE_CLOSED's output: { title, cwd } of a session that counts as resumable, or null.
// `cwd` is the session's folder, or null.
// Vibe saves a session at its first message, or for a scheduled loop.
// So a session with a readable meta.json counts as resumable.
export function vibeClosed(output) {
  const [metaFile, listingFile] = String(output ?? "").split("\n");
  const read = (name, line) => {
    try {
      const d = JSON.parse(line);
      return { ...KEEP[name](d), cwd: d.environment?.working_directory };
    } catch { return null; }
  };
  const meta = read("meta", metaFile), listing = read("listing", listingFile);
  return meta ? { title: listing?.title ?? meta.title ?? "Vibe session", cwd: meta.cwd || null } : null;
}

// VIBE's arguments, from these:
// `targets` is [{ address, pid }] of the Vibe panes,
// `dirs` is the Vibe folders,
// `read` is what the last reading kept,
// and `full` says to read the sessions' files too.
export function vibeArgs(targets, dirs, read = new Map(), full = true) {
  const known = [];
  dirs.forEach((dir, i) => {
    for (const [key, files] of read) {
      const [folder, id] = key.split("\n");
      if (folder !== dir) continue;
      // A journal with a threshold alone has no mark yet.
      for (const [name, file] of Object.entries(files)) if (file.stamp) known.push(`${i} ${id} ${name} ${file.stamp}`);
    }
  });
  const pids = targets.map((t) => String(t.pid)).filter((pid) => /^\d+$/.test(pid));
  return [full ? "1" : "0", pids.join(" "), known.join("\n"), ...dirs];
}

// VIBE's output: { work: address -> what the pane's session says, read: for the next look }.
// `previous` is the last work: a pane whose lock can't be read keeps it for this look.
export function vibeWork(output, targets, dirs, read = new Map(), full = true, previous = new Map(), at = Date.now()) {
  const locks = [], next = new Map(), unreadable = new Set();
  // A look that only finds sessions keeps what was read of them.
  // The window size stays until another is read, so a half-written file can't drop it.
  // What was read of the journal stays too: a look reads only what is new in it.
  const keep = (key) => {
    const { state, journal } = read.get(key) ?? {};
    next.set(key, full ? { ...(state && { state }), ...(journal && { journal }) } : { ...read.get(key) });
  };
  for (const line of String(output ?? "").split("\n")) {
    let m;
    if ((m = /^H (\d+) (\S+)$/.exec(line))) {
      const key = `${dirs[m[1]]}\n${m[2]}`;
      // No file of it is read in this look.
      next.set(key, { ...read.get(key) });
      unreadable.add(key);
    } else if ((m = /^L (\d+) (\S+) (\d+) (\d+) (.*)$/s.exec(line))) {
      const key = `${dirs[m[1]]}\n${m[2]}`;
      keep(key);
      let lock = null;
      try { lock = JSON.parse(m[5]); } catch { /* caught mid-write; next look */ }
      if (!lock) {
        unreadable.add(key);
        continue;
      }
      locks.push({ key, dir: dirs[m[1]], id: m[2], pid: m[3], depth: Number(m[4]), acquired: String(lock.acquired_at ?? "") });
    } else if ((m = /^F (\d+) (\S+) (meta|listing|current|state) (\S+) (.*)$/s.exec(line))) {
      const key = `${dirs[m[1]]}\n${m[2]}`, [, , , name, stamp, body] = m;
      const files = next.get(key), before = read.get(key)?.[name];
      if (!files) continue;
      let file = before;
      if (body !== "-") {
        // A file that can't be read keeps what it said before, and is read again next time.
        try { file = { ...KEEP[name](JSON.parse(body)), stamp }; } catch {}
      }
      if (file) files[name] = file;
    } else if ((m = /^W (\d+) (\S+) (\d+)$/.exec(line))) {
      const files = next.get(`${dirs[m[1]]}\n${m[2]}`);
      if (files && count(Number(m[3]))) files.journal = { ...files.journal, window: Number(m[3]) };
    } else if ((m = /^J (\d+) (\S+) (\d+:\d+) (.*)$/s.exec(line))) {
      const files = next.get(`${dirs[m[1]]}\n${m[2]}`);
      if (!files) continue;
      const journal = { ...files.journal, stamp: m[3] };
      // A line cut short leaves the mark, so it is read again.
      if (m[4] !== "-") {
        try { journal.activity = toolCall(JSON.parse(m[4])?.payload?.request?.call); } catch { continue; }
      }
      files.journal = journal;
    }
  }
  const work = new Map();
  for (const target of targets) {
    let mine = locks.filter((lock) => lock.pid === String(target.pid));
    // A run that the pane's Vibe started sits deeper than its own.
    const depth = Math.min(...mine.map((lock) => lock.depth));
    mine = mine.filter((lock) => lock.depth === depth);
    // Of two sessions of one Vibe, the newest that no other session started.
    const top = mine.filter((lock) => !next.get(lock.key).meta?.parent);
    if (top.length) mine = top;
    const lock = mine.sort((a, b) => b.acquired.localeCompare(a.acquired))[0];
    // Neither a child session nor an older one stands in for one whose lock can't be read.
    const before = previous.get(target.address);
    if (before?.pid === String(target.pid) && unreadable.has(`${before.dir}\n${before.id}`) && (!full || !lock || next.get(lock.key).meta?.parent || lock.acquired < before.acquired)) {
      work.set(target.address, { ...before, at });
      continue;
    }
    if (!lock) continue;
    const { meta, listing, state, journal } = next.get(lock.key);
    work.set(target.address, {
      at, app: "vibe", pid: lock.pid, id: lock.id, dir: lock.dir, acquired: lock.acquired,
      title: listing?.title ?? meta?.title ?? null, model: meta?.model ?? null, effort: listing?.effort ?? null,
      context: listing?.context ?? meta?.context ?? null, window: state?.window ?? journal?.window ?? null,
      use: listing?.use ?? meta?.use ?? null,
      activity: journal?.activity ? { ...journal.activity, vibe: true } : null, shells: [], subagents: [], codex: [],
    });
  }
  return { work, read: next };
}
