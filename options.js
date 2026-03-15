const urlCountEl = document.getElementById('urlCount');
const colorPicker = document.getElementById('colorPicker');
const colorInput = document.getElementById('colorInput');
const syncIntervalEl = document.getElementById('syncInterval');
const syncBtn = document.getElementById('syncBtn');
const clearBtn = document.getElementById('clearBtn');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importFile = document.getElementById('importFile');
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

// ── 匯出功能 ──
async function exportData() {
  const result = await chrome.storage.local.get(['visitedUrls', 'linkColor', 'syncInterval', 'enabled']);

  const exportObj = {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    data: {
      visitedUrls: result.visitedUrls ?? [],
      settings: {
        linkColor: result.linkColor ?? '#808080',
        syncInterval: result.syncInterval ?? 60,
        enabled: result.enabled ?? true
      }
    }
  };

  const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `history-link-color_backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);

  showStatus(`匯出成功！共 ${(result.visitedUrls ?? []).length} 筆連結`, 'success');
}

// ── 匯入功能 ──
async function importData(file) {
  try {
    const text = await file.text();
    const importObj = JSON.parse(text);

    // 驗證格式
    if (!importObj.version || !importObj.data || !Array.isArray(importObj.data.visitedUrls)) {
      showStatus('匯入失敗：檔案格式不正確', 'error');
      return;
    }

    // 合併 URL（取聯集）
    const currentResult = await chrome.storage.local.get('visitedUrls');
    const currentUrls = new Set(currentResult.visitedUrls ?? []);
    const importedUrls = importObj.data.visitedUrls;
    let addedCount = 0;

    for (const url of importedUrls) {
      if (!currentUrls.has(url)) {
        currentUrls.add(url);
        addedCount++;
      }
    }

    // 儲存合併後的 URL
    await chrome.storage.local.set({ visitedUrls: Array.from(currentUrls) });

    // 覆寫設定（若存在）
    if (importObj.data.settings) {
      const settings = importObj.data.settings;
      const updates = {};
      if (settings.linkColor) updates.linkColor = settings.linkColor;
      if (settings.syncInterval !== undefined) updates.syncInterval = settings.syncInterval;
      if (settings.enabled !== undefined) updates.enabled = settings.enabled;

      if (Object.keys(updates).length > 0) {
        await chrome.storage.local.set(updates);
        if (updates.syncInterval !== undefined) {
          chrome.runtime.sendMessage({ action: 'updateAlarm' });
        }
      }
    }

    // 重新載入 UI
    loadStats();
    loadSettings();

    showStatus(`匯入成功！新增 ${addedCount} 筆，共 ${currentUrls.size} 筆連結`, 'success');
  } catch (err) {
    showStatus('匯入失敗：無法解析檔案內容', 'error');
  }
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

exportBtn.addEventListener('click', exportData);

importBtn.addEventListener('click', () => {
  importFile.click();
});

importFile.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) {
    importData(file);
    importFile.value = '';
  }
});

loadStats();
loadSettings();
