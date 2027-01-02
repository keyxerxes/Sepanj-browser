import type { ToolbarLayoutConfig, ToolbarWidgetId } from '../types/browser';

export type ToolbarZone = 'topBar' | 'sidebar' | 'available';

export interface ToolbarWidgetMeta {
  id: ToolbarWidgetId;
  label: string;
  shortLabel: string;
  description: string;
  category: 'core' | 'utility' | 'extra';
}

export const TOOLBAR_WIDGET_CATALOG: ToolbarWidgetMeta[] = [
  // Core quick actions
  {
    id: 'camera',
    label: 'افکت زنده دوربین',
    shortLabel: 'دوربین',
    description: 'تغییر سریع حالت لودینگ، تار، پیکسلی، نویز و قطع‌ووصل وبکم',
    category: 'core',
  },
  {
    id: 'mic',
    label: 'خش‌خش میکروفون',
    shortLabel: 'میکروفون',
    description: 'فعال‌سازی آنی فیلتر افت کیفیت و خش‌خش صدا حین تماس',
    category: 'core',
  },
  {
    id: 'theme',
    label: 'تم روز و شب',
    shortLabel: 'تم',
    description: 'جابه‌جایی سریع میان حالت روشن و تاریک رابط کاربری',
    category: 'core',
  },
  {
    id: 'force-dark',
    label: 'تاریک اجباری وب‌سایت',
    shortLabel: 'تاریک وب',
    description: 'تیره کردن خودکار صفحات وب روشن برای راحتی چشم در شب',
    category: 'core',
  },
  {
    id: 'extensions',
    label: 'افزونه‌ها و وب استور',
    shortLabel: 'افزونه‌ها',
    description: 'سپنج وب استور (۳۲ افزونه درسی و بازی) و افزونه‌های کروم',
    category: 'utility',
  },

  // Sidebar & Page Utilities
  {
    id: 'scratchpad',
    label: 'یادداشت سریع',
    shortLabel: 'یادداشت',
    description: 'دفترچه یادداشت همیشگی در کنار صفحات وب',
    category: 'utility',
  },
  {
    id: 'timer',
    label: 'تایمر تمرکز',
    shortLabel: 'تایمر',
    description: 'زمان‌سنج پومودورو برای مطالعه و کار متمرکز',
    category: 'utility',
  },
  {
    id: 'translate',
    label: 'مترجم سریع',
    shortLabel: 'مترجم',
    description: 'ترجمه فوری متن‌های فارسی و انگلیسی',
    category: 'utility',
  },
  {
    id: 'downloads',
    label: 'مدیریت دانلودها',
    shortLabel: 'دانلودها',
    description: 'مشاهده، توقف و ادامه فایل‌های در حال دانلود',
    category: 'utility',
  },
  {
    id: 'bookmarks',
    label: 'بوکمارک‌ها',
    shortLabel: 'بوکمارک',
    description: 'فهرست سایت‌های نشان‌شده برای دسترسی سریع',
    category: 'utility',
  },
  {
    id: 'history',
    label: 'تاریخچه مرور',
    shortLabel: 'تاریخچه',
    description: 'مرور و جستجو در صفحات بازدیدشده اخیر',
    category: 'utility',
  },
  {
    id: 'find',
    label: 'جستجو در صفحه',
    shortLabel: 'جستجو',
    description: 'باز کردن نوار جستجوی متن درون صفحه فعال (Ctrl+F)',
    category: 'utility',
  },
  {
    id: 'screenshot',
    label: 'اسکرین‌شات صفحه',
    shortLabel: 'اسکرین‌شات',
    description: 'ثبت تصویر فوری PNG از صفحه فعال بدون نیاز به مجوز سایت',
    category: 'utility',
  },
  {
    id: 'screen-record',
    label: 'ضبط صفحه (ویدیو)',
    shortLabel: 'ضبط صفحه',
    description: 'ضبط مخفی صفحه مرورگر، کل نمایشگر لپتاپ و پنجره برنامه‌های دیگر بدون اطلاع و کادر ضبط (WebM)',
    category: 'utility',
  },
  {
    id: 'split-view',
    label: 'تقسیم صفحه (Split View)',
    shortLabel: 'تقسیم صفحه',
    description: 'نمایش هم‌زمان دو تب کنار هم در یک پنجره',
    category: 'utility',
  },

  // Extra customizable widgets
  {
    id: 'zoom',
    label: 'بزرگ‌نمایی صفحه (Zoom)',
    shortLabel: 'زوم',
    description: 'تغییر درصد بزرگ‌نمایی صفحه (- / ۱۰۰٪ / +) با یک کلیک',
    category: 'extra',
  },
  {
    id: 'mute-tab',
    label: 'قطع صدای تب فعال',
    shortLabel: 'بی‌صدا',
    description: 'قطع و وصل فوری صدای تب جاری بدون نیاز به راست‌کلیک',
    category: 'extra',
  },
  {
    id: 'copy-url',
    label: 'کپی سریع لینک صفحه',
    shortLabel: 'کپی لینک',
    description: 'کپی آدرس وب‌سایت فعال در حافظه با یک کلیک',
    category: 'extra',
  },
  {
    id: 'home',
    label: 'صفحه اصلی (خانه)',
    shortLabel: 'خانه',
    description: 'بازگشت سریع به صفحه اصلی مرورگر و رباعیات خیام',
    category: 'extra',
  },
  {
    id: 'fullscreen',
    label: 'حالت تمام‌صفحه',
    shortLabel: 'تمام‌صفحه',
    description: 'ورود و خروج از نمایش تمام‌صفحه مرورگر',
    category: 'extra',
  },
  {
    id: 'zen-mode',
    label: 'حالت تمرکز (Zen)',
    shortLabel: 'تمرکز',
    description: 'جمع کردن یک‌جای سایدبار و پنل‌ها برای فضای مطالعه بازتر',
    category: 'extra',
  },
  {
    id: 'passwords',
    label: 'مدیریت رمزهای عبور',
    shortLabel: 'رمزها',
    description: 'دسترسی مستقیم به صندوق رمزهای ذخیره‌شده سایت‌ها',
    category: 'extra',
  },
  {
    id: 'privacy-shield',
    label: 'سپر مسدودساز تبلیغات',
    shortLabel: 'سپر تبلیغ',
    description: 'روشن و خاموش کردن سریع مسدودسازی تبلیغات و ردیاب‌ها',
    category: 'extra',
  },
  {
    id: 'clear-cache',
    label: 'پاک‌سازی سریع کش',
    shortLabel: 'پاک‌سازی',
    description: 'پاک کردن سریع تاریخچه و کش مرورگر با یک کلیک',
    category: 'extra',
  },
  {
    id: 'data-saver',
    label: 'بهینه‌سازی مصرف اینترنت',
    shortLabel: 'صرفه‌جویی نت',
    description: 'فعال‌سازی حالت کم‌مصرف (Save-Data، توقف پخش خودکار و حذف منابع سنگین)',
    category: 'extra',
  },
  {
    id: 'unlock-copy',
    label: 'آزادسازی کپی و راست‌کلیک',
    shortLabel: 'آزادی کپی',
    description: 'شکستن قفل انتخاب متن، کپی کردن و منوی کلیک‌راست در سایت‌های محدودشده',
    category: 'extra',
  },
  {
    id: 'element-zapper',
    label: 'حذف‌کننده مزاحم‌های صفحه',
    shortLabel: 'حذف مزاحم',
    description: 'انتخاب و محو کردن تبلیغات، پنجره‌های عضویت اجباری و آزادسازی اسکرول',
    category: 'extra',
  },
  {
    id: 'video-booster',
    label: 'سرعت ویدیو (تا 8x) و شناور',
    shortLabel: 'سرعت ویدیو',
    description: 'تغییر سرعت ویدیوها تا ۸ برابر و فعال‌سازی اجباری پنجره شناور (PiP)',
    category: 'extra',
  },
  {
    id: 'timer-boost',
    label: 'شتاب‌دهنده تایمرهای سایت',
    shortLabel: 'شتاب تایمر',
    description: 'سریع‌تر کردن شمارش‌معکوس‌های انتظار دانلود و محدودیت‌های زمانی صفحه',
    category: 'extra',
  },
  {
    id: 'asset-grabber',
    label: 'استخراج‌گر عکس، PDF و لینک',
    shortLabel: 'استخراج فایل',
    description: 'نمایش و دانلود یک‌جای تمام تصاویر، فایل‌های PDF، ویدیو و لینک‌های صفحه',
    category: 'extra',
  },
  {
    id: 'network-stutter',
    label: 'اینترنت کُند ساختگی (تکی تب)',
    shortLabel: 'نت ساختگی',
    description: 'شبیه‌سازی اینترنت کند، قطع‌ووصلی یا آفلاین فقط روی تب فعال بدون تغییر اینترنت واقعی',
    category: 'extra',
  },
  {
    id: 'volume-boost',
    label: 'تقویت صدا تا ۴۰۰٪ (فقط همین تب)',
    shortLabel: 'تقویت صدا',
    description: 'افزایش صدای ویدیو، پادکست و کلاس آنلاین کم‌صدا تا ۴ برابر بدون افت کیفیت',
    category: 'extra',
  },
  {
    id: 'voice-clarity',
    label: 'شفاف‌ساز صدای استاد (حذف همهمه)',
    shortLabel: 'وضوح صدا',
    description: 'حذف فرکانس‌های بم، همهمه و سوت میکروفون و تقویت وضوح گفتار در کلاس آنلاین',
    category: 'extra',
  },
  {
    id: 'clean-reader',
    label: 'مقاله‌خوان تمیز و خروجی PDF',
    shortLabel: 'مقاله‌خوان',
    description: 'حذف تبلیغات و منوها و ساخت نسخه متنی مرتب با خروجی فوری PDF',
    category: 'extra',
  },
  {
    id: 'slide-snapper',
    label: 'شکارچی خودکار اسلاید و تخته استاد',
    shortLabel: 'شکار اسلاید',
    description: 'تشخیص خودکار تغییر اسلاید یا وایت‌برد استاد و ذخیره عکس و آلبوم PDF یک‌جا',
    category: 'extra',
  },
  {
    id: 'class-replay',
    label: 'بازپخش چند لحظه قبل کلاس (تصویر + صدا)',
    shortLabel: 'بازپخش کلاس',
    description: 'نگهداری لحظات اخیر تصویر و صدای کلاس در رم برای مرور سریع یا ذخیره با یک کلیک',
    category: 'extra',
  },
  {
    id: 'boss-mode',
    label: 'حالت امن اشتراک‌گذاری و کلید وحشت (F9)',
    shortLabel: 'حالت امن',
    description: 'پنهان کردن فوری ابزارهای ویژه، نوارها و هشدارها برای اشتراک‌گذاری صفحه یا حضور دیگران',
    category: 'extra',
  },
  {
    id: 'sessions',
    label: 'نشست‌ها و تب‌های بسته‌شده (Ctrl+Shift+T)',
    shortLabel: 'نشست‌ها',
    description: 'بازگردانی سریع تب‌های بسته‌شده اخیر، بازیابی نشست قبلی و ذخیره مجموعه‌تب‌های نام‌دار',
    category: 'utility',
  },
  {
    id: 'always-on-top',
    label: 'پنجره شناور همیشه‌رو (Mini Mode)',
    shortLabel: 'پنجره شناور',
    description: 'تبدیل مرورگر به پنجره کوچک و جمع‌وجور که روی تمام برنامه‌ها شناور و همیشه در دید می‌ماند',
    category: 'core',
  },
  {
    id: 'time-mirror',
    label: 'آینه زمان و تاریخچه تخته (Alt+Shift+M)',
    shortLabel: 'آینه زمان',
    description: 'نگهداری لحظه قبل از پاک شدن تخته یا عوض شدن اسلاید و مقایسه زنده کنار هم روی یک تب',
    category: 'extra',
  },
];

