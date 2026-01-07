function normalizeUrl(url) {
  try {
    const urlObj = new URL(url);
    let host = urlObj.hostname.replace(/^www\./, '');
    let path = urlObj.pathname.replace(/\/$/, '');
    return `${host}${path}`;
  } catch {
    return null;
  }
}

async function getVisitedUrls() {
  const result = await chrome.storage.local.get('visitedUrls');
  return new Set(result.visitedUrls ?? []);
}

async function saveVisitedUrls(urlSet) {
  await chrome.storage.local.set({ visitedUrls: Array.from(urlSet) });
}

async function addVisitedUrl(url) {
  const normalized = normalizeUrl(url);
  if (!normalized) return;
  
  const urlSet = await getVisitedUrls();
  if (!urlSet.has(normalized)) {
    urlSet.add(normalized);
    await saveVisitedUrls(urlSet);
  }
}

async function syncChromeHistory() {
  const oneYearAgo = Date.now() - (365 * 24 * 60 * 60 * 1000);
  
  const historyItems = await chrome.history.search({
    text: '',
    startTime: 0,
    maxResults: 1000000
  });
  
  const urlSet = await getVisitedUrls();
  let addedCount = 0;
  
  for (const item of historyItems) {
    const normalized = normalizeUrl(item.url);
    if (normalized && !urlSet.has(normalized)) {
      urlSet.add(normalized);
      addedCount++;
    }
  }
  
  await saveVisitedUrls(urlSet);
  return { total: urlSet.size, added: addedCount };
}

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    await addVisitedUrl(tab.url);
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'syncHistory') {
    syncChromeHistory().then(sendResponse);
    return true;
  }
  
  if (message.action === 'getVisitedUrls') {
    getVisitedUrls().then(urlSet => {
      sendResponse(Array.from(urlSet));
    });
    return true;
  }
  
  if (message.action === 'getStats') {
    getVisitedUrls().then(urlSet => {
      sendResponse({ count: urlSet.size });
    });
    return true;
  }
  
  if (message.action === 'updateAlarm') {
    setupAlarm().then(() => sendResponse({ success: true }));
    return true;
  }
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'syncHistory') {
    await syncChromeHistory();
  }
});

async function setupAlarm() {
  const settings = await chrome.storage.local.get('syncInterval');
  const interval = settings.syncInterval ?? 60;
  
  await chrome.alarms.clear('syncHistory');
  
  if (interval > 0) {
    chrome.alarms.create('syncHistory', {
      periodInMinutes: interval
    });
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  await setupAlarm();
});

chrome.runtime.onStartup.addListener(async () => {
  await setupAlarm();
});
