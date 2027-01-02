# 超人對戰怪獸 Remake（即時格鬥版）

超人 10 × 怪獸 10，橫向即時格鬥，三戰兩勝、每局 99 秒。單人（電腦三段難度）或雙人同機。

## 執行
用瀏覽器開 `index.html`，或在本目錄 `python3 -m http.server 8000` 後開 http://localhost:8000

## 檔案
- `index.html` 畫面結構
- `style.css` 版面（手機直式、手機橫放、桌機三種）
- `data.js` 角色資料（數值、速度、大小、特性、圖片路徑）
- `fight.js` 格鬥引擎與電腦 AI（純計算；招式數值在 `MOVES`、`ULT`，難度在 `AI`）
- `stage.js` 場景、角色動作、特效繪圖
- `game.js` 選角、流程、HUD、觸控與鍵盤、音效、紀錄
- `fonts.css` 標題字型（內嵌子集，離線可用）
- `images/heroes`、`images/game` 半身原圖；`images/cut` 場上用的去背圖

## 換成全身圖
1. 準備去背（透明背景）的 PNG 或 WebP，腳底貼齊圖片下緣，建議高 900px 以上，同一角色每張圖的比例與身高一致。
2. 放進 `images/cut/`，在 `data.js` 該角色改 `cut:'images/cut/新檔.webp'`，並加上 `full:true`。
3. `face` 填圖片面向：1 朝右、-1 朝左。
4. 有動作圖可加 `poses:{light:'…',heavy:'…',guard:'…',hit:'…',jump:'…',ult:'…',win:'…'}`，缺的動作自動沿用 `cut`。
