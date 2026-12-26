// Everything that reads from or changes the browser, plus undo.
import { count, moving } from "./shelves.js";

const web = (url) => /^https?:/.test(url || "");

export async function collect() {
  const own = chrome.runtime.getURL("");
  // Only groups that are open now: browsers do not show closed saved groups to extensions.
  const groups = (await chrome.tabGroups.query({})).map((g) => ({ id: g.id, name: g.title || "Unnamed", color: g.color, windowId: g.windowId }));
  const names = new Map(groups.map((g) => [g.id, g.name]));
  const tabs = (await chrome.tabs.query({ windowType: "normal" }))
    .filter((t) => !t.incognito && !(t.url || "").startsWith(own) && web(t.url || t.pendingUrl))
    .map((t) => ({ key: "t" + t.id, source: "tab", id: t.id, url: t.url || t.pendingUrl, title: t.title || t.url, windowId: t.windowId, active: t.active, pinned: t.pinned, group: names.get(t.groupId) }));

  const bookmarks = [];
  const walk = (node, root, depth) => {
    for (const c of node.children || []) {
      if (c.url) { if (web(c.url)) bookmarks.push({ key: "b" + c.id, source: "bookmark", id: c.id, url: c.url, title: c.title || c.url, root, parentId: node.id, filed: depth > 0 }); }
      else walk(c, root, depth + 1);
    }
  };
  for (const root of (await chrome.bookmarks.getTree())[0].children) if (!root.unmodifiable) walk(root, root.id, 0);

  let reading = [], readingSupported = !!chrome.readingList;
  if (readingSupported) {
    try {
      reading = (await chrome.readingList.query({})).filter((r) => web(r.url))
        .map((r, i) => ({ key: "r" + i, source: "reading", url: r.url, title: r.title || r.url, read: r.hasBeenRead }));
    } catch { readingSupported = false; }
  }
  return { tabs, groups, bookmarks, reading, readingSupported };
}

async function snapshotTabs() {
  const groups = new Map((await chrome.tabGroups.query({})).map((g) => [g.id, { title: g.title, color: g.color, collapsed: g.collapsed }]));
  return (await chrome.tabs.query({ windowType: "normal" })).filter((t) => !t.incognito)
    .map((t) => ({ id: t.id, url: t.url, index: t.index, windowId: t.windowId, group: t.groupId, look: groups.get(t.groupId), pinned: t.pinned }));
}

/** Applies a plan. The undo record is saved before each kind of change, so a crash midway is still reversible. */
export async function apply(plan, opts) {
  const undo = { at: Date.now(), tabs: await snapshotTabs(), closed: [], marks: [], created: [], folders: [], reading: [] };
  const keep = () => chrome.storage.local.set({ undo });
  const failed = [];
  const attempt = async (label, fn) => { try { return await fn(); } catch (e) { failed.push(`${label}: ${e.message}`); return null; } };
  await keep();

  const folderCache = new Map();
  async function folder(root, names) {
    let parent = root;
    for (const name of names) {
      const cacheKey = parent + "\n" + name;
      if (!folderCache.has(cacheKey)) {
        const found = (await chrome.bookmarks.getChildren(parent)).find((c) => !c.url && c.title === name);
        const made = found || await chrome.bookmarks.create({ parentId: parent, title: name });
        if (!found) { undo.folders.push(made.id); await keep(); }
        folderCache.set(cacheKey, made.id);
      }
      parent = folderCache.get(cacheKey);
    }
    return parent;
  }
  const other = async () => {
    const roots = (await chrome.bookmarks.getTree())[0].children;
    return (roots.find((r) => r.folderType === "other") || roots.find((r) => r.id === "2") || roots[1] || roots[0]).id;
  };

  // Bookmarks: into folders inside the place they already live in (bar stays bar).
  for (const s of plan.folders) for (const item of s.items) await attempt(item.title, async () => {
    const [now] = await chrome.bookmarks.get(item.id);
    const target = await folder(item.root, s.folders);
    if (now.parentId === target) return;
    undo.marks.push({ id: item.id, title: now.title, parentId: now.parentId, index: now.index });
    await keep();
    await chrome.bookmarks.move(item.id, { parentId: target });
  });
  for (const item of plan.drop.filter((i) => i.source === "bookmark")) await attempt(item.title, async () => {
    const [now] = await chrome.bookmarks.get(item.id);
    undo.marks.push({ parentId: now.parentId, index: now.index, title: now.title, url: now.url });
    await keep();
    await chrome.bookmarks.remove(item.id);
  });
  if (opts.emptyFolders) {
    const roots = new Set((await chrome.bookmarks.getTree())[0].children.map((r) => r.id));
    const left = [...plan.folders.flatMap((s) => s.items), ...plan.drop].filter((i) => i.source === "bookmark").map((i) => i.parentId);
    for (let id of new Set(left)) await attempt("folder", async () => {
      // Up the tree, as removing a folder can leave its parent empty too.
      while (id && !roots.has(id) && !undo.folders.includes(id)) {
        const [node] = await chrome.bookmarks.get(id).catch(() => []);
        if (!node || (await chrome.bookmarks.getChildren(id)).length) return;
        undo.marks.push({ folder: id, parentId: node.parentId, index: node.index, title: node.title });
        await keep();
        await chrome.bookmarks.remove(id);
        id = node.parentId;
      }
    });
  }
  for (const s of plan.reading) for (const item of s.items) await attempt(item.title, async () => {
    const made = await chrome.bookmarks.create({ parentId: await folder(await other(), s.folders), title: item.title, url: item.url });
    undo.created.push(made.id); undo.reading.push({ url: item.url, title: item.title, hasBeenRead: !!item.read });
    await keep();
    await chrome.readingList.removeEntry({ url: item.url });
  });

  // Tabs last: they are what the user watches.
  const close = async (item) => { undo.closed.push(item.id); await keep(); await chrome.tabs.remove(item.id); };
  for (const s of plan.saveTabs) for (const item of s.items) await attempt(item.title, async () => {
    const made = await chrome.bookmarks.create({ parentId: await folder(await other(), ["Saved tabs", ...s.folders]), title: item.title, url: item.url });
    undo.created.push(made.id);
    await close(item);
  });
  for (const item of plan.drop.filter((i) => i.source === "tab")) await attempt(item.title, () => close(item));
  if (plan.ungroup.length) await attempt("old groups", () => chrome.tabs.ungroup(plan.ungroup.map((i) => i.id)));
  for (const s of plan.groups) {
    const windows = Map.groupBy ? Map.groupBy(s.items, (i) => i.windowId) : group(s.items);
    for (const [windowId, items] of windows) {
      if (opts.looseSingles && items.length < 2) continue;
      await attempt(s.name, async () => {
        // Add to a group of that name if there is one, so sorting twice does not make two.
        const [same] = await chrome.tabGroups.query({ windowId, title: s.name });
        const id = await chrome.tabs.group({ tabIds: items.map((i) => i.id), ...(same ? { groupId: same.id } : { createProperties: { windowId } }) });
        await chrome.tabGroups.update(id, { title: s.name, color: s.color, collapsed: !!opts.collapse && !items.some((i) => i.active) });
        await chrome.tabGroups.move(id, { index: -1 });
      });
    }
  }
  await keep();
  return { failed, done: { groups: plan.groups.filter((s) => moving([s])).length, tabs: moving(plan.groups), saved: count(plan.saveTabs), bookmarks: undo.marks.filter((m) => m.id).length, reading: undo.reading.length, closed: plan.drop.filter((i) => i.source === "tab").length, removed: undo.marks.filter((m) => m.url).length, emptied: undo.marks.filter((m) => m.folder).length, ungrouped: plan.ungroup.length } };
}
function group(items) { const m = new Map(); for (const i of items) m.set(i.windowId, [...(m.get(i.windowId) || []), i]); return m; }

