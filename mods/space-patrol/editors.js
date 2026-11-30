// The editor menu's choices, as plain functions with no Herdr calls.

export const BUILTINS = [
  { id: "vscode", name: "VS Code", bundle: "com.microsoft.VSCode" },
  { id: "clion", name: "CLion", bundle: "com.jetbrains.CLion" },
  { id: "qtcreator", name: "Qt Creator", bundle: "org.qt-project.qtcreator" },
  { id: "xcode", name: "Xcode", bundle: "com.apple.dt.Xcode" },
];

// An id that names no editor counts as VS Code.
export const editorOf = (id) => BUILTINS.find((e) => e.id === id) ?? BUILTINS[0];

// Asks Launch Services where each app is, with no Spotlight and no launch: one line per bundle ID,
// "<id>\t<path>", the path empty when the app is not installed.
export const INSTALLED_SCRIPT = `ObjC.import('AppKit'); [${BUILTINS.map((e) => `'${e.bundle}'`).join(",")}].map(function(id){var u=$.NSWorkspace.sharedWorkspace.URLForApplicationWithBundleIdentifier(id); return id+'\\t'+(u.isNil()?'':u.path.js);}).join('\\n')`;

// The ids of the installed editors, from the script's exec result (null when it rejected).
export function installedIds(result) {
  if (!result || result.code !== 0) return new Set();
  const found = new Set(result.stdout.split("\n").map((line) => line.split("\t"))
    .filter(([, path]) => path?.trim()).map(([bundle]) => bundle.trim()));
  return new Set(BUILTINS.filter((e) => found.has(e.bundle)).map((e) => e.id));
}

export const baseName = (folder) => String(folder ?? "").replace(/\/+$/, "").split("/").pop() || folder;

const stem = (name) => name.replace(/\.[^.]*$/, "");
const byName = (a, b) => a.toLowerCase().localeCompare(b.toLowerCase());

// The project file each editor gets, from the names in the folder's top level:
// { xcode, clion, qtcreator }, each a name or null.
export function projectFiles(folder, names) {
  const base = baseName(folder).toLowerCase();
  const pick = (ext) => {
    const list = names.filter((n) => n.endsWith(ext) && n.length > ext.length).sort(byName);
    return list.find((n) => stem(n).toLowerCase() === base) ?? list[0] ?? null;
  };
  const cmake = names.includes("CMakeLists.txt") ? "CMakeLists.txt" : null;
  return { xcode: pick(".xcworkspace") ?? pick(".xcodeproj"), clion: cmake, qtcreator: cmake ?? pick(".pro") };
}

// The menu's rows, best match first: the project matches, the default editor, then VS Code.
// Each installed editor shows once: { id, name, bundle, file, path }, `file` null when it gets the folder.
export function menuRows(folder, installed, files, defaultId) {
  const order = ["xcode", "clion", "qtcreator"].filter((id) => files[id]);
  order.push(editorOf(defaultId).id, "vscode");
  const dir = String(folder).replace(/\/+$/, "") || "/";
  return [...new Set(order)].filter((id) => installed.has(id)).map((id) => {
    const file = files[id] ?? null;
    return { ...editorOf(id), file, path: file ? `${dir === "/" ? "" : dir}/${file}` : folder };
  });
}
