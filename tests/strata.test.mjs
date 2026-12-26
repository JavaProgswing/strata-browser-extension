import test from "node:test";
import assert from "node:assert/strict";
import { classify, siteKey, siteName, sameKey } from "../lib/classify.js";
import { defaults, shelves, duplicates, plan } from "../lib/shelves.js";

let id = 0;
const item = (title, url, source = "tab", more = {}) => ({ key: "k" + ++id, id, title, url, source, windowId: 1, ...more });

test("pages land in the expected topic", () => {
  const cases = [
    ["Sorted GCD Pair Queries - LeetCode", "https://leetcode.com/problems/sorted-gcd-pair-queries/", "learn/practice"],
    ["Explain K-means Objective", "https://chatgpt.com/c/1", "learn/ai"],
    ["DS Learning Order: segment tree", "https://chatgpt.com/c/2", "learn/practice"],
    ["Trip ideas", "https://chatgpt.com/c/3", "work/chats"],
    ["The Essential Main Ideas of Neural Networks - YouTube", "https://www.youtube.com/watch?v=a", "learn/ai"],
    ["Frost Walker is officially dead now. - YouTube", "https://www.youtube.com/watch?v=b", "relax/video"],
    ["Watch Captain America - JioHotstar", "https://www.hotstar.com/in/movies/x", "relax/movies"],
    ["SRM", "https://webstor.srmist.edu.in/x", "learn/college"],
    ["U-Net for BraTS", "https://pmc.ncbi.nlm.nih.gov/articles/PMC1", "learn/papers"],
    ["pytorch/pytorch", "https://github.com/pytorch/pytorch", "build/code"],
    ["Getting started with Spring Boot", "https://some-blog.dev/spring", "build/docs"],
    ["Physics", "https://physics.stanford.edu/x", "learn/college"],
    ["Something", "https://unknown.example/", "other/"],
  ];
  for (const [title, url, want] of cases) assert.equal(classify({ title, url }).join("/"), want, title);
});
test("site names and keys", () => {
  assert.equal(siteKey("webstor.srmist.edu.in"), "srmist.edu.in");
  assert.equal(siteName("webstor.srmist.edu.in"), "SRM");
  assert.equal(siteKey("docs.google.com"), "docs.google.com");
  assert.equal(siteName("jalammar.github.io"), "Jalammar");
  assert.equal(sameKey("https://www.a.com/x/?utm_source=z#top"), sameKey("https://a.com/x"));
  assert.notEqual(sameKey("https://youtube.com/watch?v=1"), sameKey("https://youtube.com/watch?v=2"));
});
const sample = () => [
  item("A - LeetCode", "https://leetcode.com/problems/a"), item("B - LeetCode", "https://leetcode.com/problems/b"), item("C", "https://codeforces.com/1"),
  item("Paper", "https://arxiv.org/abs/1"), item("Repo", "https://github.com/a/b"), item("?", "https://zzz.example/"),
];
const names = (list, s) => shelves(list, s).map((x) => `${x.name}:${x.items.length}`);
test("levels cut the same tree at three depths", () => {
  const list = sample(), s = defaults();
  assert.deepEqual(names(list, { ...s, level: 1 }), ["Learn:4", "Build:1", "Not sorted:1"]);
  assert.deepEqual(names(list, { ...s, level: 2 }), ["Coding practice:3", "Research papers:1", "Code & repos:1", "Not sorted:1"]);
  assert.deepEqual(names(list, { ...s, level: 3 }), ["Coding practice:1", "LeetCode:2", "Research papers:1", "Code & repos:1", "Not sorted:1"]);
  for (const level of [1, 2, 3]) assert.equal(shelves(list, { ...s, level }).reduce((n, x) => n + x.items.length, 0), list.length);
});
test("one group can be split or joined on its own", () => {
  const list = sample(), s = { ...defaults(), level: 1, split: { learn: true } };
  assert.deepEqual(names(list, s), ["Coding practice:3", "Research papers:1", "Build:1", "Not sorted:1"]);
  assert.deepEqual(names(list, { ...defaults(), level: 3, split: { "learn/practice": false, build: false } }), ["Coding practice:3", "Research papers:1", "Build:1", "Not sorted:1"]);
});
test("moves, rules, own groups, names and left-out pages are respected", () => {
  const list = sample(), s = defaults();
  s.custom.push({ id: "own-1", name: "Contest", color: "purple" });
  s.placed[sameKey(list[2].url)] = "own-1";
  s.rules["zzz.example"] = "work/files";
  s.names["build/code"] = "Repos";
  s.skip[sameKey(list[3].url)] = true;
  assert.deepEqual(names(list, s), ["Coding practice:2", "Repos:1", "Files & notes:1", "Contest:1"]);
  s.custom = [];
  assert.ok(names(list, s).includes("Coding practice:3"));
});
test("duplicates keep the active or pinned copy and never cross sources", () => {
  const a = item("x", "https://a.com/"), b = item("x", "https://a.com/#s", "tab", { active: true }), c = item("x", "https://a.com", "bookmark"), p = item("x", "https://a.com", "tab", { pinned: true });
  assert.deepEqual(duplicates([a, b, c]), [a]);
  assert.deepEqual(duplicates([a, p, b]), [a, b]);
});
test("the plan leaves pinned, single and unsorted pages alone", () => {
  const list = [...sample(), item("P - LeetCode", "https://leetcode.com/problems/p", "tab", { pinned: true }), item("bm", "https://leetcode.com/problems/q", "bookmark", { root: "1" }), item("r", "https://arxiv.org/abs/9", "reading")];
  const p = plan(list, defaults(), { tabs: "group", bookmarks: true, reading: false, looseSingles: true, closeDuplicates: true });
  assert.deepEqual(p.groups.map((g) => [g.name, g.items.length]), [["Coding practice", 3]]);
  assert.deepEqual(p.folders.map((g) => g.folders), [["Learn", "Coding practice"]]);
  assert.equal(p.reading.length, 0);
  const old = item("old", "https://zzz.example/2", "tab", { oldGroup: true });
  assert.deepEqual(plan([...list, old], defaults(), { tabs: "group", looseSingles: true }).ungroup, [old]);
  const q = plan(list, defaults(), { tabs: "leave", bookmarks: false, reading: true });
  assert.deepEqual([q.groups.length, q.saveTabs.length, q.folders.length, q.reading[0].items.length], [0, 0, 0, 1]);
});
