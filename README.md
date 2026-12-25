<div align="center">

<br />

<img src="./public/icon.png" alt="Sepanj Browser Logo" width="88" height="88" />

# Sepanj Browser — مرورگر سپنج

**Your quiet shelter in a loud web · سرپناهی امن در هیاهوی وب**

*A privacy-first, 100% offline bilingual (FA / EN) desktop browser built on Electron 35 + Chromium `WebContentsView` for distraction-free study, everyday browsing, and online classrooms.*

<br />

[![Version](https://img.shields.io/badge/version-1.3.0-6366F1?style=for-the-badge&logo=electron&logoColor=white)](https://github.com/keyxerxes/sepanj-browser/releases/latest)
[![Platform](https://img.shields.io/badge/Windows-x64%20(NSIS%20%26%20Portable)-0078D4?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/keyxerxes/sepanj-browser/releases/latest)
[![Electron](https://img.shields.io/badge/Electron-35-47848F?style=for-the-badge&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tests](https://img.shields.io/badge/tests-30%20passing-10B981?style=for-the-badge&logo=node.js&logoColor=white)](#getting-started)
[![Language](https://img.shields.io/badge/i18n-FA%20%7C%20EN%20Offline-8B5CF6?style=for-the-badge)](#english-documentation)
[![License](https://img.shields.io/badge/license-AGPL--3.0-slate?style=for-the-badge)](./LICENSE)

<br />

**[Download Latest Release](https://github.com/keyxerxes/sepanj-browser/releases/latest)** &nbsp;·&nbsp; **[Live GIF Demos](#showcase)** &nbsp;·&nbsp; **[Screenshots](#screenshots)** &nbsp;·&nbsp; **[English Docs](#english-documentation)** &nbsp;·&nbsp; **[مستندات فارسی](#مستندات-فارسی)** &nbsp;·&nbsp; **[Architecture](#architecture)**

*Crafted by **[KeyXerxes](https://github.com/keyxerxes)** · طراحی و توسعه توسط **[KeyXerxes](https://github.com/keyxerxes)***

<br />

<img src="./docs/media/screen-home-en-dark.png" alt="Sepanj Browser — Dark Workspace, Vertical Tabs & Omar Khayyam Rubaiyat" width="100%" />

<sub><i>Minimal vertical workspace in Dark Mode (English LTR) with live Omar Khayyam Rubaiyat, quick tools, and zero visual clutter.</i></sub>

</div>

---

<a id="showcase"></a>

## Live Demos · دموی واقعی مرورگر

> Real, unedited screen captures recorded directly from **Sepanj Browser v1.1.0**.

<div align="center">

### 1. Instant Offline Bilingual Toggle (FA ↔ EN), Themes & 8-Mode Live Camera Lab
<img src="./docs/media/demo-tour.gif" alt="Sepanj Browser Live Demo — Offline FA/EN Toggle, Dark/Light Themes & 8-Mode Camera Lab" width="100%" />
<sub><i>Flipping between Light/Dark and Persian (RTL) / English (LTR) completely offline, then switching live webcam modes inside <code>sepanj://media-lab</code>.</i></sub>

<br /><br />

### 2. Offline App Store (32 Apps), Smart Tab Tools, Clean Reader & RAM/CPU Control
<img src="./docs/media/demo-workspace.gif" alt="Sepanj Browser Live Demo — Web Store, Periodic Table, Power Tools, Clean Reader & RAM Control" width="100%" />
<sub><i>Launching Sepanj Web Store apps, opening per-tab classroom power tools, stripping clutter in Clean Reader PDF export, and tuning RAM/CPU presets.</i></sub>

</div>

---

<a id="screenshots"></a>

## Screenshots Gallery · گالری تصاویر واقعی

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/media/screen-home-fa-light.png" alt="Sepanj Browser Persian RTL Light Mode" width="100%" />
      <br />
      <b>100% Offline Persian (RTL) &amp; Light Workspace</b><br />
      <sub>Instant RTL/LTR layout, Jalali date, bundled dictionaries &amp; native Electron menus</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/media/screen-camera-lab.png" alt="Smart Webcam and Microphone Lab with 8 Live Modes" width="100%" />
      <br />
      <b>Live-Switchable 8-Mode Camera &amp; Mic Lab</b><br />
      <sub>Switch mid-call between Normal, Loading Spinner, Low-Res, Pixelated, Noisy, Glitch, Freeze &amp; Deny</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/media/screen-power-tools.png" alt="Smart Tools for This Tab — 400% Volume Boost, Voice EQ, Replay & Boss Key" width="100%" />
      <br />
      <b>Smart Tab Power Tools &amp; Classroom Suite</b><br />
      <sub>400% Volume Boost, Voice Clarity EQ, Auto Slide Snapper, 30–120s Class Replay &amp; Boss Key (<code>F9</code>)</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/media/screen-clean-reader.png" alt="Clean Article Reader and Custom PDF Export" width="100%" />
      <br />
      <b>Clean Article Reader &amp; PDF Exporter</b><br />
      <sub>Distraction-free Light / Sepia / Dark themes with toggleable credit &amp; custom PDF watermark footer</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/media/screen-web-store.png" alt="Sepanj Web Store — 32 Offline Study, 3D & Utility Apps" width="100%" />
      <br />
      <b>Sepanj Web Store (32 Offline Apps + Chrome MV3)</b><br />
      <sub>14 study apps, 5 3D worlds, 9 brain games, 4 utilities + real Chrome Web Store &amp; <code>.crx</code>/<code>.zip</code> support</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/media/screen-3d-solar.png" alt="Built-in Interactive 3D Solar System App" width="100%" />
      <br />
      <b>Interactive 3D Solar System (Built-In)</b><br />
      <sub>Offline 3D astronomy simulator with orbit camera controls, speed slider &amp; planet cards</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/media/screen-periodic-table.png" alt="Built-in Interactive Periodic Table — 118 Elements" width="100%" />
      <br />
      <b>Interactive Periodic Table (118 Elements)</b><br />
      <sub>Bilingual element search, molar mass, electron shells &amp; group filtering offline</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/media/screen-settings-perf.png" alt="Browser Settings — RAM and CPU Control" width="100%" />
      <br />
      <b>RAM / CPU Control &amp; Auto Tab Sleeping</b><br />
      <sub>Eco / Balanced / Turbo profiles, idle tab sleep timers, instant RAM reclaim &amp; replay buffer caps</sub>
    </td>
  </tr>
</table>

---

## Highlights at a Glance

<table>
  <tr>
    <td width="50%">
      <h3>100% Offline Bilingual (FA / EN)</h3>
      Instant <b>RTL ↔ LTR</b> switching with zero online translation calls — covers every menu, modal, help topic, store app, PDF footer, and Electron native dialog.
    </td>
    <td width="50%">
      <h3>Zero-Detection Tab Switching</h3>
      Anti-throttling Chromium flags, live full-size Z-order stacking, and a form-safe main-world + iframe visibility/focus shield keep background tabs truly active.
    </td>
  </tr>
  <tr>
    <td width="50%">
      <h3>Rolling Class Replay (Video + Audio)</h3>
      Continuously keeps the last <b>30 / 60 / 120 seconds</b> of your online class tab with live captured audio and lets you export instant <code>.webm</code> clips.
    </td>
    <td width="50%">
      <h3>Live Camera & Mic Pipeline</h3>
      Switch between <b>8 webcam modes</b> (including natural freeze & textless loading spinner) and <b>3 mic crackle presets</b> mid-call without dropping streams.
    </td>
  </tr>
  <tr>
    <td width="50%">
      <h3>RAM / CPU Control & Safe Mode (F9)</h3>
      Eco, Balanced & Turbo presets, smart auto-sleep for inactive tabs, one-click memory reclaim, and instant <b>Boss Key (<code>F9</code> / <code>Alt+Shift+B</code>)</b> stealth hiding.
    </td>
    <td width="50%">
      <h3>32 Offline Apps & Chrome MV3</h3>
      Built-in <b>Sepanj Web Store</b> (14 study tools, 5 3D worlds, 9 brain games, 4 utilities) plus real Chrome Web Store, <code>.crx</code>/<code>.zip</code>, and unpacked extensions.
    </td>
  </tr>
</table>

---

<a id="english-documentation"></a>

## English Documentation

### Overview

**Sepanj Browser** is a modern, lightweight, privacy-focused desktop web browser built on **Electron 35 (Chromium `WebContentsView`)**, **React 19**, **TypeScript**, and **Tailwind CSS v4**. Designed for everyday browsing, distraction-free studying, and live online classrooms, Sepanj merges Chrome-grade site compatibility with deep browser-level media/privacy pipelines, native PDF tools, Chrome extension support, and an offline suite of 32 interactive apps.

**Dual-Runtime Architecture**
- **Desktop Mode (`Electron`)** — Multi-process Chromium `WebContentsView` tabs, OS-encrypted `safeStorage` password vault, native session/network filtering, real Chrome extensions, `printToPDF` export, and GitHub Releases auto-updating (NSIS installer & portable download).
- **Web Preview Mode (`Express + Vite`)** — Runs on port `3000` via `server.ts` with an SSRF-hardened compatibility proxy (`/api/proxy`), federated search (`/api/search`), bilingual translation (`/api/translate`), and Ganjoor Khayyam poetry integration (`/api/ganjoor/random`).

---

### Full Feature Suite

#### 1. Native Bilingual UI (100% Offline `FA` / `EN`)
- Always-accessible **`FA` / `EN`** globe toggle in the top bar and a dedicated switcher in Settings.
- Instant flip of `lang`, `dir` (`rtl` ↔ `ltr`), typography (`Vazirmatn` ↔ system Latin stack), window title, Electron native context menus, save/open dialogs, and PDF export templates.
- **Zero online translation APIs** — all dictionaries, help guides, store catalogs, and built-in apps are bundled directly inside the app and persisted locally.

#### 2. Isolated Workspaces, Color Tab Groups, Tab Sleep & Split View
- **Isolated Workspaces / Profiles** — Built-in **Personal**, **University**, **Work**, ephemeral **Guest**, and custom workspaces with distinct Chromium `Session` partitions (completely isolated cookies, logins, bookmarks, history, and tabs; Guest partitions auto-wipe on switch/exit).
- **Collapsible Color-Coded Tab Groups** — Organize tabs inside each workspace with 7 colors, rename/recolor menus, inline `+` new tab inside a group, collapse/expand, ungroup, and one-click close group.
- **Collapsible Vertical Sidebar** with pinned tabs, live audio/mute badges, and one-click tab sleep/wake.
- **Side-by-Side Split View** with adjustable ratio (even mixing PDF Studio + web pages side-by-side) and duplicate-free pane swapping.
- **Drag-and-Drop Toolbar Customizer** to move or hide any of the **37 toolbar widgets** across the top bar and sidebar.

#### 3. Zero-Detection Tab Switching & Focus Shield
- Disables Chromium background throttling and occlusion (`disable-renderer-backgrounding`, `disable-background-timer-throttling`, `CalculateNativeWinOcclusion`).
- Background tabs stay alive at **full viewport dimensions** underneath the active tab in Z-order (never `setVisible(false)` or shrunk).
- Form-safe visibility/focus shield across main frames and child iframes (`document.hidden = false`, `visibilityState = 'visible'`, `hasFocus() = true`, swallowed `visibilitychange`/`blur`/`pagehide`).

#### 4. Live-Switchable Camera & Microphone Pipeline
Change camera and mic behavior **mid-call** without interrupting active WebRTC tracks:
- **8 Camera Modes**: `allow` (real webcam), `loading` (pure spinning circle on dark canvas, zero text), `low-quality` (blurry & compressed), `pixelated` (mosaic), `noisy` (sensor grain & scanlines), `glitch` (stutter & scan-tearing), `freeze` (natural freeze on last live frame), and `deny`.
- **Microphone Degradation**: Clean audio, mute/deny, or 3 live presets (`low`, `medium`, `high`) combining telephone bandpass filtering, bitcrusher `WaveShaper`, crackle/static injection, and brief dropouts.
- **Full Track Spoofing**: Patches `getSettings`, `getCapabilities`, `getConstraints`, and `enumerateDevices`, with synthetic streams when no physical device is present.

#### 5. Built-In Edge-Grade PDF Studio & Annotator + Classroom Tools
- **Built-In PDF Studio & Annotator (`PdfViewer`)** — Opens local `file://` PDFs (`Ctrl+O` or drag & drop), `blob:` files, and online PDF URLs directly with HiDPI canvas + selectable `TextLayer`, continuous/two-page spread view, 90° rotation, paper tones (`Original` / `Sepia` / `Night`), collapsible Navigator (Thumbnails, TOC Outline, All Notes), `Ctrl+F` multi-page search, floating Highlight/Copy/Translate bar, **5-color Highlight**, **Freehand Pen** (4 widths), **RTL/LTR Text Boxes**, collapsible **Sticky Comment Notes**, Eraser, Undo/Redo (`Ctrl+Z`/`Ctrl+Y`), and **`pdf-lib` export / Save back to disk (`Ctrl+S`)**.
- **Rolling Class Replay Buffer (`ClassReplayModal`)** — Keeps a rolling ring buffer of the last **30 / 60 / 120 seconds** (video + live tab audio) in memory and exports instant `.webm` clips when you miss something important.
- **Slide & Whiteboard Snapper (`SlideSnapperModal`)** — Watches any cropped region using a `48×27` grayscale luminance diff grid (`slideSnapper.ts`)—even while browsing other tabs in Electron—auto-saves unique slides, includes **automatic smart PDF compression & near-duplicate slide pruning** (`auto` / `compact` / `original`), and exports a landscape **PDF Slide Album** with optional credit & watermark.
- **Clean Reader & PDF Exporter (`CleanReaderModal`)** — Distraction-free reading with custom font, size, and paper themes (`light`, `sepia`, `dark`), plus native PDF export with toggleable browser credit (*"Prepared with Sepanj Browser"* / *"تهیه شده توسط مرورگر سپنج"*) and custom watermark footer.
- **Per-Tab Audio Enhancer** — **Volume Boost up to `400%`** and **Voice Clarity EQ** (210 Hz high-pass, +7.5 dB 2.4 kHz vocal presence boost, 6.5 kHz low-pass, dynamics compressor) for videos and live WebRTC streams.
- **Page Power Tools (`PagePowerToolsPopover`)**:
  - Copy & right-click unlocker · Interactive Element Zapper (with undo & scroll-lock fix)
  - Video Speed (`0.25x`–`8x`) + Force PiP · Timer Accelerator (`1x`–`10x`)
  - Per-Tab Network Stutter Simulator (`slow-2g`, `unstable`, `offline` via CDP)
  - **Asset Grabber** (one-click extraction & download of images, PDFs, audio, video, links)
- **Zero-Permission Recording & Screenshots** — Direct viewport capture (`captureViewportFrame`) or system display capture (`desktopCapturer`) with optional mic mixing to `.webm` / `.png`.
- **Arabic Exam Analyzer** — Built-in morphological analyzer in the utility drawer covering verb sighahs (14-row conjugation tables), babs, voices, pronouns, nouns, and exam sentence rules (`لم`, `لن`, `لا ناهیه`, `إنّ`).

#### 6. RAM / CPU Performance Control & Safe Share (Boss Key)
- **Performance Presets (`Eco` / `Balanced` / `Turbo`)** controlling inactive tab auto-sleep timers, replay resolution/FPS/duration, reduced animations, hardware acceleration toggle, and one-click cache/RAM reclaim.
- **Safe Share / Boss Mode (`F9` or `Alt+Shift+B`)** — Instantly hides classroom/power widgets, bars, and alerts, with optional audio muting and safe-tab switching when sharing your screen.

#### 7. Privacy Shield, Data Saver & Password Vault
- **Privacy Engine** (`privacy-blocker.js`) — Blocks dangerous protocols (`cmd:`, `powershell:`, `vbscript:`, `ms-msdt:`), ads/trackers, and custom domains; optional HTTPS-Only (skipping local IPs/`.local`) and exact-host SafeSearch.
- **National Internet Mode (حالت نت ملی)** — Optional manual switch in Settings that isolates all web requests, search engines (Zarebin, Parsijoo, Gerdoo, Local), local offline translation, and update checks strictly to domestic/local endpoints without relying on external services.
- **Data Saver** — Cuts telemetry pings, pauses autoplay media, optionally blocks web fonts or heavy images, and tracks live bandwidth saved.
- **Identity & Theme** — User-Agent + Client Hints spoofing presets, Force Dark mode for bright sites, WebRTC leak guard, and optional clear-on-exit.
- **OS-Encrypted Password Manager** — Captures standard & SPA login forms, encrypts credentials with Electron `safeStorage`, supports never-save lists, and autofills active tabs.

#### 8. Sepanj Web Store (32 Offline Apps) & Chrome MV3 Extensions
- **Real Chrome Extensions** — Install from Chrome Web Store ID/URL, local `.crx`/`.zip`, or unpacked folders; toggle, remove, and open real `chrome-extension://` popup & options windows.

<details>
<summary><b>Browse all 32 built-in offline Sepanj Web Store apps</b></summary>

- **Education (14):** Periodic Table (118 elements), Scientific Calculator, Function Graph Plotter, Equation Solver, Physics Formulas, Chemistry Lab (molar mass & pH), Unit Converter, Leitner Flashcards, Weighted GPA & Study Planner, Persian Literary Devices Quiz, Biology Lab (cell & Punnett square), Number Base & Logic Gates, Mental Math Trainer, English Vocabulary (with speech synthesis).
- **3D Games & Worlds (5):** 3D Tunnel Runner, Interactive 3D Solar System, 3D Starfighter, 3D Polyhedra & Euler Lab, Isometric 3D Stack Tower.
- **2D & Brain Games (9):** 2048, Snake, Tetris, Minesweeper, AI Tic-Tac-Toe, Memory Match, Breakout, Sudoku 9×9, Typing Speed Test (FA & EN).
- **Utilities (4):** Strong Password Generator, Jalali / Gregorian Date & Age Converter, Color & WCAG Contrast Studio, Offline Ambient Focus Sound Mixer.

</details>

#### 9. Calm New Tab & Daily Utilities
- Custom wallpapers (including minimal canvas), clock, bookmarks, history, download manager, scratchpad notes, Pomodoro focus timer, quick translator, and **Hakim Omar Khayyam Rubaiyat** via Ganjoor API with offline fallback.

---

<a id="architecture"></a>

### Architecture

<details>
<summary><b>View repository structure</b></summary>

```text
sepanj-browser/
├── .github/workflows/build.yml        # CI verify (sync/lint/test/build) & Windows Release pipeline
├── electron/
│   ├── loader.js                      # Bootstraps Bytenode main.jsc or dev main.js
│   ├── main.js                        # Main process (WebContentsView, IPC, Vault, PDF, i18n)
│   ├── preload-ui.cjs                 # Sandboxed UI bridge (window.sepanjAPI)
│   ├── preload-guest.cjs              # Main-world shield, media pipelines, power tools & autofill
│   ├── auto-updater.js                # GitHub Releases updater (NSIS in-place + Portable download)
│   ├── privacy-blocker.js             # Protocol/domain filter, Data Saver, HTTPS-Only, SafeSearch
│   ├── crx-installer.js               # Safe CRX2/CRX3 & ZIP extractor + Web Store downloader
│   ├── ganjoor-service.js             # Ganjoor API client with offline Rubaiyat fallback
│   ├── compile.js                     # Optional Bytenode V8 bytecode compiler (.jsc)
│   ├── electron-builder.json          # Windows x64 NSIS + Portable packaging config
│   └── package.json                   # Desktop manifest (kept in sync with root version)
├── scripts/
│   ├── ensure-icons.mjs               # Generates multi-size build/icon.ico (16–256px) from PNG
│   └── sync-version.mjs               # Version check, sync & CI patch auto-bump
├── src/
│   ├── i18n/                          # Offline bilingual engine & complete EN/FA dictionaries
│   ├── components/                    # Modular React chrome, modals & 32 store-apps/*
│   ├── utils/                         # Engine, workspaces, capture, replay, PDF & 30 tests
│   ├── types/browser.ts               # Core TypeScript domain models & state schemas
│   ├── App.tsx                        # Central state, shortcuts, persistence & Electron sync
│   └── index.css                      # Tailwind CSS v4, RTL/LTR typography & animations
├── server.ts                          # Express web-preview server (proxy, search, translate, API)
└── package.json                       # Scripts & frontend/server dependencies
```

</details>

---

<a id="getting-started"></a>

### Getting Started

```bash
# 1. Clone & install dependencies
git clone https://github.com/keyxerxes/sepanj-browser.git
cd sepanj-browser
npm install --legacy-peer-deps

# 2. Run Web Preview mode (http://localhost:3000)
npm run dev

# 3. Verify version sync, types, unit tests (30/30) & web bundle
node scripts/sync-version.mjs --check
npm run lint
npm test
npm run build
```

#### Desktop Build (Electron / Windows x64)

```bash
# Install Electron dependencies & run locally
npm --prefix electron install
npm run electron:dev

# Build Setup installer, Portable EXE, latest.yml & blockmap
npm run electron:build:win
```

#### CI/CD & Auto-Updates
`.github/workflows/build.yml` runs on every push to `main` (or manual dispatch):
1. **`verify`** (`ubuntu-latest`) — Checks version sync, runs `npm run lint`, `npm test`, and `npm run build`.
2. **`release`** (`windows-latest`) — Runs `sync-version.mjs --auto-bump-ci`, generates/verifies icons (`build/icon.ico` & `build/icon.png`), packages Windows `Setup` + `Portable` + `latest.yml` + `.blockmap`, and publishes directly to **GitHub Releases**.

---

<a id="مستندات-فارسی"></a>

<div dir="rtl">

## مستندات فارسی

### معرفی مرورگر سپنج

**مرورگر سپنج (Sepanj Browser)** یک مرورگر دسکتاپ سریع، مدرن، سبک و متمرکز بر حریم خصوصی و ابزارهای هوشمند کلاس و مطالعه است که بر پایه **Electron 35 (موتور واقعی Chromium `WebContentsView`)**، **React 19**، **TypeScript** و **Tailwind CSS v4** ساخته شده است.

این پروژه با معماری دوگانه طراحی شده است:
- **حالت دسکتاپ واقعی (`Electron`)**: تب‌های چندپردازشی واقعی کرومیوم، ذخیره رمز عبور با رمزنگاری سیستم‌عامل (`safeStorage`)، فیلترینگ شبکه و نشست، پشتیبانی از افزونه‌های واقعی کروم، خروجی `printToPDF` و آپدیت خودکار از GitHub Releases.
- **حالت پیش‌نمایش وب (`Express + Vite`)**: اجرای رابط کاربری روی پورت `3000` همراه با پروکسی امن سازگاری، جستجو، ترجمه و اتصال به API گنجور.

---

### مهم‌ترین قابلیت‌ها

#### ۱. دوزبانه کامل و ۱۰۰٪ آفلاین (فارسی / انگلیسی)
- دکمه تغییر زبان **`FA` / `EN`** همیشه در نوار بالای مرورگر و بخش تنظیمات در دسترس است.
- تغییر لحظه‌ای جهت صفحه (`RTL` ↔ `LTR`)، فونت، تمام منوها، پنجره‌ها، راهنما، فروشگاه سپنج، همه ۳۲ برنامه و بازی داخلی، خروجی PDF، عنوان پنجره و منوی راست‌کلیک Electron — **بدون هیچ وابستگی به ترجمه آنلاین**.

#### ۲. فضاهای کاری ایزوله (Workspaces)، گروه‌بندی رنگی تب‌ها، خواب تب‌ها و Split View
- **فضاهای کاری مجزا (شخصی، دانشگاه، کار، میهمان و پروفایل دلخواه)**: جداسازی کامل تب‌ها، بوکمارک، تاریخچه و **نشست/کوکی مستقل کرومیوم** برای هر فضا (فضای میهمان پس از خروج یا تغییر فضا به‌صورت خودکار پاک‌سازی می‌شود).
- **گروه‌بندی رنگی و تاشوی تب‌ها (Tab Groups)**: ساخت دسته‌های رنگی در ۷ رنگ، جمع و باز کردن، تغییر نام/رنگ، افزودن تب جدید مستقیم داخل گروه و بستن یکجای گروه.
- **سایدبار تاشو** با تب‌های سنجاق‌شده، نشانگر صدا/میوت و خواباندن/بیدارکردن تب‌ها برای آزادسازی رم.
- **نمای دوقسمتی (Split View)** با نسبت عرض قابل تنظیم و **سفارشی‌سازی کامل ۳۷ ویجت نوار ابزار** با کشیدن و رها کردن (Drag & Drop).

#### ۳. تغییر تب بدون تشخیص (Zero-Detection Tab Switching)
- غیرفعال‌سازی کامل تراتل و مکث تب‌های پس‌زمینه کرومیوم (`disable-renderer-backgrounding`، `disable-background-timer-throttling` و `CalculateNativeWinOcclusion`).
- تب‌های پس‌زمینه هرگز مخفی یا کوچک نمی‌شوند و در ابعاد کامل در لایه‌های زیری (Z-Order) فعال می‌مانند.
- سپر محافظتی سازگار با فرم‌ها در صفحه اصلی و تمام `iframe`ها (`visibilityState = 'visible'`، `document.hidden = false`، `hasFocus() = true`).

#### ۴. کنترل زنده دوربین و میکروفون وسط تماس
- **۸ حالت دوربین**: عادی (`allow`)، لودینگ ساده با دایره چرخان بدون متن (`loading`)، کیفیت پایین (`low-quality`)، پیکسلی (`pixelated`)، نویزی (`noisy`)، پرش و قطع‌ووصلی (`glitch`)، فریز طبیعی روی آخرین تصویر (`freeze`) و مسدود (`deny`).
- **۳ سطح اختلال میکروفون** (`کم`، `متوسط`، `زیاد`) با فیلتر باندگذر تلفنی، Bitcrusher، نویز خط و قطعی‌های لحظه‌ای به‌همراه سازگاری کامل با سایت‌های تست سخت‌افزار.

#### ۵. نمایشگر و حاشیه‌نویسی حرفه‌ای PDF (سبک Edge) و ابزارهای کلاس آنلاین
- **استودیوی داخلی PDF سپنج (`PdfViewer`)**: باز کردن مستقیم فایل‌های PDF محلی (`Ctrl+O` یا کشیدن و رها کردن) و لینک‌های PDF آنلاین با انتخاب متن واقعی، نمای دوصفحه‌ای کتابی، تم کاغذی (اصلی / سپیا / شب)، چرخش، پنل ناوبر (ریزصفحه، فهرست و یادداشت‌ها)، جستجو در کل فایل (`Ctrl+F`)، هایلایت ۵ رنگ، قلم نوری، باکس متن فارسی/انگلیسی، یادداشت چسبان (Sticky Note)، پاک‌کن، بازگردانی (`Ctrl+Z`/`Ctrl+Y`) و **ذخیره مستقیم در فایل (`Ctrl+S`)** یا خروجی دانلودی.
- **حافظه بازپخش لحظات قبلی کلاس (`ClassReplayModal`)**: نگهداری چرخشی **۳۰ / ۶۰ / ۱۲۰ ثانیه** آخر تصویر کلاس **همراه با صدا** و خروجی فوری فایل `.webm`.
- **شکارچی هوشمند اسلاید و تخته (`SlideSnapperModal`)**: پایش خودکار محدوده دلخواه با مقایسه گرید روشنایی (`48×27`) حتی هنگام جابه‌جایی تب در Electron، همراه با **فشرده‌سازی هوشمند خودکار و حذف اسلایدهای تکراری** برای ساخت آلبوم **PDF** کم‌حجم و باکیفیت.
- **مقاله‌خوان تمیز و خروجی PDF (`CleanReaderModal`)**: حذف شلوغی‌های صفحه، تم روشن/کرم/تاریک، و خروجی PDF با امکان نمایش/حذف نوشته‌ی «تهیه شده توسط مرورگر سپنج» و واترمارک اختصاصی.
- **تقویت صدا تا ۴۰۰٪ و شفاف‌ساز صدای استاد (`Voice Clarity EQ`)** روی ویدیوها و تماس‌های WebRTC.
- **ابزارهای صفحه (`PagePowerToolsPopover`)**: آزادسازی کپی و راست‌کلیک، حذف تعاملی بنر و پاپ‌آپ (Zapper)، سرعت ویدیو تا `8x` + Force PiP، شتاب تایمر تا `10x`، شبیه‌ساز اینترنت کُند/قطع روی هر تب و **شکارچی فایل‌ها (`AssetGrabberModal`)**.
- **ضبط مستقیم صفحه و اسکرین‌شات بدون پنجره مجوز** با فرمت `WebM` و `PNG`.
- **تحلیل‌گر امتحانی عربی** شامل صرف ۱۴ صیغه فعل، باب‌ها، ضمایر، تشخیص اسم و قواعد جمله (`لم`، `لن`، `لا ناهیه`، `إنّ`).

#### ۶. کنترل رم/سی‌پی‌یو و حالت ایمن (`F9`)
- **پروفایل‌های مصرف (`اقتصادی` / `متعادل` / `توربو`)** برای کنترل خواب خودکار تب‌های غیرفعال، کیفیت و مدت بازپخش کلاس، کاهش انیمیشن، شتاب سخت‌افزاری و آزادسازی سریع حافظه.
- **کلید اضطراری اشتراک صفحه (`F9` یا `Alt+Shift+B`)**: مخفی‌سازی آنی ابزارها و هشدارهای ویژه هنگام ارائه یا حضور دیگران، با امکان قطع صدا و جابه‌جایی به تب امن.

#### ۷. حریم خصوصی، حالت نت ملی، Data Saver، مدیریت رمز و افزونه‌ها
- مسدودسازی پروتکل‌های خطرناک (`cmd:`، `powershell:`، `vbscript:`، `ms-msdt:`)، تبلیغات، ردیاب‌ها و دامنه‌های سفارشی + HTTPS-Only و SafeSearch اختیاری.
- **حالت شرایط نت ملی (اختیاری در تنظیمات)**: در صورت فعال‌سازی دستی، تمامی درخواست‌های شبکه، موتورهای جستجوی بومی (ذره‌بین، پارسی‌جو، گردو، جستجوی محلی) و ترجمه آفلاین کاملاً ایزوله شده و هیچ اتصالی به سرویس‌های خارجی برقرار نمی‌شود.
- **Data Saver**، تغییر هویت (`User-Agent` و `Client Hints`)، حالت تاریک اجباری (`Force Dark`) و **مدیریت رمز عبور رمزنگاری‌شده (`safeStorage`)** با پرکردن خودکار.
- **سپنج وب استور (۳۲ برنامه و بازی کاملاً آفلاین)** در ۴ دسته (۱۴ آموزشی، ۵ سه‌بعدی، ۹ بازی دوبعدی/فکری و ۴ کاربردی) + نصب **افزونه‌های واقعی کروم** از Web Store، فایل `.crx`/`.zip` یا پوشه Unpacked.
- صفحه خانه آرام‌بخش با والپیپرهای اختصاصی، **رباعیات خیام** (متصل به API گنجور با آرشیو آفلاین)، دانلود منیجر، تاریخچه، بوکمارک، مترجم سریع، دفترچه یادداشت و تایمر تمرکز.

---

### نصب، اجرا و بیلد سریع

```bash
# نصب وابستگی‌ها
npm install --legacy-peer-deps

# اجرای پیش‌نمایش وب (پورت 3000)
npm run dev

# بررسی هم‌خوانی نسخه‌ها، تایپ‌ها، ۳۰ تست واحد و بیلد وب
node scripts/sync-version.mjs --check
npm run lint
npm test
npm run build

# اجرا و بیلد نسخه دسکتاپ ویندوز (Setup و Portable x64)
npm --prefix electron install
npm run electron:dev
npm run electron:build:win
```

</div>

---

### License · لایسنس

Licensed under the **GNU Affero General Public License v3.0 (`AGPL-3.0`)**. See [LICENSE](./LICENSE) for full details.  
این پروژه تحت لایسنس **AGPL-3.0** منتشر شده است. متن کامل در فایل [LICENSE](./LICENSE) قرار دارد.

<div align="center">
<br />
<b>Copyright © 2026 <a href="https://github.com/keyxerxes">KeyXerxes</a></b><br />
<sub>Built with care for focus, privacy, and smoother learning.</sub>
</div>
