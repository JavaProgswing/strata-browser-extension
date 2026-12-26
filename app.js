import { AREAS, OTHER, hostOf, siteKey, siteName, sameKey } from "./lib/classify.js";
import { LEVELS, defaults, shelves, plan, count, moving, duplicates, ownNames } from "./lib/shelves.js";
import { collect, apply, undo, undoInfo } from "./lib/browser.js";

const STEPS = ["Choose", "Arrange", "Sort"];
const SHOWN = 6;
const ICON = {
  tab: ["Open tab", "M3.5 3h9A1.5 1.5 0 0 1 14 4.5v7a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.5v-7A1.5 1.5 0 0 1 3.5 3zM2 6.3h12"],
  reading: ["Reading list", "M3 4h10M3 8h10M3 12h6"],
  bookmark: ["Bookmark", "M4.5 2.5h7v11L8 10.8l-3.5 2.7z"],
  folder: ["", "M2 12V4.5a1 1 0 0 1 1-1h3.2l1.5 1.8H13a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"],
};

let found = { tabs: [], groups: [], bookmarks: [], reading: [], readingSupported: true };
let sort = defaults();
let opts = {
  useTabs: true, useBookmarks: true, useReading: true, filed: false, keepGroups: {},
  tabs: "group", bookmarks: true, reading: false, closeDuplicates: true, removeDuplicates: false, looseSingles: true, collapse: false, emptyFolders: true,
};
let step = 0, picked = new Set(), full = new Set(), search = "", result = null, busy = false, renaming = null;

