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

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { normalizeUrl };
}
