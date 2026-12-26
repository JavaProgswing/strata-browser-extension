// The toolbar button opens Strata in a tab, or returns to the one already open.
chrome.action.onClicked.addListener(async (tab) => {
  const url = chrome.runtime.getURL("app.html");
  const [open] = await chrome.tabs.query({ url: url + "*" });
  if (open) {
    await chrome.tabs.update(open.id, { active: true });
    await chrome.windows.update(open.windowId, { focused: true });
    return;
  }
  await chrome.tabs.create({ url, windowId: tab?.windowId });
});
