# zhou｜個人網站與作品集 (Personal Portfolio)

> **Keep it simple, keep it real.**

- **GitHub Pages 線上預覽**：https://zhfju.github.io/personal-resume/
- **個人主站**：https://zh-web.onrender.com
- **聯絡信箱**：fjuzhou@gmail.com

---

## 📌 架構與技術棧

本網站由單檔靜態網頁重構為可長期擴充、型別安全且完全由 **YAML 驅動內容** 的現代化個人網站：

- **UI 與建置**：React 19、Vite、TypeScript（`strict`）、Tailwind CSS v4（CSS-first `@theme`）
- **無頭互動原語**：Base UI（`@base-ui/react` — 行動版側滑抽屜 `Dialog`、分類篩選 `Tabs`、複製回饋 `Toast`）
- **路由架構**：TanStack Router（File-Based，`src/routes/`）分流為 `/`（首頁）、`/about`（關於我）、`/projects` 與 `/projects/$slug`（作品總覽與詳情）、`/articles`（文章）、`/friends`（朋友們）、`/contact`（聯絡我）、`/sources`（來源）
- **內容引擎**：YAML（`content/`）搭配 Zod 建置期驗證與自動生成 JSON Schema
- **套件管理器**：嚴格鎖定 **`pnpm`**（透過 `preinstall` hook 與 `packageManager` 封鎖 `npm` / `yarn` / `bun`）

---

## 🚀 本機開發與驗證指令

```bash
# 1. 安裝依賴（僅限使用 pnpm）
pnpm install

# 2. 啟動開發伺服器（支援 YAML 修改即時熱重載）
pnpm dev

# 3. 完整驗證（內容 Schema 檢查 + TypeScript 型別檢查 + 正式建置）
pnpm check

# 4. 單獨檢查 YAML 或更新 JSON Schema
pnpm content:check
pnpm content:schema
```

---

## ✍️ 日常維護指南（只需編輯 `content/` 下的 YAML）

更新網站文字、經歷、技能或新增作品時，**完全不需要修改 `.tsx` 程式碼**：

| 檔案路徑 | 可編輯內容 |
| :--- | :--- |
| `content/site.yaml` | 品牌字標、網站標題、導覽順序與顏文字（`emoticon`）、頁尾，以及文章、友站與來源清單。在 `articles.items`、`friends.items` 或 `sources.items` 填入標題或站名 `name`、網址 `href` 和選填的 `description`。友站的 `avatar` 支援完整網址或 `public/` 下的相對圖片路徑，省略或載入失敗時顯示站名首字。連結以新分頁開啟。 |
| `content/profile.yaml` | Hero 標語與摘要卡片、關於我段落與理念、聯絡方式與可交流主題 |
| `content/skills.yaml` | 技能分類與標籤（支援 `featured: true` 精選顯示於首頁、`hidden: true` 暫時隱藏） |
| `content/timeline.yaml` | 學習與經歷時間軸（支援標籤、亮點列表與外部連結） |
| `content/projects/*.yaml` | 每件作品獨立一個檔案；可參考 `content/projects/_template.yaml` 新增作品 |
| `content/articles/**/*.yaml` | 每篇文章獨立一個檔案，支援依子資料夾（如 `course/`、`tech/`）與 `category` 欄位分類管理（須對應 `site.yaml` 的 `articles.categories`） |

來源頁從可見的音樂 YAML 讀取曲名、演出者與選填的 `sourceUrl`，並依友站的 `avatar` 欄位列出頭像對應站點。Vite 會將實際打包的套件聲明寫入 `dist/third-party-notices.txt`。更新套件後可將該檔同步至 `public/third-party-notices.txt`，供開發伺服器使用。更換字型或品牌圖示時，一併更新 `public/asset-notices.txt`。

### 新增一件作品的步驟

1. 複製 `content/projects/_template.yaml` 為 `content/projects/<your-slug>.yaml`（檔名勿以 `_` 開頭）。
2. 將對應實機錄影或圖片放入 `public/media/`，並在 YAML 的 `media.src` 與 `media.poster` 填寫相對路徑（例如 `media/my-demo.mp4`）。
3. 設定 `draft: false`（若希望同時顯示在首頁精選區可設 `featured: true`）。
4. 執行 `pnpm content:check` 確認欄位與媒體檔案路徑無誤即可。

---

## 🧪 A/B 版本實驗說明（Skills 技能展示區）

本次作業針對「技能展示區（`#skills`）」分別於兩個功能分支實作並建立 Pull Request 進行比較：

| 比較項目 | 版本 A：`feature/skills-bars`（進度條版） | 版本 B：`feature/skills-tags`（圖示標籤雲版 — ✅ 最終採用） |
| :--- | :--- | :--- |
| **呈現形式** | 雙欄水平進度條 ＋ 熟練度百分比數值 | 精簡文字膠囊標籤 ＋ 軟體／項目專屬 SVG 圖示 ＋ 分類篩選器 |
| **優點** | 能呈現各項技能相對投入程度 | 視覺輕巧緊湊、一眼掃描完整工具棧，並可依領域點擊過濾 |
| **合併狀態** | **未採用**（PR 保留供版本對照） | **已合併至 `main`** |

### 採用與未採用原因

- **採用版本 B（`feature/skills-tags` 圖示標籤雲版）的原因**：我的技能涵蓋 16 個跨領域項目（包含 HTML5、CSS3、Python、Java、Git/GitHub、Supabase、Cloudflare、Vercel、Tampermonkey、Telegram Bot、Obsidian、Prompt Engineering、Canva、CapCut 以及羽球、游泳）。使用「精簡標籤＋專屬圖示」不僅大幅提升辨識度與閱讀效率，搭配「程式開發／雲端與版控／自動化與筆記／創作與運動」分類篩選器，更符合我 *Keep it simple, keep it real.* 的簡潔定位。
- **未採用版本 A（`feature/skills-bars` 進度條版）的原因**：當技能數量達 16 項且包含雲端平台、筆記軟體與運動習慣時，逐一標示主觀百分比（如「羽球 85%」、「Obsidian 88%」）缺乏客觀衡量基準，且連續 16 條水平進度條會讓畫面顯得冗長單調，因此決定保留該 PR 作為對照紀錄而不合併至 `main`。

---

## 🔄 版本回復（`git revert`）說明

> 我在這次作業中使用 `git revert`（commit `3a3b65a`）回復了 commit `4073ccb`（`style: experiment with dark inverted sidebar in masthead`），原因是當時嘗試將左側個人資訊欄改為深色反轉色塊（`#161826`），實際檢視後發現深色側欄在淺色雜誌紙感背景中過於沉重突兀，破壞了整體雙欄排版的留白呼吸感與文字對比一致性；因此透過 `git revert` 安全抵銷該次樣式變更，既恢復清爽版面，也完整保留了設計實驗的歷史紀錄而不抹除提交軌跡。
