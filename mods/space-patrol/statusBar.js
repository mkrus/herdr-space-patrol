// The LCARS status bar, in place of Herdr's `workspace-status` mod and with its items.

import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { spaces, agents, run, window, keys } from "herdr";
import { LIVE } from "./agents.js";
import { icon, mark } from "./ui.js";
import { label } from "./lcars.js";
import { paletteHint, agentCounts } from "./status.js";

export function statusView(_view, t) {
  const demo = LIVE.demo;
  const space = (demo ? demo.spaces() : spaces()).find((s) => s.active);
  const counts = agentCounts(demo ? demo.agents() : agents());
  const hint = paletteHint(keys(), window()?.platform === "macos");

  const item = (color) => h_flex().h(26).gap(5).flex_none().items_center().text_color(color);
  const text = (value) => label(value, 18).line_height(1.2).whitespace_nowrap();
  const read = (id, color, name) => item(color).id(id).role("label").accessibility_label(name);
  const named = (id, art, color, what, name) => read(id, color, `${what}: ${name}`).tooltip(name)
    .child(icon(art, 14).text_color(color))
    .child(text(name));

  return h_flex().size_full().overflow_hidden().px(14).gap(18).items_center().bg(t.background)
    .child(named("status-machine", space?.machine ? "server" : "monitor", t.ansi4, "Machine", space?.machine ?? "This computer"))
    .when(Boolean(space?.branch), (el) => el.child(named("status-branch", "branch", t.ansi5, "Branch", space.branch)))
    .child(read("status-agents", t.ansi11, counts.agents).child(text(counts.agents)))
    .when(Boolean(counts.needs), (el) => el.child(read("status-needs", t.blocked, counts.needs)
      .child(mark(t, "blocked", "status").role("image").accessibility_label("blocked"))
      .child(text(counts.needs))))
    .child(text(hint.text).id("status-palette").h(26).flex().flex_none().items_center().ml_auto()
      .text_color(t.accent).cursor_pointer()
      .hover((s) => s.text_color(t.foreground).underline().text_decoration_2())
      .role("button").accessibility_label(hint.name)
      .on_click(() => run("app.palette")));
}