export const TOOLBAR_WIDGET_MAP: Record<ToolbarWidgetId, ToolbarWidgetMeta> =
  TOOLBAR_WIDGET_CATALOG.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<ToolbarWidgetId, ToolbarWidgetMeta>
  );

const VALID_WIDGET_IDS = new Set<ToolbarWidgetId>(TOOLBAR_WIDGET_CATALOG.map((w) => w.id));

/**
 * Clean, uncluttered default layout:
 * - Top bar shows only the essential live controls (Camera, Mic, Screen Record, Always-on-Top Mini, Theme).
 * - Left sidebar shows 1 clean row of icons (Sessions, Extensions/Web Store, Bookmarks, Downloads + fixed Settings).
 * - All remaining tools (Translate, Scratchpad, Timer, History, Screenshot, Split View, etc.) are 1 drag away in Settings.
 */
export const DEFAULT_TOOLBAR_LAYOUT: ToolbarLayoutConfig = {
  topBar: ['camera', 'mic', 'screen-record', 'always-on-top', 'theme'],
  sidebar: ['sessions', 'extensions', 'bookmarks', 'downloads'],
};

export function sanitizeToolbarLayout(
  input?: Partial<ToolbarLayoutConfig> | null
): ToolbarLayoutConfig {
  if (!input || (!Array.isArray(input.topBar) && !Array.isArray(input.sidebar))) {
    return {
      topBar: [...DEFAULT_TOOLBAR_LAYOUT.topBar],
      sidebar: [...DEFAULT_TOOLBAR_LAYOUT.sidebar],
    };
  }

  const seen = new Set<ToolbarWidgetId>();
  const topBar: ToolbarWidgetId[] = [];
  const sidebar: ToolbarWidgetId[] = [];

  for (const raw of input.topBar || []) {
    if (VALID_WIDGET_IDS.has(raw) && !seen.has(raw)) {
      seen.add(raw);
      topBar.push(raw);
    }
  }
  for (const raw of input.sidebar || []) {
    if (VALID_WIDGET_IDS.has(raw) && !seen.has(raw)) {
      seen.add(raw);
      sidebar.push(raw);
    }
  }

  return { topBar, sidebar };
}

