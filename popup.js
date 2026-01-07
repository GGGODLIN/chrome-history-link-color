const urlCountEl = document.getElementById('urlCount');
const colorPicker = document.getElementById('colorPicker');
const colorInput = document.getElementById('colorInput');
const syncBtn = document.getElementById('syncBtn');
const optionsBtn = document.getElementById('optionsBtn');
const statusEl = document.getElementById('status');
const enableToggle = document.getElementById('enableToggle');

async function loadStats() {
  chrome.runtime.sendMessage({ action: 'getStats' }, (response) => {
    urlCountEl.textContent = response?.count ?? 0;
  });
}

async function loadColor() {
  const result = await chrome.storage.local.get('linkColor');
  const color = result.linkColor ?? '#808080';
  colorPicker.value = color;
  colorInput.value = color;
}

async function loadEnabled() {
  const result = await chrome.storage.local.get('enabled');
  enableToggle.checked = result.enabled ?? true;
}

enableToggle.addEventListener('change', async () => {
  await chrome.storage.local.set({ enabled: enableToggle.checked });
});

async function saveColor(color) {
  await chrome.storage.local.set({ linkColor: color });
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

syncBtn.addEventListener('click', async () => {
  syncBtn.disabled = true;
  syncBtn.textContent = '同步中...';
  statusEl.textContent = '';
  statusEl.className = 'status';
  
  try {
    const result = await chrome.runtime.sendMessage({ action: 'syncHistory' });
    statusEl.textContent = `同步完成！新增 ${result.added} 筆，共 ${result.total} 筆`;
    statusEl.className = 'status success';
    urlCountEl.textContent = result.total;
  } catch (err) {
    statusEl.textContent = '同步失敗';
  } finally {
    syncBtn.disabled = false;
    syncBtn.textContent = '同步 Chrome 歷史紀錄';
  }
});

optionsBtn.addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

loadStats();
loadColor();
loadEnabled();
