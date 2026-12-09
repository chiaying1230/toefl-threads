# 即時字幕與共用帳號

入口 `/apps/caption/` 使用原 Firebase UID。辨識與錄音維持本機 SenseVoice／FunASR，不把本機辨識服務公開到網路。

本機字幕模組最後加入：

```js
import('/static/hub-bridge.js').then(module => module.attachCaptionHub(() => ({ session, segments }))).catch(() => {});
```

並把本目錄的 `hub-bridge.js` 放在同一個 `caption/static/`。本機電腦目前使用的版本已套用這兩個程式變更；未讀取其聽打資料。既有開啟的頁面需重新整理才載入新按鈕。

先在正式入口登入並同意第二版紀錄說明，再從字幕整合頁開啟 `http://127.0.0.1:8002/`。於本機頁面按「將目前字幕送到帳號」才傳送目前聽打的文字、時間、辨識與校正狀態。入口依 8,000 字分段加入私人同步佇列，同步完成前請保留頁面。原始錄音、其他聽打、個人修正詞彙表不會自動傳送。

通道檢查 opener、固定來源與隨機 nonce；不經網址或 postMessage 傳送 Firebase token。尚未部署遠端語音辨識／錄音儲存，因此其他電腦仍需要原本的本機服務。也可在整合頁手動匯入自己選擇的文字／JSON。