export function getAvailableWidgets(layout: ToolbarLayoutConfig): ToolbarWidgetId[] {
  const placed = new Set<ToolbarWidgetId>([...layout.topBar, ...layout.sidebar]);
  return TOOLBAR_WIDGET_CATALOG.map((w) => w.id).filter((id) => !placed.has(id));
}

export function moveToolbarWidget(
  layout: ToolbarLayoutConfig,
  widgetId: ToolbarWidgetId,
  targetZone: ToolbarZone,
  targetIndex?: number
): ToolbarLayoutConfig {
  if (!VALID_WIDGET_IDS.has(widgetId)) return layout;

  const nextTop = layout.topBar.filter((id) => id !== widgetId);
  const nextSide = layout.sidebar.filter((id) => id !== widgetId);

  if (targetZone === 'topBar') {
    const idx =
      typeof targetIndex === 'number'
        ? Math.max(0, Math.min(targetIndex, nextTop.length))
        : nextTop.length;
    nextTop.splice(idx, 0, widgetId);
  } else if (targetZone === 'sidebar') {
    const idx =
      typeof targetIndex === 'number'
        ? Math.max(0, Math.min(targetIndex, nextSide.length))
        : nextSide.length;
    nextSide.splice(idx, 0, widgetId);
  }

  return {
    topBar: nextTop,
    sidebar: nextSide,
  };
}
