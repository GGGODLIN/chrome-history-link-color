const urlCountEl = document.getElementById('urlCount');
const colorPicker = document.getElementById('colorPicker');
const colorInput = document.getElementById('colorInput');
const syncIntervalEl = document.getElementById('syncInterval');
const syncBtn = document.getElementById('syncBtn');
const clearBtn = document.getElementById('clearBtn');
const statusEl = document.getElementById('status');

function showStatus(message, type) {
  statusEl.textContent = message;
  statusEl.className = `status show ${type}`;
  setTimeout(() => {
    statusEl.className = 'status';
  }, 3000);
}

async function loadStats() {
  chrome.runtime.sendMessage({ action: 'getStats' }, (response) => {
    urlCountEl.textContent = response?.count ?? 0;
  });
}

async function loadSettings() {
  const result = await chrome.storage.local.get(['linkColor', 'syncInterval']);
  
  const color = result.linkColor ?? '#808080';
  colorPicker.value = color;
  colorInput.value = color;
  
  syncIntervalEl.value = result.syncInterval ?? 60;
}

async function saveColor(color) {
  await chrome.storage.local.set({ linkColor: color });
}

async function saveSyncInterval(interval) {
  await chrome.storage.local.set({ syncInterval: interval });
  chrome.runtime.sendMessage({ action: 'updateAlarm' });
}

function isValidHexColor(color) {
  return /^#[0-9A-Fa-f]{6}$/.test(color);
}

colorPicker.addEventListener('input', (e) => {
  const color = e.target.value;
  colorInput.value = color;
  saveColor(color);
});

colorInput.addEventListener('input', (e) => {
  let color = e.target.value;
  if (!color.startsWith('#')) {
    color = '#' + color;
  }
  if (isValidHexColor(color)) {
    colorPicker.value = color;
    saveColor(color);
  }
});

colorInput.addEventListener('blur', (e) => {
  if (!isValidHexColor(e.target.value)) {
    colorInput.value = colorPicker.value;
  }
});

syncIntervalEl.addEventListener('change', (e) => {
  saveSyncInterval(parseInt(e.target.value));
  showStatus('同步間隔已更新', 'success');
});

syncBtn.addEventListener('click', async () => {
  syncBtn.disabled = true;
  syncBtn.textContent = '同步中...';
  
  try {
    const result = await chrome.runtime.sendMessage({ action: 'syncHistory' });
    showStatus(`同步完成！新增 ${result.added} 筆，共 ${result.total} 筆`, 'success');
    urlCountEl.textContent = result.total;
  } catch (err) {
    showStatus('同步失敗', 'error');
  } finally {
    syncBtn.disabled = false;
    syncBtn.textContent = '立即同步';
  }
});

clearBtn.addEventListener('click', async () => {
  if (confirm('確定要清除所有已記錄的連結嗎？此操作無法復原。')) {
    await chrome.storage.local.set({ visitedUrls: [] });
    urlCountEl.textContent = '0';
    showStatus('已清除所有資料', 'success');
  }
});

loadStats();
loadSettings();
