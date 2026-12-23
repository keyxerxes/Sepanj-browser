import { useState, useEffect } from 'react';
import { Copy, Check, Code2, Sparkles, FolderOpen, Terminal } from 'lucide-react';
import { useI18n } from '../i18n';

const MANIFEST_SAMPLE_FA = `{
  "manifest_version": 3,
  "name": "افزونه اختصاصی من",
  "version": "1.0.0",
  "description": "یک افزونه سبک و سازگار با مرورگر سپنج و گوگل کروم",
  "permissions": ["storage", "activeTab"],
  "action": {
    "default_popup": "popup.html",
    "default_title": "باز کردن افزونه من"
  },
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["content.js"]
    }
  ]
}`;

const MANIFEST_SAMPLE_EN = `{
  "manifest_version": 3,
  "name": "My Custom Extension",
  "version": "1.0.0",
  "description": "A lightweight extension compatible with Sepanj Browser and Chrome",
  "permissions": ["storage", "activeTab"],
  "action": {
    "default_popup": "popup.html",
    "default_title": "Open my extension"
  },
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["content.js"]
    }
  ]
}`;

const POPUP_HTML_SAMPLE_FA = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>افزونه من</title>
  <style>
    body {
      width: 320px;
      padding: 16px;
      font-family: Tahoma, sans-serif;
      background: #0f172a;
      color: #f8fafc;
    }
    button {
      width: 100%;
      padding: 10px;
      border: 0;
      border-radius: 10px;
      background: #4f46e5;
      color: white;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <h3>سلام از افزونه سپنج!</h3>
  <p id="status">برای شروع دکمه زیر را بزنید.</p>
  <button id="runBtn">اجرای عملیات روی صفحه</button>
  <!-- نکته مهم امنیتی MV3: اسکریپت باید حتماً در فایل جدا باشد -->
  <script src="popup.js"></script>
</body>
</html>`;

const POPUP_HTML_SAMPLE_EN = `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
  <meta charset="UTF-8" />
  <title>My Extension</title>
  <style>
    body {
      width: 320px;
      padding: 16px;
      font-family: system-ui, sans-serif;
      background: #0f172a;
      color: #f8fafc;
    }
    button {
      width: 100%;
      padding: 10px;
      border: 0;
      border-radius: 10px;
      background: #4f46e5;
      color: white;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <h3>Hello from Sepanj Extension!</h3>
  <p id="status">Click the button below to begin.</p>
  <button id="runBtn">Run action on page</button>
  <!-- MV3 security note: always place scripts in a separate file -->
  <script src="popup.js"></script>
</body>
</html>`;

const POPUP_JS_SAMPLE_FA = `document.getElementById('runBtn').addEventListener('click', async () => {
  const status = document.getElementById('status');
  status.textContent = 'در حال اجرا...';

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.id) {
    chrome.tabs.sendMessage(tab.id, { action: 'highlight-headings' }, () => {
      status.textContent = 'عملیات روی تب فعال انجام شد!';
    });
  }
});`;

const POPUP_JS_SAMPLE_EN = `document.getElementById('runBtn').addEventListener('click', async () => {
  const status = document.getElementById('status');
  status.textContent = 'Running...';

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.id) {
    chrome.tabs.sendMessage(tab.id, { action: 'highlight-headings' }, () => {
      status.textContent = 'Action completed on the active tab!';
    });
  }
});`;

const CONTENT_JS_SAMPLE_FA = `// این فایل داخل صفحات وب اجرا می‌شود
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.action === 'highlight-headings') {
    document.querySelectorAll('h1, h2').forEach((el) => {
      el.style.outline = '2px solid #4f46e5';
    });
    sendResponse({ ok: true });
  }
});`;

const CONTENT_JS_SAMPLE_EN = `// This file runs inside web pages
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.action === 'highlight-headings') {
    document.querySelectorAll('h1, h2').forEach((el) => {
      el.style.outline = '2px solid #4f46e5';
    });
    sendResponse({ ok: true });
  }
});`;

export function ExtensionDevGuide() {
  const { isEn, dir } = useI18n();
  const [activeFile, setActiveFile] = useState<'manifest' | 'html' | 'popup' | 'content'>('manifest');
  const [userIdea, setUserIdea] = useState(
    isEn
      ? 'A study countdown timer with saved session history'
      : 'یک تایمر درس خواندن با شمارش معکوس و ذخیره تاریخچه'
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setUserIdea((prev) => {
      const faDefault = 'یک تایمر درس خواندن با شمارش معکوس و ذخیره تاریخچه';
      const enDefault = 'A study countdown timer with saved session history';
      if (isEn && prev === faDefault) return enDefault;
      if (!isEn && prev === enDefault) return faDefault;
      return prev;
    });
  }, [isEn]);

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const aiPrompt = isEn
    ? `Build a Chrome extension (compatible with Sepanj Browser) using Manifest V3.
