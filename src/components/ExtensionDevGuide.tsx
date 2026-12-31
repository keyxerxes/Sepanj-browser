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
  const { isEn, dir, tr } = useI18n();
  const [activeFile, setActiveFile] = useState<'manifest' | 'html' | 'popup' | 'content'>('manifest');
  const [userIdea, setUserIdea] = useState(
    tr('یک تایمر درس خواندن با شمارش معکوس و ذخیره تاریخچه', 'A study countdown timer with saved session history')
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

  const aiPrompt = tr(`برای من یک افزونه مرورگر کروم (سازگار با مرورگر سپنج) با استاندارد Manifest V3 بساز.
ایده افزونه: «${userIdea || 'افزونه دلخواه من'}»

لطفاً این قوانین را دقیق رعایت کن:
1. خروجی را به صورت فایل‌های جداگانه بده: manifest.json، popup.html، popup.js (و در صورت نیاز content.js).
2. زبان رابط کاربری فارسی (dir="rtl") با طراحی تمیز، مدرن و خوانا باشد.
3. برای سازگاری با قوانین امنیتی Manifest V3 (CSP)، به هیچ وجه کد جاوااسکریپت Inline (مثل onclick="..." یا <script>...</script>) داخل popup.html ننویس؛ تمام رویدادها در popup.js با addEventListener باشند.
4. از هیچ کتابخانه خارجی CDN که نیاز به اینترنت دارد استفاده نکن تا افزونه کاملاً آفلاین و سریع کار کند.
5. در انتها نام پوشه و روش ذخیره فایل‌ها را خیلی ساده توضیح بده.`, `Build a Chrome extension (compatible with Sepanj Browser) using Manifest V3.
Extension idea: "${userIdea || 'My custom extension'}"

Please follow these rules carefully:
1. Output separate files: manifest.json, popup.html, popup.js (and content.js if needed).
2. Keep the UI clean, modern, and readable in English (dir="ltr").
3. To comply with Manifest V3 CSP rules, never write inline JavaScript (like onclick="..." or <script>...</script>) inside popup.html; attach all events in popup.js with addEventListener.
4. Do not depend on any external online CDN libraries so the extension works completely offline and fast.
5. Finish with a simple folder name and step-by-step instructions to save the files.`);

  const fileMap = {
    manifest: {
      name: 'manifest.json',
      desc: tr('شناسنامه و تنظیمات اصلی افزونه (اجباری)', 'Extension manifest and core permissions (required)'),
      code: isEn ? MANIFEST_SAMPLE_EN : MANIFEST_SAMPLE_FA,
    },
    html: {
      name: 'popup.html',
      desc: tr('ظاهر و رابط کاربری پنجره بازشو افزونه', 'Popup UI markup and styling'),
      code: isEn ? POPUP_HTML_SAMPLE_EN : POPUP_HTML_SAMPLE_FA,
    },
    popup: {
      name: 'popup.js',
      desc: tr('منطق دکمه‌ها و ارتباط با تب فعال مرورگر', 'Button logic and communication with the active tab'),
      code: isEn ? POPUP_JS_SAMPLE_EN : POPUP_JS_SAMPLE_FA,
    },
    content: {
      name: 'content.js',
      desc: tr('کدی که مستقیم داخل صفحات وب اجرا می‌شود (اختیاری)', 'Script injected directly into web pages (optional)'),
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
            {tr('چطور افزونه اختصاصی خودمان را بسازیم و به سپنج اضافه کنیم؟', 'How to build your own extension and load it in Sepanj')}
          </span>
        </div>
        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {tr(
            'مرورگر سپنج از استاندارد رسمی Chrome Manifest V3 پشتیبانی می‌کند. یعنی شما می‌توانید چه با کدنویسی دستی (HTML / CSS / JS) و چه با کمک هوش مصنوعی، یک پوشه ساده بسازید و در عرض ۱۰ ثانیه از طریق دکمه «پوشه آنپک» روی مرورگر نصب و استفاده کنید.',
            'Sepanj Browser supports the official Chrome Manifest V3 standard. You can create a simple folder by hand (HTML / CSS / JS) or with an AI assistant and load it in seconds using the "Unpacked Folder" button.'
          )}
        </p>
      </div>

      {/* Section 1: Build with AI Prompt Generator */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
          <Sparkles className="h-4 w-4 text-amber-500" />
          <span>
            {tr('۱. ساخت سریع افزونه با کمک هوش مصنوعی (بدون نیاز به برنامه‌نویسی)', '1. Build quickly with an AI prompt (no coding required)')}
          </span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {tr('ایده افزونه خود را در کادر زیر بنویسید، سپس پرامپت آماده را کپی کرده و به هوش مصنوعی (مثل Gemini یا ChatGPT) بدهید تا کدهای کاملاً استاندارد و بدون خطا تحویل بگیرید:', 'Describe your extension idea below, then copy the ready-made prompt and paste it into any AI tool to get clean, Manifest V3-compliant files:')}
        </p>
        <input
          type="text"
          value={userIdea}
          onChange={(e) => setUserIdea(e.target.value)}
          placeholder={
            tr('مثلاً: یک دفترچه فرمول ریاضی یا فیلتر تغییر فونت سایت‌ها...', 'e.g., A math formula cheat sheet or custom site font changer...')
          }
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12151C] px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
        />
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#11141B] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              {tr('پرامپت مهندسی‌شده و آماده کپی', 'Ready-to-copy prompt')}
            </span>
            <button
              type="button"
              onClick={() => copyText('ai-prompt', aiPrompt)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 text-[11px] font-medium text-white transition-colors"
            >
              {copiedKey === 'ai-prompt' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>
                {copiedKey === 'ai-prompt'
                  ? tr('کپی شد!', 'Copied!')
                  : tr('کپی پرامپت برای هوش مصنوعی', 'Copy prompt')}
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
            {tr('۲. ساختار پوشه و کدهای الگوی استاندارد (Manifest V3)', '2. Folder structure & starter templates (Manifest V3)')}
          </span>
        </div>

        <div
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#12151C] p-3 font-mono-code text-[11.5px] text-slate-700 dark:text-slate-300 text-left"
          dir="ltr"
        >
          <div>my-sepanj-extension/</div>
          <div className="pl-4">
            ├── manifest.json   ({tr('تنظیمات و مجوزهای افزونه - اجباری', 'metadata & permissions - required')})
          </div>
          <div className="pl-4">
            ├── popup.html      ({tr('صفحه گرافیکی وقتی روی آیکون کلیک می‌شود', 'UI shown when icon is clicked')})
          </div>
          <div className="pl-4">
            ├── popup.js        ({tr('کدهای تعاملی پنجره افزونه', 'interactive popup script')})
          </div>
          <div className="pl-4">
            └── content.js      ({tr('کد تغییر ظاهر یا خواندن صفحات وب - اختیاری', 'runs inside web pages - optional')})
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
              <span>{copiedKey === activeFile ? (tr('کپی شد', 'Copied')) : tr('کپی کد', 'Copy code')}</span>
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
              {tr('۳. مراحل نصب افزونه ساخته‌شده در سپنج', '3. Installing your custom extension in Sepanj')}
            </span>
          </div>
          <ol className={`list-decimal ${isEn ? 'pl-4' : 'pr-4'} space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed`}>
            <li>{tr('یک پوشه جدید روی کامپیوتر بسازید و فایل‌های manifest.json، popup.html و popup.js را داخل آن ذخیره کنید.', 'Create a new folder on your computer and save manifest.json, popup.html, and popup.js inside it.')}</li>
            <li>{tr('در مرورگر سپنج، پنل افزونه‌ها را باز کنید.', 'Open the Extensions panel in Sepanj Browser.')}</li>
            <li>{tr('روی دکمه «پوشه آنپک» کلیک کرده و پوشه‌ای که ساخته‌اید را انتخاب کنید.', 'Click "Unpacked Folder" and select the folder you created.')}</li>
            <li>{tr('افزونه بلافاصله به لیست اضافه می‌شود؛ با زدن آیکون سنجاق می‌توانید آن را روی نوار بالا هم قرار دهید و با کلیک اجرا کنید.', 'The extension appears right away; pin it to the top toolbar to run it with a single click.')}</li>
          </ol>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#181B22] p-4 space-y-2">
          <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
            {tr('نکات طلایی جلوگیری از خطا در کدنویسی افزونه', 'Key tips to avoid extension errors')}
          </div>
          <ul className={`list-disc ${isEn ? 'pl-4' : 'pr-4'} space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed`}>
            <li>{tr('قانون CSP در نسخه ۳: هرگز داخل popup.html تگ onclick یا اسکریپت مستقیم ننویسید؛ همیشه کد JS را در فایل جداگانه قرار دهید.', 'MV3 CSP rule: Never put onclick or inline scripts inside popup.html; keep JS in separate files.')}</li>
            <li>{tr('ذخیره‌سازی اطلاعات: از chrome.storage.local یا localStorage استفاده کنید تا داده‌های کاربر پس از بستن پاپ‌آپ پاک نشود.', 'Persistent data: Use chrome.storage.local or localStorage so state survives popup closes.')}</li>
            <li>{tr('مجوزهای حداقلی: فقط دسترسی‌های لازم (مثل storage و activeTab) را در manifest.json درخواست کنید.', 'Minimal permissions: Only request permissions you need (such as storage and activeTab) in manifest.json.')}</li>
            <li>{tr('انکودینگ فارسی: فایل‌ها را با فرمت UTF-8 ذخیره کنید تا متون فارسی به‌درستی نمایش داده شوند.', 'UTF-8 encoding: Save files as UTF-8 so Persian and international text render properly.')}</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
