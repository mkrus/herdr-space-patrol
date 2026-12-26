import { focused, nextCommand, run } from "herdr";

// The pane or terminal that has the focus, as `pane.focus` takes it.
export function focusTarget() {
  const f = focused();
  if (f?.pane) return { pane: f.pane };
  return f?.terminal ? { terminal: f.terminal } : null;
}

// Gives the keyboard to the pane that `args` names, if any.
export function focusPane(args) {
  if (args) run("pane.focus", args);
}

// A focusable copy of this mod can get "focus", as from pane.go on an arm:
// the keyboard goes back to the pane that `target` names.
export function returnFocus(cx, target) {
  cx.spawn(async () => {
    for (;;) {
      if (String(await nextCommand()).split(".").pop() !== "focus") continue;
      focusPane(target());
    }
  });
}
