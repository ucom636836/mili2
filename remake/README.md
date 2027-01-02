# 超人對戰怪獸 Remake（v1+v2）

重做版第一階段：超人 10 × 怪獸 10、三戰兩勝、單人 CPU 三段難度＋雙人同機。
怪獸圖已依超人精細度重繪（高解析原圖在 `images/<id>.webp`，遊戲用壓縮版在 `images/game/`）。

## 執行
用瀏覽器開 `index.html`，或在本目錄起靜態伺服器：
`python3 -m http.server 8000` 後開 http://localhost:8000

## 檔案
- `index.html` 畫面結構
- `style.css` 手機直式優先版面與動畫
- `data.js` 角色資料（數值/必殺/被動/屬性/光色，改平衡只動這裡）
- `game.js` 對戰引擎（回合、能量、被動、屬性相剋、暴擊、CPU）
- `images/` 怪獸高精細原圖（1600–2048px）＋ `images/game/` 遊戲壓縮版（900px）＋ `images/heroes/` 超人圖
- `shots/` 驗證截圖

## 已知缺圖
超人本地素材只有冰翼有高精細圖（motion/19941.jpg），其餘 9 位（初光、赤焰、蒼電、鋼印、夜刃、星環、金翼、銀角、紫曜）目前用光色卡面佔位，待補圖後在 data.js 加 img 欄位即可。
舊版在 ../site/，未覆蓋；本版尚未推送 GitHub。
