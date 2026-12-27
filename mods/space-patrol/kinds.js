// What kind of pane or agent this is, for the readers and the views.

// Vibe's: by the program table, or by the status it reports.
// Herdr keeps the app name on a pane after Vibe exits, but drops the status.
export const isVibe = (p) => p?.program?.key === "vibe" || (p?.app === "vibe" && Boolean(p.status));
// An agent's: a Vibe pane counts, whatever the program table says of it.
export const isAgent = (p) => Boolean(p?.program?.agent) || isVibe(p);
