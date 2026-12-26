# Strata

<img src="icons/128.png" alt="Strata icon" width="80">

![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue) ![Chromium](https://img.shields.io/badge/Chrome%20%7C%20Brave-supported-4285F4) [![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-pending-lightgrey)](#chrome-web-store) ![Tests](https://img.shields.io/badge/tests-Node.js-339933)

Sorts open tabs, your reading list and your bookmarks into groups, as broad or as fine as you like. It runs only in your browser: nothing is sent anywhere, and there is no account and no AI service.

## Install in Brave or Chrome

1. Open `brave://extensions` (Chrome: `chrome://extensions`).
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose this repository's folder (the one containing `manifest.json`).
4. Click the puzzle icon in the toolbar and pin **Strata**.

Open it with the toolbar button or **Alt+Shift+S**. Keep the folder where it is; the browser loads the extension from there. After changing files, click the reload arrow on its card.

### Chrome Web Store

The listing link is pending. For now, install with **Load unpacked** using the steps above.

## Use it

1. **Choose** the sources: open tabs, bookmarks, reading list. Bookmarks already in folders are left out unless you turn them on.
2. **Arrange.** Pick a level at the top:
   - *Minimal:* one group per area (Learn, Build, Work, Watch & play, Life).
   - *Balanced:* one group per topic, such as Coding practice, AI & ML or Research papers.
   - *Detailed:* topics with several pages from one site are split again, such as LeetCode and Codeforces.

   Then adjust. Drag pages between groups, or click several and choose **Move to**, **New group** or **Leave out**. Click a group name to rename it. **Split** and **Make one group** change one area and leave the rest at the chosen level.
3. **Sort.** Choose what happens, check the preview, and press the button.

After you move a page, **Always put (site) there** turns the move into a rule for that site. Level, names, moves and rules are remembered.

## Clear out old tab groups

Step 1 lists the old groups that are open. Highlighted ones are taken apart and their tabs sorted; click one to keep it.

Browsers do not show **closed** saved groups to extensions. Click each old one on the bookmarks bar so that it opens; Strata lists it at once. After sorting, the old name disappears.

To hide groups from the bookmarks bar altogether, right-click the bar and turn off **Show tab groups**.

## What Sort does

| Source | Options |
| --- | --- |
| Tabs | Put into groups; or bookmark and close; or leave. Duplicates can be closed. A group with the same name is reused. |
| Bookmarks | Put into folders. Items on the bookmarks bar stay on the bar. Folders left empty can be removed. Duplicates are removed only if you turn that on. |
| Reading list | Off by default. When on, pages become bookmarks and leave the reading list. |

Pinned tabs and private windows are never touched. Tabs stay in their own window.

**Undo last sort** (top right) puts back tabs, groups, bookmarks, their order and the reading list. It covers the latest sort only. A tab that was closed reopens as a fresh page, so unsaved text in it is lost.

## Permissions

| Permission | Why |
| --- | --- |
| tabs, tabGroups | Read titles and addresses, make and name groups |
| bookmarks, readingList | Read and sort them |
| storage | Remember your choices and the undo record on this computer |
| favicon | Show site icons from the browser's own cache |

It asks for no access to page contents.

## How pages are sorted

`lib/classify.js` holds plain rules: known sites first, then words in the title, then words in the address. Sites that hold everything, such as YouTube, ChatGPT and Google Docs, are sorted by title. To teach it a site for good, add its address to `SITES`.

| File | Job |
| --- | --- |
| `lib/classify.js` | Page to topic |
| `lib/shelves.js` | Topics to groups at each level, duplicates, the plan |
| `lib/browser.js` | Reads the browser, applies the plan, undo |
| `app.js`, `app.css` | The three steps |

Tests: run `npm test` from this repository's root (Node.js 20 or newer). No build step is needed.

## Related open-source extensions

Looked at for ideas; no code was copied. [TabSlate](https://github.com/tabslate-dev/tabslate) (new-tab workspace), [Tab Groups to Bookmarks](https://github.com/FernandoLins8/Tab-Groups-to-Bookmarks) (saves groups as folders). Strata differs in covering all three sources at once, with levels and a full undo.
