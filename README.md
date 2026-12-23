# Sepanj Browser — مرورگر سپنج

> **Your quiet shelter in a loud web.**  
> **سرپناهی امن در هیاهوی وب**

**Crafted by [KeyXerxes](https://github.com/keyxerxes)** · *طراحی و توسعه توسط [KeyXerxes](https://github.com/keyxerxes)*

[English Documentation](#english-documentation) · [مستندات فارسی](#مستندات-فارسی)

---

<a id="english-documentation"></a>

## English Documentation

### Overview

**Sepanj Browser** is a privacy-focused, lightweight, and feature-rich desktop web browser engineered on **Electron 35 (Chromium `WebContentsView`)**, **React 19**, **TypeScript**, and **Tailwind CSS v4**. Built for everyday browsing, distraction-free study, and online classrooms, Sepanj combines Chrome-grade web compatibility with deep browser-level privacy controls, real-time media pipelines, Chrome extension support, and an offline suite of 32 educational and productivity mini-apps.

Sepanj also ships with a dual-runtime architecture:
- **Desktop Mode (`Electron`)**: Real multi-process Chromium `WebContentsView` tabs, OS-level `safeStorage` credential encryption, native network/session filtering, Chrome extension loading, and `printToPDF` export.
- **Web Preview Mode (`Express + Vite`)**: Runs seamlessly on port `3000` via `server.ts`, providing an SSRF-hardened compatibility proxy (`/api/proxy`), federated search (`/api/search`), bilingual quick translation (`/api/translate`), and Ganjoor poetry integration (`/api/ganjoor/random`).

---

### Key Features

#### 1. Vertical Workspace, Tab Sleep & Split View
- **Collapsible Vertical Sidebar**: Organized workspace with pinned tabs, active audio/mute indicators, and instant tab sleep/wake controls to reclaim memory without losing tab state.
- **Side-by-Side Split View**: View and interact with two independent websites or internal tools simultaneously with an adjustable split ratio.
- **Customizable Chrome Toolbar**: Drag-and-reorder toolbar widgets across left and right zones (`ToolbarCustomizer`) to tailor the browser chrome to your workflow.

#### 2. Zero-Detection Tab Switching & Focus Shield
- **Anti-Throttling & Anti-Occlusion Engine**: Disables Chromium renderer backgrounding, timer throttling, and native window occlusion (`disable-renderer-backgrounding`, `disable-background-timer-throttling`, `CalculateNativeWinOcclusion`).
- **Live Z-Order Stacking**: Background web tabs are never hidden or resized (`setVisible(false)` is avoided); they remain live at full viewport dimensions underneath the active tab.
- **Form-Safe Main-World & Subframe Shield**: Patches `document.hidden`, `document.visibilityState`, `document.hasFocus()`, swallows `visibilitychange`/`blur`/`focusout`/`mouseleave`/`pagehide` events across main frames and child iframes, and preserves `requestAnimationFrame` cadence in background tabs.

#### 3. Live-Switchable Camera & Microphone Pipeline
Switch camera and microphone modes **mid-call** without interrupting active streams or triggering device errors:
- **8 Camera Modes**:
  - `allow`: Clean physical webcam stream.
  - `loading`: Minimalist dark canvas with a pure spinning circle (**zero text**).
  - `low-quality`: Downscaled resolution, soft blur, and reduced framerate.
  - `pixelated`: Real-time mosaic pixelation.
  - `noisy`: Analog sensor grain and scanline interference.
  - `glitch`: Periodic frame freezes, horizontal scan-tearing, and brief loading drops.
  - `freeze`: Freezes naturally on your last captured live frame.
  - `deny`: Cleanly blocks camera access.
- **Live Microphone Degradation**: Web Audio API pipeline offering clean audio, muted deny, or 3 degradation presets (`low`, `medium`, `high`) combining telephone bandpass filtering, bitcrusher `WaveShaper`, crackle/white noise injection, and momentary dropouts.
- **Diagnostic Compatibility**: Full `MediaStreamTrack` metadata patching (`getSettings`, `getCapabilities`, `getConstraints`, `enumerateDevices`) with synthetic fallback streams when no physical hardware is connected.

#### 4. Smart Classroom & Study Power Tools
- **Slide & Whiteboard Snapper (`SlideSnapperModal`)**:
  - Select any rectangular region of the active tab (whiteboard or shared presentation).
  - Continuously monitors the region at configurable intervals (default: 4s) using a `48×27` grayscale luminance grid diff (`slideSnapper.ts`)—completely unaffected by switching tabs in Electron.
  - Automatically captures unique slides when visual change crosses your threshold (`1%`–`25%`) and exports the full session as a landscape **PDF Slide Album** with optional browser credit and custom watermark.
- **Clean Reader & PDF Exporter (`CleanReaderModal`)**:
  - Strips ads, sidebars, comments, and navigation clutter into a distraction-free reading view with customizable font family, text size, and paper themes (`light`, `sepia`, `dark`).
  - Exports articles directly to PDF with persistent footer options (toggle *"تهیه شده توسط مرورگر سپنج"* credit and/or custom user watermark).
- **Per-Tab Audio Enhancer (`PagePowerToolsPopover`)**:
  - **Volume Boost**: Amplify quiet lectures or videos from `100%` up to `400%`.
  - **Voice Clarity EQ**: Real-time Web Audio speech filter chain (210 Hz high-pass rumble cut, +7.5 dB 2.4 kHz vocal presence boost, 6.5 kHz de-hiss low-pass, and dynamics compression) supporting both `<video>`/`<audio>` elements and live WebRTC streams.
- **Page Power Tools**:
  - **Copy & Right-Click Unlocker**: Re-enables text selection, copy/cut, drag, and context menus on locked pages.
  - **Interactive Element Zapper**: Point-and-click removal of overlays, popups, and paywall banners with undo stack and scroll-lock restoration.
  - **Video Speed (`0.25x`–`8x`) & Force Picture-in-Picture**: Overrides player rate limits and pops any video into floating PiP mode.
  - **Timer Accelerator (`1x`–`10x`)**: Fast-forwards page countdown timers (`Date.now`, `performance.now`, `setTimeout`, `setInterval`).
  - **Per-Tab Network Stutter Simulator**: Simulates `slow-2g`, `unstable`, or `offline` conditions per tab via Chrome DevTools Protocol (`Network.emulateNetworkConditions`) in Electron and JS network hooks.
  - **Asset Grabber (`AssetGrabberModal`)**: Scans and lists page images, PDFs/documents, audio/video files, and links for quick one-click download.
- **Zero-Permission Screen Recording & Screenshots (`screenCapture.ts`)**: Record the browser viewport directly via `captureViewportFrame` or capture displays/windows via `desktopCapturer` with optional microphone audio mixing, saving to `.webm` or `.png`.

#### 5. Privacy Shield, Spoofing & Data Saver
- **Network Privacy Engine (`privacy-blocker.js`)**: Blocks dangerous protocols (`file:`, `cmd:`, `powershell:`, `javascript:`, `ms-msdt:`, etc.), blocks ad/tracker and user-defined custom domains, and supports optional HTTPS-Only upgrades and SafeSearch enforcement.
- **Data Saver**: Strips telemetry pings/beacons, lazily loads images/iframes, pauses autoplay media, optionally blocks web fonts or heavy images, and tracks bandwidth saved in real time.
- **Identity & Appearance**: One-click User-Agent + Client Hints (`userAgentData`) spoofing presets, Force Dark injection for light websites, WebRTC leak guard, and optional clear-data-on-exit.

#### 6. Sepanj Web Store (32 Offline Apps) & Chrome MV3 Extensions
- **Sepanj Web Store**: 32 built-in offline applications organized into 4 categories:
  - **Education (14)**: Interactive 118-element Periodic Table, Scientific Calculator, Function Graph Plotter, Quadratic & System Equation Solver, Physics Formulas Calculator, Molar Mass & pH Chemistry Lab, Unit Converter, Persistent Leitner Flashcards, Weighted GPA & Study Planner, Persian Literary Devices Quiz, Biology Cell & Punnett Square Lab, Number Base & Logic Gates Lab, Mental Math Trainer, and English Vocabulary with Speech Synthesis.
  - **3D Games & Interactive Worlds (5)**: 3D Tunnel Runner, Interactive 3D Solar System, 3D Starfighter, 3D Polyhedra & Euler Formula Lab, and Isometric 3D Stack Tower.
  - **2D & Brain Games (9)**: 2048, Snake, Tetris, Minesweeper, AI Tic-Tac-Toe, Memory Match, Breakout, Sudoku 9×9, and Persian/English WPM Typing Test.
  - **Utilities (4)**: Password Strength & Generator, Jalali/Gregorian Date & Age Converter, Color & WCAG Contrast Studio, and Offline Ambient Focus Sound Mixer.
- **Chrome Extensions (`electron-chrome-extensions` + `crx-installer.js`)**: Install extensions directly via Chrome Web Store ID/URL, local `.crx`/`.zip` packages, or unpacked folders; toggle, remove, and open real `chrome-extension://` popup and options windows.

#### 7. Encrypted Password Manager & Daily Utilities
- **OS-Encrypted Password Vault**: Captures login submissions across standard and SPA forms, prompts to save/update, encrypts credentials with Electron `safeStorage`, and autofills active tabs.
- **Utility Drawer & Calm New Tab**: Built-in Download Manager, History, Bookmarks, Quick EN↔FA Translator, Scratchpad Notes, Focus Timer (Pomodoro), custom wallpapers, and Hakim Omar Khayyam Rubaiyat fetched via Ganjoor API with offline fallback.
- **Bytecode Packaging Tooling**: Includes optional Bytenode V8 `.jsc` compilation support (`compile.js`, `loader.js`) for Electron builds.

---

### Architecture & Repository Structure

```text
sepanj-browser/
├── .github/workflows/build.yml        # CI verification (lint/test/build) & Windows release build
├── electron/                          # Electron main process, preloads, security & native services
│   ├── loader.js                      # Entrypoint supporting Bytenode main.jsc or dev main.js
│   ├── main.js                        # Main process (WebContentsView, IPC, Vault, Extensions)
│   ├── preload-ui.cjs                 # Typed contextBridge IPC API (window.sepanjAPI)
│   ├── preload-guest.cjs              # Main-world shield, media pipelines, power tools & autofill
│   ├── compile.js                     # Bytenode V8 bytecode compiler (.jsc)
│   ├── privacy-blocker.js             # Ad/tracker/protocol filter, Data Saver, HTTPS-Only, SafeSearch
│   ├── crx-installer.js               # Safe CRX2/CRX3 & ZIP extractor + Web Store downloader
│   ├── ganjoor-service.js             # Ganjoor API client with offline Rubaiyat fallback
│   ├── electron-builder.json          # Windows x64 NSIS + Portable packaging config
│   └── package.json                   # Desktop CommonJS manifest & Electron dependencies
├── src/
│   ├── App.tsx                        # Central browser state, persistence, shortcuts & Electron sync
│   ├── index.css                      # Tailwind CSS v4, custom animations & theme tokens
│   ├── types/browser.ts               # Core TypeScript domain models & state schemas
│   ├── utils/                         # Pure logic, capture, PDF/Reader, parsers & unit tests
│   └── components/                    # Modular React UI + 32 built-in store-apps/*
├── server.ts                          # Express web-preview server (proxy, search, translate, API)
├── vite.config.ts                     # Vite 8 config + unbundled src/assets copy plugin
└── package.json                       # Scripts and React/Vite/Express dependencies
```

---

### Getting Started

#### Prerequisites
- **Node.js 20+** and **npm**

#### Installation & Development

```bash
# 1. Clone the repository & install dependencies
git clone https://github.com/keyxerxes/sepanj-browser.git
cd sepanj-browser
npm install --legacy-peer-deps

# 2. Run the Web Preview server (http://localhost:3000)
npm run dev

# 3. Typecheck & run unit tests (16 automated tests)
npm run lint
npm test

# 4. Build the frontend bundle
npm run build
```

#### Running & Building the Desktop App (Electron)

```bash
# Install Electron desktop dependencies inside electron/ (or root when packaging)
npm --prefix electron install

# Run Electron locally in development
npm run electron:dev

# Build Windows x64 NSIS Installer & Portable EXE
npm run electron:build:win
```

#### CI/CD (GitHub Actions)
The included workflow in `.github/workflows/build.yml` runs two stages:
1. **`verify`** (on `push` / `pull_request` to `main` or `master`, and `v*` tags): Executes `npm run lint`, `npm test`, and `npm run build`.
2. **`release`** (on `workflow_dispatch` or `v*` tags, `windows-latest`): Packages the Windows installer (`Sepanj-Browser-Setup-*.exe`) and portable executable (`Sepanj-Browser-Portable-*.exe`) and uploads them as workflow artifacts.

### License

This project is licensed under the **GNU Affero General Public License v3.0 (`AGPL-3.0`)**. See the [LICENSE](./LICENSE) file for the full text. Copyright (C) 2026 **KeyXerxes**.

---

<a id="مستندات-فارسی"></a>

## مستندات فارسی

### معرفی مرورگر سپنج

**مرورگر سپنج (Sepanj Browser)** یک مرورگر دسکتاپ سریع، مدرن، کم‌مصرف و متمرکز بر حریم خصوصی و ابزارهای کاربردی آموزشی است که بر پایه **Electron 35 (موتور واقعی Chromium `WebContentsView`)**، **React 19**، **TypeScript** و **Tailwind CSS v4** توسعه یافته است.

معماری پروژه به‌صورت دوگانه طراحی شده است تا هم به‌عنوان **اپلیکیشن دسکتاپ واقعی ویندوز** اجرا شود و هم در **حالت پیش‌نمایش وب** (از طریق سرور داخلی Express روی پورت `3000`) تمام امکانات رابط کاربری، پروکسی سازگاری، جستجو و ترجمه را ارائه دهد.

---

### قابلیت‌ها و امکانات کامل

#### ۱. مدیریت تب عمودی، خواب تب‌ها و نمای دوقسمتی (Split View)
* **سایدبار عمودی تاشو**: پشتیبانی از تب‌های سنجاق‌شده (Pinned)، نشانگر پخش صدا و دکمه میوت، و قابلیت خواباندن تب‌ها برای آزادسازی رم.
* **نمای دوقسمتی هم‌زمان (Split View)**: نمایش دو صفحه مستقل در کنار هم با امکان تنظیم نسبت عرض و جابه‌جایی سریع بین دو پنل.
* **نوار ابزار کاملاً قابل سفارشی‌سازی**: جابه‌جایی و فعال/غیرفعال‌سازی آیکون ابزارها در سمت چپ و راست نوار بالا (`ToolbarCustomizer`).

#### ۲. تغییر تب بدون تشخیص (Zero-Detection Tab Switching)
* غیرفعال‌سازی کامل مکانیزم‌های مکث و تراتل تب‌های پس‌زمینه در کرومیوم (`disable-renderer-backgrounding`، `disable-background-timer-throttling` و `CalculateNativeWinOcclusion`).
* تب‌های پس‌زمینه در Electron هرگز کوچک یا مخفی نمی‌شوند؛ بلکه در ابعاد کامل و زنده در لایه‌های زیری (Z-Order) باقی می‌مانند.
* تزریق سپر محافظتی در صفحه اصلی و تمام `iframe`ها (`visibilityState` همیشه `'visible'`، `document.hidden` همیشه `false`، `hasFocus()` همیشه `true` و مسدودسازی رویدادهای `visibilitychange` و `blur` بدون ایجاد اختلال در کارکرد فرم‌ها).

#### ۳. کنترل لحظه‌ای و زنده دوربین و میکروفون
امکان تغییر وضعیت دوربین و میکروفون **در میان تماس زنده** بدون قطع شدن استریم یا نمایش خطا:
* **۸ حالت دوربین**: عادی (`allow`)، حالت لودینگ با دایره چرخان ساده بدون هیچ متن (`loading`)، کاهش کیفیت (`low-quality`)، پیکسلی (`pixelated`)، نویز و برفک حسگر (`noisy`)، قطع‌ووصلی و پرش (`glitch`)، فریز طبیعی روی آخرین فریم زنده (`freeze`) و مسدود (`deny`).
* **تغییر کیفیت میکروفون**: انتقال صدای شفاف یا شبیه‌سازی اختلال صدا با فیلتر باندگذر، Bitcrusher، نویز خط و قطعی‌های لحظه‌ای در ۳ سطح شدت (`کم`، `متوسط`، `زیاد`) به‌همراه شبیه‌سازی کامل مشخصات سخت‌افزاری برای سایت‌های تست وبکم و میکروفون.

#### ۴. ابزارهای هوشمند کلاس آنلاین، مطالعه و تولید محتوا
* **شکارچی هوشمند تخته و اسلاید استاد (`SlideSnapperModal`)**: انتخاب بخش دلخواه صفحه (تخته یا اسلاید)، پایش خودکار تغییرات با الگوریتم مقایسه گرید روشنایی (`48×27`) بدون اختلال هنگام جابه‌جایی تب‌ها، ثبت خودکار اسلایدهای جدید و خروجی آلبوم **PDF** افقی با قابلیت تنظیم واترمارک.
* **مقاله‌خوان تمیز و خروجی PDF (`CleanReaderModal`)**: حذف تبلیغات و منوهای مزاحم، شخصی‌سازی فونت، اندازه متن و تم کاغذ (روشن/کرم/تاریک)، کپی متن خالص و خروجی PDF با امکان نمایش یا حذف نوشته‌ی **«تهیه شده توسط مرورگر سپنج»** و افزودن **واترمارک اختصاصی کاربر** در پایین تمام صفحات PDF.
* **تقویت صدا و شفاف‌ساز صدای استاد**: افزایش بلندی صدای تب تا **۴۰۰٪** و فیلتر اختصاصی **Voice Clarity EQ** برای کاهش بم/نویز و تقویت فرکانس‌های گفتار روی ویدیوها و تماس‌های WebRTC.
* **مجموعه ابزارهای صفحه (`PagePowerToolsPopover`)**:
  * **قفل‌شکن کپی و راست‌کلیک**: آزادسازی انتخاب متن و کپی در سایت‌های محدودشده.
  * **حذف‌کننده تعاملی المان (Zapper)**: حذف پنجره‌ها و بنرهای مزاحم با یک کلیک + آزادسازی اسکرول قفل‌شده صفحه.
  * **کنترل سرعت ویدیو تا 8x و پنجره شناور اجباری (Force PiP)**.
  * **شتاب‌دهنده تایمرها تا 10x** و **شبیه‌ساز اختلال شبکه در سطح تب** (`slow-2g`، `unstable`، `offline`).
  * **شکارچی فایل‌ها (`AssetGrabberModal`)**: استخراج و دانلود سریع عکس‌ها، فایل‌های PDF/جزوه، ویدیو/صوت و لینک‌های صفحه.
* **ضبط مستقیم صفحه و اسکرین‌شات بدون پنجره مجوز**: ضبط زنده محیط مرورگر یا کل صفحه سیستم با امکان ترکیب صدای میکروفون و ذخیره مستقیم با فرمت `WebM` یا `PNG`.

#### ۵. سپر حریم خصوصی، تغییر هویت و صرفه‌جویی اینترنت (Data Saver)
* مسدودسازی تبلیغات، ردیاب‌ها، دامنه‌های سفارشی و پروتکل‌های خطرناک (`file://`, `cmd://`, `powershell://` و ...).
* حالت **Data Saver** با مسدودسازی تله‌متری، بارگذاری تنبل، توقف پخش خودکار و نمایش لحظه‌ای حجم صرفه‌جویی‌شده.
* تغییر هویت مرورگر (`User-Agent` و `Client Hints`)، حالت تاریک اجباری برای سایت‌های روشن (`Force Dark`) و پاک‌سازی اطلاعات هنگام خروج.

#### ۶. سپنج وب استور (۳۲ اپ آفلاین) و افزونه‌های کروم MV3
* **سپنج وب استور**: ۳۲ مینی‌اپ و بازی کاملاً آفلاین در ۴ دسته: **۱۴ ابزار درسی و آموزشی** (جدول تناوبی، ماشین‌حساب مهندسی، رسم نمودار، حل معادله، فیزیک، شیمی، جعبه لایتنر، معدل‌گیر، ادبیات، زیست، مدار منطقی، ...)، **۵ بازی و دنیای سه‌بعدی** (تونل سرعت، منظومه شمسی تعاملی، نبرد فضایی، احجام هندسی ۳D، برج‌سازی)، **۹ بازی فکری دوبعدی** (۲۰۴۸، مار، تتریس، مین‌یاب، دوز، سودوکو، تست تایپ، ...) و **۴ ابزار کاربردی** (رمزساز، تبدیل تاریخ شمسی، استودیو رنگ، صدای تمرکز).
* **افزونه‌های کروم**: نصب مستقیم از Chrome Web Store، فایل `.crx`/`.zip` یا پوشه Unpacked و اجرای پنجره پاپ‌آپ واقعی اکستنشن‌ها.

#### ۷. مدیریت رمز عبور و دستیار روزانه
* ذخیره امن رمزهای عبور با رمزنگاری سیستم‌عامل (`safeStorage`) و پرکردن خودکار فرم‌های ورود.
* صفحه خانه آرام‌بخش همراه با ساعت، والپیپرهای اختصاصی و **رباعیات حکیم عمر خیام** متصل به API گنجور (با آرشیو آفلاین)، به همراه دانلود منیجر، تاریخچه، بوکمارک، مترجم سریع، دفترچه یادداشت و تایمر تمرکز.

---

### راهنمای سریع نصب، اجرا و بیلد

```bash
# نصب وابستگی‌ها
npm install --legacy-peer-deps

# اجرای سرور پیش‌نمایش وب (پورت 3000)
npm run dev

# بررسی خطاهای تایپ‌اسکریپت و اجرای تست‌های واحد
npm run lint
npm test

# ساخت نسخه وب (dist/)
npm run build

# نصب وابستگی‌های دسکتاپ و اجرای Electron
npm --prefix electron install
npm run electron:dev

# بیلد نسخه نهایی ویندوز (Setup و Portable x64)
npm run electron:build:win
```

---

### لایسنس

این پروژه تحت لایسنس **GNU Affero General Public License v3.0 (`AGPL-3.0`)** منتشر شده است. متن کامل در فایل [LICENSE](./LICENSE) قرار دارد. حق نشر © 2026 **KeyXerxes**.

---

**Crafted by [KeyXerxes](https://github.com/keyxerxes)** · *طراحی و توسعه توسط [KeyXerxes](https://github.com/keyxerxes)*
