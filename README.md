# badminton-court-map
針對Garmin APP的 BADMINTON SMASH 的比分畫面改善畫面的插件

直接將我們測試確認過的滿版場地圖打包成標準的 **Chrome 擴充功能（Manifest V3）**，限定只在 `badmintonsmash.app` 網域自動執行，一進比賽畫面就會自動套用。

## 安裝到瀏覽器步驟

1. 在 Chrome / Edge 網址列輸入 `chrome://extensions/`（或 `edge://extensions/`）。
2. 開啟右上角的 **「開發人員模式」**。
3. 點擊左上角的 **「載入未封裝項目」**，選擇剛才建立的 `badminton-court-map` 資料夾。
4. 回到 `badmintonsmash.app` 重新整理網頁，滿版場地圖與正下方的切換按鈕就會自動載入。

*(註：如果你打算直接在平板瀏覽器上跑擴充功能，Android 可用 Kiwi Browser 或 Firefox 載入；若是 iPad Safari，則需透過 Userscripts App 把 `content.js` 存成使用者腳本掛載。)*