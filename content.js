let visitedUrlSet = new Set();
let linkColor = '#808080';
let styleElement = null;
let enabled = true;

async function loadSettings() {
  const result = await chrome.storage.local.get(['linkColor', 'enabled']);
  linkColor = result.linkColor ?? '#808080';
  enabled = result.enabled ?? true;
}

async function loadVisitedUrls() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: 'getVisitedUrls' }, (urls) => {
      visitedUrlSet = new Set(urls ?? []);
      resolve();
    });
  });
}

function injectStyles() {
  if (!styleElement) {
    styleElement = document.createElement('style');
    styleElement.id = 'hlc-styles';
    document.head.appendChild(styleElement);
  }
  
  if (!enabled) {
    styleElement.textContent = '';
    return;
  }
  
  styleElement.textContent = `
    a[data-hlc-visited],
    a[data-hlc-visited]:visited,
    a[data-hlc-visited]:link,
    a[data-hlc-visited] *,
    a[data-hlc-visited]:visited *,
    a[data-hlc-visited]:link * {
      color: ${linkColor} !important;
    }
  `;
}

function colorizeLinks() {
  const links = document.querySelectorAll('a[href]');
  
  for (const link of links) {
    const normalized = normalizeUrl(link.href);
    if (normalized && visitedUrlSet.has(normalized)) {
      if (enabled) {
        link.setAttribute('data-hlc-visited', 'true');
      } else {
        link.removeAttribute('data-hlc-visited');
      }
    }
  }
}

function observeDOMChanges() {
  const observer = new MutationObserver((mutations) => {
    let hasNewLinks = false;
    
    for (const mutation of mutations) {
      if (mutation.addedNodes.length > 0) {
        hasNewLinks = true;
        break;
      }
    }
    
    if (hasNewLinks) {
      colorizeLinks();
    }
  });
  
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

async function init() {
  await loadSettings();
  await loadVisitedUrls();
  injectStyles();
  colorizeLinks();
  observeDOMChanges();
}

init();

chrome.storage.onChanged.addListener((changes) => {
  if (changes.linkColor) {
    linkColor = changes.linkColor.newValue;
    injectStyles();
  }
  if (changes.visitedUrls) {
    visitedUrlSet = new Set(changes.visitedUrls.newValue ?? []);
    colorizeLinks();
  }
  if (changes.enabled) {
    enabled = changes.enabled.newValue;
    injectStyles();
    colorizeLinks();
  }
});
