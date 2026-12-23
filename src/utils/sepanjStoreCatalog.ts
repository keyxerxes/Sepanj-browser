import type { ExtensionItem } from '../types/browser';

export type SepanjStoreCategory = 'all' | 'education' | 'games-3d' | 'games-2d' | 'utility';

export interface SepanjStoreApp {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  category: Exclude<SepanjStoreCategory, 'all'>;
  categoryLabel: string;
  version: string;
  author: string;
  keywords: string[];
  accentBg: string;
  accentText: string;
  iconKey:
    | 'atom'
    | 'calculator'
    | 'chart'
    | 'sigma'
    | 'zap'
    | 'flask'
    | 'ruler'
    | 'layers'
    | 'gradcap'
    | 'book'
    | 'dna'
    | 'cpu'
    | 'brain'
    | 'languages'
    | 'box3d'
    | 'orbit'
    | 'rocket'
    | 'shapes'
    | 'blocks'
    | 'grid'
    | 'gamepad'
    | 'bomb'
    | 'hash'
    | 'cards'
    | 'target'
    | 'table'
    | 'keyboard'
    | 'key'
    | 'calendar'
    | 'palette'
    | 'headphones';
  featured?: boolean;
}

export const SEPANJ_STORE_CATEGORIES: { id: SepanjStoreCategory; label: string }[] = [
  { id: 'all', label: 'همه افزونه‌ها' },
  { id: 'education', label: 'درسی و آموزشی' },
  { id: 'games-3d', label: 'بازی و دنیای سه‌بعدی' },
  { id: 'games-2d', label: 'بازی‌های فکری و سرگرمی' },
  { id: 'utility', label: 'ابزارهای کاربردی' },
];

