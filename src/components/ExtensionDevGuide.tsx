import { useState } from 'react';
import { Copy, Check, Code2, Sparkles, FolderOpen, Terminal } from 'lucide-react';

const MANIFEST_SAMPLE = `{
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

const POPUP_HTML_SAMPLE = `<!DOCTYPE html>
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

const POPUP_JS_SAMPLE = `document.getElementById('runBtn').addEventListener('click', async () => {
  const status = document.getElementById('status');
  status.textContent = 'در حال اجرا...';

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.id) {
    chrome.tabs.sendMessage(tab.id, { action: 'highlight-headings' }, () => {
      status.textContent = 'عملیات روی تب فعال انجام شد!';
    });
  }
});`;

const CONTENT_JS_SAMPLE = `// این فایل داخل صفحات وب اجرا می‌شود
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.action === 'highlight-headings') {
    document.querySelectorAll('h1, h2').forEach((el) => {
      el.style.outline = '2px solid #4f46e5';
    });
    sendResponse({ ok: true });
  }
});`;

export function ExtensionDevGuide() {
  const [activeFile, setActiveFile] = useState<'manifest' | 'html' | 'popup' | 'content'>('manifest');
  const [userIdea, setUserIdea] = useState('یک تایمر درس خواندن با شمارش معکوس و ذخیره تاریخچه');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const aiPrompt = `برای من یک افزونه مرورگر کروم (سازگار با مرورگر سپنج) با استاندارد Manifest V3 بساز.
ایده افزونه: «${userIdea || 'افزونه دلخواه من'}»

لطفاً این قوانین را دقیق رعایت کن:
1. خروجی را به صورت فایل‌های جداگانه بده: manifest.json، popup.html، popup.js (و در صورت نیاز content.js).
2. زبان رابط کاربری فارسی (dir="rtl") با طراحی تمیز، مدرن و خوانا باشد.
3. برای سازگاری با قوانین امنیتی Manifest V3 (CSP)، به هیچ وجه کد جاوااسکریپت Inline (مثل onclick="..." یا <script>...</script>) داخل popup.html ننویس؛ تمام رویدادها در popup.js با addEventListener باشند.
4. از هیچ کتابخانه خارجی CDN که نیاز به اینترنت دارد استفاده نکن تا افزونه کاملاً آفلاین و سریع کار کند.
5. در انتها نام پوشه و روش ذخیره فایل‌ها را خیلی ساده توضیح بده.`;

  const fileMap = {
    manifest: { name: 'manifest.json', desc: 'شناسنامه و تنظیمات اصلی افزونه (اجباری)', code: MANIFEST_SAMPLE },
    html: { name: 'popup.html', desc: 'ظاهر و رابط کاربری پنجره بازشو افزونه', code: POPUP_HTML_SAMPLE },
    popup: { name: 'popup.js', desc: 'منطق دکمه‌ها و ارتباط با تب فعال مرورگر', code: POPUP_JS_SAMPLE },
    content: { name: 'content.js', desc: 'کدی که مستقیم داخل صفحات وب اجرا می‌شود (اختیاری)', code: CONTENT_JS_SAMPLE },
  };

  const currentFile = fileMap[activeFile];

  return (
    <div dir="rtl" className="space-y-6 text-right">
      {/* Intro */}
      <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/25 p-4 space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-indigo-800 dark:text-indigo-200">
          <Code2 className="h-4 w-4 shrink-0" />
          <span>چطور افزونه اختصاصی خودمان را بسازیم و به سپنج اضافه کنیم؟</span>
        </div>
        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          مرورگر سپنج از استاندارد رسمی <strong>Chrome Manifest V3</strong> پشتیبانی می‌کند. یعنی شما می‌توانید چه با کدنویسی دستی (HTML / CSS / JS) و چه با کمک هوش مصنوعی، یک پوشه ساده بسازید و در عرض ۱۰ ثانیه از طریق دکمه <strong>«پوشه آنپک»</strong> روی مرورگر نصب و استفاده کنید.
        </p>
      </div>

      {/* Section 1: Build with AI Prompt Generator */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
          <Sparkles className="h-4 w-4 text-amber-500" />
          <span>۱. ساخت سریع افزونه با کمک هوش مصنوعی (بدون نیاز به برنامه‌نویسی)</span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          ایده افزونه خود را در کادر زیر بنویسید، سپس پرامپت آماده را کپی کرده و به هوش مصنوعی (مثل Gemini یا ChatGPT) بدهید تا کدهای کاملاً استاندارد و بدون خطا تحویل بگیرید:
        </p>
        <input
          type="text"
          value={userIdea}
          onChange={(e) => setUserIdea(e.target.value)}
          placeholder="مثلاً: یک دفترچه فرمول ریاضی یا فیلتر تغییر فونت سایت‌ها..."
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12151C] px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
        />
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#11141B] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              پرامپت مهندسی‌شده و آماده کپی
            </span>
            <button
              type="button"
              onClick={() => copyText('ai-prompt', aiPrompt)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 text-[11px] font-medium text-white transition-colors"
            >
              {copiedKey === 'ai-prompt' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedKey === 'ai-prompt' ? 'کپی شد!' : 'کپی پرامپت برای هوش مصنوعی'}</span>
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
          <span>۲. ساختار پوشه و کدهای الگوی استاندارد (Manifest V3)</span>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#12151C] p-3 font-mono-code text-[11.5px] text-slate-700 dark:text-slate-300" dir="ltr">
          <div>my-sepanj-extension/</div>
          <div className="pl-4">├── manifest.json   (تنظیمات و مجوزهای افزونه - اجباری)</div>
          <div className="pl-4">├── popup.html      (صفحه گرافیکی وقتی روی آیکون کلیک می‌شود)</div>
          <div className="pl-4">├── popup.js        (کدهای تعاملی پنجره افزونه)</div>
          <div className="pl-4">└── content.js      (کد تغییر ظاهر یا خواندن صفحات وب - اختیاری)</div>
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
              <span>{copiedKey === activeFile ? 'کپی شد' : 'کپی کد'}</span>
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
            <span>۳. مراحل نصب افزونه ساخته‌شده در سپنج</span>
          </div>
          <ol className="list-decimal pr-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <li>یک پوشه جدید روی کامپیوتر بسازید و فایل‌های <code>manifest.json</code>، <code>popup.html</code> و <code>popup.js</code> را داخل آن ذخیره کنید.</li>
            <li>در مرورگر سپنج، پنل <strong>افزونه‌ها</strong> را باز کنید.</li>
            <li>روی دکمه <strong>«پوشه آنپک»</strong> کلیک کرده و پوشه‌ای که ساخته‌اید را انتخاب کنید.</li>
            <li>افزونه بلافاصله به لیست اضافه می‌شود؛ با زدن آیکون سنجاق می‌توانید آن را روی نوار بالا هم قرار دهید و با کلیک اجرا کنید.</li>
          </ol>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#181B22] p-4 space-y-2">
          <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
            نکات طلایی جلوگیری از خطا در کدنویسی افزونه
          </div>
          <ul className="list-disc pr-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <li><strong>قانون CSP در نسخه ۳:</strong> هرگز داخل <code>popup.html</code> تگ <code>onclick</code> یا اسکریپت مستقیم ننویسید؛ همیشه کد JS را در فایل جداگانه قرار دهید.</li>
            <li><strong>ذخیره‌سازی اطلاعات:</strong> از <code>chrome.storage.local</code> یا <code>localStorage</code> استفاده کنید تا داده‌های کاربر پس از بستن پاپ‌آپ پاک نشود.</li>
            <li><strong>مجوزهای حداقلی:</strong> فقط دسترسی‌های لازم (مثل <code>storage</code> و <code>activeTab</code>) را در <code>manifest.json</code> درخواست کنید.</li>
            <li><strong>انکودینگ فارسی:</strong> فایل‌ها را با فرمت <code>UTF-8</code> ذخیره کنید تا متون فارسی به‌درستی نمایش داده شوند.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