export async function undoInfo() { return (await chrome.storage.local.get("undo")).undo || null; }

export async function undo() {
  const u = await undoInfo();
  if (!u) return { failed: [] };
  const failed = [];
  const attempt = async (label, fn) => { try { await fn(); } catch (e) { failed.push(`${label}: ${e.message}`); } };

  for (const id of u.created) await attempt("bookmark", () => chrome.bookmarks.remove(id));
  // Each index was read at the moment of that change, so replaying backwards restores the exact order.
  const again = new Map(); // a restored folder has a new id
  for (const m of [...u.marks].reverse()) await attempt(m.title || "bookmark", async () => {
    const parentId = again.get(m.parentId) || m.parentId;
    if (m.id) await chrome.bookmarks.move(m.id, { parentId, index: m.index });
    else {
      const made = await chrome.bookmarks.create({ parentId, index: m.index, title: m.title, url: m.url });
      if (m.folder) again.set(m.folder, made.id);
    }
  });
  for (const id of [...u.folders].reverse()) await attempt("folder", async () => {
    if (!(await chrome.bookmarks.getChildren(id)).length) await chrome.bookmarks.remove(id);
  });
  for (const r of u.reading) await attempt(r.title, () => chrome.readingList.addEntry(r));

  const live = new Set((await chrome.tabs.query({})).map((t) => t.id));
  const ids = new Map();
  for (const t of u.tabs) {
    if (live.has(t.id)) ids.set(t.id, t.id);
    else if (u.closed.includes(t.id) && web(t.url)) await attempt(t.url, async () => {
      const made = await chrome.tabs.create({ url: t.url, active: false, windowId: t.windowId }).catch(() => chrome.tabs.create({ url: t.url, active: false }));
      ids.set(t.id, made.id);
    });
  }
  const present = u.tabs.filter((t) => ids.has(t.id));
  const loose = present.filter((t) => !t.pinned).map((t) => ids.get(t.id));
  if (loose.length) await attempt("tabs", () => chrome.tabs.ungroup(loose));
  for (const t of [...present].sort((a, b) => a.index - b.index)) await attempt("tab", () => chrome.tabs.move(ids.get(t.id), { windowId: t.windowId, index: t.index }));
  const groups = new Map();
  for (const t of present) if (t.look) groups.set(t.group, [...(groups.get(t.group) || []), t]);
  for (const list of groups.values()) await attempt("group", async () => {
    const id = await chrome.tabs.group({ tabIds: list.map((t) => ids.get(t.id)), createProperties: { windowId: list[0].windowId } });
    await chrome.tabGroups.update(id, list[0].look);
  });
  await chrome.storage.local.remove("undo");
  return { failed };
}