export const SEPANJ_STORE_APPS: SepanjStoreApp[] = [
  // ======================== EDUCATIONAL (14) ========================
  {
    id: 'periodic-table',
    name: 'جدول تناوبی کامل عناصر',
    subtitle: '۱۱۸ عنصر شیمیایی تعاملی',
    description:
      'جدول تناوبی کامل با عدد اتمی، جرم مولی، آرایش الکترونی، حالت ماده، دسته‌بندی رنگی و جستجوی فارسی و انگلیسی.',
    category: 'education',
    categoryLabel: 'شیمی و علوم',
    version: '2.1.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['شیمی', 'جدول تناوبی', 'عنصر', 'اتم', 'درسی', 'periodic', 'chemistry'],
    accentBg: 'bg-sky-100 dark:bg-sky-950/50',
    accentText: 'text-sky-700 dark:text-sky-300',
    iconKey: 'atom',
    featured: true,
  },
  {
    id: 'scientific-calc',
    name: 'ماشین‌حساب علمی و مهندسی',
    subtitle: 'مثلثات، لگاریتم، توان و رادیکال',
    description:
      'ماشین‌حساب مهندسی کامل با پشتیبانی از درجه و رادیان، توابع sin/cos/tan، لگاریتم، فاکتوریل و تاریخچه محاسبات.',
    category: 'education',
    categoryLabel: 'ریاضی و فیزیک',
    version: '1.8.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['ریاضی', 'ماشین حساب', 'مهندسی', 'مثلثات', 'درسی', 'calculator'],
    accentBg: 'bg-indigo-100 dark:bg-indigo-950/50',
    accentText: 'text-indigo-700 dark:text-indigo-300',
    iconKey: 'calculator',
    featured: true,
  },
  {
    id: 'graph-plotter',
    name: 'رسم نمودار توابع ریاضی',
    subtitle: 'مختصات تعاملی و زوم دقیق',
    description:
      'رسم زنده توابع ریاضی مثل sin(x)، x^2، cos(x) و توابع چندجمله‌ای روی دستگاه مختصات با بزرگ‌نمایی و نمایش نقاط.',
    category: 'education',
    categoryLabel: 'ریاضی و هندسه',
    version: '1.5.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['نمودار', 'تابع', 'ریاضی', 'مختصات', 'سهمی', 'graph', 'plot'],
    accentBg: 'bg-emerald-100 dark:bg-emerald-950/50',
    accentText: 'text-emerald-700 dark:text-emerald-300',
    iconKey: 'chart',
  },
  {
    id: 'equation-solver',
    name: 'حل معادله درجه ۲ و دستگاه',
    subtitle: 'راه‌حل گام‌به‌گام دلتا و ریشه‌ها',
    description:
      'حل کامل معادله درجه دوم با نمایش دلتا، ریشه‌های حقیقی یا مختلط، راس سهمی و حل دستگاه دو معادله و دو مجهول.',
    category: 'education',
    categoryLabel: 'جبر و ریاضی',
    version: '1.4.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['معادله', 'درجه دو', 'دلتا', 'دستگاه', 'جبر', 'ریاضی', 'quadratic'],
    accentBg: 'bg-amber-100 dark:bg-amber-950/50',
    accentText: 'text-amber-700 dark:text-amber-300',
    iconKey: 'sigma',
  },
  {
    id: 'physics-formulas',
    name: 'فرمول‌نامه و محاسبه‌گر فیزیک',
    subtitle: 'حرکت، نیرو، انرژی، مدار و گازها',
    description:
      'بانک فرمول‌های مهم فیزیک و ریاضی دبیرستان و دانشگاه همراه با ماشین‌حساب زنده برای قانون نیوتن، اهم، انرژی و حرکت.',
    category: 'education',
    categoryLabel: 'فیزیک',
    version: '2.0.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['فیزیک', 'فرمول', 'نیوتن', 'اهم', 'سینماتیک', 'الکتریسیته', 'physics'],
    accentBg: 'bg-cyan-100 dark:bg-cyan-950/50',
    accentText: 'text-cyan-700 dark:text-cyan-300',
    iconKey: 'zap',
  },
  {
    id: 'chemistry-lab',
    name: 'جرم مولی و آزمایشگاه pH شیمی',
    subtitle: 'محاسبه دقیق فرمول شیمیایی و اسیدیته',
    description:
      'فرمولی مثل H2SO4 یا Ca(OH)2 وارد کنید تا جرم مولی دقیق و درصد جرمی هر عنصر حساب شود؛ همراه با مبدل pH و pOH.',
    category: 'education',
    categoryLabel: 'شیمی',
    version: '1.6.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['شیمی', 'جرم مولی', 'اسید', 'باز', 'pH', 'مولکول', 'molar'],
    accentBg: 'bg-teal-100 dark:bg-teal-950/50',
    accentText: 'text-teal-700 dark:text-teal-300',
    iconKey: 'flask',
  },
  {
    id: 'unit-converter',
    name: 'تبدیل واحدهای فیزیک و مهندسی',
    subtitle: 'طول، جرم، دما، سرعت، فشار و انرژی',
    description:
      'تبدیل دقیق و فوری واحدهای علمی و روزمره از جمله متر/اینچ، سلسیوس/کلوین، ژول/کالری، اتمسفر/پاسکال و حجم داده.',
    category: 'education',
    categoryLabel: 'علوم و مهندسی',
    version: '1.3.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['واحد', 'تبدیل', 'دما', 'طول', 'فشار', 'انرژی', 'unit'],
    accentBg: 'bg-slate-200 dark:bg-slate-800',
    accentText: 'text-slate-700 dark:text-slate-200',
    iconKey: 'ruler',
  },
  {
    id: 'leitner-box',
    name: 'جعبه لایتنر و فلش‌کارت هوشمند',
    subtitle: 'مرور ۵ مرحله‌ای با ذخیره دائمی',
    description:
      'سیستم فلش‌کارت لایتنر با دسته‌های آماده درسی و امکان افزودن کارت‌های شخصی برای تثبیت بلندمدت مطالب امتحانی.',
    category: 'education',
    categoryLabel: 'مطالعه و کنکور',
    version: '1.9.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['لایتنر', 'فلش کارت', 'کنکور', 'مطالعه', 'مرور', 'flashcard'],
    accentBg: 'bg-rose-100 dark:bg-rose-950/50',
    accentText: 'text-rose-700 dark:text-rose-300',
    iconKey: 'layers',
  },
  {
    id: 'gpa-planner',
    name: 'معدل‌گیر و برنامه‌ریز درسی',
    subtitle: 'محاسبه معدل وزنی + چک‌لیست مطالعه',
    description:
      'محاسبه دقیق معدل کل و ترم با ضریب واحد هر درس (دبیرستان و دانشگاه) همراه با فهرست برنامه‌ریزی مطالعه روزانه.',
    category: 'education',
    categoryLabel: 'برنامه‌ریزی درسی',
    version: '1.2.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['معدل', 'نمرات', 'برنامه درسی', 'دانشگاه', 'مدرسه', 'gpa'],
    accentBg: 'bg-blue-100 dark:bg-blue-950/50',
    accentText: 'text-blue-700 dark:text-blue-300',
    iconKey: 'gradcap',
  },
  {
    id: 'persian-lit',
    name: 'آرایه‌های ادبی و ادبیات فارسی',
    subtitle: 'مرجع آرایه‌ها + آزمون تشخیص شعر',
    description:
      'آموزش سریع آرایه‌های مهم ادبی (تشبیه، استعاره، کنایه، ایهام، جناس، تضاد، مجاز) با مثال‌های شعر کلاسیک و آزمون تعاملی.',
    category: 'education',
    categoryLabel: 'ادبیات فارسی',
    version: '1.4.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['ادبیات', 'فارسی', 'آرایه ادبی', 'شعر', 'تشبیه', 'استعاره'],
    accentBg: 'bg-orange-100 dark:bg-orange-950/50',
    accentText: 'text-orange-700 dark:text-orange-300',
    iconKey: 'book',
  },
  {
    id: 'biology-lab',
    name: 'آزمایشگاه زیست و ژنتیک',
    subtitle: 'اندامک‌های سلول + مربع پانت ژنتیک',
    description:
      'کاوش تعاملی اندامک‌های سلولی (میتوکندری، هسته، کلروپلاست، ریبوزوم) به همراه شبیه‌ساز زنده آمیزش ژنتیکی و جدول پانت.',
    category: 'education',
    categoryLabel: 'زیست‌شناسی',
    version: '1.5.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['زیست', 'سلول', 'ژنتیک', 'پانت', 'میتوکندری', 'biology'],
    accentBg: 'bg-emerald-100 dark:bg-emerald-950/50',
    accentText: 'text-emerald-700 dark:text-emerald-300',
    iconKey: 'dna',
  },
  {
    id: 'base-logic',
    name: 'مبناهای عددی و مدار منطقی',
    subtitle: 'دودویی/هگزادسیمال + گیت‌های منطقی',
    description:
      'تبدیل هم‌زمان اعداد در مبنای ۲، ۸، ۱۰ و ۱۶ همراه با آزمایشگاه تعاملی گیت‌های منطقی AND، OR، XOR، NAND و جدول درستی.',
    category: 'education',
    categoryLabel: 'کامپیوتر و منطق',
    version: '1.3.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['باینری', 'هگز', 'کامپیوتر', 'منطق', 'گیت', 'مبنا', 'binary'],
    accentBg: 'bg-slate-200 dark:bg-slate-800',
    accentText: 'text-slate-700 dark:text-slate-200',
    iconKey: 'cpu',
  },
  {
    id: 'mental-math',
    name: 'تمرین محاسبه ذهنی و جدول ضرب',
    subtitle: 'چالش سرعتی جمع، تفریق و ضرب',
    description:
      'افزایش سرعت محاسبات ذهنی با تمرین‌های زمان‌دار در سطوح ساده تا پیشرفته همراه با ثبت رکورد و درصد دقت.',
    category: 'education',
    categoryLabel: 'تقویت ذهن و ریاضی',
    version: '1.2.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['محاسبه ذهنی', 'جدول ضرب', 'ریاضی', 'سرعت', 'تمرین'],
    accentBg: 'bg-amber-100 dark:bg-amber-950/50',
    accentText: 'text-amber-700 dark:text-amber-300',
    iconKey: 'brain',
  },
  {
    id: 'english-vocab',
    name: 'آزمون لغات انگلیسی و تلفظ صوتی',
    subtitle: 'واژگان کاربردی + تلفظ زنده',
    description:
      'یادگیری و آزمون چهارگزینه‌ای واژگان پرکاربرد انگلیسی دبیرستان و آکادمیک با قابلیت شنیدن تلفظ صحیح صوتی.',
    category: 'education',
    categoryLabel: 'زبان انگلیسی',
    version: '1.5.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['انگلیسی', 'لغت', 'زبان', 'تلفظ', 'آزمون', 'english'],
    accentBg: 'bg-indigo-100 dark:bg-indigo-950/50',
    accentText: 'text-indigo-700 dark:text-indigo-300',
    iconKey: 'languages',
  },

  // ======================== 3D GAMES & WORLDS (5) ========================
  {
    id: '3d-tunnel-runner',
    name: 'تونل سرعت سه‌بعدی',
    subtitle: 'بازی آرکید سه‌بعدی پرهیجان',
    description:
      'با سرعت بالا در تونل سه‌بعدی حرکت کنید، از موانع هندسی جاخالی دهید و رکورد مسافت خود را بشکنید.',
    category: 'games-3d',
    categoryLabel: 'بازی سه‌بعدی',
    version: '1.6.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['سه‌بعدی', '3d', 'بازی', 'تونل', 'سرعت', 'آرکید'],
    accentBg: 'bg-sky-100 dark:bg-sky-950/50',
    accentText: 'text-sky-700 dark:text-sky-300',
    iconKey: 'box3d',
    featured: true,
  },
  {
    id: '3d-solar-system',
    name: 'منظومه شمسی سه‌بعدی تعاملی',
    subtitle: 'چرخش آزاد دوربین + اطلاعات سیارات',
    description:
      'مدل سه‌بعدی واقعی خورشید و ۸ سیاره؛ با موس دوربین را بچرخانید، سرعت زمان را تنظیم کنید و مشخصات هر سیاره را ببینید.',
    category: 'games-3d',
    categoryLabel: 'نجوم سه‌بعدی',
    version: '1.7.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['منظومه شمسی', 'سیاره', 'نجوم', 'سه‌بعدی', '3d', 'فضا', 'درسی'],
    accentBg: 'bg-amber-100 dark:bg-amber-950/50',
    accentText: 'text-amber-700 dark:text-amber-300',
    iconKey: 'orbit',
    featured: true,
  },
  {
    id: '3d-starfighter',
    name: 'نبرد فضایی و شهاب‌سنگ سه‌بعدی',
    subtitle: 'شبیه‌ساز کابین فضایی با لیزر',
    description:
      'از میان میدان ستارگان و شهاب‌سنگ‌های سه‌بعدی عبور کنید و با کلید Space شهاب‌سنگ‌ها را قبل از برخورد منفجر کنید.',
    category: 'games-3d',
    categoryLabel: 'بازی فضایی ۳D',
    version: '1.4.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['فضا', 'سه‌بعدی', '3d', 'لیزر', 'بازی', 'شهاب سنگ'],
    accentBg: 'bg-indigo-100 dark:bg-indigo-950/50',
    accentText: 'text-indigo-700 dark:text-indigo-300',
    iconKey: 'rocket',
  },
  {
    id: '3d-polyhedra',
    name: 'آزمایشگاه هندسه و احجام سه‌بعدی',
    subtitle: 'مکعب، هرم، هشت‌وجهی و چنبره ۳D',
    description:
      'چرخاندن و بررسی اشکال هندسی و افلاطونی سه‌بعدی با نمایش زنده تعداد رئوس، یال‌ها، وجوه و رابطه اویلر (V - E + F = 2).',
    category: 'games-3d',
    categoryLabel: 'هندسه سه‌بعدی',
    version: '1.5.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['هندسه', 'حجم', 'مکعب', 'سه‌بعدی', '3d', 'درسی', 'اویلر'],
    accentBg: 'bg-teal-100 dark:bg-teal-950/50',
    accentText: 'text-teal-700 dark:text-teal-300',
    iconKey: 'shapes',
  },
  {
    id: '3d-stack-tower',
    name: 'برج‌سازی ایزومتریک سه‌بعدی',
    subtitle: 'بازی تمرکزی چیدن بلوک‌های ۳D',
    description:
      'بلوک‌های متحرک سه‌بعدی را دقیقاً روی هم فرود بیاورید؛ قسمت‌های اضافه بریده می‌شوند و هرچه دقیق‌تر بچینید برج بلندتر می‌شود.',
    category: 'games-3d',
    categoryLabel: 'بازی سه‌بعدی',
    version: '1.5.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['برج', 'سه‌بعدی', '3d', 'ایزومتریک', 'بازی', 'تمرکز'],
    accentBg: 'bg-rose-100 dark:bg-rose-950/50',
    accentText: 'text-rose-700 dark:text-rose-300',
    iconKey: 'blocks',
  },

  // ======================== 2D & BRAIN GAMES (9) ========================
  {
    id: 'game-2048',
    name: 'بازی معمایی ۲۰۴۸',
    subtitle: 'ترکیب اعداد با ثبت بهترین امتیاز',
    description:
      'بازی محبوب ۲۰۴۸ با پشتیبانی از کلیدهای جهت‌نما و دکمه‌های لمسی؛ کاشی‌های هم‌عدد را ترکیب کنید تا به ۲۰۴۸ برسید.',
    category: 'games-2d',
    categoryLabel: 'فکری و معمایی',
    version: '1.4.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['2048', '۲۰۴۸', 'بازی', 'فکری', 'اعداد'],
    accentBg: 'bg-amber-100 dark:bg-amber-950/50',
    accentText: 'text-amber-700 dark:text-amber-300',
    iconKey: 'grid',
    featured: true,
  },
  {
    id: 'game-snake',
    name: 'مار کلاسیک (Snake)',
    subtitle: 'بازی نوستالژیک سریع و روان',
    description:
      'بازی کلاسیک مار با انتخاب سرعت و حالت عبور از دیوارها، قابل کنترل با کیبورد و دکمه‌های لمسی.',
    category: 'games-2d',
    categoryLabel: 'کلاسیک',
    version: '1.3.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['مار', 'snake', 'بازی', 'کلاسیک', 'سرگرمی'],
    accentBg: 'bg-emerald-100 dark:bg-emerald-950/50',
    accentText: 'text-emerald-700 dark:text-emerald-300',
    iconKey: 'gamepad',
  },
  {
    id: 'game-tetris',
    name: 'بلوک‌چین کلاسیک (تتریس)',
    subtitle: 'چیدمان قطعات و حذف ردیف‌ها',
    description:
      'تتریس روان و کامل با چرخش قطعات، سقوط سریع (Space)، نمایش قطعه بعدی و افزایش تدریجی سرعت.',
    category: 'games-2d',
    categoryLabel: 'کلاسیک',
    version: '1.4.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['تتریس', 'tetris', 'بلوک', 'بازی', 'کلاسیک'],
    accentBg: 'bg-sky-100 dark:bg-sky-950/50',
    accentText: 'text-sky-700 dark:text-sky-300',
    iconKey: 'blocks',
  },
  {
    id: 'game-minesweeper',
    name: 'مین‌یاب هوشمند',
    subtitle: 'بازی منطقی کلاسیک با حالت پرچم',
    description:
      'مین‌یاب کامل با تضمین امن بودن اولین کلیک، قابلیت پرچم‌گذاری با کلیک راست یا کلید پرچم و تایمر دقیق.',
    category: 'games-2d',
    categoryLabel: 'منطقی',
    version: '1.3.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['مین یاب', 'minesweeper', 'منطق', 'فکری', 'بازی'],
    accentBg: 'bg-rose-100 dark:bg-rose-950/50',
    accentText: 'text-rose-700 dark:text-rose-300',
    iconKey: 'bomb',
  },
  {
    id: 'game-tictactoe',
    name: 'دوز هوشمند (تک‌نفره و دونفره)',
    subtitle: 'رقابت با هوش مصنوعی شکست‌ناپذیر',
    description:
      'بازی دوز در سه حالت: مقابل ربات هوشمند، ربات متوسط یا دونفره کنار هم همراه با جدول امتیازات.',
    category: 'games-2d',
    categoryLabel: 'رومیزی',
    version: '1.2.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['دوز', 'tictactoe', 'بازی', 'دونفره', 'فکری'],
    accentBg: 'bg-indigo-100 dark:bg-indigo-950/50',
    accentText: 'text-indigo-700 dark:text-indigo-300',
    iconKey: 'hash',
  },
  {
    id: 'game-memory',
    name: 'حافظه تصویری (جفت‌یابی)',
    subtitle: 'تقویت حافظه کوتاه‌مدت',
    description:
      'کارت‌ها را برگردانید و جفت‌های مشابه را با کمترین حرکت و در کوتاه‌ترین زمان پیدا کنید.',
    category: 'games-2d',
    categoryLabel: 'تقویت حافظه',
    version: '1.2.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['حافظه', 'کارت', 'جفت یابی', 'فکری', 'memory'],
    accentBg: 'bg-orange-100 dark:bg-orange-950/50',
    accentText: 'text-orange-700 dark:text-orange-300',
    iconKey: 'cards',
  },
  {
    id: 'game-breakout',
    name: 'آجرشکن (Breakout)',
    subtitle: 'شکستن آجرهای رنگی با توپ و راکت',
    description:
      'بازی آرکید آجرشکن با کنترل نرم ماوس و کیبورد، مراحل رنگی و امتیازدهی زنده.',
    category: 'games-2d',
    categoryLabel: 'آرکید',
    version: '1.3.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['آجرشکن', 'breakout', 'آرکید', 'بازی', 'توپ'],
    accentBg: 'bg-cyan-100 dark:bg-cyan-950/50',
    accentText: 'text-cyan-700 dark:text-cyan-300',
    iconKey: 'target',
  },
  {
    id: 'game-sudoku',
    name: 'سودوکو ۹×۹',
    subtitle: 'جدول منطقی اعداد با راهنما',
    description:
      'سودوکو با چند جدول معتبر آماده، تشخیص فوری خطای سطر و ستون و دکمه راهنما برای مواقع دشوار.',
    category: 'games-2d',
    categoryLabel: 'معمایی',
    version: '1.4.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['سودوکو', 'sudoku', 'جدول', 'معما', 'فکری'],
    accentBg: 'bg-blue-100 dark:bg-blue-950/50',
    accentText: 'text-blue-700 dark:text-blue-300',
    iconKey: 'table',
  },
  {
    id: 'typing-speed',
    name: 'تست سرعت تایپ فارسی و انگلیسی',
    subtitle: 'اندازه‌گیری دقیق کلمه بر دقیقه (WPM)',
    description:
      'تمرین و سنجش سرعت تایپ و درصد دقت برای هر دو زبان فارسی و انگلیسی با نمایش خطاها به‌صورت لحظه‌ای.',
    category: 'games-2d',
    categoryLabel: 'مهارت و سرگرمی',
    version: '1.3.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['تایپ', 'سرعت', 'فارسی', 'انگلیسی', 'typing', 'wpm'],
    accentBg: 'bg-teal-100 dark:bg-teal-950/50',
    accentText: 'text-teal-700 dark:text-teal-300',
    iconKey: 'keyboard',
  },

  // ======================== UTILITIES (4) ========================
  {
    id: 'password-gen',
    name: 'سازنده رمز عبور فوق‌امن',
    subtitle: 'تولید رمز تصادفی + سنجش قدرت رمز',
    description:
      'تولید رمزهای عبور امن با طول دلخواه و ترکیب حروف، اعداد و علائم به همراه نمایشگر قدرت رمز و کپی سریع.',
    category: 'utility',
    categoryLabel: 'امنیت',
    version: '1.3.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['رمز', 'پسورد', 'امنیت', 'password', 'generator'],
    accentBg: 'bg-emerald-100 dark:bg-emerald-950/50',
    accentText: 'text-emerald-700 dark:text-emerald-300',
    iconKey: 'key',
  },
  {
    id: 'date-converter',
    name: 'تبدیل تاریخ شمسی و میلادی',
    subtitle: 'تبدیل دوطرفه + محاسبه دقیق سن',
    description:
      'تبدیل دقیق تاریخ‌های هجری شمسی و میلادی به یکدیگر همراه با نمایش تاریخ امروز و محاسبه دقیق سن به سال، ماه و روز.',
    category: 'utility',
    categoryLabel: 'تقویم و زمان',
    version: '1.4.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['تاریخ', 'شمسی', 'میلادی', 'تقویم', 'تبدیل', 'سن', 'jalali'],
    accentBg: 'bg-indigo-100 dark:bg-indigo-950/50',
    accentText: 'text-indigo-700 dark:text-indigo-300',
    iconKey: 'calendar',
  },
  {
    id: 'color-studio',
    name: 'استودیو رنگ و کنتراست طراحی',
    subtitle: 'HEX / RGB / HSL + بررسی خوانایی WCAG',
    description:
      'انتخاب‌گر رنگ حرفه‌ای، تبدیل آنی کدهای رنگ و بررسی استاندارد کنتراست متن روی پس‌زمینه برای طراحان و برنامه‌نویسان.',
    category: 'utility',
    categoryLabel: 'طراحی و وب',
    version: '1.2.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['رنگ', 'طراحی', 'کنتراست', 'hex', 'rgb', 'color'],
    accentBg: 'bg-rose-100 dark:bg-rose-950/50',
    accentText: 'text-rose-700 dark:text-rose-300',
    iconKey: 'palette',
  },
  {
    id: 'ambient-sound',
    name: 'صدای تمرکز و مطالعه عمیق',
    subtitle: 'میکسر صدای باران، امواج و نویز قهوه‌ای',
    description:
      'ترکیب‌کننده صداهای آرامش‌بخش بدون نیاز به اینترنت (باران ملایم، نویز تمرکز، امواج دریا، نسیم) برای درس خواندن و کار.',
    category: 'utility',
    categoryLabel: 'تمرکز و آرامش',
    version: '1.3.0',
    author: 'طراحی و توسعه توسط KeyXerxes',
    keywords: ['صدا', 'تمرکز', 'باران', 'مطالعه', 'آرامش', 'ambient'],
    accentBg: 'bg-cyan-100 dark:bg-cyan-950/50',
    accentText: 'text-cyan-700 dark:text-cyan-300',
    iconKey: 'headphones',
  },
];

export const SEPANJ_STORE_MAP: Record<string, SepanjStoreApp> = Object.fromEntries(
  SEPANJ_STORE_APPS.map((app) => [app.id, app])
);

export function filterSepanjStoreApps(
  query: string,
  category: SepanjStoreCategory
): SepanjStoreApp[] {
  const q = query.trim().toLowerCase();
  return SEPANJ_STORE_APPS.filter((app) => {
    if (category !== 'all' && app.category !== category) return false;
    if (!q) return true;
    return (
      app.name.toLowerCase().includes(q) ||
      app.subtitle.toLowerCase().includes(q) ||
      app.description.toLowerCase().includes(q) ||
      app.categoryLabel.toLowerCase().includes(q) ||
      app.keywords.some((k) => k.toLowerCase().includes(q))
    );
  });
}

export function createExtensionFromStoreApp(app: SepanjStoreApp): ExtensionItem {
  return {
    id: `sepanj-app-${app.id}`,
    storeAppId: app.id,
    name: app.name,
    version: app.version,
    description: app.description,
    source: 'sepanj-store',
    enabled: true,
    permissions: ['offline-sandbox', 'local-storage'],
    pinned: true,
    installed: true,
  };
}
