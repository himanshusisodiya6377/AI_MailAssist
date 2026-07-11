chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') {
    chrome.action.openPopup().catch(() => {});
  }
});

function hasAnyKey(apiKeys) {
  if (!apiKeys) return false;
  return Object.values(apiKeys).some(k => k && k.trim().length > 0);
}

async function updateIconFromStorage() {
  const data = await chrome.storage.local.get(['apiKeys', 'apiKey']);
  const hasKey = hasAnyKey(data.apiKeys) || !!data.apiKey;
  setIcon(hasKey);
}

function setIcon(hasKey) {
  const suffix = hasKey ? '' : '_grey';
  chrome.action.setIcon({
    path: {
      16: `icons/icon16${suffix}.png`,
      32: `icons/icon32${suffix}.png`,
      48: `icons/icon48${suffix}.png`,
      128: `icons/icon128${suffix}.png`,
    }
  }).catch(() => {});
}

updateIconFromStorage();

chrome.storage.onChanged.addListener((changes) => {
  if (changes.apiKeys || changes.apiKey) {
    const apiKeys = changes.apiKeys?.newValue;
    const apiKey = changes.apiKey?.newValue;
    const hasKey = hasAnyKey(apiKeys) || !!apiKey;
    setIcon(hasKey);
  }
});
