import { focused } from "herdr";

// The pane or terminal that has the focus, as `pane.focus` takes it.
export function focusTarget() {
  const f = focused();
  if (f?.pane) return { pane: f.pane };
  return f?.terminal ? { terminal: f.terminal } : null;
}