Extension idea: "${userIdea || 'My custom extension'}"

Please follow these rules carefully:
1. Output separate files: manifest.json, popup.html, popup.js (and content.js if needed).
2. Keep the UI clean, modern, and readable in English (dir="ltr").
3. To comply with Manifest V3 CSP rules, never write inline JavaScript (like onclick="..." or <script>...</script>) inside popup.html; attach all events in popup.js with addEventListener.
4. Do not depend on any external online CDN libraries so the extension works completely offline and fast.
5. Finish with a simple folder name and step-by-step instructions to save the files.`
    : `برای من یک افزونه مرورگر کروم (سازگار با مرورگر سپنج) با استاندارد Manifest V3 بساز.
ایده افزونه: «${userIdea || 'افزونه دلخواه من'}»

لطفاً این قوانین را دقیق رعایت کن:
1. خروجی را به صورت فایل‌های جداگانه بده: manifest.json، popup.html، popup.js (و در صورت نیاز content.js).
2. زبان رابط کاربری فارسی (dir="rtl") با طراحی تمیز، مدرن و خوانا باشد.
3. برای سازگاری با قوانین امنیتی Manifest V3 (CSP)، به هیچ وجه کد جاوااسکریپت Inline (مثل onclick="..." یا <script>...</script>) داخل popup.html ننویس؛ تمام رویدادها در popup.js با addEventListener باشند.
4. از هیچ کتابخانه خارجی CDN که نیاز به اینترنت دارد استفاده نکن تا افزونه کاملاً آفلاین و سریع کار کند.
5. در انتها نام پوشه و روش ذخیره فایل‌ها را خیلی ساده توضیح بده.`;

  const fileMap = {
    manifest: {
      name: 'manifest.json',
      desc: isEn
        ? 'Extension manifest and core permissions (required)'
        : 'شناسنامه و تنظیمات اصلی افزونه (اجباری)',
      code: isEn ? MANIFEST_SAMPLE_EN : MANIFEST_SAMPLE_FA,
    },
    html: {
      name: 'popup.html',
      desc: isEn
        ? 'Popup UI markup and styling'
        : 'ظاهر و رابط کاربری پنجره بازشو افزونه',
      code: isEn ? POPUP_HTML_SAMPLE_EN : POPUP_HTML_SAMPLE_FA,
    },
    popup: {
      name: 'popup.js',
      desc: isEn
        ? 'Button logic and communication with the active tab'
        : 'منطق دکمه‌ها و ارتباط با تب فعال مرورگر',
      code: isEn ? POPUP_JS_SAMPLE_EN : POPUP_JS_SAMPLE_FA,
    },
    content: {
      name: 'content.js',
      desc: isEn
        ? 'Script injected directly into web pages (optional)'
        : 'کدی که مستقیم داخل صفحات وب اجرا می‌شود (اختیاری)',
      code: isEn ? CONTENT_JS_SAMPLE_EN : CONTENT_JS_SAMPLE_FA,
    },
  };

  const currentFile = fileMap[activeFile];

  return (
    <div dir={dir} className={`space-y-6 ${isEn ? 'text-left' : 'text-right'}`}>
      {/* Intro */}
      <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/25 p-4 space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-indigo-800 dark:text-indigo-200">
          <Code2 className="h-4 w-4 shrink-0" />
          <span>
            {isEn
              ? 'How to build your own extension and load it in Sepanj'
              : 'چطور افزونه اختصاصی خودمان را بسازیم و به سپنج اضافه کنیم؟'}
          </span>
        </div>
        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {isEn ? (
            <>
              Sepanj Browser supports the official <strong>Chrome Manifest V3</strong> standard. You can create a simple folder by hand (HTML / CSS / JS) or with an AI assistant and load it in seconds using the <strong>"Unpacked Folder"</strong> button.
            </>
          ) : (
            <>
              مرورگر سپنج از استاندارد رسمی <strong>Chrome Manifest V3</strong> پشتیبانی می‌کند. یعنی شما می‌توانید چه با کدنویسی دستی (HTML / CSS / JS) و چه با کمک هوش مصنوعی، یک پوشه ساده بسازید و در عرض ۱۰ ثانیه از طریق دکمه <strong>«پوشه آنپک»</strong> روی مرورگر نصب و استفاده کنید.
            </>
          )}
        </p>
      </div>

      {/* Section 1: Build with AI Prompt Generator */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
          <Sparkles className="h-4 w-4 text-amber-500" />
          <span>
            {isEn
              ? '1. Build quickly with an AI prompt (no coding required)'
              : '۱. ساخت سریع افزونه با کمک هوش مصنوعی (بدون نیاز به برنامه‌نویسی)'}
          </span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {isEn
            ? 'Describe your extension idea below, then copy the ready-made prompt and paste it into any AI tool to get clean, Manifest V3-compliant files:'
            : 'ایده افزونه خود را در کادر زیر بنویسید، سپس پرامپت آماده را کپی کرده و به هوش مصنوعی (مثل Gemini یا ChatGPT) بدهید تا کدهای کاملاً استاندارد و بدون خطا تحویل بگیرید:'}
        </p>
        <input
          type="text"
          value={userIdea}
          onChange={(e) => setUserIdea(e.target.value)}
          placeholder={
            isEn
              ? 'e.g., A math formula cheat sheet or custom site font changer...'
              : 'مثلاً: یک دفترچه فرمول ریاضی یا فیلتر تغییر فونت سایت‌ها...'
          }
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12151C] px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
        />
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#11141B] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              {isEn ? 'Ready-to-copy prompt' : 'پرامپت مهندسی‌شده و آماده کپی'}
            </span>
            <button
              type="button"
              onClick={() => copyText('ai-prompt', aiPrompt)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 text-[11px] font-medium text-white transition-colors"
            >
              {copiedKey === 'ai-prompt' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>
                {copiedKey === 'ai-prompt'
                  ? isEn
                    ? 'Copied!'
                    : 'کپی شد!'
                  : isEn
                    ? 'Copy prompt'
                    : 'کپی پرامپت برای هوش مصنوعی'}
              </span>
            </button>
          </div>
          <pre className="whitespace-pre-wrap rounded-xl bg-white dark:bg-[#181B22] border border-slate-200/80 dark:border-slate-800 p-3 text-[11.5px] leading-relaxed text-slate-700 dark:text-slate-200 font-sans">
            {aiPrompt}
          </pre>
        </div>
      </section>

      {/* Section 2: Folder Structure & Starter Code */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
          <Terminal className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <span>
            {isEn
              ? '2. Folder structure & starter templates (Manifest V3)'
              : '۲. ساختار پوشه و کدهای الگوی استاندارد (Manifest V3)'}
          </span>
        </div>

        <div
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#12151C] p-3 font-mono-code text-[11.5px] text-slate-700 dark:text-slate-300 text-left"
          dir="ltr"
        >
          <div>my-sepanj-extension/</div>
          <div className="pl-4">
            ├── manifest.json   ({isEn ? 'metadata & permissions - required' : 'تنظیمات و مجوزهای افزونه - اجباری'})
          </div>
          <div className="pl-4">
            ├── popup.html      ({isEn ? 'UI shown when icon is clicked' : 'صفحه گرافیکی وقتی روی آیکون کلیک می‌شود'})
          </div>
          <div className="pl-4">
            ├── popup.js        ({isEn ? 'interactive popup script' : 'کدهای تعاملی پنجره افزونه'})
          </div>
          <div className="pl-4">
            └── content.js      ({isEn ? 'runs inside web pages - optional' : 'کد تغییر ظاهر یا خواندن صفحات وب - اختیاری'})
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['manifest', 'html', 'popup', 'content'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setActiveFile(k)}
              dir="ltr"
              className={`rounded-xl px-3 py-1.5 text-xs font-mono-code font-medium transition-colors ${
                activeFile === k
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {fileMap[k].name}
            </button>
          ))}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#0F131B] text-slate-100 overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-800 bg-[#151A25]">
            <div className="text-xs">
              <span className="font-mono-code font-semibold text-sky-300">{currentFile.name}</span>
              <span className="mx-2 text-slate-500">·</span>
              <span className="text-[11px] text-slate-400">{currentFile.desc}</span>
            </div>
            <button
              type="button"
              onClick={() => copyText(activeFile, currentFile.code)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-[11px] text-slate-200"
            >
              {copiedKey === activeFile ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedKey === activeFile ? (isEn ? 'Copied' : 'کپی شد') : isEn ? 'Copy code' : 'کپی کد'}</span>
            </button>
          </div>
          <pre dir="ltr" className="overflow-x-auto p-4 font-mono-code text-[11.5px] leading-relaxed text-slate-200 text-left">
            {currentFile.code}
          </pre>
        </div>
      </section>

      {/* Section 3: Installation Steps & Pro Tips */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#181B22] p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
            <FolderOpen className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>
              {isEn
                ? '3. Installing your custom extension in Sepanj'
                : '۳. مراحل نصب افزونه ساخته‌شده در سپنج'}
            </span>
          </div>
          {isEn ? (
            <ol className="list-decimal pl-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <li>Create a new folder on your computer and save <code>manifest.json</code>, <code>popup.html</code>, and <code>popup.js</code> inside it.</li>
              <li>Open the <strong>Extensions</strong> panel in Sepanj Browser.</li>
              <li>Click <strong>"Unpacked Folder"</strong> and select the folder you created.</li>
              <li>The extension appears right away; pin it to the top toolbar to run it with a single click.</li>
            </ol>
          ) : (
            <ol className="list-decimal pr-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <li>یک پوشه جدید روی کامپیوتر بسازید و فایل‌های <code>manifest.json</code>، <code>popup.html</code> و <code>popup.js</code> را داخل آن ذخیره کنید.</li>
              <li>در مرورگر سپنج، پنل <strong>افزونه‌ها</strong> را باز کنید.</li>
              <li>روی دکمه <strong>«پوشه آنپک»</strong> کلیک کرده و پوشه‌ای که ساخته‌اید را انتخاب کنید.</li>
              <li>افزونه بلافاصله به لیست اضافه می‌شود؛ با زدن آیکون سنجاق می‌توانید آن را روی نوار بالا هم قرار دهید و با کلیک اجرا کنید.</li>
            </ol>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#181B22] p-4 space-y-2">
          <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
            {isEn
              ? 'Key tips to avoid extension errors'
              : 'نکات طلایی جلوگیری از خطا در کدنویسی افزونه'}
          </div>
          {isEn ? (
            <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <li><strong>MV3 CSP rule:</strong> Never put <code>onclick</code> or inline scripts inside <code>popup.html</code>; keep JS in separate files.</li>
              <li><strong>Persistent data:</strong> Use <code>chrome.storage.local</code> or <code>localStorage</code> so state survives popup closes.</li>
              <li><strong>Minimal permissions:</strong> Only request permissions you need (such as <code>storage</code> and <code>activeTab</code>) in <code>manifest.json</code>.</li>
              <li><strong>UTF-8 encoding:</strong> Save files as <code>UTF-8</code> so Persian and international text render properly.</li>
            </ul>
          ) : (
            <ul className="list-disc pr-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <li><strong>قانون CSP در نسخه ۳:</strong> هرگز داخل <code>popup.html</code> تگ <code>onclick</code> یا اسکریپت مستقیم ننویسید؛ همیشه کد JS را در فایل جداگانه قرار دهید.</li>
              <li><strong>ذخیره‌سازی اطلاعات:</strong> از <code>chrome.storage.local</code> یا <code>localStorage</code> استفاده کنید تا داده‌های کاربر پس از بستن پاپ‌آپ پاک نشود.</li>
              <li><strong>مجوزهای حداقلی:</strong> فقط دسترسی‌های لازم (مثل <code>storage</code> و <code>activeTab</code>) را در <code>manifest.json</code> درخواست کنید.</li>
              <li><strong>انکودینگ فارسی:</strong> فایل‌ها را با فرمت <code>UTF-8</code> ذخیره کنید تا متون فارسی به‌درستی نمایش داده شوند.</li>
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
