import { AREAS, OTHER, classify, hostOf, siteKey, siteName, sameKey } from "./classify.js";

export const LEVELS = [
  { id: 1, name: "Minimal", hint: "A few broad groups" },
  { id: 2, name: "Balanced", hint: "One group per topic" },
  { id: 3, name: "Detailed", hint: "Topics split again by site" },
];

export const defaults = () => ({
  level: 2,
  split: {},      // shelf id -> true/false, overrides the level for that shelf
  names: {},      // shelf id -> name chosen by the user
  custom: [],     // { id, name, color }
  rules: {},      // site -> "area/cat", learned with "Always"
  placed: {},     // page key -> "area/cat", single moves
  skip: {},       // page key -> true, left out of the sort
});

const allAreas = (s) => [...AREAS, ...s.custom.map((c) => ({ ...c, cats: [] })), { id: OTHER, name: "Not sorted", color: "grey", cats: [] }];

export function pathOf(item, s) {
  const placed = s.placed[sameKey(item.url)];
  const [area, cat] = placed ? placed.split("/") : classify(item, s.rules);
  // A shelf the user deleted since then falls back to the automatic place.
  if (!allAreas(s).some((a) => a.id === area)) return classify(item, {});
  return [area, cat || ""];
}

/** Items in, shelves out. A shelf is what the user sees and what becomes a group or folder. */
export function shelves(items, s) {
  const areas = allAreas(s);
  const placed = items.filter((i) => !s.skip[sameKey(i.url)]).map((item) => ({ item, path: pathOf(item, s) }));
  const perSite = new Map();
  for (const { item, path } of placed) {
    const k = path.join("/") + "/" + siteKey(hostOf(item.url));
    perSite.set(k, (perSite.get(k) || 0) + 1);
  }
  const open = (id, depth) => s.split[id] ?? s.level > depth;
  const out = new Map();
  for (const { item, path: [areaId, catId] } of placed) {
    const area = areas.find((a) => a.id === areaId);
    const cat = area.cats.find((c) => c.id === catId);
    const areaName = s.names[area.id] || area.name;
    let shelf = { id: area.id, name: areaName, folders: [areaName], canSplit: area.cats.length > 0, order: areas.indexOf(area) * 1e4 };
    if (area.cats.length && open(area.id, 1)) {
      const id = cat ? `${area.id}/${cat.id}` : `${area.id}/`;
      const name = s.names[id] || cat?.name || `${areaName}, general`;
      const site = siteKey(hostOf(item.url)), key = `${area.id}/${catId}/${site}`;
      shelf = { id, name, folders: [areaName, name], parent: area.id, canSplit: !!cat, order: shelf.order + (cat ? area.cats.indexOf(cat) + 1 : 99) * 100 };
      // A site with one page stays with its topic instead of getting its own shelf.
      if (cat && open(id, 2) && perSite.get(key) > 1) {
        const siteLabel = s.names[key] || siteName(site);
        shelf = { id: key, name: siteLabel, folders: [areaName, name, siteLabel], parent: id, canSplit: false, order: shelf.order + 1 };
      }
    }
    if (!out.has(shelf.id)) out.set(shelf.id, { ...shelf, color: area.color, area: area.id, path: catId ? `${area.id}/${catId}` : area.id, items: [] });
    out.get(shelf.id).items.push(item);
  }
  return [...out.values()].sort((a, b) => a.order - b.order || b.items.length - a.items.length || a.name.localeCompare(b.name));
}

/** Later copies of a page already seen in the same source. The active tab is always kept. */
export function duplicates(items) {
  const keep = new Map(), extra = [];
  for (const item of items) {
    const k = item.source + " " + sameKey(item.url), first = keep.get(k);
    if (!first) keep.set(k, item);
    else if ((item.active || item.pinned) && !(first.active || first.pinned)) { keep.set(k, item); extra.push(first); }
    else if (!item.pinned) extra.push(item);
  }
  return extra;
}

/** What Apply will do, in numbers and lists. Nothing here touches the browser. */
export function plan(items, s, opts) {
  const extra = duplicates(items);
  const drop = new Set([
    ...(opts.closeDuplicates ? extra.filter((i) => i.source === "tab") : []),
    ...(opts.removeDuplicates ? extra.filter((i) => i.source === "bookmark") : []),
  ]);
  const sorted = shelves(items.filter((i) => !drop.has(i)), s).filter((x) => x.area !== OTHER);
  const pick = (source) => sorted.map((x) => ({ ...x, items: x.items.filter((i) => i.source === source && !i.pinned) })).filter((x) => x.items.length);
  const tabs = pick("tab");
  const groups = opts.tabs === "group" ? tabs.filter((x) => !opts.looseSingles || x.items.length > 1) : [];
  // Without this, a tab that gets no new group would keep its old group alive.
  const grouped = new Set(groups.flatMap((x) => x.items));
  return {
    drop: [...drop],
    groups,
    ungroup: opts.tabs === "group" ? items.filter((i) => i.source === "tab" && i.oldGroup && !i.pinned && !drop.has(i) && !grouped.has(i)) : [],
    saveTabs: opts.tabs === "save" ? tabs : [],
    folders: opts.bookmarks ? pick("bookmark") : [],
    reading: opts.reading ? pick("reading") : [],
  };
}
/** Every group name Strata may give itself, to tell its own groups from older ones. */
export const ownNames = (s) => new Set([...AREAS.flatMap((a) => [a.name, `${a.name}, general`, ...a.cats.map((c) => c.name)]), ...Object.values(s.names), ...s.custom.map((c) => c.name)]);
/** Tabs that are not yet in the group they should be in. */
export const moving = (groups) => groups.reduce((n, x) => n + x.items.filter((i) => i.group !== x.name).length, 0);
export const count = (list) => list.reduce((n, x) => n + x.items.length, 0);
