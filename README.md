# History Link Color

Chrome 擴充功能：記錄瀏覽紀錄並為已訪問的連結上色，突破瀏覽器原生 90 天的限制。

## 功能特色

- **永久記錄** - 突破 Chrome 原生 90 天的瀏覽紀錄限制
- **連結上色** - 自動為已訪問的連結上色，方便辨識
- **自訂顏色** - 可自由設定已訪問連結的顏色
- **同步 Chrome 歷史** - 一鍵匯入現有的 Chrome 瀏覽紀錄
- **定時同步** - 可設定自動同步間隔（30 分鐘 ~ 24 小時）
- **暫停功能** - 可隨時開關上色功能
- **SPA 支援** - 支援動態載入的單頁應用程式

## 技術規格

### URL 正規化規則

為了模糊比對，URL 會經過以下處理：

| 項目 | 處理方式 |
|------|----------|
| Protocol | 移除 `http://`, `https://` |
| www | 移除 `www.` |
| Query String | 移除 `?` 之後的內容 |
| Hash | 移除 `#` 之後的內容 |
| Trailing Slash | 移除結尾的 `/` |

**範例：**
```
https://www.example.com/page?utm=xxx#section → example.com/page
```

### 使用的 Chrome APIs

| API | 用途 |
|-----|------|
| `chrome.history` | 讀取 Chrome 內建的瀏覽紀錄 |
| `chrome.storage.local` | 本地儲存已訪問的 URL |
| `chrome.alarms` | 定時同步任務 |
| `chrome.tabs` | 監聽頁面載入事件 |

### 檔案結構

```
├── manifest.json      # 擴充功能配置（Manifest V3）
├── background.js      # Service Worker
├── content.js         # 連結上色邏輯
├── utils.js           # URL 正規化函數
├── popup.html         # 彈出視窗 UI
├── popup.js           # 彈出視窗邏輯
├── options.html       # 設定頁面 UI
└── options.js         # 設定頁面邏輯
```

## 安裝方式

### 從原始碼安裝（開發者模式）

1. 下載或 clone 此 repo
   ```bash
   git clone https://github.com/GGGODLIN/chrome-history-link-color.git
   ```

2. 打開 Chrome，進入 `chrome://extensions/`

3. 開啟右上角的「開發人員模式」

4. 點擊「載入未封裝項目」

5. 選擇 clone 下來的資料夾

## 使用方式

1. 安裝完成後，點擊工具列的擴充功能圖示
2. 點擊「同步 Chrome 歷史紀錄」匯入現有紀錄
3. 瀏覽網頁時會自動記錄，已訪問的連結會顯示指定顏色
4. 可透過「更多設定」調整同步間隔和顏色

## License

MIT
