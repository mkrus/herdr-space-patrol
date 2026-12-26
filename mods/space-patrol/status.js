// The LCARS status bar's texts, sizes and narrow cuts, and the block that an installed layout gets,
// with no Herdr or gpui imports.

// A key binding as Herdr's `workspace-status` mod shows it (from that mod).
export function formatShortcut(keys, mac) {
  const labels = mac
    ? { control: "⌃", alt: "⌥", shift: "⇧", platform: "⌘", function: "Fn" }
    : { control: "Ctrl", alt: "Alt", shift: "⇧", platform: "Super", function: "Fn" };
  const modifier = new Map([
    ["ctrl", "control"], ["alt", "alt"], ["shift", "shift"], ["fn", "function"],
    ["cmd", "platform"], ["super", "platform"], ["win", "platform"],
    ["secondary", mac ? "platform" : "control"],
  ]);
  const keyLabels = new Map([...Object.entries(labels), ["escape", "Esc"], ["pageup", "Page Up"], ["pagedown", "Page Down"]]);
  const lowerAscii = text => text.replace(/[A-Z]/g, letter => letter.toLowerCase());

  return (keys ?? "").split(/\p{White_Space}+/u).filter(Boolean).map(stroke => {
    const parts = stroke.split("-");
    const held = new Set();
    let key;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const lower = lowerAscii(part);
      const mod = modifier.get(lower);
      if (mod) {
        held.add(mod);
      } else if (i === parts.length - 1) {
        if (/^[A-Z]$/.test(part)) held.add("shift");
        key = lower;
      } else if (parts[i + 1] === "" && stroke.endsWith("-")) {
        key = "-";
        break;
      } else if (parts[i + 1].length > 1 && parts[i + 1].startsWith(">")) {
        key = part;
        i++;
      } else {
        return stroke;
      }
    }
    // A modifier-only stroke presses the first held key in GPUI's priority order.
    if (key === undefined) {
      key = ["shift", "control", "alt", "platform", "function"].find(mod => held.has(mod));
      if (key === undefined) return stroke;
      held.delete(key);
    }
    const first = [...key][0] ?? "";
    const label = keyLabels.get(key) ?? first.toUpperCase() + key.slice(first.length);
    return [...Object.keys(labels).filter(mod => held.has(mod)).map(mod => labels[mod]), label].join(mac ? "" : " ");
  }).join(", ");
}

// The palette hint and its screen reader name, from Herdr's `keys()`.
export function paletteHint(bindings, mac) {
  const bound = bindings.find((b) => b.section === "global" && b.action === "app.palette");
  const key = formatShortcut(bound?.keys, mac);
  const text = key ? `${key} commands` : "commands";
  // `short` is the text of a narrow bar.
  return { text, short: key || text, name: `${text}, command palette` };
}

// `needs` is null while no agent is blocked.
export function agentCounts(list) {
  const all = list.length, blocked = list.filter((a) => a.status === "blocked").length;
  return {
    agents: `${all} ${all === 1 ? "agent" : "agents"}`,
    needs: blocked ? `${blocked} ${blocked === 1 ? "needs" : "need"} you` : null,
  };
}

// The bar's clear at each side with its inset, the gap between items, and the gap in an item.
export const STATUS = {
  wide: { pad: 14, gap: 18, inner: 5 },
  tight: { pad: 4, gap: 8, inner: 4 },
  icon: 14,
};

// What each item shows in a bar of `width`, in the order of RECIPE.md, "LCARS status bar".
// `machine` and `branch` are each { name, width }, and the rest are text widths.
// `short` is the width of the hint's short text.
// `branch` and `needs` are null when the bar has no such item.
// A name's result is "whole", the width to cut its text to, "icon" or "gone".
export function statusCuts(width, { machine, branch, agents, needs, hint, short }) {
  const whole = { machine: "whole", branch: branch && "whole", hint: "whole", tight: false };
  const measured = [width, machine.width, branch ? branch.width : null, agents, needs, hint, short];
  if (measured.includes(undefined)) return whole;

  const { wide, tight, icon } = STATUS;
  // The bar's width with these texts.
  // For a name, 0 leaves the icon only, and null leaves no item.
  const total = (size, m, b, h) => {
    const items = [m, b].filter((text) => text !== null).map((text) => (text ? icon + size.inner + text : icon));
    items.push(agents);
    if (needs !== null) items.push(icon + size.inner + needs);
    if (h !== null) items.push(h);
    return 2 * size.pad + size.gap * (items.length - 1) + items.reduce((sum, item) => sum + item);
  };
  const fits = (...parts) => total(...parts) <= width + 0.5;
  // The least text of a name that still shows.
  const least = ({ name, width }) => ([...name].length <= 4 ? width : Math.min(width, 36));
  // The text left for one name, when `parts` has 0 for it.
  const room = (...parts) => Math.floor(width - total(...parts) - wide.inner);

  const full = branch ? branch.width : null;
  if (fits(wide, machine.width, full, hint)) return whole;
  if (branch) {
    const cut = room(wide, machine.width, 0, hint);
    if (cut >= least(branch)) return { ...whole, branch: cut };
  }
  const kept = branch ? least(branch) : null;
  const first = room(wide, 0, kept, hint);
  if (first >= least(machine)) return { ...whole, branch: branch && (kept < full ? kept : "whole"), machine: first };
  if (branch) {
    const iconed = { ...whole, branch: "icon" };
    if (fits(wide, machine.width, 0, hint)) return iconed;
    // The machine takes back the room that the branch's text left.
    const cut = room(wide, 0, 0, hint);
    if (cut >= least(machine)) return { ...iconed, machine: cut };
  }
  if (fits(wide, 0, branch && 0, hint)) return { ...whole, machine: "icon", branch: branch && "icon" };

  const gone = { machine: "gone", branch: branch && "gone" };
  if (fits(wide, null, null, hint)) return { ...gone, hint: "whole", tight: false };
  if (fits(wide, null, null, short)) return { ...gone, hint: "key", tight: false };
  if (fits(tight, null, null, short)) return { ...gone, hint: "key", tight: true };
  return { ...gone, hint: "gone", tight: true };
}

// The layout with Herdr's shipped status block showing `mod`'s status bar, or null when it has no such block.
export function replaceStatus(layout, mod) {
  const root = JSON.parse(JSON.stringify(layout));
  let changed = false;
  const walk = (node) => {
    const { id, content, size } = node;
    if (id === "status" && content?.mod === "workspace-status" && size?.px === 28
        && Object.keys(content.props ?? {}).length === 0) {
      node.content = { ...content, mod, props: { part: "status" } };
      changed = true;
    }
    node.children?.forEach(walk);
  };
  walk(root);
  return changed ? root : null;
}
