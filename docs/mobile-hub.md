# 手機工具箱與登入分享

入口：`https://toefu.app/hub/`。靜態網頁仍由既有 GitHub Pages／`toefu.app` 提供，不需要 ChatGPT 帳號。這次沒有搬動後端主機、DNS、Firebase 專案、UID、安全規則或資料。

手機以雙欄圖標卡片呈現，提供用途分類、底部工具／帳號／分享導覽。帳號說明移至工具下方，優先顯示可用工具；既有隱私與第二版同意全文保留。字幕需本機服務、QuickDo 是空白工作區等限制仍標示。

## 先登入，再進工具

八張卡片都先連到 `hub/login.html?tool=<id>`，八組個別 QR 也一樣。已登入且確認第二版說明的人從入口直接進入工具；掃 QR 的人會自動還原相同 Firebase 登入狀態，確認後接續原工具。尚未登入時顯示 Google 登入；尚未同意時顯示既有說明。

`entry.js` 只接受八個已知工具 ID，回傳目的地必須是對應的 `https://toefu.app/` 路徑；不接受任意 return URL、外站或夾帶查詢／片段的目的地。登入後只導向一次，開啟事件先留在原有私人佇列。未重設、搬移或重建帳號。

這套登入入口適用於本工具箱與這次的新 QR；原 TOEFU 直接網址與原本承諾匿名的功能不在本次改動內。真人 Google 登入、正式 App Check 與實際上傳仍須登入驗收，模擬導航不代表真人驗收已完成。

## 圖標與 QR

保留 TOEFU 豆腐標誌；另七個服務選用 Lucide 圖標，分別是選擇路徑、座椅、積木、閱讀勾選、卡片連結、清單與字幕。幾何來源保留，依服務配色；ISC 授權文字在 `hub/icons/LUCIDE-LICENSE.txt`。另外輸出 180／192／512px 圖標與各服務的主畫面 manifest。

`hub/catalog.json` 是公開工具名稱、用途、分享網址與目的地對照。每組 QR 同時提供 PNG 與 SVG，使用四模組白邊、M 錯誤更正，不放中央商標、不含 UID／Email／token。圖片在本站產生並靜態託管，不呼叫第三方 QR 圖片服務。

分享視窗可切換整個工具箱或單一工具、複製公開連結、下載 PNG，支援的瀏覽器也可叫出系統分享選單。QR 的個別工具網址包含公開工具 ID，沒有個人登入資訊。

## 維護與驗證

在 repo 根目錄執行：

```text
npm ci --prefix scripts/hub/assets --ignore-scripts
node scripts/hub/assets/build-assets.cjs
node scripts/hub/assets/build-app-icons.cjs
npm test --prefix scripts/hub/assets
node --test scripts/hub/*.test.cjs
```

產生程式只輸出靜態圖像與 catalog。若新增或修改工具，需同步更新兩個頁面的內嵌 catalog；回歸測試會比對。READ+ 頁首圖標在 `integrations/readplus/v9/src/p1_head.html`，更動後須重建 `apps/readplus/index.html`，不可只改產物。

QR 驗證涵蓋九組 PNG 與九組縮到 256px 的 SVG 解碼、24 張主畫面圖標尺寸與七個工具 manifest。手機另以 320／390px 版面確認無橫向溢出、選單、分享、下載、分類與登入前導航。這不代表已在每一種手機相機或作業系統完成實機測試。
