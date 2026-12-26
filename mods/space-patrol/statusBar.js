// The LCARS status bar, in place of Herdr's `workspace-status` mod and with its items.

import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { spaces, agents, run, window, keys, settings } from "herdr";
import { LIVE } from "./agents.js";
import { icon, mark } from "./ui.js";
import { label } from "./lcars.js";
import { paletteHint, agentCounts, statusCuts, STATUS } from "./status.js";
import { focusTarget, focusPane } from "./focus.js";

// The mod is focusable, so a click on the bar may give it the keyboard.
const giveBackFocus = () => focusPane(focusTarget());

export function statusView(view, t) {
  const demo = LIVE.demo;
  const space = (demo ? demo.spaces() : spaces()).find((s) => s.active);
  const counts = agentCounts(demo ? demo.agents() : agents());
  const hint = paletteHint(keys(), window()?.platform === "macos");
  const machine = space?.machine ?? "This computer";

  const widths = (view.widths ??= new Map()); // "bar" and each text -> { width }
  const zoom = settings().zoom || 1;
  const width = (id) => { const w = widths.get(id)?.width; return w === undefined ? w : w / zoom; };
  const cuts = statusCuts(width("bar"), {
    machine: { name: machine, width: width("machine") },
    branch: space?.branch ? { name: space.branch, width: width("branch") } : null,
    agents: width("agents"),
    needs: counts.needs ? width("needs") : null,
    hint: width("hint"),
    short: width("short"),
  });
  const size = cuts.tight ? STATUS.tight : STATUS.wide;

  const item = (color) => h_flex().h(26).gap(size.inner).flex_none().items_center().text_color(color);
  const text = (value) => label(value, 18).line_height(1.2).whitespace_nowrap();
  // A hidden copy gives a text's full width, also while the bar cuts or drops the text.
  const measure = (id, value) => (value
    ? [text(value).id(`status-full-${id}`).absolute().top(0).left(0).opacity(0).on_size_change(view.keepWidth(widths, id, "width"))]
    : []);
  const read = (id, color, name) => item(color).id(id).role("label").accessibility_label(name);
  // The line of a cut text is the item's height, so no accent or tail is clipped.
  const named = (id, art, color, what, name, cut) => read(id, color, `${what}: ${name}`).tooltip(name)
    .child(icon(art, STATUS.icon).text_color(color))
    .when(cut !== "icon", (el) => el.child(cut === "whole" ? text(name) : text(name).w(cut).line_height(26 / 18).truncate()));

  return h_flex().id("status-bar").size_full().overflow_hidden().px(size.pad).gap(size.gap).items_center().bg(t.background)
    .on_size_change(view.keepWidth(widths, "bar", "width"))
    .on_click(giveBackFocus)
    .on_mouse_up("right", giveBackFocus)
    .on_mouse_up("middle", giveBackFocus)
    .children([
      ...measure("machine", machine),
      ...measure("branch", space?.branch),
      ...measure("agents", counts.agents),
      ...measure("needs", counts.needs),
      ...measure("hint", hint.text),
      ...measure("short", hint.short),
    ])
    .when(cuts.machine !== "gone", (el) => el.child(named("status-machine", space?.machine ? "server" : "monitor", t.ansi4, "Machine", machine, cuts.machine)))
    .when(Boolean(space?.branch) && cuts.branch !== "gone", (el) => el.child(named("status-branch", "branch", t.ansi5, "Branch", space.branch, cuts.branch)))
    .child(read("status-agents", t.ansi11, counts.agents).child(text(counts.agents)))
    .when(Boolean(counts.needs), (el) => el.child(read("status-needs", t.blocked, counts.needs)
      .child(mark(t, "blocked", "status").role("image").accessibility_label("blocked"))
      .child(text(counts.needs))))
    .when(cuts.hint !== "gone", (el) => el.child(text(cuts.hint === "key" ? hint.short : hint.text).id("status-palette").h(26).flex().flex_none().items_center().ml_auto()
      .text_color(t.accent).cursor_pointer()
      .hover((s) => s.text_color(t.foreground).underline().text_decoration_2())
      .role("button").accessibility_label(hint.name)
      // The bar's own click must not focus the pane after the palette opens.
      .on_click((_e, cx) => {
        cx.stop_propagation();
        giveBackFocus();
        run("app.palette");
      })));
}