const $ = (id) => document.getElementById(id);
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "checked" || k === "value" || k === "disabled") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat(3).filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}
function icon(name) {
  const [label, d] = ICON[name], ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg"), path = document.createElementNS(ns, "path");
  svg.setAttribute("viewBox", "0 0 16 16"); path.setAttribute("d", d);
  if (label) { const t = document.createElementNS(ns, "title"); t.textContent = label; svg.append(t); svg.setAttribute("role", "img"); } else svg.setAttribute("aria-hidden", "true");
  svg.append(path);
  return svg;
}
const face = (url) => h("img", { src: chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent(url)}&size=32`), alt: "", loading: "lazy" });
const n = (x, one, many = one + "s") => `${x} ${x === 1 ? one : many}`;
const save = () => chrome.storage.local.set({ sort, opts });

/** Open groups that Strata did not make, one entry per name. */
function oldGroups() {
  const own = ownNames(sort), out = new Map();
  for (const g of found.groups) if (!own.has(g.name)) out.set(g.name, { name: g.name, color: g.color, count: found.tabs.filter((t) => t.group === g.name).length });
  return [...out.values()];
}
function items() {
  const old = new Set(oldGroups().map((g) => g.name));
  return [
    ...(opts.useTabs ? found.tabs.filter((t) => !(old.has(t.group) && opts.keepGroups[t.group])).map((t) => ({ ...t, oldGroup: old.has(t.group) })) : []),
    ...(opts.useReading ? found.reading : []),
    ...(opts.useBookmarks ? found.bookmarks.filter((b) => opts.filed || !b.filed) : []),
  ];
}
const options = () => ({ ...opts, tabs: opts.useTabs ? opts.tabs : "leave", bookmarks: opts.useBookmarks && opts.bookmarks, reading: opts.useReading && opts.reading, emptyFolders: opts.filed && opts.emptyFolders });

function toast(text, action, run) {
  clearTimeout(toast.timer);
  $("toast").replaceChildren(text, ...(action ? [h("button", { onclick: () => { $("toast").replaceChildren(); run(); } }, action)] : []));
  toast.timer = setTimeout(() => $("toast").replaceChildren(), action ? 9000 : 4000);
}
const chip = (s, number) => h("span", { class: "chip", "data-color": s.color }, s.name, number && h("i", {}, String(number)));
const flip = (key) => (e) => { opts[key] = e.target.checked; save(); draw(); };
const toggle = (key, id = key) => h("input", { type: "checkbox", role: "switch", class: "switch", id, checked: !!opts[key], onchange: flip(key) });

// ---- step 1: choose -------------------------------------------------------
function source(key, title, note, list) {
  const none = !list.length, faces = [...new Map(list.map((i) => [siteKey(hostOf(i.url)), i])).values()].slice(0, 9);
  return h("label", { class: "source" },
    h("span", { class: "big" }, String(list.length)), h("b", {}, title), note && h("small", {}, note),
    faces.length > 0 && h("span", { class: "icons" }, faces.map((i) => face(i.url))),
    h("input", { type: "checkbox", role: "switch", class: "switch", id: key, "aria-label": title, checked: opts[key] && !none, disabled: none, onchange: flip(key) }));
}
function viewChoose() {
  const loose = found.bookmarks.filter((b) => !b.filed), filed = found.bookmarks.length - loose.length;
  const windows = new Set(found.tabs.map((t) => t.windowId)).size, old = oldGroups();
  return [
    h("h1", {}, "What should be sorted?"),
    h("p", { class: "lead" }, "Nothing changes until the last step, and you can undo it."),
    h("div", { class: "sources" },
      source("useTabs", "Open tabs", windows > 1 ? `In ${windows} windows. Tabs stay in their window.` : "Pinned tabs are left alone.", found.tabs),
      source("useBookmarks", "Bookmarks", opts.filed ? "Including those in folders." : "Those not in a folder yet.", opts.filed ? found.bookmarks : loose),
      source("useReading", "Reading list", found.readingSupported ? "" : "This browser does not share it with extensions.", found.reading)),
    filed > 0 && opts.useBookmarks && h("div", { class: "rows", style: "margin-top:14px" }, h("label", { class: "row" },
      h("span", { class: "fill" }, h("b", {}, `Also sort ${n(filed, "bookmark")} already in folders`), h("small", {}, "Folders this leaves empty are removed, unless you turn that off in the last step.")), toggle("filed"))),
    opts.useTabs && h("section", { class: "old" },
      h("h2", {}, "Old tab groups"),
      h("p", {}, old.length ? "Highlighted groups are taken apart and their tabs sorted again. Click one to keep it as it is." : "None are open."
        , " Closed groups are hidden from extensions: click one on the bookmarks bar to open it, and it appears here."),
      h("div", { class: "chips" }, old.map((g) => h("button", { class: "chip", "data-color": g.color, id: "old-" + g.name, "aria-pressed": String(!opts.keepGroups[g.name]), onclick: () => { if (opts.keepGroups[g.name]) delete opts.keepGroups[g.name]; else opts.keepGroups[g.name] = true; save(); draw(); } },
        g.name, h("i", {}, opts.keepGroups[g.name] ? "kept" : String(g.count)))))),
  ];
}

// ---- step 2: arrange ------------------------------------------------------
function targets() {
  // Every topic can be a target, also those without a page yet.
  const list = [];
  for (const a of [...AREAS, ...sort.custom.map((c) => ({ ...c, cats: [] }))]) {
    const name = sort.names[a.id] || a.name;
    if (!a.cats.length) list.push([a.id, name]);
    for (const c of a.cats) list.push([`${a.id}/${c.id}`, `${name}: ${sort.names[`${a.id}/${c.id}`] || c.name}`]);
  }
  return list;
}
function move(keys, path) {
  const moved = items().filter((i) => keys.has(i.key));
  if (!moved.length) return;
  for (const i of moved) { sort.placed[sameKey(i.url)] = path; delete sort.skip[sameKey(i.url)]; }
  picked.clear(); save(); draw();
  const label = targets().find(([p]) => p === path)?.[1] || sort.names[path] || AREAS.find((a) => a.id === path)?.name;
  const sites = new Set(moved.map((i) => siteKey(hostOf(i.url))));
  if (sites.size !== 1) return toast(`Moved ${n(moved.length, "page")} to ${label}.`);
  const [site] = sites;
  toast(`Moved to ${label}.`, `Always put ${siteName(site)} there`, () => {
    sort.rules[site] = path;
    for (const i of items()) if (siteKey(hostOf(i.url)) === site) delete sort.placed[sameKey(i.url)];
    save(); draw(); toast(`${siteName(site)} now goes to ${label}.`);
  });
}
async function newGroup(keys) {
  const box = $("ask"); $("name").value = ""; box.returnValue = ""; box.showModal();
  await new Promise((done) => box.addEventListener("close", done, { once: true }));
  const name = $("name").value.trim();
  if (box.returnValue !== "ok" || !name) return draw();
  const colors = ["purple", "orange", "red", "cyan", "blue"];
  const c = { id: "own-" + Date.now().toString(36), name, color: colors[sort.custom.length % colors.length] };
  sort.custom.push(c);
  move(keys, c.id);
}
function rename(s, value) {
  renaming = null;
  const name = value.trim().slice(0, 40);
  if (name && name !== s.name) {
    const own = sort.custom.find((c) => c.id === s.id);
    if (own) own.name = name; else sort.names[s.id] = name;
    save();
  }
  draw();
}
const setSplit = (id, value) => () => { sort.split[id] = value; save(); draw(); };
function dropZone(el, path) {
  if (!path) return el;
  el.addEventListener("dragover", (e) => { e.preventDefault(); e.stopPropagation(); document.querySelectorAll(".over").forEach((x) => x !== el && x.classList.remove("over")); el.classList.add("over"); });
  el.addEventListener("dragleave", (e) => { if (!el.contains(e.relatedTarget)) el.classList.remove("over"); });
  el.addEventListener("drop", (e) => { e.preventDefault(); e.stopPropagation(); el.classList.remove("over"); let keys = []; try { keys = JSON.parse(e.dataTransfer.getData("text/plain")); } catch { /* dropped from elsewhere */ } if (Array.isArray(keys)) move(new Set(keys), path); });
  return el;
}
function row(i) {
  return h("li", {
    class: "item", draggable: "true", "data-on": picked.has(i.key), title: `${i.title}\n${i.url}`,
    ondragstart: (e) => { e.dataTransfer.setData("text/plain", JSON.stringify(picked.has(i.key) ? [...picked] : [i.key])); e.dataTransfer.effectAllowed = "move"; },
    onclick: (e) => { if (e.target.tagName !== "INPUT") pick(i.key); },
  },
  h("span", { class: "face" }, face(i.url), h("input", { type: "checkbox", id: "pick-" + i.key, checked: picked.has(i.key), "aria-label": i.title, onchange: () => pick(i.key) })),
  h("span", { class: "t" }, i.title), icon(i.source));
}
function card(s, query, whole, splittable) {
  const list = query ? s.items.filter((i) => (i.title + " " + i.url).toLowerCase().includes(query)) : s.items;
  if (!list.length) return null;
  const limit = whole ? SHOWN * 3 : SHOWN, shown = full.has(s.id) || query || list.length <= limit + 1 ? list : list.slice(0, limit), other = s.area === OTHER;
  return dropZone(h("section", { class: "card" + (whole ? " wide" : ""), "data-id": s.id, "aria-label": s.name },
    !whole && h("header", {},
      renaming === s.id
        ? h("input", { class: "edit", value: s.name, "aria-label": "Group name", id: "rename", onblur: (e) => rename(s, e.target.value), onkeydown: (e) => { if (e.key === "Enter") e.target.blur(); if (e.key === "Escape") { e.target.value = s.name; e.target.blur(); } } })
        : [h("button", { class: "rename", title: "Rename", disabled: other, onclick: () => { renaming = s.id; draw("rename"); $("rename")?.select(); } }, s.name), h("span", { class: "n" }, String(s.items.length))],
      splittable && h("button", { class: "small", onclick: setSplit(s.id, true) }, "Split by site"),
      s.folders.length === 3 && h("button", { class: "small", onclick: setSplit(s.parent, false) }, "Join")),
    h("ul", {}, shown.map(row)),
    shown.length < list.length && h("button", { class: "small more", onclick: () => { full.add(s.id); draw(); } }, `Show ${list.length - shown.length} more`)), other ? null : s.path);
}
function pick(key) { if (!picked.delete(key)) picked.add(key); draw(); }
function board() {
  const list = items(), view = shelves(list, sort), query = search.trim().toLowerCase(), layers = new Map();
  for (const s of view) layers.set(s.area, [...(layers.get(s.area) || []), s]);
  // Offer Split only where it would change something.
  const splits = (id) => shelves(list, { ...sort, split: { ...sort.split, [id]: true } }).length > view.length;
  const out = [...layers.values()].map((set) => {
    const [first] = set, whole = set.length === 1 && first.id === first.area, area = AREAS.find((a) => a.id === first.area);
    const cards = set.map((s) => card(s, query, whole, !whole && s.canSplit && splits(s.id))).filter(Boolean);
    if (!cards.length) return null;
    const layer = h("section", { class: "layer", "data-color": first.color },
      h("header", {}, h("h2", {}, first.folders[0]), h("span", { class: "n" }, String(set.reduce((t, s) => t + s.items.length, 0))),
        area && (whole ? splits(area.id) && h("button", { class: "small", onclick: setSplit(area.id, true) }, "Split into topics") : h("button", { class: "small", onclick: setSplit(area.id, false) }, "Make one group"))),
      whole ? cards : h("div", { class: "cards" }, cards));
    return layer;
  }).filter(Boolean);
  return h("div", { id: "board" }, out.length ? out : h("p", { class: "empty" }, query ? "No page matches." : "Nothing to sort yet. Go back and choose a source."));
}
function viewArrange() {
  const skipped = items().filter((i) => sort.skip[sameKey(i.url)]).length;
  const own = Object.keys(sort.placed).length + Object.keys(sort.rules).length + Object.keys(sort.names).length + sort.custom.length + skipped;
  return [
    h("div", { class: "tools" },
      h("div", { class: "seg", role: "radiogroup", "aria-label": "How fine the groups are" }, LEVELS.map((l) => h("button", { role: "radio", id: "level" + l.id, "aria-checked": String(sort.level === l.id), onclick: () => { sort.level = l.id; sort.split = {}; save(); draw(); } }, l.name))),
      h("span", { class: "hint" }, `${n(shelves(items(), sort).filter((s) => s.area !== OTHER).length, "group")}. Drag pages to move them, or click to select several.`),
      skipped > 0 && h("button", { class: "small", onclick: () => { sort.skip = {}; save(); draw(); } }, `Bring back ${n(skipped, "left-out page")}`),
      own > 0 && h("button", { class: "small", onclick: () => { const before = sort; sort = { ...defaults(), level: sort.level }; save(); draw(); toast("Your moves, names and rules are cleared.", "Undo", () => { sort = before; save(); draw(); }); } }, "Reset my changes"),
      h("input", { type: "search", id: "search", placeholder: "Find a page", "aria-label": "Find a page", value: search, oninput: (e) => { search = e.target.value; $("board").replaceWith(board()); } })),
    board(),
  ];
}
function drawPick() {
  $("pick").replaceChildren(...(step === 1 && picked.size ? [n(picked.size, "page"),
    h("select", { "aria-label": "Move to", onchange: (e) => (e.target.value === "new" ? newGroup(new Set(picked)) : move(new Set(picked), e.target.value)) },
      h("option", { value: "" }, "Move to\u2026"), h("option", { value: "new" }, "New group\u2026"), targets().map(([p, name]) => h("option", { value: p }, name))),
    h("button", { onclick: () => { for (const i of items()) if (picked.has(i.key)) sort.skip[sameKey(i.url)] = true; picked.clear(); save(); draw(); } }, "Leave out"),
    h("button", { onclick: () => { picked.clear(); draw(); } }, "Clear")] : []));
}

// ---- step 3: sort ---------------------------------------------------------
const line = (key, title, note, sub = true) => h("label", { class: "row" + (sub ? " sub" : "") }, h("span", { class: "fill" }, h("b", {}, title), note && h("small", {}, note)), toggle(key));
function tree(set) {
  const seen = new Set(), rows = [];
  for (const s of set) s.folders.forEach((name, d) => {
    const key = s.folders.slice(0, d + 1).join("/"), last = d === s.folders.length - 1;
    if (!seen.has(key)) rows.push(h("li", { style: `--d:${d}`, "data-color": s.color }, icon("folder"), name, last && h("i", {}, String(s.items.length))));
    seen.add(key);
  });
  return h("ul", { class: "tree" }, rows);
}
function viewSort() {
  if (result) return viewDone();
  const list = items(), p = plan(list, sort, options()), extra = duplicates(list);
  const has = (s) => list.some((i) => i.source === s), dup = (s) => extra.filter((i) => i.source === s).length;
  const part = (title, set, draws) => set.length > 0 && [h("h2", {}, title), draws(set)];
  const strip = (set) => h("div", { class: "strip" }, set.map((s) => chip(s, s.items.length)));
  return [
    h("h1", {}, "Ready to sort"),
    h("p", { class: "lead" }, "Pages under \u201cNot sorted\u201d get no group or folder."),
    h("div", { class: "review" },
      h("div", { class: "rows" },
        has("tab") && h("label", { class: "row" }, h("span", { class: "fill" }, h("b", {}, "Tabs")),
          h("select", { id: "tabs", "aria-label": "Tabs", onchange: (e) => { opts.tabs = e.target.value; save(); draw(); } },
            [["group", "Put into groups"], ["save", "Bookmark and close"], ["leave", "Leave as they are"]].map(([v, t]) => h("option", { value: v, selected: opts.tabs === v }, t)))),
        has("tab") && opts.tabs === "group" && line("looseSingles", "Leave single tabs ungrouped"),
        has("tab") && opts.tabs === "group" && line("collapse", "Collapse groups"),
        dup("tab") > 0 && line("closeDuplicates", `Close ${n(dup("tab"), "duplicate tab")}`),
        has("bookmark") && line("bookmarks", "Put bookmarks into folders", "Bookmarks bar items stay on the bar.", false),
        has("bookmark") && opts.filed && opts.bookmarks && line("emptyFolders", "Remove folders left empty"),
        dup("bookmark") > 0 && line("removeDuplicates", `Remove ${n(dup("bookmark"), "duplicate bookmark")}`),
        has("reading") && line("reading", "Turn reading list into bookmarks", "Saved pages leave the reading list.", false)),
      h("div", { class: "out" },
        part("Your tab strip", p.groups, strip), p.ungroup.length > 0 && h("p", { class: "lead", style: "margin:10px 0 0" }, `${n(p.ungroup.length, "tab")} from old groups will stand alone.`),
        part("Tabs to bookmark and close", p.saveTabs, tree), part("Bookmark folders", p.folders, tree), part("From the reading list", p.reading, tree))),
  ];
}
function viewDone() {
  const d = result.done, lines = [
    d.groups && `${n(d.tabs, "tab")} in ${n(d.groups, "group")}`, d.saved && `${n(d.saved, "tab")} bookmarked and closed`, d.closed && `${n(d.closed, "duplicate tab")} closed`,
    d.bookmarks && `${n(d.bookmarks, "bookmark")} put into folders`, d.removed && `${n(d.removed, "duplicate bookmark")} removed`, d.emptied && `${n(d.emptied, "empty folder")} removed`, d.reading && `${n(d.reading, "reading list page")} bookmarked`,
  ].filter(Boolean);
  return [h("div", { class: "done" },
    h("h1", {}, lines.length || d.ungrouped ? "Sorted" : "Nothing needed changing"),
    h("p", { class: "lead" }, lines.length ? lines.join(", ") + "." : "Everything was already in place."),
    result.groups.length > 0 && h("div", { class: "strip" }, result.groups.map((s) => chip(s, s.items.length))),
    result.failed.length > 0 && h("div", { class: "fail" }, h("p", {}, `${n(result.failed.length, "change")} did not work:`), h("ul", {}, result.failed.slice(0, 8).map((f) => h("li", {}, f)))))];
}
const work = (p) => moving(p.groups) + p.ungroup.length + count(p.saveTabs) + count(p.folders) + count(p.reading) + p.drop.length;
async function run() {
  busy = true; draw();
  try {
    // Tabs may have been opened or closed while arranging.
    found = await collect();
    const p = plan(items(), sort, options());
    result = { ...(await apply(p, options())), groups: p.groups };
  } catch (e) { toast("Stopped: " + e.message + ". Use Undo to go back."); }
  busy = false; found = await collect(); draw();
}
async function goBack() {
  busy = true; draw();
  const { failed } = await undo();
  busy = false; result = null; found = await collect(); step = 0; await draw();
  toast(failed.length ? `Undone, except ${n(failed.length, "change")}.` : "Everything is back where it was.");
}

// ---- frame ----------------------------------------------------------------
async function draw(focus) {
  const y = scrollY, active = document.activeElement?.id, canUndo = !busy && !!(await undoInfo()), any = items().length > 0;
  $("steps").replaceChildren(...STEPS.map((s, i) => h("li", {}, h("button", { "aria-current": i === step ? "step" : undefined, disabled: busy || (i > 0 && !any), onclick: () => go(i) }, s))));
  $("main").className = step === 0 ? "narrow" : "";
  $("main").replaceChildren(...[viewChoose, viewArrange, viewSort][step]().flat(3).filter(Boolean));
  const todo = step === 2 && !result ? work(plan(items(), sort, options())) : 0;
  $("actions").replaceChildren(...[
    canUndo && step !== 1 && h("button", { class: "plain", id: "undo", onclick: goBack }, "Undo last sort"),
    step < 2 ? h("button", { class: "primary", id: "next", disabled: !any, onclick: () => go(step + 1) }, "Continue")
      : result ? h("button", { class: "primary", id: "again", onclick: () => go(0) }, "Sort again")
        : h("button", { class: "primary", id: "apply", disabled: busy || !todo, onclick: run }, busy ? "Sorting\u2026" : todo ? `Sort ${n(todo, "page")}` : "Nothing to change"),
  ].filter(Boolean));
  drawPick();
  const target = focus || active;
  if (target && $(target) && document.activeElement !== $(target)) $(target).focus({ preventScroll: true });
  scrollTo(0, y);
}
async function go(i) { $("toast").replaceChildren(); step = i; result = null; picked.clear(); search = ""; await draw(); scrollTo(0, 0); $("main").focus({ preventScroll: true }); }

$("cancel").addEventListener("click", () => $("ask").close());
const stored = await chrome.storage.local.get(["sort", "opts"]);
sort = { ...sort, ...stored.sort }; opts = { ...opts, ...stored.opts };
found = await collect();
draw();
// While choosing, follow the browser: a group opened from the bookmarks bar shows up at once.
let waiting;
const refresh = () => { clearTimeout(waiting); waiting = setTimeout(async () => { if (!busy && !result && step === 0) { found = await collect(); draw(); } }, 250); };
for (const e of [chrome.tabGroups.onCreated, chrome.tabGroups.onRemoved, chrome.tabGroups.onUpdated, chrome.tabs.onUpdated, chrome.tabs.onRemoved]) e.addListener(refresh);
addEventListener("focus", refresh);
